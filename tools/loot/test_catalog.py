"""Small synthetic snapshots for the item classifier."""

import unittest

from catalog import cases
from probe import BASE


def exchange(*names):
    items = [{"id": str(i), "name": name} for i, name in enumerate(names)]
    return {
        "core": {"primary": "divine"},
        "items": list(reversed(items)),
        "lines": [{"id": item["id"], "primaryValue": i} for i, item in enumerate(items, 1)],
    }


def stash(*rows):
    return {
        "core": {"primary": "divine"},
        "lines": [
            dict({"id": i, "primaryValue": i, "corrupted": False}, **row)
            for i, row in enumerate(rows, 1)
        ],
    }


class CatalogTests(unittest.TestCase):
    def test_exchange_names_are_joined_by_id(self):
        key = "Zarokh's Reliquary Key: Against the Darkness"
        rows = cases({"Fragments": exchange("Origin Cradle", key, "Head of the King")})
        self.assertEqual(rows, [
            ("Fragments", "Origin Cradle", 1.0, dict(BASE, Class="Pinnacle Keys", BaseType="Origin Cradle")),
            ("Fragments", key, 2.0, dict(BASE, Class="Vault Keys", BaseType="Zarokh's Reliquary Key")),
            ("Fragments", "Head of the King", 3.0, dict(BASE, Class="Map Fragments", BaseType="Head of the King")),
        ])

    def test_class_depends_on_item_and_mechanic(self):
        sample = {
            "Abyss": exchange("Ancient Rib", "Amanamu's Gaze"),
            "Breach": exchange("Breachstone", "Breach Splinter"),
            "Currency": exchange("Vaal Siphoner"),
            "Expedition": exchange("Expedition Logbook"),
            "Fragments": exchange("Call of the Shadows", "Sevira's First Signet", "Simulacrum Splinter"),
            "Idols": exchange("Cat Idol"),
            "LineageSupportGems": exchange("Vorana's Siege"),
            "Ritual": exchange("Uhtred's Saga"),
            "Runes": exchange("Ancient Rune of Splinters"),
        }
        self.assertEqual({n: i["Class"] for _, n, _, i in cases(sample)}, {
            "Ancient Rib": "Stackable Currency",
            "Amanamu's Gaze": "Augment",
            "Breachstone": "Breachstones",
            "Breach Splinter": "Stackable Currency",
            "Vaal Siphoner": "Incubators",
            "Expedition Logbook": "Expedition Logbook",
            "Call of the Shadows": "Pinnacle Keys",
            "Sevira's First Signet": "Pinnacle Keys",
            "Simulacrum Splinter": "Stackable Currency",
            "Cat Idol": "Augment",
            "Vorana's Siege": "Support Gems",
            "Uhtred's Saga": "Omen",
            "Ancient Rune of Splinters": "Augment",
        })

    def test_gem_levels_are_separate_only_for_uncut_gems(self):
        sample = {
            "UncutGems": exchange("Uncut Spirit Gem (Level 9)", "Uncut Spirit Gem (Level 20)"),
            "Expedition": exchange("Thaumaturgic Flux (Level 20)"),
        }
        actual = {n: (i["BaseType"], i["GemLevel"]) for _, n, _, i in cases(sample)}
        self.assertEqual(actual, {
            "Uncut Spirit Gem (Level 9)": ("Uncut Spirit Gem", 9),
            "Uncut Spirit Gem (Level 20)": ("Uncut Spirit Gem", 20),
            "Thaumaturgic Flux (Level 20)": ("Thaumaturgic Flux (Level 20)", 0),
        })

    def test_shared_bases_and_corruption_do_not_merge(self):
        ring = {"baseType": "Amethyst Ring", "category": "Ring"}
        sample = stash(
            dict(ring, name="Original Sin"),
            dict(ring, name="Blackflame"),
            dict(ring, name="Blackflame", corrupted=True),
        )
        rows = cases({"UniqueAccessories": sample})
        self.assertEqual([(n, p, i["Corrupted"]) for _, n, p, i in rows], [
            ("Original Sin", 1, False), ("Blackflame", 2, False), ("Blackflame", 3, True),
        ])
        for _, _, _, item in rows:
            self.assertEqual(item["BaseType"], "Amethyst Ring")
            self.assertEqual(item["Rarity"], "Unique")
            self.assertEqual(item["Class"], "Rings")

    def test_tablet_rarities_and_stash_categories(self):
        tablet = dict(category="Tablet", baseType="Breach Tablet", name="Breach Tablet")
        sample = {
            "PrecursorTablets": stash(*(dict(tablet, variant=r) for r in ("Normal", "Magic", "Rare"))),
            "UniqueTablets": stash(dict(tablet, name="Example")),
            "UniqueFlasks": stash(dict(category="[Flask]", baseType="Anemic Flask", name="Example")),
            "UniqueWeapons": stash(dict(category="[Mace|One Hand Mace]", baseType="Club", name="Example")),
        }
        rows = cases(sample)
        by_category = {cat: item["Class"] for cat, _, _, item in rows}
        self.assertEqual(by_category["UniqueWeapons"], "One Hand Maces")
        self.assertEqual(by_category["UniqueFlasks"], "Mana Flasks")
        self.assertCountEqual(
            [item["Rarity"] for _, _, _, item in rows if item["Class"] == "Tablet"],
            ["Normal", "Magic", "Rare", "Unique"],
        )

    def test_invalid_data_raises_instead_of_losing_a_quote(self):
        for price in (None, "1", True, 0, -1, float("nan"), float("inf")):
            sample = exchange("Orb of Chance", "Divine Orb")
            sample["lines"][1]["primaryValue"] = price
            with self.subTest(price=price), self.assertRaisesRegex(ValueError, "Currency row '1'"):
                cases({"Currency": sample})
        with self.assertRaisesRegex(ValueError, "UncutGems"):
            cases({"UncutGems": exchange("Uncut Skill Gem")})
        with self.assertRaisesRegex(ValueError, "UniqueArmours"):
            cases({"UniqueArmours": stash(dict(category="Unknown", baseType="Cap", name="Example"))})


if __name__ == "__main__":
    unittest.main()
