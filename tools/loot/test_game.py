import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import game


def answers(trade, repoe):
    """Replies of both sources in the order of the requests."""
    lists = ({"result": [{"entries": [{"type": name}]} for name in trade]},
             {str(number): {"name": name} for number, name in enumerate(repoe)})
    return [(json.dumps(data).encode(), {}) for data in lists]


class GameNamesTest(unittest.TestCase):
    def setUp(self):
        minimum = patch("game._MIN_NAMES", 1)
        minimum.start()
        self.addCleanup(minimum.stop)

    def test_equipment_is_compared_with_the_trade_list_only(self):
        # A patch has renamed the bow, RePoE is still old.
        with tempfile.TemporaryDirectory() as temp, patch(
                "game.market._request", side_effect=answers(["Grandbow", "Fist Of Kalguur"], ["Greatbow", "Gold"])):
            game.download(Path(temp))
            trade, names = game.read_snapshot(Path(temp))
        self.assertEqual(game.lost(["Greatbow", "Grandbow", "Fist of Kalguur", "Gold"], trade), {"Greatbow", "Gold"})
        self.assertEqual(game.lost(["Greatbow", "Grandbow", "Gold", "Great"], names), {"Great"})
        self.assertEqual(game.lost(["Greatbow"], None), set())

    def test_truncated_list_keeps_the_previous_names(self):
        with tempfile.TemporaryDirectory() as temp:
            folder = Path(temp)
            with patch("game.market._request", side_effect=answers(["Greatbow"], ["Greatbow"])):
                game.download(folder)
            for trade, repoe in (([], ["Grandbow"]), (["Grandbow"], [])):
                with patch("game.market._request", side_effect=answers(trade, repoe)), self.assertRaisesRegex(ValueError, "only 0 names"):
                    game.download(folder)
                self.assertEqual(game.read_snapshot(folder)[1], {"greatbow"})


if __name__ == "__main__":
    unittest.main()
