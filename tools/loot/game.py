"""Item names of the game. One exact name it does not know turns off the whole filter."""

import json

import market

SNAPSHOT = "GameNames.json"
# The trade list changes together with the game, but some currency is missing there.
# RePoE has every item, several hours after a patch.
_LISTS = {
    "trade": ("https://www.pathofexile.com/api/trade2/data/items",
              lambda data: {row["type"] for group in data["result"] for row in group["entries"]}),
    "repoe": ("https://repoe-fork.github.io/poe2/base_items.min.json",
              lambda data: {row["name"] for row in data.values()}),
}
_MIN_NAMES = 1800  # Half of the trade list on Dec 24, against a truncated answer.


def download(directory):
    lists = {}
    for kind, (url, read) in _LISTS.items():
        raw, _ = market._request(url, {"User-Agent": market._AGENT, "Accept": "application/json"})
        # NeverSink writes two gems with other capitals than the game, and the game accepts them.
        lists[kind] = sorted({name.casefold() for name in read(json.loads(raw))})
        if len(lists[kind]) < _MIN_NAMES:
            raise ValueError(f"only {len(lists[kind])} names at {url}")
    (directory / SNAPSHOT).write_text(json.dumps(lists), encoding="utf-8")


def read_snapshot(directory):
    """Names of the trade list, complete for equipment, and names of both lists."""
    lists = json.loads((directory / SNAPSHOT).read_text(encoding="utf-8"))
    trade, repoe = (set(lists[kind]) for kind in _LISTS)
    return trade, trade | repoe


def lost(names, known):
    """Names the game does not have. Nothing is lost if there is no list to compare with."""
    return {name for name in names if known and name.casefold() not in known}
