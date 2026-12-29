import json
import os
import tempfile
import unittest
from decimal import Decimal
from pathlib import Path
from unittest.mock import patch

import bases
from probe import BASE, SOUND, parse, probe


LEAST = Decimal("0.03")  # Nine exalted at the rate of these pages.


def stats(price, recent=20, wide=None, total=50, sockets=0):
    variants = [{"sockets": sockets, "listings": recent, "p25Ex": price}] if recent else []
    return {"variants": variants, "p25Ex": price if wide is None else wide, "listings": total}


def page(kind, rows, **changes):
    table = {"league": bases.market.LEAGUE, "asOfDay": "2026-12-22", "exPerDiv": 300,
             "items": [{"nameEn": name, "baseKind": bases._KINDS[kind], "bands": bands}
                       for name, bands in rows.items()]} | changes
    body = '9:["$","$L22",null,' + json.dumps({"initial": table}) + "]\n"
    middle = len(body) // 2  # The site streams its data in chunks cut at any character.
    return "<html>" + "".join(f"<script>self.__next_f.push([1,{json.dumps(part)}])</script>"
                              for part in (body[:middle], body[middle:]))


class WhiteBaseTest(unittest.TestCase):
    def setUp(self):
        minimum = patch.dict(bases._MIN_ROWS, plain=1, socketed=1)
        minimum.start()
        self.addCleanup(minimum.stop)

    def rules(self, plain=None, socketed=None, least=LEAST):
        snapshot = {"day": "2026-12-22"}
        for kind, rows in (("plain", plain or {}), ("socketed", socketed or {})):
            snapshot[kind] = bases.read_page(page(kind, rows), kind, 300)[1] if rows else {}
        # The last rule stands in for the hide layer.
        return parse(bases.section(snapshot, least) + "Hide\n\tRarity Normal Magic\nShow\n")

    def signal(self, rules, base, level, sockets=0, **changes):
        item = dict(BASE, Class=bases.GEAR[base][0], BaseType=base, ItemLevel=level, Sockets=sockets)
        action, effects, _ = probe(dict(item, **changes), rules)
        return "hidden" if action == "Hide" else "loud" if SOUND.intersection(effects) else "quiet"

    def test_signal_follows_price_and_item_level(self):
        rules = self.rules({"Gold Ring": {"75-79": stats(5), "80": stats(17), "81": stats(30), "82": stats(340)}})
        self.assertEqual([self.signal(rules, "Gold Ring", level) for level in (74, 75, 79, 80, 81, 82, 83, 84)],
                         ["hidden", "hidden", "hidden", "quiet", "loud", "loud", "loud", "loud"])

    def test_lowest_price_moves_with_the_rate_of_chaos(self):
        prices = {"Gold Ring": {"80": stats(21), "81": stats(45), "82": stats(340)}}
        for least, expected in (("0.069", ["quiet", "loud", "loud"]), ("0.071", ["hidden", "loud", "loud"]),
                                ("0.2", ["hidden", "hidden", "loud"])):
            rules = self.rules(prices, least=Decimal(least))
            self.assertEqual([self.signal(rules, "Gold Ring", level) for level in (80, 81, 82)], expected, least)

    def test_cheap_jewellery_is_hidden_before_any_other_rule(self):
        section = bases.section({"plain": {"Amethyst Ring": {"82": [0.02, 90, 0.02, 200]}}, "socketed": {}}, LEAST)
        self.assertEqual(self.signal(parse(section + "Show\n"), "Amethyst Ring", 82), "hidden")
        section = bases.section({"plain": {"Dark Blade": {"82": [0.02, 90, 0.02, 200]}}, "socketed": {}}, LEAST)
        # The hide layer takes the plain copy. Its extra socket has no price and must stay.
        self.assertEqual(self.signal(parse(section + "Show\n"), "Dark Blade", 82, 2), "quiet")

    def test_better_copy_on_sale_limits_the_price_of_a_worse_one(self):
        rules = self.rules({"Vile Robe": {"80": stats(60), "81": stats(1), "82": stats(60)}})
        self.assertEqual([self.signal(rules, "Vile Robe", level) for level in (80, 81, 82)], ["hidden", "hidden", "loud"])
        rare = self.rules({"Vile Robe": {"80": stats(60), "81": stats(1, recent=9)}})
        self.assertEqual(self.signal(rare, "Vile Robe", 80), "loud")

    def test_owner_exceptions_are_visible_at_any_price(self):
        levels = (82, 83, 84)
        for name in ("Ultimate Life Flask", "Ultimate Mana Flask"):
            for rows, expected in (({"82": stats(1), "83+": stats(1)}, ["hidden", "quiet", "quiet"]),
                                   ({"82": stats(1), "83+": stats(60)}, ["hidden", "loud", "loud"]),
                                   ({"82": stats(1)}, ["hidden", "quiet", "quiet"])):
                rules = self.rules({name: rows})
                self.assertEqual([self.signal(rules, name, level) for level in levels], expected, (name, rows))
            # No row on the page at all, and a blue copy that the exception does not cover.
            self.assertEqual([self.signal(self.rules(), name, level) for level in levels], ["hidden", "quiet", "quiet"])
            self.assertEqual(self.signal(self.rules(), name, 83, Rarity="Magic"), "hidden")
            self.assertEqual(self.signal(self.rules(), name, 83, Quality=21), "quiet")

    def test_only_clean_white_items_get_the_signal(self):
        rules = self.rules({"Gold Ring": {"82": stats(340)}})
        for changes in (dict(Rarity="Magic"), dict(Corrupted=True), dict(Mirrored=True)):
            self.assertEqual(self.signal(rules, "Gold Ring", 82, **changes), "hidden", changes)

    def test_few_listings_never_mute_a_better_copy(self):
        solid = stats(40, recent=30)
        for thin in (stats(14, recent=1, wide=67, total=6), stats(120, recent=2, total=5)):
            rules = self.rules({"Gold Amulet": {"81": solid, "82": thin}})
            self.assertEqual([self.signal(rules, "Gold Amulet", level) for level in (80, 81, 82, 83)],
                             ["hidden", "loud", "loud", "loud"])
        rules = self.rules(socketed={"Montante": {"82": stats(400, sockets=3), "83+": stats(60, 2, total=4, sockets=3)}})
        self.assertEqual([self.signal(rules, "Montante", level, 3) for level in (82, 83)], ["loud", "loud"])

    def test_few_listings_never_ring_for_common_levels(self):
        thin = stats(90, recent=9, total=30)
        rules = self.rules({"Lead Trap": {"80": thin, "82": thin}})
        self.assertEqual([self.signal(rules, "Lead Trap", level) for level in (80, 82)], ["quiet", "loud"])
        few = self.rules({"Studded Boots": {"82": stats(120, recent=3, total=9)}})
        self.assertEqual(self.signal(few, "Studded Boots", 82), "quiet")

    def test_few_expensive_extra_sockets_ring(self):
        for price, total, expected in ((40, 5, "loud"), (160, 3, "loud"), (40, 3, "quiet"), (4, 5, "hidden")):
            rules = self.rules(socketed={"Morning Star": {"81": stats(price, recent=3, total=total, sockets=2)}})
            self.assertEqual(self.signal(rules, "Morning Star", 81, 2), expected, (price, total))

    def test_price_needs_enough_listings(self):
        for kind, values, expected in (
                ("plain", [1, 4, 1, 4], None), ("socketed", [1, 2, 1, 2], None), ("socketed", [0, 0, 2, 3], 2),
                ("plain", [0.01, 10, 5, 90], 0.01), ("plain", [0.01, 3, 5, 90], 0.01), ("plain", [0.01, 2, 5, 90], 5),
                ("socketed", [0.01, 1, 5, 9], 0.01)):
            price = bases.price(kind, values)
            self.assertEqual(None if price is None else float(price), expected, (kind, values))

    def test_extra_socket_is_priced_separately(self):
        rules = self.rules({"Warlord Cuirass": {"80": stats(1)}},
                           {"Warlord Cuirass": {"80": stats(600, sockets=3)}, "Golden Targe": {"80": stats(1, sockets=2)}})
        self.assertEqual(self.signal(rules, "Warlord Cuirass", 80, 2), "hidden")
        self.assertEqual(self.signal(rules, "Warlord Cuirass", 80, 3), "loud")
        self.assertEqual(self.signal(rules, "Golden Targe", 80, 2), "hidden")

    def test_cheap_level_says_nothing_about_a_better_one_without_a_price(self):
        section = bases.section({"plain": {}, "socketed": {"Golden Targe": {"80": [0.003, 30, 0.003, 90]}}}, LEAST)
        rules = parse(section + "Show\n")
        self.assertEqual([self.signal(rules, "Golden Targe", level, 2) for level in (79, 80, 81)], ["hidden", "hidden", "quiet"])

    def test_cheap_extra_socket_does_not_hide_a_valuable_base(self):
        rules = self.rules({"Greatsword": {"82": stats(380)}}, {"Greatsword": {"82": stats(1, sockets=3)}})
        self.assertEqual(self.signal(rules, "Greatsword", 82, 3), "loud")

    def test_cheap_extra_socket_does_not_hide_exceptional_quality(self):
        rules = parse(bases.section({"plain": {}, "socketed": {"Dark Blade": {"80": [0.003, 30, 0.003, 90]}}}, LEAST)
                      + "Show\n")
        for quality, action in ((0, "Hide"), (20, "Hide"), (21, "Show")):
            item = dict(BASE, Class="One Hand Swords", BaseType="Dark Blade", ItemLevel=80, Sockets=2, Quality=quality)
            self.assertEqual(probe(item, rules)[0], action, quality)

    def test_socket_limits_come_from_game_data(self):
        self.assertEqual({base: bases.GEAR[base][1] for base in (
            "Vile Robe", "Sekhema Sandals", "Kalguuran Shortsword", "Runic Shortsword", "Kalguuran Forgehammer", "Gold Ring",
        )}, {"Vile Robe": 3, "Sekhema Sandals": 2, "Kalguuran Shortsword": 3, "Runic Shortsword": 3,
             "Kalguuran Forgehammer": 0, "Gold Ring": 0})

    def test_unknown_names_never_reach_the_filter(self):
        rows = {'x"\nHide\n': {"80": stats(900)}, "Overseer Tablet": {"80": stats(900)}, "Gold Ring": {"80": stats(1)}}
        self.assertEqual(list(bases.read_page(page("plain", rows), "plain", 300)[1]), ["Gold Ring"])

    def test_broken_pages_are_rejected(self):
        rows = {"Gold Ring": {"80": stats(17)}}
        for html in ("<html></html>", page("plain", rows, league="Standard"), page("plain", rows, exPerDiv=0),
                     page("plain", rows, exPerDiv=30), page("plain", rows, exPerDiv=3000),
                     page("plain", rows, asOfDay="yesterday"), page("plain", rows, items=None),
                     page("plain", {"Gold Ring": {"80": {"variants": []}}}), page("plain", {"Gold Ring": {"80": stats("17")}}),
                     page("plain", {"Gold Ring": {"82-82": stats(17)}}),
                     page("plain", {"Gold Ring": {"80": stats(-1)}}), page("socketed", rows), page("plain", {})):
            with self.subTest(html=html[-160:]), self.assertRaises(ValueError):
                bases.read_page(html, "plain", 300)

    def download(self, folder, *pages):
        with patch("bases.market._request", side_effect=[(html.encode(), {}) for html in pages]):
            bases.download(folder)

    def test_download_keeps_the_previous_snapshot_and_repeats_no_requests(self):
        pages = [page(kind, {"Gold Ring": {"82": stats(340)}, "Vile Robe": {"82": stats(60, sockets=3)}}).encode()
                 for kind in bases._KINDS]
        with tempfile.TemporaryDirectory() as temp:
            folder = Path(temp)
            (folder / "Currency.json").write_text('{"core": {"rates": {"exalted": 301.2}}}')
            with patch("bases.market._request", side_effect=[(html, {}) for html in pages]) as request:
                bases.download(folder)
                bases.download(folder)
            self.assertEqual(request.call_count, 2)
            before = (folder / bases.SNAPSHOT).read_bytes()
            os.utime(folder / bases.SNAPSHOT, (0, 0))
            with patch("bases.market._request", side_effect=[(pages[0], {}), (b"<html>", {})]):
                with self.assertRaises(ValueError):
                    bases.download(folder)
            self.assertEqual((folder / bases.SNAPSHOT).read_bytes(), before)
            self.assertCountEqual([file.name for file in folder.iterdir()], [bases.SNAPSHOT, "Currency.json"])

    def test_download_dates_by_the_older_page_and_rejects_a_shrunken_one(self):
        rows = {name: {"82": stats(340)} for name in sorted(bases.GEAR)[:20]}
        plain, socketed = (page(kind, rows) for kind in bases._KINDS)
        half = page("socketed", dict(list(rows.items())[:10]))
        with tempfile.TemporaryDirectory() as temp:
            folder = Path(temp)
            (folder / "Currency.json").write_text('{"core": {"rates": {"exalted": 301.2}}}')
            self.download(folder, page("plain", rows, asOfDay="2026-12-20"), socketed)
            self.assertEqual(json.loads((folder / bases.SNAPSHOT).read_text())["day"], "2026-12-20")
            os.utime(folder / bases.SNAPSHOT, (0, 0))
            empty = page("socketed", {name: {"82": stats(0, recent=0, total=0)} for name in rows})
            for broken, count in ((half, 10), (empty, 0)):
                with self.assertRaisesRegex(ValueError, f"socketed bases: {count} prices for level 82 instead of 20"):
                    self.download(folder, plain, broken)
            # An outdated or broken snapshot is no measure for the new page.
            for old in (json.dumps({"day": "2026-12-01", "plain": rows, "socketed": rows}), "{", "[]"):
                (folder / bases.SNAPSHOT).write_text(old)
                os.utime(folder / bases.SNAPSHOT, (0, 0))
                self.download(folder, plain, half)
                self.assertEqual(json.loads((folder / bases.SNAPSHOT).read_text())["day"], "2026-12-22")

    def test_old_snapshot_is_not_used(self):
        with tempfile.TemporaryDirectory() as temp:
            (Path(temp) / bases.SNAPSHOT).write_text(json.dumps({"day": "2026-12-18", "plain": {}, "socketed": {}}))
            bases.read_snapshot(Path(temp), bases.date(2026, 12, 21))
            with self.assertRaisesRegex(ValueError, "4 days old"):
                bases.read_snapshot(Path(temp), bases.date(2026, 12, 22))

    def test_section_needs_one_pair_of_markers(self):
        snapshot = {"day": "2026-12-22", "plain": {}, "socketed": {}}
        for text in ("", bases.BEGIN, bases.END + bases.BEGIN, bases.BEGIN * 2 + bases.END):
            with self.assertRaises(ValueError):
                bases.replace(text, snapshot, LEAST)
        text = bases.replace("a\n" + bases.BEGIN + "old\n" + bases.END + "b\n", snapshot, LEAST)
        self.assertNotIn("old", text)
        self.assertEqual(bases.replace(text, snapshot, LEAST), text)


if __name__ == "__main__":
    unittest.main()
