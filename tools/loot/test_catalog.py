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

    def test_uncut_gems_use_the_names_of_the_game(self):
        sample = {
            "UncutGems": exchange("Uncut Spirit Gem (Level 9)", "Uncut Spirit Gem (Level 20)"),
            "Expedition": exchange("Thaumaturgic Flux (Level 20)"),
        }
        self.assertEqual({(i["BaseType"], i["Class"], i["GemLevel"]) for *_, i in cases(sample)}, {
            ("Uncut Spirit Gem (Level 9)", "Uncut Spirit Gems", 9),
            ("Uncut Spirit Gem (Level 20)", "Uncut Spirit Gems", 20),
            ("Thaumaturgic Flux (Level 20)", "Stackable Currency", 0),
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

    def test_uniques_made_at_the_anvil_have_no_price(self):
        serape = dict(category="Body Armour", name="Zerphi's Serape")
        rows = cases({"UniqueArmours": stash(*(dict(serape, baseType=base) for base in (
            "Runeforged Reckoner Jacket", "Runemastered Reckoner Jacket", "Reckoner Jacket")))})
        self.assertEqual([item["BaseType"] for *_, item in rows], ["Reckoner Jacket"])

    def test_tablet_rarities_and_stash_categories(self):
        tablet = dict(category="Tablet", baseType="Breach Tablet", name="Breach Tablet", listingCount=100)
        sample = {
            "PrecursorTablets": stash(*(dict(tablet, variant=r) for r in ("Normal", "Magic", "Rare"))),
            "UniqueTablets": stash(dict(tablet, name="Example")),
            "UniqueFlasks": stash(dict(category="[Flask]", baseType="Anemic Flask", name="Example")),
            "UniqueWeapons": stash(dict(category="[Mace|One Hand Mace]", baseType="Club", name="Example")),
            "UniqueArmours": stash(dict(category="[Trap]", baseType="Basket Trap", name="Example")),
        }
        rows = cases(sample)
        by_category = {cat: item["Class"] for cat, _, _, item in rows}
        self.assertEqual(by_category["UniqueWeapons"], "One Hand Maces")
        self.assertEqual(by_category["UniqueFlasks"], "Mana Flasks")
        self.assertEqual(by_category["UniqueArmours"], "Traps")
        self.assertCountEqual(
            [item["Rarity"] for _, _, _, item in rows if item["Class"] == "Tablet"],
            ["Normal", "Magic", "Rare", "Unique"],
        )

    def test_new_kind_of_unique_keeps_its_label(self):
        rows = cases({"UniqueWeapons": stash(dict(category="[Flail]", baseType="Spiked Flail", name="Example"),
                                             dict(category="[Flask]", baseType="Odd Flask", name="Example"))})
        self.assertEqual([item["Class"] for *_, item in rows], ["Flail", "Flask"])

    def test_tablet_price_needs_listings(self):
        tablet = dict(category="Tablet", baseType="Overseer Tablet", name="Overseer Tablet")
        rows = cases({"PrecursorTablets": stash(dict(tablet, variant="Normal", listingCount=5),
                                                dict(tablet, variant="Rare", listingCount=50))})
        self.assertEqual([item["Rarity"] for *_, item in rows], ["Rare"])

    def test_weekly_peak_comes_from_the_price_history(self):
        lines = ([0, 100, None, -50, -50], [0, 10, 20, 30], [0, 10], [0, 1, 2, -100], None,
                 ["0", 1, 2, 3], 5, [0, float("nan"), 1, 2])
        sample = exchange(*map(str, lines))
        for row, line in zip(sample["lines"], lines):
            row |= {"primaryValue": 1, "maxVolumeCurrency": "divine", "sparkline": line and {"data": line}}
        self.assertEqual([item.get("Peak") for *_, item in cases({"Runes": sample})], [4, 1] + [None] * 6)

    def test_weekly_peak_uses_the_exchange_rate_of_that_day(self):
        currency = exchange("Divine Orb", "Exalted Orb", "Chaos Orb", "Loop A", "Loop B")
        for row, name, quoted, line in zip(
                currency["lines"], ("divine", "exalted", "chaos", "a", "b"), ("exalted", "divine", "divine", "b", "a"),
                ([0, 0, 100, 100], [0, 0, -50, -50], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0])):
            row |= {"id": name, "primaryValue": 1, "maxVolumeCurrency": quoted, "sparkline": {"data": line}}
        for item, row in zip(currency["items"][::-1], currency["lines"]):
            item["id"] = row["id"]
        runes = exchange("A", "B", "C", "D")
        for row, quoted in zip(runes["lines"], ("exalted", "chaos", "a", "unknown")):
            row |= {"primaryValue": 1, "maxVolumeCurrency": quoted, "sparkline": {"data": [0, 0, 0, 0]}}
        peaks = {name: item.get("Peak") for _, name, _, item in cases({"Currency": currency, "Runes": runes})}
        # The exalted price of A stood still while the exalted orb lost half of its value.
        self.assertEqual([peaks[name] for name in "ABCD"], [2, 1, None, None])
        self.assertEqual((peaks["Divine Orb"], peaks["Exalted Orb"]), (1, 2))

    def test_invalid_data_raises_instead_of_losing_a_quote(self):
        for price in (None, "1", True, 0, -1, float("nan"), float("inf")):
            sample = exchange("Orb of Chance", "Divine Orb")
            sample["lines"][1]["primaryValue"] = price
            with self.subTest(price=price), self.assertRaisesRegex(ValueError, "Currency row '1'"):
                cases({"Currency": sample})
        with self.assertRaisesRegex(ValueError, "UncutGems"):
            cases({"UncutGems": exchange("Uncut Skill Gem")})
        with self.assertRaisesRegex(ValueError, "UniqueArmours"):
            cases({"UniqueArmours": stash(dict(baseType="Cap", name="Example"))})


if __name__ == "__main__":
    unittest.main()
