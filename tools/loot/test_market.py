"""Offline checks for the daily PoE 2 economy feed and its HTTP cache."""

import io
import json
import tempfile
import unittest
from http.client import RemoteDisconnected
from pathlib import Path
from unittest.mock import patch
from urllib.error import HTTPError, URLError
from urllib.parse import parse_qs, urlsplit

import market


def overview(kind):
    core = {"primary": "divine", "rates": {"chaos": 20, "exalted": 250}}
    count = market._MIN_ROWS[kind]
    if kind in market.EXCHANGE:
        keys = [f"{kind}-{i}" for i in range(count)]
        if kind == "Currency":
            keys[:3] = ["divine", "exalted", "chaos"]
        return {
            "core": core,
            "items": [{"id": k, "name": k} for k in keys],
            "lines": [{"id": k, "primaryValue": 1, "volumePrimaryValue": 0} for k in keys],
        }
    start = 1000 * market.STASH.index(kind)
    return {
        "core": core,
        "lines": [
            dict(id=start + i, name=kind, baseType=kind, primaryValue=1, listingCount=2,
                 category="Tablet", variant="Rare", corrupted=False)
            for i in range(count)
        ],
    }


class MarketTests(unittest.TestCase):
    def setUp(self):
        self.feed = Path(self.enterContext(tempfile.TemporaryDirectory())) / "daily"
        self.enterContext(patch("market.time.sleep"))
        self.now = self.enterContext(patch("market.time.time", return_value=1000))
        self.get = self.enterContext(patch("market.urlopen", side_effect=self.reply))
        self.league = market.LEAGUE
        self.overviews = {k: overview(k) for k in market.EXCHANGE + market.STASH}

    def reply(self, request, timeout):
        url = urlsplit(request.full_url)
        self.assertEqual(request.get_method(), "GET")
        self.assertIn("github.com", request.get_header("User-agent"))
        headers = {"Cache-Control": "max-age=300", "Age": "50", "ETag": '"v1"'}
        if request.get_header("If-none-match") == '"v1"':
            raise HTTPError(request.full_url, 304, "Not modified", headers, io.BytesIO())
        if url.path.endswith("/leagues"):
            data = [{"id": self.league}]
        else:
            query = parse_qs(url.query)
            self.assertEqual(query["league"], [market.LEAGUE])
            kind = query["type"][0]
            path = "exchange" if kind in market.EXCHANGE else "stash"
            self.assertIn(f"/{path}/current/", url.path)
            data = self.overviews[kind]
        response = io.BytesIO(json.dumps(data).encode())
        response.status, response.headers = 200, headers
        return response

    def test_snapshot_and_http_cache(self):
        market.download(self.feed)
        self.assertEqual(len(list(self.feed.iterdir())), 24)
        self.assertEqual(market.read_snapshot(self.feed), self.overviews)
        self.assertEqual(self.get.call_count, 25)
        self.get.reset_mock()
        self.now.return_value += 249
        market.download(self.feed)
        self.get.assert_not_called()
        self.now.return_value += 1
        market.download(self.feed)
        self.assertEqual(self.get.call_count, 25)
        for call in self.get.call_args_list:
            self.assertEqual(call.args[0].get_header("If-none-match"), '"v1"')
        self.assertEqual(market.read_snapshot(self.feed), self.overviews)

    def test_missing_file_is_reloaded_even_with_a_fresh_cache(self):
        market.download(self.feed)
        (self.feed / "Runes.json").unlink()
        with self.assertRaisesRegex(ValueError, "Runes"):
            market.read_snapshot(self.feed)
        self.get.reset_mock()
        market.download(self.feed)
        self.get.assert_called_once()
        self.assertIsNone(self.get.call_args.args[0].get_header("If-none-match"))
        self.assertEqual(market.read_snapshot(self.feed), self.overviews)

    def test_changed_league_or_rate_limit_stops_immediately(self):
        self.league = "Standard"
        with self.assertRaisesRegex(ValueError, "challenge league"):
            market.download(self.feed)
        self.get.assert_called_once()
        self.get.reset_mock()
        self.get.side_effect = HTTPError("", 429, "Too many requests", {}, io.BytesIO())
        with self.assertRaises(HTTPError):
            market.download(self.feed)
        self.get.assert_called_once()
        self.assertFalse(self.feed.exists())

    def test_disconnect_retries_only_interrupted_category(self):
        def unstable(request, timeout):
            if self.get.call_count == 3:
                raise RemoteDisconnected()
            return self.reply(request, timeout)

        self.get.side_effect = unstable
        market.download(self.feed)
        calls = [call.args[0].full_url for call in self.get.call_args_list]
        self.assertEqual(len(calls), 26)
        self.assertEqual(calls[2], calls[3])
        self.assertEqual(market.read_snapshot(self.feed), self.overviews)

    def test_connection_retries_are_bounded(self):
        self.get.side_effect = URLError(TimeoutError())
        with self.assertRaisesRegex(ConnectionError, "leagues"):
            market.download(self.feed)
        self.assertEqual(self.get.call_count, 3)
        self.assertFalse(self.feed.exists())

    def test_failed_refresh_keeps_previous_snapshot(self):
        market.download(self.feed)
        original = market.read_snapshot(self.feed)
        self.overviews["Currency"]["core"]["rates"]["chaos"] = 40
        self.overviews["PrecursorTablets"]["lines"].pop()
        (self.feed.parent / ".daily.poe-ninja-cache").unlink()
        with self.assertRaisesRegex(ValueError, "PrecursorTablets"):
            market.download(self.feed)
        self.assertEqual(market.read_snapshot(self.feed), original)

    def test_rejects_corrupt_prices_metadata_and_units(self):
        market.download(self.feed)
        data = self.overviews["Currency"]
        for target, key, value in [
            (data["core"], "primary", "chaos"),
            (data["core"]["rates"], "exalted", 0),
            (data["items"][0], "id", "other"),
            (data["lines"][0], "id", "chaos"),
            (data["lines"][1], "primaryValue", float("nan")),
            (data["lines"][1], "primaryValue", -1),
        ]:
            with self.subTest(key=key, value=value), patch.dict(target, {key: value}):
                (self.feed / "Currency.json").write_text(json.dumps(data), encoding="utf-8")
                with self.assertRaisesRegex(ValueError, "Currency"):
                    market.read_snapshot(self.feed)


if __name__ == "__main__":
    unittest.main()
