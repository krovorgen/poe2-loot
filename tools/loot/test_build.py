import json
import tempfile
import unittest
from datetime import datetime, timezone
from hashlib import sha256
from pathlib import Path
from unittest.mock import patch

import build
from probe import BASE, SOUND, parse, probe


class FilterTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.source = (build.FOLDER / build.FILE).read_text(encoding="utf-8")
        start, end = build.split_base(cls.source)
        cls.fixed = parse(start + end)

    def reprice(self, *items):
        quotes = [("sample", obj["BaseType"], price, obj) for price, obj in items]
        return parse(build.price_rules(quotes, self.fixed)) + self.fixed

    def test_shared_unique_base_can_rise_and_fall(self):
        vest = dict(BASE, Class="Body Armours", BaseType="Leather Vest", Rarity="Unique")
        cheap = self.reprice((0.001, vest))
        expensive = self.reprice((1.2, vest), (0.001, vest))
        action, fx, _ = probe(vest, cheap)
        self.assertEqual(action, "Show")
        self.assertFalse(SOUND.intersection(fx))
        self.assertEqual(probe(vest, expensive)[1]["MinimapIcon"], "0 Red Star")
        self.assertNotEqual(probe(dict(vest, Rarity="Rare"), expensive)[1].get("MinimapIcon"), "0 Red Star")

    def test_greatbow_reprices_in_both_directions_and_survives_missing_price(self):
        bow = dict(BASE, Class="Bows", BaseType="Greatbow", Rarity="Unique", Width=2, Height=4)
        for price, icon, beam in [
            (0.09424, "1 Orange Star", "Orange"), (1, "0 Red Star", "Red"),
            (0.05, "1 Orange Star", "Orange"), (0.04999, None, None),
            (None, "0 Yellow Diamond", "Yellow"),
        ]:
            with self.subTest(price=price):
                rules = self.fixed if price is None else self.reprice((price, bow))
                action, fx, _ = probe(bow, rules)
                self.assertEqual(action, "Show")
                self.assertEqual(fx.get("MinimapIcon"), icon)
                self.assertEqual(fx.get("PlayEffect"), beam)
                self.assertEqual(bool(SOUND.intersection(fx)), bool(icon))
                rare = dict(bow, Rarity="Rare")
                self.assertEqual(probe(rare, rules), probe(rare, self.fixed))

    def test_runeforged_prices_do_not_raise_ordinary_bases(self):
        ordinary = dict(BASE, Class="Body Armours", BaseType="Silk Robe", Rarity="Unique")
        upgraded = dict(ordinary, BaseType="Runemastered Silk Robe")
        rules = self.reprice((1000, upgraded), (0.01, ordinary))
        self.assertEqual(probe(upgraded, rules)[1]["MinimapIcon"], "0 Red Star")
        self.assertFalse(SOUND.intersection(probe(ordinary, rules)[1]))

    def test_cheap_unique_exceptions_keep_their_alerts(self):
        bow = dict(BASE, Class="Bows", BaseType="Greatbow", Rarity="Unique")
        ring = dict(BASE, Class="Rings", BaseType="Ring", Rarity="Unique")
        rules = self.reprice((0.001, bow), (0.003, ring))
        for item in (dict(bow, TwiceCorrupted=True), dict(bow, HasVaalUniqueMod=True),
                     dict(bow, Corrupted=True, AnyEnchantment=True), dict(ring, Sockets=1)):
            self.assertTrue(SOUND.intersection(probe(item, rules)[1]))
        for item in (dict(bow, Corrupted=True), dict(bow, AnyEnchantment=True), ring):
            self.assertFalse(SOUND.intersection(probe(item, rules)[1]))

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
        quote = [("UniqueWeapons", "Windripper", 0.09424, bow)]
        wrong = build.price_rules(quote, self.fixed).replace("PlayEffect Orange", "PlayEffect Pink")
        for rules in ("", wrong):
            with self.assertRaisesRegex(ValueError, "Incorrect unique signal"):
                build.verify(start + rules + end, quote)

    def test_stack_boundaries_and_price_changes(self):
        flask = dict(BASE, Class="Stackable Currency", BaseType="Glassblower's Bauble")
        rules = self.reprice((0.005, flask))
        self.assertEqual(probe(flask, rules)[0], "Hide")
        self.assertEqual(probe(dict(flask, StackSize=2), rules)[0], "Show")
        self.assertTrue(SOUND.intersection(probe(dict(flask, StackSize=20), rules)[1]))
        self.assertEqual(probe(flask, self.reprice((0.02, flask)))[0], "Show")

    def test_preserve_big_stack_alert(self):
        item = dict(BASE, Class="Stackable Currency", BaseType="Verisium")
        rules = self.reprice((0.001, item))
        self.assertEqual(probe(dict(item, StackSize=10), rules)[0], "Show")
        self.assertTrue(SOUND.intersection(probe(dict(item, StackSize=150), rules)[1]))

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
            build.verify(start + end, [("Expedition", "Expedition Logbook", 1, book)])

    def test_trade_tablets_alert_and_follow_price(self):
        for name in build.TRADE:
            for rarity in ("Normal", "Magic", "Rare"):
                with self.subTest(name=name, rarity=rarity):
                    tablet = dict(BASE, Class="Tablet", BaseType=name, Rarity=rarity)
                    fx = probe(tablet, self.fixed)[1]
                    self.assertTrue(SOUND.intersection(fx))
                    self.assertEqual(fx["MinimapIcon"], "2 Blue Hexagon")
                    self.assertEqual(probe(tablet, self.reprice((2.5, tablet)))[1]["MinimapIcon"], "0 Red Star")

    def test_only_level_80_barya_is_visible(self):
        barya = dict(BASE, Class="Trial Coins", BaseType="Djinn Barya")
        for level, expected in ((60, "Hide"), (79, "Hide"), (80, "Show"), (83, "Show")):
            with self.subTest(level=level):
                self.assertEqual(probe(dict(barya, ItemLevel=level), self.fixed)[0], expected)

    def test_verify_rejects_lost_sekhema_and_tablet_rules(self):
        quote = [("UniqueAccessories", "Original Sin", 2.0,
                  dict(BASE, Class="Rings", BaseType="Amethyst Ring", Rarity="Unique"))]
        now = datetime(2026, 12, 18, 3, tzinfo=timezone.utc)
        for old, new, error in (
                ("Show # T15 - Djinn Barya", "Hide # T15 - Djinn Barya", "Hidden level 80 Djinn Barya"),
                ("Show # T15 - Additional trade tablet bases", "Hide # T15 - Additional trade tablet bases",
                 "Lost alert for")):
            with self.subTest(error=error):
                self.assertEqual(self.source.count(old), 1)
                with self.assertRaisesRegex(ValueError, error):
                    build.generate(self.source.replace(old, new), quote, now)

    def test_gem_levels_and_no_untrusted_filter_syntax(self):
        gem = dict(BASE, BaseType="Uncut Spirit Gem", Class="Uncut Gems", GemLevel=14)
        rules = self.reprice((0.65, gem))
        self.assertTrue(SOUND.intersection(probe(gem, rules)[1]))
        self.assertFalse(SOUND.intersection(probe(dict(gem, GemLevel=13), rules)[1]))
        bad = dict(gem, BaseType='unknown"\nHide\n')
        self.assertEqual(self.reprice((10, bad)), self.fixed)

    def test_regeneration_is_idempotent(self):
        one = dict(BASE, Class="Rings", BaseType="Amethyst Ring", Rarity="Unique")
        quote = [("UniqueAccessories", "Original Sin", 2.0, one)]
        now = datetime(2026, 12, 18, 3, tzinfo=timezone.utc)
        first, info = build.generate(self.source, quote, now)
        second, next_info = build.generate(first.decode(), quote, now)
        self.assertEqual((first, info), (second, next_info))
        self.assertEqual(info["bytes"], len(first))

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
                with self.assertRaises(ValueError):
                    build.update(folder, folder, datetime.now(timezone.utc))
            self.assertEqual((folder / build.FILE).read_bytes(), b"working")
            self.assertEqual(json.loads((folder / build.MANIFEST).read_bytes()), {"state": "previous"})
