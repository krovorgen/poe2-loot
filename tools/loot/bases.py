"""White crafting bases: daily asking prices turned into one marked filter section.

poe.ninja does not price white equipment. poe2way.com publishes recent asking
prices for every base by item level, both plain and with one socket above the
usual maximum. Two page requests a day, no API calls.
"""

from collections import Counter, defaultdict
from datetime import date
from decimal import Decimal
import json
from pathlib import Path
import re
import time

import market

_PAGE = "https://www.poe2way.com/market/bases"
_KINDS = {"plain": "normal", "socketed": "exceptional_normal"}
# Roughly half of the Dec 22 sample, against a truncated page.
_MIN_ROWS = {"plain": 350, "socketed": 250}
_KEPT = 0.7  # Share of the prices at every item level that a new page must still have.
_FRESH_SECONDS = 6 * 60 * 60
_MAX_AGE_DAYS = 3
SNAPSHOT = "WhiteBases.json"

BEGIN = "# BEGIN WHITE BASES\n"
END = "# END WHITE BASES\n"
LOUD = Decimal("0.10")
ENOUGH = 10  # Listings that make a price.
FEW = {"plain": 5, "socketed": 3}  # Fewer than ENOUGH: a hint, usually without sound.
# Page band and the item level where it starts. Drops in T15 and T16 are 79-83.
BANDS = {"75-79": 75, "80": 80, "81": 81, "82": 82, "83+": 83}
_LOW_BAND = "<75"

# Name, filter class, number of sockets that no ordinary drop has. From game data.
CATALOGUE = Path(__file__).with_name("gear-bases.tsv")
GEAR = {name: (item_class, int(sockets or 0)) for name, item_class, sockets in (
    line.split("\t") for line in CATALOGUE.read_text(encoding="utf-8").splitlines())}
STYLES = {
    "loud": """SetFontSize 43
SetTextColor 0 0 0 255
SetBorderColor 0 0 0 255
SetBackgroundColor 235 235 235 255
PlayAlertSound 2 300
PlayEffect White
MinimapIcon 0 White Pentagon""",
    "quiet": """SetFontSize 38
SetTextColor 235 235 235 255
SetBorderColor 235 235 235 186
SetBackgroundColor 14 18 23 228
DisableDropSound True
MinimapIcon 2 White Pentagon""",
    # Exceptional quality has rules of its own.
    "cheap": "Quality <= 20\nDisableDropSound True",
}
RANK = {None: 0, "cheap": 1, "quiet": 2, "loud": 3}
# Owner's exceptions: from this item level a plain base is never hidden, whatever its price.
ALWAYS = {"Ultimate Life Flask": 83, "Ultimate Mana Flask": 83}


def read_page(html, kind, exalted):
    """Return the page date and {base: {band: [recent price, count, 14-day price, count]}} in divines."""
    chunks = re.findall(r'self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)', html)
    data = "".join(map(json.loads, chunks))
    start = re.search(r'"initial":\s*(?=\{)', data)
    if not start:
        raise ValueError(f"{kind} bases: no price table on the page")
    table, _ = json.JSONDecoder().raw_decode(data, start.end())
    try:
        if table["league"] != market.LEAGUE:
            raise ValueError(f"prices for {table['league']!r}")
        day = date.fromisoformat(table["asOfDay"]).isoformat()
        rate = table["exPerDiv"]
        if not market._number(rate) or not 0.8 < rate / exalted < 1.25:
            raise ValueError(f"{rate!r} exalted per divine instead of about {exalted}")
        prices = {}
        for row in table["items"]:
            name = row["nameEn"]
            if row["baseKind"] != _KINDS[kind]:
                raise ValueError(f"unexpected kind of {name!r}")
            if name not in GEAR:
                continue  # Waystones, tablets and trial keys have their own rules.
            usual = GEAR[name][1]
            prices[name] = {}
            for band, stats in row["bands"].items():
                if band == _LOW_BAND:
                    continue
                if band not in BANDS:
                    raise ValueError(f"unknown item level {band!r}")
                recent = [v for v in stats["variants"] if v["listings"] and (
                    not v["sockets"] if kind == "plain" else usual and (v["sockets"] or 0) >= usual)]
                count = sum(v["listings"] for v in recent)
                price = sum(v["p25Ex"] * v["listings"] for v in recent) / count if count else 0
                values = [price / rate, count, (stats["p25Ex"] or 0) / rate, stats["listings"]]
                if not all(market._number(value, zero=True) for value in values):
                    raise ValueError(f"invalid price of {name!r}")
                prices[name][band] = values
    except (KeyError, TypeError, AttributeError) as error:
        raise ValueError(f"{kind} bases: unexpected page data, {error!r}") from error
    if len(prices) < _MIN_ROWS[kind]:
        raise ValueError(f"{kind} bases: only {len(prices)} prices")
    return day, prices


def download(directory):
    """Keep one parsed snapshot. A repeated build within six hours reuses it."""
    path = directory / SNAPSHOT
    if path.is_file() and 0 <= time.time() - path.stat().st_mtime < _FRESH_SECONDS:
        return
    exalted = json.loads((directory / "Currency.json").read_bytes())["core"]["rates"]["exalted"]
    snapshot, days = {}, []
    for kind, value in _KINDS.items():
        html, _ = market._request(f"{_PAGE}?kind={value}", {"User-Agent": market._AGENT, "Accept": "text/html"},
                                  delays=(0.4, 2), timeout=15)
        day, snapshot[kind] = read_page(html.decode("utf-8"), kind, exalted)
        days.append(day)
    snapshot["day"] = min(days)
    try:
        known = read_snapshot(directory, date.fromisoformat(snapshot["day"]))
    except (OSError, ValueError, KeyError, TypeError):
        known = {}
    for kind in _KINDS:
        now, before = _priced(kind, snapshot[kind]), _priced(kind, known.get(kind, {}))
        for band, count in before.items():
            if now[band] < _KEPT * count:
                raise ValueError(f"{kind} bases: {now[band]} prices for level {band} instead of {count}")
    stage = path.with_suffix(".tmp")
    stage.write_text(json.dumps(snapshot), encoding="utf-8")
    stage.replace(path)


def read_snapshot(directory, today):
    snapshot = json.loads((directory / SNAPSHOT).read_text(encoding="utf-8"))
    age = (today - date.fromisoformat(snapshot["day"])).days
    if not -1 <= age <= _MAX_AGE_DAYS:
        raise ValueError(f"White base prices are {age} days old")
    return snapshot


def price(kind, values):
    """Lower quartile of asking prices, or None if there are too few of them."""
    recent, count, wide, total = values
    if count >= ENOUGH:
        return Decimal(str(recent))
    if total < FEW[kind]:
        return None
    # Few fresh listings: use two weeks, unless the price has fallen since.
    return Decimal(str(min(recent, wide) if count >= 3 or count and total < ENOUGH else wide))


def _priced(kind, bases):
    return Counter(band for bands in bases.values() for band, values in bands.items()
                   if price(kind, values) is not None)


def trusted(kind, level, values, value):
    """Whether the listings are worth a sound, not just a label."""
    _, count, _, total = values
    if kind == "socketed":
        # Too rare to be sold in dozens, and too rare to bother with a false sound.
        return total >= 5 or value >= 5 * LOUD
    # Plain bases below 82 drop all the time: a few wishful listings are not enough.
    return count >= ENOUGH if level < 82 else total >= (ENOUGH if level < 83 else 5)


def styles(kind, bands, least):
    """Style by first item level. A better copy never gets a weaker signal than a worse one with a real price.

    A base cheaper than least divines is not worth picking up.
    """
    values = {band: value for band in BANDS if band in bands
              if (value := price(kind, bands[band])) is not None}
    # A level that is on sale in numbers limits the prices of worse copies from above, of better ones from below.
    solid = {band for band in values if bands[band][1] >= ENOUGH}
    ceiling, floor = Decimal("inf"), Decimal(0)
    for band in reversed(BANDS):
        if band in values or ceiling < least:
            values[band] = min(values.get(band, ceiling), ceiling)
        if band in solid:
            ceiling = values[band]
    for band in BANDS:
        if band in values:
            values[band] = max(values[band], floor)
        if band in solid:
            floor = values[band]
    result, current = {}, None
    for band, level in BANDS.items():
        if band in values:
            below = current
            current = "cheap" if values[band] < least else "loud" if values[band] >= LOUD else "quiet"
            if current == "loud" and below != "loud" and not trusted(kind, level, bands[band], values[band]):
                current = "quiet"
        elif current == "cheap":
            current = None
        result[level] = current
    return result


def signals(kind, name, bands, least):
    """Styles of a named base with the owner's exceptions. A sound still needs a price."""
    result = styles(kind, bands, least)
    if kind == "plain" and name in ALWAYS:
        for level, style in result.items():
            if level >= ALWAYS[name]:
                result[level] = max(style, "quiet", key=RANK.get)
    return result


def _ranges(levels):
    """Join neighbouring item levels with the same style."""
    merged = []
    for level, style in levels.items():
        if merged and merged[-1][0] == style:
            continue
        if merged:
            merged[-1][2] = level - 1
        merged.append([style, level, None])
    return [part for part in merged if part[0]]


def section(snapshot, least):
    groups = defaultdict(set)
    for kind in _KINDS:
        # An exception stays visible even on a day when the page has no row for it.
        rows = dict.fromkeys(ALWAYS, {}) | snapshot[kind] if kind == "plain" else snapshot[kind]
        for name, bands in rows.items():
            sockets = GEAR[name][1] if kind == "socketed" else 0
            for style, first, last in _ranges(signals(kind, name, bands, least)):
                # Plain junk falls through to the hide layer below. Only good jewellery has a rule on the way there.
                if style != "cheap" or sockets or not GEAR[name][1]:
                    groups[style, sockets, first, last or 0].add(name)
    order = list(STYLES)
    result = ["# Prices of poe2way.com, their date is in latest.json.\n\n"]
    for (style, sockets, first, last), names in sorted(
            groups.items(), key=lambda group: (order.index(group[0][0]), -group[0][1], *group[0][2:])):
        lines = ["Mirrored False", "Corrupted False", "Rarity Normal"]
        lines += [f"Sockets >= {sockets}"] if sockets else []
        lines += [f"ItemLevel >= {first}"]
        lines += [f"ItemLevel <= {last}"] if last else []
        lines += ["BaseType == " + " ".join(f'"{name}"' for name in sorted(names))]
        lines += STYLES[style].splitlines()
        action = "Hide" if style == "cheap" else "Show"
        title = f"White - {style}" + (", extra socket" if sockets else "")
        result.append(f"{action} # {title}\n\t" + "\n\t".join(lines) + "\n\n")
        if style == "cheap" and sockets:
            # A blue copy is worth no more. Better unidentified tiers have rules of their own.
            blue = "\n\t".join(lines).replace("Rarity Normal", "Rarity Magic\n\tUnidentifiedItemTier <= 2")
            result.append(f"Hide # Blue - cheap, extra socket\n\t{blue}\n\n")
    return "".join(result)


def replace(text, snapshot, least):
    if text.count(BEGIN) != 1 or text.count(END) != 1 or text.index(BEGIN) > text.index(END):
        raise ValueError("Expected one marked section of white bases")
    before, rest = text.split(BEGIN)
    return before + BEGIN + section(snapshot, least) + END + rest.split(END)[1]
