"""Convert a market snapshot to one filter probe per quoted variant."""

import re
from math import isfinite

from probe import BASE


# The exchange groups items by mechanic, not by their loot filter class.
_EXCHANGE_CLASSES = {
    "Abyss": "Stackable Currency",
    "Breach": "Stackable Currency",
    "Currency": "Stackable Currency",
    "Delirium": "Stackable Currency",
    "Essences": "Stackable Currency",
    "Expedition": "Stackable Currency",
    "Forgemarks": "Stackable Currency",
    "Fragments": "Map Fragments",
    "Idols": "Augment",
    "LineageSupportGems": "Support Gems",
    "Ritual": "Omen",
    "Runes": "Augment",
    "SoulCores": "Augment",
    "UncutGems": "Uncut Gems",
    "Verisium": "Stackable Currency",
}

_CLASS_EXCEPTIONS = {
    "Breachstone": "Breachstones",
    "Call of the Shadows": "Pinnacle Keys",
    "Expedition Logbook": "Expedition Logbook",
    "Origin Core": "Pinnacle Keys",
    "Origin Cradle": "Pinnacle Keys",
    "Origin Spark": "Pinnacle Keys",
    "Shattered Triskelion": "Stackable Currency",
    "Simulacrum Splinter": "Stackable Currency",
    "Vaal Siphoner": "Incubators",
}

_GEAR_CLASSES = {
    "Amulet": "Amulets",
    "Belt": "Belts",
    "Body Armour": "Body Armours",
    "Boots": "Boots",
    "Bow": "Bows",
    "Buckler": "Bucklers",
    "Charm": "Charms",
    "Crest Shield": "Crest Shields",
    "Crossbow": "Crossbows",
    "Dagger": "Daggers",
    "Focus": "Foci",
    "Gloves": "Gloves",
    "Helmet": "Helmets",
    "Jewel": "Jewels",
    "One Hand Mace": "One Hand Maces",
    "One Hand Sword": "One Hand Swords",
    "Quarterstaff": "Quarterstaves",
    "Quiver": "Quivers",
    "Relic": "Relics",
    "Ring": "Rings",
    "Sceptre": "Sceptres",
    "Socketless Boots": "Boots",
    "Spear": "Spears",
    "Staff": "Staves",
    "Tablet": "Tablet",
    "Talisman": "Talismans",
    "Targe": "Targes",
    "Tower Shield": "Tower Shields",
    "Two Hand Mace": "Two Hand Maces",
    "Two Hand Sword": "Two Hand Swords",
    "Wand": "Wands",
}


def _equipment(category: str, row: dict) -> dict:
    base = row["baseType"]
    # Examples from the stash feed include [Focus] and [Mace|One Hand Mace].
    if not isinstance(row.get("category"), str):
        raise ValueError("missing equipment category")
    label = row["category"].strip("[]").split("|")[-1]
    if label == "Flask":
        if base.endswith("Life Flask"):
            item_class = "Life Flasks"
        elif base.endswith("Mana Flask") or base == "Anemic Flask":
            item_class = "Mana Flasks"
        else:
            raise ValueError(f"unknown flask base {base!r}")
    else:
        item_class = _GEAR_CLASSES[label]
    rarity = row["variant"] if category == "PrecursorTablets" else "Unique"
    if not isinstance(row.get("corrupted"), bool):
        raise ValueError("expected boolean corrupted flag")
    return dict(BASE, Class=item_class, BaseType=base, Rarity=rarity, Corrupted=row["corrupted"])


def _exchange(category: str, name: str) -> dict:
    base = name
    item_class = _CLASS_EXCEPTIONS.get(name, _EXCHANGE_CLASSES[category])
    if category == "UncutGems":
        # Keep level suffixes on other items, e.g. Thaumaturgic Flux (Level 20).
        match = re.fullmatch(r"(Uncut (?:Skill|Spirit|Support) Gem) \(Level ([1-9][0-9]*)\)", name)
        if not match:
            raise ValueError(f"unrecognized gem level in {name!r}")
        return dict(BASE, Class=item_class, BaseType=match[1], GemLevel=int(match[2]))
    if category == "Abyss" and name.endswith("'s Gaze"):
        item_class = "Augment"
    if category == "Fragments":
        key = name.partition(":")[0]
        if name.endswith((" Crisis Fragment", " Signet")):
            item_class = "Pinnacle Keys"
        elif key.endswith(" Reliquary Key"):
            base = key
            item_class = "Vault Keys"
    return dict(BASE, Class=item_class, BaseType=base)


def cases(snapshot: dict[str, dict]) -> list[tuple[str, str, float, dict]]:
    """Read a validated snapshot without merging prices of shared bases or variants."""
    result = []
    uniques = sorted(category for category in snapshot if category.startswith("Unique"))
    tablets = ["PrecursorTablets"] if "PrecursorTablets" in snapshot else []
    exchange = sorted(set(snapshot).difference(uniques, tablets))
    for category in uniques + tablets + exchange:
        data = snapshot[category]
        if data["core"]["primary"] != "divine":
            raise ValueError(f"{category}: expected divine prices")
        stash = category not in exchange
        names = {} if stash else {item["id"]: item["name"] for item in data["items"]}
        for row in data["lines"]:
            try:
                price = row["primaryValue"]
                if type(price) not in (float, int) or not isfinite(price) or price <= 0:
                    raise ValueError(f"invalid price {price!r}")
                if stash:
                    name = row["name"]
                    item = _equipment(category, row)
                else:
                    name = names[row["id"]]
                    item = _exchange(category, name)
            except (KeyError, ValueError) as error:
                raise ValueError(f"{category} row {row.get('id')!r}: {error}") from error
            result.append((category, name, float(price), item))
    return result
