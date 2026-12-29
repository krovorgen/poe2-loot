"""Reprice the marked sections, test real filter order, then publish both files together."""

import argparse
from collections import defaultdict
from datetime import datetime, timezone
from decimal import Decimal, ROUND_CEILING
from hashlib import sha256
import json
from pathlib import Path
import sys
import tempfile
from zoneinfo import ZoneInfo

import bases
from catalog import cases
import game
import market
from probe import BASE, RARITIES, SOUND, narrow, parse, probe

FOLDER = Path(__file__).resolve().parents[2] / "filters"
FILE = "T15-Expedition.filter"
MANIFEST = "latest.json"
REWARDS = FOLDER.parent / "rewards.js"
BEGIN = "# BEGIN DAILY PRICES\n"
END = "# END DAILY PRICES\n"
LOCAL = ZoneInfo("Asia/Almaty")
DAILY_HOUR = 11
VISIBLE = Decimal("0.01")
ALERT = Decimal("0.10")
PREMIUM = Decimal("1")
GEAR_CHAOS = 2  # Uniques and white bases cheaper than this many Chaos Orbs are hidden.
KEEP = Decimal("0.03")  # Below it even a good price last week is no reason for a sound.
AREAS = range(79, 85)
LOGBOOK = "Expedition Logbook"
STACKABLE = {"Stackable Currency", "Omen"}
FARM = {"Abyss Tablet", "Breach Tablet", "Irradiated Tablet", "Expedition Tablet"}
TRADE = {"Delirium Tablet", "Overseer Tablet", "Ritual Tablet", "Temple Tablet"}
MUTED = {"Overseer Tablet", "Temple Tablet"}  # Trade tablets without sound below ALERT.
# Verified against PoE2DB Unique_item, independent of NeverSink tiers.
CATALOGUE = Path(__file__).with_name("unique-bases.tsv")
UNIQUE_BASES, UNIQUE_NAMES = {}, {}  # Class of every base and the uniques that drop on it.
for _line in CATALOGUE.read_text(encoding="utf-8").splitlines():
    _base, UNIQUE_BASES[_base], _names = _line.split("\t")
    UNIQUE_NAMES[_base] = set(filter(None, _names.split("|")))
# Largest stack of every stackable drop, from game data.
STACKS = {name: int(size) for name, size in (
    line.split("\t") for line in Path(__file__).with_name("stack-sizes.tsv")
    .read_text(encoding="utf-8").splitlines())}
STYLES = {
    "premium": """SetFontSize 45
SetTextColor 255 0 0 255
SetBorderColor 255 0 0 255
SetBackgroundColor 255 255 255 255
PlayAlertSound 6 300
PlayEffect Red
MinimapIcon 0 Red Star""",
    "alert": """SetFontSize 43
SetTextColor 255 255 255 255
SetBorderColor 255 199 146 255
SetBackgroundColor 129 48 32 255
PlayAlertSound 3 245
PlayEffect Orange
MinimapIcon 1 Orange Star""",
    "visible": """SetFontSize 37
SetTextColor 249 192 133 255
SetBorderColor 249 192 133 186
SetBackgroundColor 14 18 23 228
DisableDropSound True""",
    "quiet tablet": """SetFontSize 40
SetTextColor 212 239 255 255
SetBorderColor 155 203 234 255
SetBackgroundColor 18 34 50 240
DisableDropSound True
PlayEffect Blue Temp
MinimapIcon 2 Blue Hexagon""",
    "quiet unique": """SetFontSize 37
SetTextColor 233 150 81 255
SetBorderColor 233 150 81 186
SetBackgroundColor 14 18 23 228
DisableDropSound True""",
    "hidden unique": """SetFontSize 32
SetTextColor 233 150 81 200
SetBorderColor 0 0 0 0
SetBackgroundColor 14 18 23 180
DisableDropSound True""",
}


def split_base(text):
    if text.count(BEGIN) != 1 or text.count(END) != 1:
        raise ValueError("Expected one marked daily section")
    intro, rest = text.split(BEGIN)
    _, tail = rest.split(END)
    if not intro.startswith("# T15 Expedition") or not tail.startswith("\nShow # T15"):
        raise ValueError("Unexpected filter structure")
    return intro + BEGIN, END + tail


def quantity(target, price):
    return int((target / price).to_integral_value(rounding=ROUND_CEILING))


def daily_rule(style, conditions):
    commands = [*conditions, *STYLES[style].splitlines()]
    action = "Hide" if style == "hidden unique" else "Show"
    return f"{action} # Daily - {style}\n\t" + "\n\t".join(commands) + "\n\n"


def unique_prices(quotes):
    # Unidentified items on one base share a signal.
    prices = {}
    for _, _, value, item in quotes:
        if item["Rarity"] != "Unique":
            continue
        base = item["BaseType"]
        if UNIQUE_BASES.get(base) != item["Class"]:
            raise ValueError(f"Check unique base and class against PoE2DB: {base!r}, {item['Class']!r}")
        prices[base] = max(prices.get(base, 0), Decimal(str(value)))
    return prices


def usable(quotes, trade, names):
    """Leave out unchecked unique bases and names the game does not know. A unique without a price keeps its alert."""
    good, unchecked, lost = [], set(), set()
    for quote in quotes:
        _, name, _, item = quote
        base, unique = item["BaseType"], item["Rarity"] == "Unique"
        if unique and UNIQUE_BASES.get(base) != item["Class"]:
            unchecked.add(f"{base} ({item['Class']}, {name})")
        elif game.lost([base], trade if unique else names):
            lost.add(base)
        else:
            good.append(quote)
    report("skipped prices, check these bases against PoE2DB", unchecked)
    report("skipped prices, the game does not know these names", lost)
    return good


def gear_floor(quotes):
    """Price in divines below which uniques and white bases are hidden."""
    for _, name, value, _ in quotes:
        if name == "Chaos Orb":
            return GEAR_CHAOS * Decimal(str(value))
    raise ValueError("No price of the Chaos Orb")


def unique_styles(quotes):
    """Signal of every priced base. It is hidden only if all uniques known to drop on it have a price."""
    floor, quoted = gear_floor(quotes), defaultdict(set)
    for _, name, _, item in quotes:
        if item["Rarity"] == "Unique":
            quoted[item["BaseType"]].add(name)
    result = {}
    for base, price in unique_prices(quotes).items():
        if price < floor:
            result[base] = "hidden unique" if UNIQUE_NAMES[base] <= quoted[base] else "quiet unique"
        else:
            result[base] = "premium" if price >= PREMIUM else "alert"
    return result


def base_names(rules, exact=False):
    return {name for _, _, tests, _ in rules for key, args in tests
            if key == "BaseType" and (args[0] == "==" or not exact) for name in args if name not in ("=", "==", "!=")}


def market_prices(quotes):
    """Highest price and weekly peak per filter variant, without uniques and logbooks."""
    values = {}
    for _, _, value, item in quotes:
        # Logbooks have a dedicated class, not a checked-in BaseType.
        if item["Rarity"] == "Unique" or item["Class"] == LOGBOOK:
            continue
        key = (item["BaseType"], item["Rarity"])
        # Without a price history keep the signal of the fixed filter.
        peak = Decimal(str(item.get("Peak", "inf")))
        price = Decimal(str(value))
        if key not in values or price > values[key][0]:
            values[key] = (price, max(peak, values[key][1] if key in values else peak), item)
        else:
            values[key] = (values[key][0], max(peak, values[key][1]), values[key][2])
    return values


def largest_stack(item):
    return STACKS.get(item["BaseType"], 40 if item["Class"] in STACKABLE else 1)


def stack_steps(item, rules):
    """Every stack size where a rule for this item starts or stops matching."""
    sizes = {1}
    for _, _, tests, _ in rules:
        for key, args in tests:
            if key == "StackSize":
                sizes |= {int(args[-1]), int(args[-1]) + 1}
    return {size for size in sizes if 1 <= size <= largest_stack(item)}


def silent(size, price, peak):
    """A drop loses its sound if it stayed cheap for the whole week or is almost worthless now."""
    return peak * size < ALERT or price * size < KEEP


def stack_style(size, price, peak, action, effects, demote):
    """Style this stack needs instead of the fixed one, or None to keep it."""
    red = effects.get("MinimapIcon") == "0 Red Star"
    if price >= PREMIUM:
        return None if red else "premium"
    if SOUND.intersection(effects):
        if demote and silent(size, price, peak):
            return "visible"
        return "alert" if demote and red and peak * size < PREMIUM else None
    if price * size >= ALERT:
        return "alert"
    return "visible" if action == "Hide" and price * size >= VISIBLE else None


def stack_ranges(item, price, peak, fixed):
    """Join neighbouring stack sizes that need the same style."""
    demote = item["Class"] not in ("Tablet", "Waystones")
    rules = narrow(item, fixed, free=("StackSize",))
    largest = largest_stack(item)
    limits = {quantity(target, value) for target in (ALERT, VISIBLE, KEEP, PREMIUM)
              for value in (price, peak) if value.is_finite()}
    result = []
    for size in sorted(stack_steps(item, rules) | {size for size in limits if size <= largest}):
        action, effects, _ = probe(dict(item, StackSize=size), rules)
        style = stack_style(size, price, peak, action, effects, demote)
        if result and result[-1][0] == style:
            continue
        if result:
            result[-1][2] = size - 1
        result.append([style, size, None])
    return [part for part in result if part[0]]


def price_rules(quotes, fixed):
    # Never emit free-form API text. Uniques have a separate game catalogue.
    known = base_names(fixed) | set(STACKS)
    groups = defaultdict(set)
    for base, style in unique_styles(quotes).items():
        tests = ["Rarity Unique"]
        if style != "premium":
            # Let the fixed filter give these exceptional drops a stronger signal.
            tests += ["TwiceCorrupted False", "HasVaalUniqueMod False"]
            if base == "Ring":
                tests.append("Sockets 0")
        if style in ("quiet unique", "hidden unique"):
            # Only the combination of corruption AND enchantment needs an alert.
            for condition in ("Corrupted False", "AnyEnchantment False"):
                groups[style, 1, 0, (*tests, condition)].add(base)
        else:
            groups[style, 1, 0, tuple(tests)].add(base)

    for (base, rarity), (price, peak, item) in market_prices(quotes).items():
        if base not in known:
            continue  # Generic class rules still apply and are tested below.
        if rarity not in RARITIES:
            raise ValueError("Invalid item variant")
        tablet = item["Class"] == "Tablet"
        # Keep the distinct visual marker for our four rare farming tablets.
        if tablet and rarity == "Rare" and base in FARM:
            continue
        tests = [f"Rarity {rarity}"] if tablet else []
        if tablet and base in MUTED and price < ALERT:
            groups["quiet tablet", 1, 0, tuple(tests)].add(base)
            continue
        item = dict(item, Corrupted=False, AreaLevel=83, ItemLevel=83)
        for style, first, last in stack_ranges(item, price, peak, fixed):
            # A second corruption can make a cheap gem valuable.
            gem = ["TwiceCorrupted False"] if item["Class"] == "Support Gems" and style != "premium" else []
            groups[style, first, last or 0, (*tests, *gem)].add(base)

    result = []
    if any(item["Class"] == LOGBOOK and value >= PREMIUM for _, _, value, item in quotes):
        result.append(daily_rule("premium", [f'Class == "{LOGBOOK}"']))
    for style in STYLES:
        for (key, first, last, tests), names in sorted(groups.items()):
            if style != key:
                continue
            sorted_names = sorted(names)
            for offset in range(0, len(names), 24):
                chunk = sorted_names[offset:offset+24]
                commands = list(tests)
                if first > 1:
                    commands.append(f"StackSize >= {first}")
                if last:
                    commands.append(f"StackSize <= {last}")
                commands.append("BaseType == " + " ".join(f'"{name}"' for name in chunk))
                result.append(daily_rule(style, commands))
    return "".join(result)


def verify(text, quotes, whites=None):
    rules = parse(text)
    if len(rules) < 280:
        raise ValueError("Unexpected changes to the base filter")
    verify_uniques(rules, quotes)
    verify_market(rules, quotes)
    verify_landmarks(rules, quotes)
    if whites:
        verify_gear(rules, whites, gear_floor(quotes))


def verify_uniques(rules, quotes):
    signals = unique_styles(quotes)
    cheap = {base for base, style in signals.items() if style == "hidden unique"}
    for line, action, tests, _ in rules:
        # A hide rule without exact names could swallow uniques nobody has priced.
        names = [set(args[1:]) for key, args in tests if key == "BaseType" and args[0] == "=="]
        if action == "Hide" and ("Rarity", ["Unique"]) in tests and not any(group <= cheap for group in names):
            raise ValueError(f"Unexpected hidden uniques at line {line}")
    unique_effects = {style: dict(command.split(" ", 1) for command in body.splitlines())
                      for style, body in STYLES.items()}
    for _, name, _, item in quotes:
        if item["Rarity"] != "Unique":
            continue
        expected = signals[item["BaseType"]]
        near = narrow(item, rules, free=("AreaLevel", "ItemLevel"))
        for area in AREAS:
            action, effects, line = probe(dict(item, AreaLevel=area, ItemLevel=area), near)
            if (action == "Hide") != (expected == "hidden unique"):
                raise ValueError(f"{action} {name!r} at line {line}, area {area}, expected {expected}")
            if effects != unique_effects[expected]:
                raise ValueError(f"Incorrect unique signal for {name!r} at line {line}, expected {expected}")
    for base, item_class in UNIQUE_BASES.items():
        if base in signals:
            continue
        item = dict(BASE, Class=item_class, BaseType=base, Rarity="Unique")
        action, effects, line = probe(item, rules)
        if action != "Show" or not SOUND.intersection(effects) or effects.get("MinimapIcon") != "0 Yellow Diamond":
            raise ValueError(f"Lost alert for unpriced unique {base!r} at line {line}")


def verify_market(rules, quotes):
    """Sound, silence and visibility of every quoted drop, for every stack size that matters."""
    known = base_names(rules) | set(STACKS)
    for (base, _), (price, peak, item) in market_prices(quotes).items():
        near = narrow(item, rules, free=("AreaLevel", "ItemLevel", "StackSize"))
        largest = largest_stack(item)
        sizes = stack_steps(item, near) | {largest}
        for target in (VISIBLE, KEEP, ALERT):
            for value in (price, peak):
                if value.is_finite():
                    sizes |= {quantity(target, value) + shift for shift in (-1, 0)}
        for size in sorted(size for size in sizes if 1 <= size <= largest):
            for area in AREAS:
                action, effects, line = probe(dict(item, StackSize=size, AreaLevel=area, ItemLevel=area), near)
                loud = SOUND.intersection(effects)
                label = f"{size} x {base!r} at line {line}, area {area}"
                if action == "Hide" and price * size >= VISIBLE:
                    raise ValueError(f"Hidden drop {label}")
                if price * size >= ALERT and not loud:
                    raise ValueError(f"Unmarked valuable drop {label}")
                if loud and silent(size, price, peak) and base in known and item["Class"] not in ("Tablet", "Waystones"):
                    raise ValueError(f"Sound for a cheap drop {label}")
                red = effects.get("MinimapIcon") == "0 Red Star"
                if red and max(price, peak * size) < PREMIUM and base in known and item["Class"] != "Tablet":
                    raise ValueError(f"Red star for a cheap drop {label}")


def verify_landmarks(rules, quotes):
    action, effects, _ = probe(dict(BASE, Class=LOGBOOK, BaseType=LOGBOOK), rules)
    premium = any(item["Class"] == LOGBOOK and price >= PREMIUM for _, _, price, item in quotes)
    icon = "0 Red Star" if premium else "1 Orange Star"
    if action != "Show" or not SOUND.intersection(effects) or effects.get("MinimapIcon") != icon:
        raise ValueError("Incorrect Expedition Logbook alert")

    for name in FARM:
        action, effects, _ = probe(dict(BASE, Class="Tablet", BaseType=name, Rarity="Rare"), rules)
        if action != "Show" or effects.get("MinimapIcon") != "0 Cyan Hexagon":
            raise ValueError(f"Lost tablet marker for {name}")
    prices = market_prices(quotes)
    for name in TRADE:
        for rarity in ("Normal", "Magic", "Rare"):
            action, effects, _ = probe(dict(BASE, Class="Tablet", BaseType=name, Rarity=rarity), rules)
            # Without a price the sound stays.
            muted = name in MUTED and (name, rarity) in prices and prices[name, rarity][0] < ALERT
            if action != "Show" or "MinimapIcon" not in effects or bool(SOUND.intersection(effects)) == muted:
                raise ValueError(f"Incorrect alert for {rarity} {name}")
    if probe(dict(BASE, Class="Trial Coins", BaseType="Djinn Barya", ItemLevel=80), rules)[0] != "Show":
        raise ValueError("Hidden level 80 Djinn Barya")
    for rarity in ("Normal", "Magic"):
        junk = dict(BASE, Class="Body Armours", BaseType="Rusted Cuirass", Rarity=rarity)
        if probe(junk, rules)[0] != "Hide":
            raise ValueError(f"Visible junk: {rarity} Rusted Cuirass")
    action, effects, _ = probe(dict(BASE, Class="New class", BaseType="New item"), rules)
    if action != "Show" or not SOUND.intersection(effects):
        raise ValueError("Lost alert for items the filter does not know")
    for tier in (15, 16):
        action, effects, _ = probe(dict(BASE, Class="Waystones", BaseType="Waystone",
                                        WaystoneTier=tier), rules)
        if action != "Show" or bool(SOUND.intersection(effects)) != (tier == 16):
            raise ValueError(f"Incorrect waystone style at tier {tier}")


def verify_gear(rules, whites, least):
    """White and blue equipment: sound only for a price or an exotic base, no extra socket is hidden without a price."""
    exotic = {name for _, _, tests, effects in rules
              if SOUND.intersection(effects) and any(
                  key == "Rarity" and {"Normal", "Magic"} <= set(args) for key, args in tests)
              for key, args in tests if key == "BaseType" for name in args}
    by_class = {}
    for base, (item_class, extra) in bases.GEAR.items():
        for rarity in ("Normal", "Magic"):
            item = dict(BASE, Class=item_class, BaseType=base, Rarity=rarity)
            if (item_class, rarity) not in by_class:
                by_class[item_class, rarity] = narrow(
                    item, rules, free=("BaseType", "ItemLevel", "AreaLevel", "Sockets", "Quality"))
            near = narrow(item, by_class[item_class, rarity], free=("ItemLevel", "AreaLevel", "Sockets", "Quality"))
            for kind, sockets in (("plain", 0), ("socketed", extra)):
                if kind == "socketed" and not extra:
                    continue
                # A blue item follows only the price of a white one with the same extra socket.
                expected = {} if (kind, rarity) == ("plain", "Magic") else bases.signals(
                    kind, base, whites[kind].get(base, {}), least)
                if (kind, rarity) == ("socketed", "Normal"):
                    # An extra socket never makes the same base worse, and a cheap plain copy says nothing about it.
                    plain = bases.signals("plain", base, whites["plain"].get(base, {}), least)
                    expected = {level: max((style, plain[level]), key=bases.RANK.get)
                                if plain[level] != "cheap" else style for level, style in expected.items()}
                for level in (75, *AREAS):
                    action, effects, line = probe(dict(item, ItemLevel=level, AreaLevel=min(level, 82),
                                                       Sockets=sockets), near)
                    loud = bool(SOUND.intersection(effects))
                    label = f"{rarity} {base!r}, level {level}, {sockets} sockets, line {line}"
                    style = expected.get(min(level, 83)) or (expected.get(75) if level < 80 else None)
                    if kind == "socketed" and action == "Hide" and style != "cheap":
                        raise ValueError(f"Hidden extra socket without a price for {label}")
                    if base in exotic or kind == "socketed" and rarity == "Magic":
                        continue
                    if style and loud != (style == "loud"):
                        raise ValueError(f"Incorrect {style} signal for {label}")
                    if style and (action == "Hide") != (style == "cheap"):
                        raise ValueError(f"{action} instead of {style} for {label}")
                    if loud and not style:
                        raise ValueError(f"Sound without a price for {label}")


def generate(source, quotes, now, whites=None, bases_day=None):
    if whites:
        source = bases.replace(source, whites, gear_floor(quotes))
    before, after = split_base(source)
    stamp = now.astimezone(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")
    daily = price_rules(quotes, parse(before + after))
    if not daily:
        raise ValueError("Empty daily price section")
    text = before + f"# poe.ninja {stamp} / {len(quotes)} prices\n\n" + daily + after
    verify(text, quotes, whites)
    payload = text.encode("utf-8")
    hidden = {base for base, style in unique_styles(quotes).items() if style == "hidden unique"}
    info = {
        "schema": 1, "file": FILE, "league": market.LEAGUE, "updated_at": stamp,
        "bytes": len(payload), "sha256": sha256(payload).hexdigest(),
        "checked": len(quotes), "protected": sum(
            value >= VISIBLE and not (item["Rarity"] == "Unique" and item["BaseType"] in hidden)
            for _, _, value, item in quotes),
        "categories": len({category for category, *_ in quotes}),
        "bases_day": whites["day"] if whites else bases_day,
    }
    return payload, info


def reward_names():
    """Rewards of the site picker, one JSON row per line. Rows with a sixth field have no market price."""
    rows = [json.loads(line.strip().removesuffix(",")) for line in REWARDS.read_text(encoding="utf-8").splitlines()
            if line.startswith('  ["')]
    return sorted({row[0] for row in rows if len(row) == 5})


def reward_prices(quotes):
    prices = {name: price for _, name, price, _ in quotes}
    names = reward_names()
    report("no price for Expedition rewards", set(names) - set(prices))
    return {name: float(f"{prices[name]:.4g}") for name in names if name in prices}


def warn(text, error):
    print(f"WARNING: {text}: {type(error).__name__}: {str(error)[:300]}", file=sys.stderr)


def report(text, names):
    if names:
        print(f"WARNING: {text}: " + "; ".join(sorted(names)), file=sys.stderr)


def update(folder, snapshot, now):
    target = folder / FILE
    try:
        trade, names = game.read_snapshot(snapshot)
    except Exception as error:
        warn("names were not checked against the game", error)
        trade = names = None
    quotes = usable(cases(market.read_snapshot(snapshot)), trade, names)
    source = target.read_text(encoding="utf-8")
    manifest = folder / MANIFEST
    previous = json.loads(manifest.read_bytes()) if manifest.exists() else {}
    try:
        whites = bases.read_snapshot(snapshot, now.astimezone(LOCAL).date())
        lost = game.lost([*whites["plain"], *whites["socketed"]], trade)
        report("skipped prices, the game does not know these white bases", lost)
        for kind in ("plain", "socketed"):
            whites[kind] = {base: bands for base, bands in whites[kind].items() if base not in lost}
        payload, info = generate(source, quotes, now, whites)
    except Exception as error:
        # A second source must not hold back the main prices. Yesterday's bases stay.
        # If the main prices are at fault, the next line fails with the same error.
        warn("white bases were not updated", error)
        payload, info = generate(source, quotes, now, bases_day=previous.get("bases_day"))
    report("the game will not load the filter, it does not know these names",
           game.lost(base_names(parse(payload.decode("utf-8")), exact=True), names))
    info["rewards"] = reward_prices(quotes)
    metadata = json.dumps(info, indent=2) + "\n"
    # Finish both writes before replacing either file.
    with tempfile.TemporaryDirectory(dir=folder) as staging:
        stage = Path(staging)
        (stage / FILE).write_bytes(payload)
        (stage / MANIFEST).write_text(metadata, encoding="utf-8")
        (stage / FILE).replace(target)
        (stage / MANIFEST).replace(folder / MANIFEST)
    print(metadata)


def daily_build_ready(folder, now):
    manifest = folder / MANIFEST
    if not manifest.exists():
        return False
    info = json.loads(manifest.read_bytes())
    updated = datetime.fromisoformat(info["updated_at"].replace("Z", "+00:00")).astimezone(LOCAL)
    if updated.date() != now.astimezone(LOCAL).date() or updated.hour < DAILY_HOUR or updated > now:
        return False
    payload = (folder / FILE).read_bytes()
    return (info.get("schema") == 1 and info.get("league") == market.LEAGUE
            and info.get("file") == FILE and info.get("bytes") == len(payload)
            and info.get("sha256") == sha256(payload).hexdigest()
            and f"# poe.ninja {info['updated_at']} / {info.get('checked')} prices\n".encode() in payload)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--snapshot", type=Path, help="Use a previously downloaded local snapshot")
    parser.add_argument("--cache", type=Path, help="Directory for conditional HTTP requests")
    parser.add_argument("--daily", action="store_true", help="Skip if today's verified local build exists")
    args = parser.parse_args()
    if args.daily and daily_build_ready(FOLDER, datetime.now(LOCAL)):
        print("Today's local build is already verified.")
        return
    with tempfile.TemporaryDirectory() as temp:
        snapshot = args.snapshot or args.cache or Path(temp) / "feed"
        if not args.snapshot:
            market.download(snapshot)
            for name, source in (("prices of white bases", bases), ("names of the game", game)):
                try:
                    source.download(snapshot)
                except Exception as error:
                    warn(f"no fresh {name}", error)
        update(FOLDER, snapshot, datetime.now(timezone.utc))


if __name__ == "__main__":
    main()
