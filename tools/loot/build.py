"""Reprice the marked section, test real filter order, then publish both files together."""

import argparse
from collections import defaultdict
from datetime import datetime, timezone
from decimal import Decimal, ROUND_CEILING
from hashlib import sha256
import json
from pathlib import Path
import tempfile
from zoneinfo import ZoneInfo

from catalog import cases
import market
from probe import BASE, RARITIES, SOUND, parse, probe

FOLDER = Path(__file__).resolve().parents[2] / "filters"
FILE = "T15-Expedition.filter"
MANIFEST = "latest.json"
BEGIN = "# BEGIN DAILY PRICES\n"
END = "# END DAILY PRICES\n"
LOCAL = ZoneInfo("Asia/Almaty")
DAILY_HOUR = 11
VISIBLE = Decimal("0.01")
ALERT = Decimal("0.10")
UNIQUE_ALERT = Decimal("0.05")
PREMIUM = Decimal("1")
LOGBOOK = "Expedition Logbook"
STACKABLE = {"Stackable Currency", "Omen"}
FARM = {"Abyss Tablet", "Breach Tablet", "Irradiated Tablet", "Expedition Tablet"}
TRADE = {"Delirium Tablet", "Overseer Tablet", "Ritual Tablet", "Temple Tablet"}
# Verified against PoE2DB Unique_item and Runeforging, independent of NeverSink tiers.
CATALOGUE = Path(__file__).with_name("unique-bases.tsv")
UNIQUE_BASES = dict(line.split("\t") for line in CATALOGUE.read_text(encoding="utf-8").splitlines())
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
    "quiet unique": """SetFontSize 37
SetTextColor 233 150 81 255
SetBorderColor 233 150 81 186
SetBackgroundColor 14 18 23 228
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
    return f"Show # Daily - {style}\n\t" + "\n\t".join(commands) + "\n\n"


def unique_prices(quotes):
    # Unidentified items share a signal. Runeforged and Runemastered bases have
    # their own in-game names and must not raise the price of the ordinary drop.
    prices = {}
    for _, _, value, item in quotes:
        if item["Rarity"] != "Unique":
            continue
        base = item["BaseType"]
        if UNIQUE_BASES.get(base) != item["Class"]:
            raise ValueError(f"Check unique base and class against PoE2DB: {base!r}, {item['Class']!r}")
        prices[base] = max(prices.get(base, 0), Decimal(str(value)))
    return prices


def unique_style(price):
    if price >= PREMIUM:
        return "premium"
    return "alert" if price >= UNIQUE_ALERT else "quiet unique"


def price_rules(quotes, fixed):
    # Never emit free-form API text. Uniques have a separate game catalogue.
    known = {name for _, _, tests, _ in fixed for key, args in tests
             if key == "BaseType" for name in args if name not in ("=", "==", "!=")}
    groups = defaultdict(set)
    for base, price in unique_prices(quotes).items():
        style = unique_style(price)
        tests = ["Rarity Unique"]
        if style != "premium":
            # Let the fixed filter give these exceptional drops a stronger signal.
            tests += ["TwiceCorrupted False", "HasVaalUniqueMod False"]
            if base == "Ring":
                tests.append("Sockets 0")
        if style == "quiet unique":
            # Only the combination of corruption AND enchantment needs an alert.
            for condition in ("Corrupted False", "AnyEnchantment False"):
                groups[style, 1, (*tests, condition)].add(base)
        else:
            groups[style, 1, tuple(tests)].add(base)

    values = {}
    premium_logbook = False
    for _, _, value, item in quotes:
        if item["Rarity"] == "Unique":
            continue
        # Logbooks have a dedicated class, not a checked-in BaseType.
        if item["Class"] == LOGBOOK:
            premium_logbook |= value >= PREMIUM
            continue
        rarity, base, level = item["Rarity"], item["BaseType"], item["GemLevel"]
        if base not in known:
            continue  # Generic class rules still apply and are tested below.
        if rarity not in RARITIES or type(level) is not int or not 0 <= level <= 40:
            raise ValueError("Invalid item variant")
        key = (base, rarity, level)
        if key not in values or value > values[key][0]:
            values[key] = (value, dict(item, Corrupted=False, AreaLevel=83, ItemLevel=83))

    for (base, rarity, level), (value, item) in values.items():
        price = Decimal(str(value))
        tablet = item["Class"] == "Tablet"
        tests = []
        if tablet:
            tests.append(f"Rarity {rarity}")
        if level:
            tests.append(f"GemLevel {level}")
        # Keep the distinct visual marker for our four rare farming tablets.
        if tablet and rarity == "Rare" and base in FARM:
            continue
        action, effects, _ = probe(item, fixed)
        if price >= PREMIUM and effects.get("MinimapIcon") != "0 Red Star":
            groups["premium", 1, tuple(tests)].add(base)
            continue
        loud = bool(SOUND.intersection(effects))
        stack = item["Class"] in STACKABLE
        if not loud:
            minimum = quantity(ALERT, price)
            if minimum == 1 or (stack and minimum <= 40):
                groups["alert", minimum, tuple(tests)].add(base)
            if minimum == 1:
                continue
        if action == "Hide":
            minimum = quantity(VISIBLE, price)
            if minimum == 1 or (stack and minimum <= 1000):
                # Respect any higher-priority rule for larger stacks in the fixed filter.
                if probe(dict(item, StackSize=minimum), fixed)[0] == "Hide":
                    ceiling = {"Breach Splinter": 3, "Verisium": 29}.get(base)
                    if ceiling:
                        tests.append(f"StackSize <= {ceiling}")
                    groups["visible", minimum, tuple(tests)].add(base)

    result = []
    if premium_logbook:
        result.append(daily_rule("premium", [f'Class == "{LOGBOOK}"']))
    for style in STYLES:
        for (key, size, tests), names in sorted(groups.items()):
            if style != key:
                continue
            sorted_names = sorted(names)
            for offset in range(0, len(names), 24):
                chunk = sorted_names[offset:offset+24]
                commands = list(tests)
                if size > 1:
                    commands.append(f"StackSize >= {size}")
                commands.append("BaseType == " + " ".join(f'"{name}"' for name in chunk))
                result.append(daily_rule(style, commands))
    return "".join(result)


def verify(text, quotes):
    rules = parse(text)
    if len(rules) < 280 or any(action == "Hide" and ("Rarity", ["Unique"]) in tests
                                for _, action, tests, _ in rules):
        raise ValueError("Unexpected changes to the base filter")
    prices = unique_prices(quotes)
    unique_effects = {style: dict(command.split(" ", 1) for command in body.splitlines())
                      for style, body in STYLES.items()}
    for _, name, value, item in quotes:
        price = Decimal(str(value))
        for area in (79, 80, 81, 82, 83, 84):
            action, effects, line = probe(dict(item, AreaLevel=area, ItemLevel=area), rules)
            if action == "Hide" and (item["Rarity"] == "Unique" or price >= VISIBLE):
                raise ValueError(f"Hidden drop {name!r} at line {line}, area {area}")
            if item["Rarity"] == "Unique":
                expected = unique_style(prices[item["BaseType"]])
                if effects != unique_effects[expected]:
                    raise ValueError(f"Incorrect unique signal for {name!r} at line {line}, expected {expected}")
            if price >= ALERT and not SOUND.intersection(effects):
                raise ValueError(f"Unmarked valuable drop {name!r} at line {line}")
        if item["Class"] in STACKABLE:
            minimum = quantity(VISIBLE, price)
            for size in {minimum, 10, 20, 40}:
                if minimum <= size <= 1000 and probe(dict(item, StackSize=size), rules)[0] != "Show":
                    raise ValueError(f"Hidden stack {size} x {name!r}")

    for base, item_class in UNIQUE_BASES.items():
        if base in prices:
            continue
        item = dict(BASE, Class=item_class, BaseType=base, Rarity="Unique")
        action, effects, line = probe(item, rules)
        if action != "Show" or not SOUND.intersection(effects) or effects.get("MinimapIcon") != "0 Yellow Diamond":
            raise ValueError(f"Lost alert for unpriced unique {base!r} at line {line}")

    action, effects, _ = probe(dict(BASE, Class=LOGBOOK, BaseType=LOGBOOK), rules)
    premium = any(item["Class"] == LOGBOOK and price >= PREMIUM for _, _, price, item in quotes)
    icon = "0 Red Star" if premium else "1 Orange Star"
    if action != "Show" or not SOUND.intersection(effects) or effects.get("MinimapIcon") != icon:
        raise ValueError("Incorrect Expedition Logbook alert")

    for name in FARM:
        action, effects, _ = probe(dict(BASE, Class="Tablet", BaseType=name, Rarity="Rare"), rules)
        if action != "Show" or effects.get("MinimapIcon") != "0 Cyan Hexagon":
            raise ValueError(f"Lost tablet marker for {name}")
    for name in TRADE:
        for rarity in ("Normal", "Magic", "Rare"):
            action, effects, _ = probe(dict(BASE, Class="Tablet", BaseType=name, Rarity=rarity), rules)
            if action != "Show" or not SOUND.intersection(effects):
                raise ValueError(f"Lost alert for {rarity} {name}")
    if probe(dict(BASE, Class="Trial Coins", BaseType="Djinn Barya", ItemLevel=80), rules)[0] != "Show":
        raise ValueError("Hidden level 80 Djinn Barya")
    for tier in (15, 16):
        action, effects, _ = probe(dict(BASE, Class="Waystones", BaseType="Waystone",
                                        WaystoneTier=tier), rules)
        if action != "Show" or bool(SOUND.intersection(effects)) != (tier == 16):
            raise ValueError(f"Incorrect waystone style at tier {tier}")


def generate(source, quotes, now):
    before, after = split_base(source)
    stamp = now.astimezone(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")
    daily = price_rules(quotes, parse(before + after))
    if not daily:
        raise ValueError("Empty daily price section")
    text = before + f"# poe.ninja {stamp} / {len(quotes)} prices\n\n" + daily + after
    verify(text, quotes)
    payload = text.encode("utf-8")
    info = {
        "schema": 1, "file": FILE, "league": market.LEAGUE, "updated_at": stamp,
        "bytes": len(payload), "sha256": sha256(payload).hexdigest(),
        "checked": len(quotes), "protected": sum(value >= VISIBLE for _, _, value, _ in quotes),
        "categories": len({category for category, *_ in quotes}),
    }
    return payload, info


def update(folder, snapshot, now):
    target = folder / FILE
    quotes = cases(market.read_snapshot(snapshot))
    payload, info = generate(target.read_text(encoding="utf-8"), quotes, now)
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
        update(FOLDER, snapshot, datetime.now(timezone.utc))


if __name__ == "__main__":
    main()
