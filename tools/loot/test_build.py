import json
import tempfile
import unittest
from contextlib import redirect_stderr, redirect_stdout
from datetime import datetime, timezone
from decimal import Decimal
from hashlib import sha256
from http.client import HTTPException
from io import StringIO
from pathlib import Path
from unittest.mock import patch

import bases
import build
from probe import BASE, SOUND, parse, probe


LEAST = Decimal("0.03")
# Uniques are worth picking up from 0.072 div.
CHAOS = ("Currency", "Chaos Orb", 0.036, dict(BASE, Class="Stackable Currency", BaseType="Chaos Orb"))


class FilterTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.source = (build.FOLDER / build.FILE).read_text(encoding="utf-8")
        start, end = build.split_base(cls.source)
        cls.fixed = parse(start + end)

    def reprice(self, *items):
        quotes = [CHAOS] + [("sample", name, price, obj) for price, obj in items for name in (
            build.UNIQUE_NAMES.get(obj["BaseType"]) if obj["Rarity"] == "Unique" else None) or [obj["BaseType"]]]
        return parse(build.price_rules(quotes, self.fixed)) + self.fixed

    def test_shared_unique_base_can_rise_and_fall(self):
        vest = dict(BASE, Class="Body Armours", BaseType="Leather Vest", Rarity="Unique")
        cheap = self.reprice((0.001, vest))
        expensive = self.reprice((1.2, vest), (0.001, vest))
        action, fx, _ = probe(vest, cheap)
        self.assertEqual(action, "Hide")
        self.assertFalse(SOUND.intersection(fx))
        self.assertEqual(probe(vest, expensive)[1]["MinimapIcon"], "0 Red Star")
        self.assertNotEqual(probe(dict(vest, Rarity="Rare"), expensive)[1].get("MinimapIcon"), "0 Red Star")

    def test_greatbow_reprices_in_both_directions_and_survives_missing_price(self):
        bow = dict(BASE, Class="Bows", BaseType="Greatbow", Rarity="Unique", Width=2, Height=4)
        for price, icon, beam in [
            (0.09424, "1 Orange Star", "Orange"), (1, "0 Red Star", "Red"),
            (0.072, "1 Orange Star", "Orange"), (0.07199, None, None),
            (None, "0 Yellow Diamond", "Yellow"),
        ]:
            with self.subTest(price=price):
                rules = self.fixed if price is None else self.reprice((price, bow))
                action, fx, _ = probe(bow, rules)
                self.assertEqual(action, "Show" if icon else "Hide")
                self.assertEqual(fx.get("MinimapIcon"), icon)
                self.assertEqual(fx.get("PlayEffect"), beam)
                self.assertEqual(bool(SOUND.intersection(fx)), bool(icon))
                rare = dict(bow, Rarity="Rare")
                self.assertEqual(probe(rare, rules), probe(rare, self.fixed))

    def test_cheap_unique_exceptions_keep_their_alerts(self):
        bow = dict(BASE, Class="Bows", BaseType="Greatbow", Rarity="Unique")
        ring = dict(BASE, Class="Rings", BaseType="Ring", Rarity="Unique")
        rules = self.reprice((0.001, bow), (0.003, ring))
        for item in (dict(bow, TwiceCorrupted=True), dict(bow, HasVaalUniqueMod=True),
                     dict(bow, Corrupted=True, AnyEnchantment=True), dict(ring, Sockets=1)):
            self.assertEqual(probe(item, rules)[0], "Show")
            self.assertTrue(SOUND.intersection(probe(item, rules)[1]))
        for item in (dict(bow, Corrupted=True), dict(bow, AnyEnchantment=True), ring):
            self.assertEqual(probe(item, rules)[0], "Hide")

    def test_gear_is_hidden_below_two_chaos_of_the_day(self):
        bow = dict(BASE, Class="Bows", BaseType="Greatbow", Rarity="Unique")
        for chaos, price, style in ((0.036, 0.0719, "hidden unique"), (0.036, 0.072, "alert"), (0.05, 0.0999, "hidden unique"),
                                    (0.02, 0.0399, "hidden unique"), (0.02, 0.04, "alert"), (0.6, 1.1, "hidden unique")):
            quotes = [("Currency", "Chaos Orb", chaos, CHAOS[3])]
            quotes += [("UniqueWeapons", name, price, bow) for name in build.UNIQUE_NAMES["Greatbow"]]
            self.assertEqual(build.unique_styles(quotes), {"Greatbow": style}, (chaos, price))
        with self.assertRaisesRegex(ValueError, "No price of the Chaos Orb"):
            build.unique_styles(quotes[1:])

    def test_cheap_base_stays_visible_while_one_of_its_uniques_has_no_price(self):
        crown = dict(BASE, Class="Helmets", BaseType="Spiritbone Crown", Rarity="Unique")
        self.assertEqual(build.UNIQUE_NAMES["Spiritbone Crown"], {"Keeper of the Arc", "The Deepest Tower"})
        quotes = [CHAOS, ("UniqueArmours", "Keeper of the Arc", 0.006, crown)]
        for extra, action in (([], "Show"), ([("UniqueArmours", "The Deepest Tower", 0.006, crown)], "Hide")):
            rules = parse(build.price_rules(quotes + extra, self.fixed)) + self.fixed
            self.assertEqual(probe(crown, rules)[0], action)
            self.assertFalse(self.loud(crown, rules))

    def test_verify_rejects_hidden_uniques_without_a_cheap_price(self):
        start, end = build.split_base(self.source)
        bow = dict(BASE, Class="Bows", BaseType="Greatbow", Rarity="Unique")
        for price in (0.001, 2):
            quotes = [CHAOS] + [("UniqueWeapons", name, price, bow) for name in build.UNIQUE_NAMES["Greatbow"]]
            rules = build.price_rules(quotes, self.fixed)
            build.verify_uniques(parse(start + rules + end), quotes)
            for names in ('"Greatbow" "Silk Robe"', '"Silk Robe"'):
                wide = f'Hide\n\tRarity Unique\n\tBaseType == {names}\n\n'
                with self.assertRaisesRegex(ValueError, "Unexpected hidden uniques"):
                    build.verify_uniques(parse(start + wide + rules + end), quotes)
            for wide in ("Hide\n\tRarity Unique\n\n", 'Hide\n\tRarity Unique\n\tBaseType "Greatbow"\n\n'):
                with self.assertRaisesRegex(ValueError, "Unexpected hidden uniques"):
                    build.verify_uniques(parse(start + wide + rules + end), quotes)
        shown = build.price_rules([CHAOS] + [("UniqueWeapons", name, 2, bow) for name in build.UNIQUE_NAMES["Greatbow"]], self.fixed)
        cheap = [CHAOS] + [("UniqueWeapons", name, 0.001, bow) for name in build.UNIQUE_NAMES["Greatbow"]]
        with self.assertRaisesRegex(ValueError, "expected hidden unique"):
            build.verify_uniques(parse(start + shown + end), cheap)

    def test_unique_tablets_do_not_reprice_farming_tablets(self):
        tablet = dict(BASE, Class="Tablet", BaseType="Abyss Tablet", Rarity="Unique")
        rules = self.reprice((3, tablet))
        self.assertEqual(probe(tablet, rules)[1]["MinimapIcon"], "0 Red Star")
        self.assertEqual(probe(dict(tablet, Rarity="Rare"), rules)[1]["MinimapIcon"], "0 Cyan Hexagon")

    def test_unique_catalogue_rejects_untrusted_or_misclassified_bases(self):
        for base in ('unknown"\nHide\n', "Divine Orb", "Heavy Belt"):
            with self.assertRaisesRegex(ValueError, "Check unique base"):
                self.reprice((10, dict(BASE, BaseType=base, Class="Bows", Rarity="Unique")))

    def test_sound_alone_does_not_pass_unique_verification(self):
        bow = dict(BASE, Class="Bows", BaseType="Greatbow", Rarity="Unique")
        start, end = build.split_base(self.source)
        quote = [CHAOS, ("UniqueWeapons", "Windripper", 0.09424, bow)]
        wrong = build.price_rules(quote, self.fixed).replace("PlayEffect Orange", "PlayEffect Pink")
        for rules in ("", wrong):
            with self.assertRaisesRegex(ValueError, "Incorrect unique signal"):
                build.verify(start + rules + end, quote)

    def test_stack_boundaries_and_price_changes(self):
        orb = dict(BASE, Class="Stackable Currency", BaseType="Lesser Jeweller's Orb")  # NeverSink hides it.
        rules = self.reprice((0.005, orb))
        self.assertEqual(probe(orb, rules)[0], "Hide")
        self.assertEqual(probe(dict(orb, StackSize=2), rules)[0], "Show")
        self.assertTrue(SOUND.intersection(probe(dict(orb, StackSize=20), rules)[1]))
        self.assertEqual(probe(orb, self.reprice((0.02, orb)))[0], "Show")

    def test_preserve_big_stack_alert(self):
        item = dict(BASE, Class="Stackable Currency", BaseType="Verisium")
        rules = self.reprice((0.001, item))
        self.assertEqual(probe(dict(item, StackSize=10), rules)[0], "Show")
        self.assertTrue(SOUND.intersection(probe(dict(item, StackSize=150), rules)[1]))

    def loud(self, item, rules, **changes):
        return bool(SOUND.intersection(probe(dict(item, **changes), rules)[1]))

    def test_cheap_drop_is_silenced_only_after_a_cheap_week(self):
        gem = dict(BASE, Class="Support Gems", BaseType="Arjun's Medal")
        self.assertTrue(self.loud(gem, self.fixed))
        for price, peak, expected in ((0.04, 0.04, False), (0.04, 0.0999, False), (0.04, 0.1, True), (0.04, None, True),
                                      (0.03, 5, True), (0.0299, 5, False), (0.0299, None, False)):
            with self.subTest(price=price, peak=peak):
                rules = self.reprice((price, gem if peak is None else dict(gem, Peak=peak)))
                self.assertEqual(self.loud(gem, rules), expected)
                self.assertEqual(probe(gem, rules)[0], "Show")
        rules = self.reprice((0.004, dict(gem, Peak=0.004)))
        self.assertTrue(self.loud(gem, rules, Corrupted=True, TwiceCorrupted=True))

    def test_red_star_needs_one_div_this_week(self):
        orb = dict(BASE, Class="Stackable Currency", BaseType="Perfect Jeweller's Orb")
        for peak, icon in ((0.99, "1 Orange Star"), (1, "0 Red Star")):
            self.assertEqual(probe(orb, self.reprice((0.4, dict(orb, Peak=peak))))[1]["MinimapIcon"], icon)

    def test_stack_rings_only_when_the_whole_stack_is_worth_it(self):
        orb = dict(BASE, Class="Stackable Currency", BaseType="Exalted Orb")
        self.assertEqual(build.STACKS["Exalted Orb"], 20)
        cheap = self.reprice((0.0033, dict(orb, Peak=0.0034)))
        self.assertFalse(any(self.loud(orb, cheap, StackSize=size) for size in range(1, 21)))
        rich = self.reprice((0.01, dict(orb, Peak=0.01)))
        self.assertEqual([size for size in range(1, 21) if self.loud(orb, rich, StackSize=size)], list(range(10, 21)))

    def test_silence_leaves_small_piles_hidden(self):
        pile = dict(BASE, Class="Stackable Currency", BaseType="Verisium")
        rules = self.reprice((0.00008, dict(pile, Peak=0.00008)))
        self.assertEqual(probe(dict(pile, StackSize=10), rules)[0], "Hide")
        self.assertEqual(probe(dict(pile, StackSize=150), rules)[0], "Show")
        self.assertFalse(self.loud(pile, rules, StackSize=1000))

    def test_verify_rejects_sound_for_a_cheap_drop(self):
        gem = dict(BASE, Class="Support Gems", BaseType="Arjun's Medal", Peak=0.004)
        with self.assertRaisesRegex(ValueError, "Sound for a cheap drop"):
            build.verify_market(self.fixed, [("sample", "Arjun's Medal", 0.004, gem)])

    def white(self, **kinds):
        """Real filter with invented prices of white bases."""
        prices = {"day": "2026-12-22", "plain": {}, "socketed": {}} | kinds
        return parse(bases.replace(self.source, prices, LEAST)), prices

    def test_white_equipment_rings_by_price_only(self):
        rules, prices = self.white(
            plain={"Ruby Ring": {"75-79": [0.003, 90, 0.003, 200], "82": [0.2, 90, 0.2, 200]},
                   "Distorted Amulet": {"80": [0.035, 90, 0.035, 200]}},
            socketed={"Desert Buckler": {"75-79": [0.003, 30, 0.003, 90]}, "Vile Robe": {"75-79": [2, 30, 2, 90]}})
        build.verify_gear(rules, prices, LEAST)
        ring = dict(BASE, Class="Rings", BaseType="Ruby Ring")
        amulet = dict(BASE, Class="Amulets", BaseType="Distorted Amulet")
        buckler = dict(BASE, Class="Bucklers", BaseType="Desert Buckler", Sockets=2)
        robe = dict(BASE, Class="Body Armours", BaseType="Vile Robe")
        self.assertEqual([probe(dict(ring, ItemLevel=level), rules)[0] for level in (79, 81, 82)], ["Hide", "Hide", "Show"])
        self.assertTrue(self.loud(ring, rules, ItemLevel=82))
        self.assertEqual([probe(dict(amulet, ItemLevel=level), rules)[0] for level in (79, 80)], ["Hide", "Show"])
        self.assertFalse(self.loud(amulet, rules, ItemLevel=80))
        self.assertFalse(self.loud(amulet, rules, Rarity="Magic"))
        self.assertTrue(self.loud(amulet, rules, Rarity="Rare"))
        self.assertEqual(probe(buckler, rules)[0], "Hide")
        self.assertEqual([self.loud(robe, rules, Sockets=sockets) for sockets in (0, 2, 3)], [False, False, True])
        # Blue copies follow the price of the white one, rare ones and better unidentified tiers do not.
        blue = dict(buckler, Rarity="Magic")
        self.assertEqual([probe(dict(blue, UnidentifiedItemTier=tier), rules)[0] for tier in (1, 2, 3)], ["Hide", "Hide", "Show"])
        for item in (dict(blue, Quality=21), dict(buckler, Rarity="Rare"), dict(robe, Rarity="Magic", Sockets=3)):
            self.assertTrue(self.loud(item, rules), item)

    def test_unpriced_extra_socket_and_quality_are_quiet(self):
        rules, _ = self.white()
        junk = dict(BASE, Class="Body Armours", BaseType="Rusted Cuirass")
        for item in (dict(junk, Sockets=3), dict(junk, BaseType="Vile Robe", Quality=21),
                     dict(BASE, Class="One Hand Maces", BaseType="Morning Star", Sockets=2)):
            action, effects, _ = probe(item, rules)
            self.assertEqual((action, bool(SOUND.intersection(effects))), ("Show", False), item)
        self.assertEqual(probe(dict(junk, Quality=25), rules)[0], "Hide")

    def test_high_quality_rings_on_top_bases_from_level_82_whatever_they_cost(self):
        rules, _ = self.white(plain={"Akoyan Spear": {"82": [0.04, 90, 0.04, 200]}},
                              socketed={"Akoyan Spear": {"75-79": [0.003, 90, 0.003, 200]}})
        spear = dict(BASE, Class="Spears", BaseType="Akoyan Spear", Quality=28)
        for sockets in (0, 2):
            self.assertEqual([self.loud(spear, rules, ItemLevel=level, Sockets=sockets) for level in (79, 81, 82, 83)],
                             [False, False, True, True])
            self.assertEqual(probe(dict(spear, ItemLevel=79, Sockets=sockets), rules)[0], "Show")

    def test_enriched_amulets_ring_without_naming_them(self):
        # The names came with patch 1.0.1. One name the game does not know turns off the whole filter.
        self.assertNotIn('"Enriched', self.source)
        for base in ("Enriched Bloodstone Amulet", "Enriched Crimson Amulet"):
            for rarity in ("Normal", "Magic", "Rare"):
                action, style, _ = probe(
                    BASE | {"Class": "Amulets", "BaseType": base, "DropLevel": 65, "Rarity": rarity}, self.fixed)
                self.assertEqual((action, style["MinimapIcon"]), ("Show", "0 Blue Diamond"))
                self.assertIn("PlayAlertSound", style)
        for base, level in (("Bloodstone Amulet", 18), ("Crimson Amulet", 1)):
            _, _, line = probe(BASE | {"Class": "Amulets", "BaseType": base, "DropLevel": level, "Rarity": "Rare"},
                               self.fixed)
            self.assertNotEqual(line, probe(BASE | {"Class": "Amulets", "BaseType": f"Enriched {base}",
                                                    "DropLevel": 65, "Rarity": "Rare"}, self.fixed)[2])

    def test_quality_of_white_charms_is_quiet(self):
        rules, _ = self.white()
        charm = dict(BASE, Class="Charms", BaseType="Silver Charm", ItemLevel=82)
        self.assertEqual([self.loud(charm, rules, Quality=quality) for quality in (18, 20, 21)], [False] * 3)
        self.assertEqual(probe(dict(charm, Quality=21), rules)[0], "Show")
        self.assertTrue(self.loud(charm, rules, Quality=18, Rarity="Magic"))

    def test_uncut_gem_follows_its_price(self):
        gem = dict(BASE, Class="Uncut Skill Gems", BaseType="Uncut Skill Gem (Level 19)", GemLevel=19)
        self.assertTrue(self.loud(gem, self.fixed))
        rules = self.reprice((0.042, dict(gem, Peak=0.06)))
        self.assertEqual((probe(gem, rules)[0], self.loud(gem, rules)), ("Show", False))
        self.assertTrue(self.loud(dict(gem, BaseType="Uncut Skill Gem (Level 20)", GemLevel=20), rules))

    def test_bases_with_more_sockets_by_design_are_ordinary(self):
        rules, _ = self.white()
        for item_class, base in (("One Hand Swords", "Kalguuran Shortsword"), ("One Hand Swords", "Runic Shortsword"),
                                 ("One Hand Maces", "Kalguuran Forgehammer")):
            for rarity in ("Normal", "Magic"):
                item = dict(BASE, Class=item_class, BaseType=base, Rarity=rarity, Sockets=2)
                self.assertEqual(probe(item, rules)[0], "Hide", (base, rarity))

    def test_verify_rejects_broken_white_rules(self):
        plain = {"Ruby Ring": {"75-79": [0.003, 90, 0.003, 200]}, "Gold Ring": {"82": [1, 90, 1, 200]}}
        _, prices = self.white(plain=plain)
        text = bases.replace(self.source, prices, LEAST)
        noisy = "Show\n\tRarity Normal\n\tBaseType == \"Ruby Ring\"\n\tPlayAlertSound 1 300\n\n"
        with self.assertRaisesRegex(ValueError, "Ruby Ring"):
            build.verify_gear(parse(text.replace(bases.END, noisy + bases.END)), prices, LEAST)
        for mute, error in (("Hide\n\tRarity Normal\n\tSockets 0\n\n", "Gold Ring"),
                            ("Hide\n\tRarity Normal\n\tBaseType \"Morning Star\"\n\n", "Hidden extra socket"),
                            ("Hide\n\tRarity Magic\n\tBaseType \"Morning Star\"\n\n", "Hidden extra socket")):
            with self.assertRaisesRegex(ValueError, error):
                build.verify_gear(parse(text.replace(bases.BEGIN, mute + bases.BEGIN)), prices, LEAST)

    def test_verify_rejects_lost_hide_layer_and_unknown_items(self):
        text = "".join(build.split_base(self.source))
        for old, new, error in (
                ("Hide # $type->hidelayer $tier->normalmagicendgame\n", "Show\n", "Visible junk"),
                ("# END DAILY PRICES\n", "# END DAILY PRICES\n\nHide\n\tClass == \"New class\"\n", "does not know")):
            self.assertEqual(text.count(old), 1)
            with self.subTest(error=error), self.assertRaisesRegex(ValueError, error):
                build.verify_landmarks(parse(text.replace(old, new)), [])

    def rebuild(self, folder, *quotes, lost=()):
        """Whole update on Dec 22 with invented prices. The game knows every name except the lost ones."""
        ours = {*build.base_names(self.fixed), *build.UNIQUE_BASES, *bases.GEAR}
        names = {name.casefold() for name in ours - set(lost)}
        (folder / build.FILE).write_text(self.source, encoding="utf-8")
        with (patch("build.market.read_snapshot"), patch("build.cases", return_value=[CHAOS, *quotes]),
              patch("build.game.read_snapshot", return_value=(names, names)), patch("build.reward_names", return_value=[]),
              redirect_stderr(StringIO()) as warning, redirect_stdout(StringIO())):
            build.update(folder, folder, datetime(2026, 12, 22, 7, tzinfo=timezone.utc))
        return (folder / build.FILE).read_text(encoding="utf-8"), warning.getvalue()

    def test_missing_white_prices_do_not_hold_back_the_build(self):
        ring = dict(BASE, Class="Rings", BaseType="Amethyst Ring", Rarity="Unique")
        white = {"day": "2026-12-22", "plain": {"Gold Ring": {"82": [1, 90, 1, 200]}}, "socketed": {}}
        for content, updated in ((None, False), ("{", False), (json.dumps(white | {"day": "2026-12-01"}), False),
                                 (json.dumps(white), True)):
            with self.subTest(content=content), tempfile.TemporaryDirectory() as temp:
                folder = Path(temp)
                (folder / build.MANIFEST).write_text('{"bases_day": "2026-12-20"}')
                if content:
                    (folder / bases.SNAPSHOT).write_text(content)
                text, warning = self.rebuild(folder, ("U", "Original Sin", 2.0, ring))
                section = [each.split(bases.BEGIN)[1].split(bases.END)[0] for each in (text, self.source)]
                self.assertEqual(section[0] != section[1], updated)
                self.assertEqual("WARNING" in warning, not updated)
                self.assertEqual(json.loads((folder / build.MANIFEST).read_text())["bases_day"],
                                 "2026-12-22" if updated else "2026-12-20")

    def test_unchecked_unique_base_does_not_stop_the_build(self):
        ring = dict(BASE, Class="Rings", BaseType="Amethyst Ring", Rarity="Unique")
        with tempfile.TemporaryDirectory() as temp:
            text, warning = self.rebuild(Path(temp), ("U", "Original Sin", 2.0, ring), ("U", "New", 2.0, dict(ring, BaseType="Blorbo Ring")),
                                         ("U", "Odd", 2.0, dict(ring, BaseType="Heavy Belt")))
        self.assertIn("Blorbo Ring (Rings, New); Heavy Belt (Rings, Odd)", warning)
        self.assertNotIn("Blorbo", text)

    def test_name_lost_in_a_patch_does_not_reach_the_prices(self):
        quotes = [("sample", "Name", 0.4, item) for item in (
            dict(BASE, Class="Bows", BaseType="Greatbow", Rarity="Unique"),
            dict(BASE, Class="Rings", BaseType="Amethyst Ring", Rarity="Unique"),
            dict(BASE, Class="Stackable Currency", BaseType="Perfect Jeweller's Orb", Peak=0.4))]
        price = {"82": [1, 90, 1, 200]}
        white = {"day": "2026-12-22", "plain": {"Gold Ring": price, "Ruby Ring": price}, "socketed": {"Vile Robe": price}}
        names = ("Greatbow", "Perfect Jeweller's Orb", "Gold Ring", "Vile Robe")
        with tempfile.TemporaryDirectory() as temp:
            (Path(temp) / bases.SNAPSHOT).write_text(json.dumps(white))
            text, warning = self.rebuild(Path(temp), *quotes, lost=names)
        blocks = [text.split(start)[1].split(end)[0] for start, end in ((build.BEGIN, build.END), (bases.BEGIN, bases.END))]
        for name in names:
            self.assertNotIn(name, "".join(blocks))
            self.assertIn(name, warning)
        self.assertIn("Amethyst Ring", blocks[0])
        self.assertIn("Ruby Ring", blocks[1])
        self.assertNotIn("were not updated", warning)
        # The build does not touch the fixed rules, so an old name there is only reported.
        self.assertIn("will not load the filter, it does not know these names: Gold Ring; ", warning)

    def test_reward_prices_follow_the_list_of_the_site(self):
        names = build.reward_names()
        self.assertGreater(len(names), 40)
        for name in ("Mirror of Kalandra", "Divine Orb", "Uhtred's Saga"):
            self.assertIn(name, names)
        self.assertNotIn("Uhtred's Boon", names)
        warning = StringIO()
        with patch("build.reward_names", return_value=["Chaos Orb", "Perfect Flux"]), redirect_stderr(warning):
            prices = build.reward_prices([("Currency", "Chaos Orb", 0.0353612, {}), ("Currency", "Other", 1.0, {})])
        self.assertEqual(prices, {"Chaos Orb": 0.03536})
        self.assertIn("Perfect Flux", warning.getvalue())

    def test_any_failure_of_a_second_source_leaves_the_main_prices(self):
        for error in (ValueError("page"), OSError("net"), HTTPException("header"), RecursionError("x" * 9999)):
            with self.subTest(error=error), tempfile.TemporaryDirectory() as temp:
                with (patch("sys.argv", ["build.py", "--cache", temp]), patch("build.market.download"),
                      patch("build.bases.download", side_effect=error), patch("build.game.download", side_effect=error),
                      patch("build.update") as update, redirect_stderr(StringIO()) as warning):
                    build.main()
                update.assert_called_once()
                self.assertEqual(warning.getvalue().count("WARNING"), 2)
                self.assertLess(len(warning.getvalue()), 1000)

    def test_simulator_rejects_an_operator_it_does_not_know(self):
        with self.assertRaisesRegex(ValueError, "Unsupported operator"):
            parse('Show\n\tBaseType ! "Gold Ring"\n')

    def test_logbook_follows_price_by_class_and_keeps_audible_fallback(self):
        book = dict(BASE, Class="Expedition Logbook", BaseType="Expedition Logbook")
        drop = dict(book, BaseType="Different base", Rarity="Rare")
        for price in (0.1924, 1, 2, 0.9999, 0.001, None):
            with self.subTest(price=price):
                rules = self.fixed if price is None else self.reprice((price, book))
                action, fx, _ = probe(drop, rules)
                self.assertEqual(action, "Show")
                self.assertTrue(SOUND.intersection(fx))
                icon = "0 Red Star" if price is not None and price >= 1 else "1 Orange Star"
                self.assertEqual(fx["MinimapIcon"], icon)

    def test_verify_rejects_missing_logbook_promotion(self):
        book = dict(BASE, Class="Expedition Logbook", BaseType="Expedition Logbook")
        start, end = build.split_base(self.source)
        with self.assertRaisesRegex(ValueError, "Incorrect Expedition Logbook alert"):
            build.verify(start + end, [CHAOS, ("Expedition", "Expedition Logbook", 1, book)])

    def test_trade_tablets_alert_and_follow_price(self):
        for name in build.TRADE:
            for rarity in ("Normal", "Magic", "Rare"):
                with self.subTest(name=name, rarity=rarity):
                    tablet = dict(BASE, Class="Tablet", BaseType=name, Rarity=rarity)
                    fx = probe(tablet, self.fixed)[1]
                    self.assertTrue(SOUND.intersection(fx))
                    self.assertEqual(fx["MinimapIcon"], "2 Blue Hexagon")
                    self.assertEqual(probe(tablet, self.reprice((2.5, tablet)))[1]["MinimapIcon"], "0 Red Star")

    def test_cheap_temple_and_overseer_tablets_are_silent(self):
        for name in build.TRADE:
            tablet = dict(BASE, Class="Tablet", BaseType=name, Rarity="Magic")
            for price, loud in ((0.0999, name not in build.MUTED), (0.1, True)):
                with self.subTest(name=name, price=price):
                    rules = self.reprice((price, tablet))
                    action, fx, _ = probe(tablet, rules)
                    self.assertEqual((action, bool(SOUND.intersection(fx)), fx["MinimapIcon"]), ("Show", loud, "2 Blue Hexagon"))
                    # Another rarity without a price keeps its sound.
                    self.assertTrue(self.loud(tablet, rules, Rarity="Normal"))
                    quote = [("sample", name, price, tablet)]
                    build.verify_landmarks(rules, quote)
                    if not loud:
                        with self.assertRaisesRegex(ValueError, f"Incorrect alert for Magic {name}"):
                            build.verify_landmarks(self.fixed, quote)

    def test_only_level_80_barya_is_visible(self):
        barya = dict(BASE, Class="Trial Coins", BaseType="Djinn Barya")
        for level, expected in ((60, "Hide"), (79, "Hide"), (80, "Show"), (83, "Show")):
            with self.subTest(level=level):
                self.assertEqual(probe(dict(barya, ItemLevel=level), self.fixed)[0], expected)

    def test_verify_rejects_lost_sekhema_and_tablet_rules(self):
        quote = [CHAOS, ("UniqueAccessories", "Original Sin", 2.0,
                         dict(BASE, Class="Rings", BaseType="Amethyst Ring", Rarity="Unique"))]
        now = datetime(2026, 12, 18, 3, tzinfo=timezone.utc)
        for old, new, error in (
                ("Show # T15 - Djinn Barya", "Hide # T15 - Djinn Barya", "Hidden level 80 Djinn Barya"),
                ("Show # T15 - Additional trade tablet bases", "Hide # T15 - Additional trade tablet bases",
                 "Incorrect alert for")):
            with self.subTest(error=error):
                self.assertEqual(self.source.count(old), 1)
                with self.assertRaisesRegex(ValueError, error):
                    build.generate(self.source.replace(old, new), quote, now)

    def test_gem_levels_and_no_untrusted_filter_syntax(self):
        gem = dict(BASE, BaseType="Uncut Spirit Gem (Level 14)", Class="Uncut Spirit Gems", GemLevel=14)
        rules = self.reprice((0.65, gem))
        self.assertTrue(self.loud(gem, rules))
        self.assertFalse(self.loud(dict(gem, BaseType="Uncut Spirit Gem (Level 13)", GemLevel=13), rules))
        bad = dict(gem, BaseType='unknown"\nHide\n')
        self.assertEqual(self.reprice((10, bad)), self.fixed)

    def test_regeneration_is_idempotent(self):
        one = dict(BASE, Class="Rings", BaseType="Amethyst Ring", Rarity="Unique")
        quote = [CHAOS, ("UniqueAccessories", "Original Sin", 2.0, one)]
        now = datetime(2026, 12, 18, 3, tzinfo=timezone.utc)
        first, info = build.generate(self.source, quote, now)
        second, next_info = build.generate(first.decode(), quote, now)
        self.assertEqual((first, info), (second, next_info))
        self.assertEqual(info["bytes"], len(first))

    def test_manifest_does_not_count_hidden_uniques(self):
        bow = dict(BASE, Class="Bows", BaseType="Greatbow", Rarity="Unique")
        for price, count in ((0.05, 1), (0.08, 1 + len(build.UNIQUE_NAMES["Greatbow"]))):
            quotes = [CHAOS] + [("UniqueWeapons", name, price, bow) for name in build.UNIQUE_NAMES["Greatbow"]]
            self.assertEqual(build.generate(self.source, quotes, datetime.now(timezone.utc))[1]["protected"], count)

    def test_daily_retry_requires_verified_build_since_11_almaty(self):
        now = datetime(2026, 12, 19, 11, 25, tzinfo=build.LOCAL)
        with tempfile.TemporaryDirectory() as temp:
            folder = Path(temp)
            self.assertFalse(build.daily_build_ready(folder, now))
            for stamp, expected in [
                ("2026-12-18T08:00:00Z", False),
                ("2026-12-19T03:00:00Z", False),
                ("2026-12-19T05:59:59Z", False),
                ("2026-12-19T06:00:00Z", True),
                ("2026-12-19T06:14:00Z", True),
                ("2026-12-19T06:35:00Z", False),
            ]:
                payload = f"# poe.ninja {stamp} / 1200 prices\n".encode()
                (folder / build.FILE).write_bytes(payload)
                info = {"schema": 1, "league": build.market.LEAGUE, "file": build.FILE,
                        "updated_at": stamp, "bytes": len(payload), "checked": 1200,
                        "sha256": sha256(payload).hexdigest()}
                (folder / build.MANIFEST).write_text(json.dumps(info))
                self.assertEqual(build.daily_build_ready(folder, now), expected, stamp)
            now = datetime(2026, 12, 19, 12, tzinfo=build.LOCAL)
            self.assertTrue(build.daily_build_ready(folder, now))
            for key, value in [("bytes", 1), ("league", "Standard"), ("checked", 1), ("sha256", "")]:
                (folder / build.MANIFEST).write_text(json.dumps({**info, key: value}))
                self.assertFalse(build.daily_build_ready(folder, now), key)
            (folder / build.MANIFEST).write_text(json.dumps(info))
            (folder / build.FILE).write_bytes(b"damaged")
            self.assertFalse(build.daily_build_ready(folder, now))

    def test_failure_before_writing_preserves_pair(self):
        with tempfile.TemporaryDirectory() as temp:
            folder = Path(temp)
            (folder / build.FILE).write_bytes(b"working")
            (folder / build.MANIFEST).write_text(json.dumps({"state": "previous"}))
            with patch("build.market.read_snapshot", return_value={}):
                with self.assertRaises(ValueError), redirect_stderr(StringIO()):
                    build.update(folder, folder, datetime.now(timezone.utc))
            self.assertEqual((folder / build.FILE).read_bytes(), b"working")
            self.assertEqual(json.loads((folder / build.MANIFEST).read_bytes()), {"state": "previous"})
