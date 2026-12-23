"""Small first-match simulator for the directives used in T15-Expedition.filter."""

import operator
import re
import shlex

BASE = dict(ItemLevel=79, AreaLevel=79, DropLevel=1, StackSize=1, WaystoneTier=0, Quality=0,
            UnidentifiedItemTier=1, Width=1, Height=1, Sockets=0, GemLevel=0,
            HasExplicitMod=(), Rarity="Normal")
FLAGS = {
    "AlwaysShow", "Corrupted", "Mirrored", "Identified", "AnyEnchantment",
    "HasVaalUniqueMod", "IsVaalUnique", "TwiceCorrupted",
}
BASE.update(dict.fromkeys(FLAGS, False))
OPS = {"=": operator.eq, "==": operator.eq, "!=": operator.ne, ">=": operator.ge,
       ">": operator.gt, "<=": operator.le, "<": operator.lt}
RARITIES = ("Normal", "Magic", "Rare", "Unique")
SOUND = {"PlayAlertSound", "PlayAlertSoundPositional", "CustomAlertSound", "CustomAlertSoundOptional"}
ACTIONS = SOUND | {
    "PlayEffect", "MinimapIcon", "SetFontSize", "SetTextColor", "SetBorderColor",
    "SetBackgroundColor", "DisableDropSound", "EnableDropSound",
    "DisableDropSoundIfAlertSound", "EnableDropSoundIfAlertSound", "Continue",
}


def parse(text):
    rules = []
    for number, raw in enumerate(text.splitlines(), 1):
        if not raw.strip() or raw.lstrip().startswith("#"):
            continue
        key, *args = shlex.split(raw, comments=True)
        if key in ("Show", "Hide") and not args:
            rules.append((number, key, [], {}))
        elif key in ACTIONS:
            rules[-1][3][key] = " ".join(args) or "True"
        elif key in BASE or key in ("Class", "BaseType"):
            if args and args[0] == "!":
                raise ValueError(f"Unsupported operator at line {number}: {raw}")
            rules[-1][2].append((key, args))
        else:
            raise ValueError(f"Unsupported directive at line {number}: {raw}")
    return rules


def matches(item, key, args):
    value = item[key]
    if key == "HasExplicitMod":
        count = re.fullmatch(r"([=<>!]+)([0-9]+)", args[0])
        op, target = (count[1], int(count[2])) if count else (">=", 1)
        terms = args[1:] if count else args
        hits = sum(any(t.casefold() in s.casefold() for t in terms) for s in value)
        return OPS[op](hits, target)

    op = args[0] if args[0] in OPS else None
    terms = args[1:] if op else args
    if key in FLAGS:
        return OPS[op or "=="](str(value).lower(), terms[0].lower())
    if type(value) is int:
        if op in (None, "=", "==", "!="):
            return (value in map(int, terms)) != (op == "!=")
        return OPS[op](value, int(terms[0]))
    if key == "Rarity" and op in ("<", ">", "<=", ">="):
        return OPS[op](RARITIES.index(value), RARITIES.index(terms[0]))
    if op in ("==", "!=") or key == "Rarity":
        return (value in terms) != (op == "!=")
    return any(term.casefold() in value.casefold() for term in terms)


def narrow(item, rules, free=()):
    """Drop rules that cannot match while only the free fields of the item change."""
    return [rule for rule in rules
            if all(key in free or matches(item, key, args) for key, args in rule[2])]


def probe(item, rules):
    """Combine styling across Continue rules until the first terminal action."""
    effects = {}
    for number, action, tests, style in rules:
        if not all(matches(item, key, args) for key, args in tests):
            continue
        for key, value in style.items():
            if key in SOUND:
                for old in SOUND:
                    effects.pop(old, None)
            if key.startswith("EnableDropSound"):
                effects.pop(key.replace("Enable", "Disable"), None)
            if key.startswith("DisableDropSound"):
                effects.pop(key.replace("Disable", "Enable"), None)
            if key != "Continue":
                effects[key] = value
        if "Continue" not in style:
            return action, effects, number
    raise ValueError(f"Missing terminal rule for {item}")
