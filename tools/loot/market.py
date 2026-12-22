"""Daily PoE 2 economy snapshots. Public endpoints: https://poe.ninja/docs/api."""

import hashlib
import json
import math
import re
import tempfile
import time
from http.client import IncompleteRead
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import quote, urlencode
from urllib.request import Request, urlopen

LEAGUE = "Conquerors of Wraeclast"
_API = "https://poe.ninja/poe2/api/economy"
_AGENT = "poe2-loot/1.0 (+https://github.com/krovorgen/poe2-loot/issues)"

# Guard against a successful HTTP response with a truncated market. These are
# conservative floors (roughly half of the Dec 18 league sample), not quotas.
_EXCHANGE_MIN = {
    "Currency": 30, "Fragments": 15, "Abyss": 7, "UncutGems": 20,
    "LineageSupportGems": 40, "Essences": 40, "SoulCores": 25, "Idols": 15,
    "Runes": 70, "Ritual": 16, "Expedition": 6, "Delirium": 12, "Breach": 14,
    "Verisium": 12, "Forgemarks": 8,
}
_STASH_MIN = {
    "UniqueWeapons": 85, "UniqueArmours": 200, "UniqueAccessories": 45,
    "UniqueFlasks": 3, "UniqueCharms": 6, "UniqueJewels": 7,
    "UniqueSanctumRelics": 2, "UniqueTablets": 4, "PrecursorTablets": 12,
}
EXCHANGE = list(_EXCHANGE_MIN)
STASH = list(_STASH_MIN)
_MIN_ROWS = _EXCHANGE_MIN | _STASH_MIN


def _number(value, *, zero=False):
    return (type(value) in (int, float) and math.isfinite(value)
            and (value >= 0 if zero else value > 0))


def _text(value):
    return isinstance(value, str) and bool(value.strip())


def _validate(kind, data):
    if not isinstance(data, dict) or not isinstance(data.get("core"), dict):
        raise ValueError(f"{kind}: missing economy data")
    core = data["core"]
    if core.get("primary") != "divine":
        raise ValueError(f"{kind}: expected divine as primary currency")
    lines = data.get("lines")
    if not isinstance(lines, list) or len(lines) < _MIN_ROWS[kind]:
        raise ValueError(f"{kind}: expected at least {_MIN_ROWS[kind]} prices")

    items = set()
    if kind in EXCHANGE:
        if not isinstance(data.get("items"), list):
            raise ValueError(f"{kind}: missing item metadata")
        for item in data["items"]:
            if not isinstance(item, dict) or not _text(item.get("name")):
                raise ValueError(f"{kind}: invalid item name")
            key = item.get("id")
            if not _text(key) or key in items:
                raise ValueError(f"{kind}: invalid or duplicate item id {key!r}")
            items.add(key)

    seen = set()
    for line in lines:
        if not isinstance(line, dict) or not _number(line.get("primaryValue")):
            raise ValueError(f"{kind}: invalid primaryValue")
        key = line.get("id")
        if kind in EXCHANGE:
            if not _text(key) or key not in items or not _number(line.get("volumePrimaryValue"), zero=True):
                raise ValueError(f"{kind}: invalid exchange line {key!r}")
            if key == "divine" and line["primaryValue"] != 1:
                raise ValueError(f"{kind}: invalid divine price")
        else:
            count = line.get("listingCount")
            if (type(key) is not int or type(count) is not int or count < 0
                    or type(line.get("corrupted")) is not bool or not _text(line.get("category"))
                    or not _text(line.get("baseType")) or not _text(line.get("name"))):
                raise ValueError(f"{kind}: invalid listing {key!r}")
            if kind == "PrecursorTablets" and line.get("variant") not in ("Normal", "Magic", "Rare"):
                raise ValueError(f"{kind}: invalid tablet rarity {key!r}")
        if key in seen:
            raise ValueError(f"{kind}: duplicate price id {key!r}")
        seen.add(key)
    if kind in EXCHANGE and seen != items:
        raise ValueError(f"{kind}: incomplete price list")
    if kind == "Currency":
        rates = core.get("rates")
        if (not {"divine", "exalted", "chaos"} <= seen or not isinstance(rates, dict)
                or not all(_number(rates.get(key)) for key in ("exalted", "chaos"))):
            raise ValueError("Currency: missing prices or exchange rates")
    return frozenset(seen)


def read_snapshot(directory: Path) -> dict[str, dict]:
    """Read raw API responses and reject missing, duplicated or invalid overviews."""
    snapshot = {}
    groups = {}
    for kind in _MIN_ROWS:
        path = directory / f"{kind}.json"
        try:
            data = json.loads(path.read_bytes())
        except (OSError, ValueError) as exc:
            raise ValueError(f"Cannot read {path}: {exc}") from exc
        ids = _validate(kind, data)
        if ids in groups:
            raise ValueError(f"{kind}: same price ids as {groups[ids]}")
        groups[ids] = kind
        snapshot[kind] = data
    return snapshot


def _request(url, headers, delays=(0.4, 2, 5), timeout=30):
    # Retry only a broken connection. HTTP responses, including 429, are final.
    for attempt, delay in enumerate(delays, 1):
        time.sleep(delay)
        try:
            with urlopen(Request(url, headers=headers), timeout=timeout) as reply:
                if reply.status != 200:
                    raise ValueError(f"Unexpected HTTP {reply.status} from {url}")
                return reply.read(), reply.headers
        except (ConnectionResetError, TimeoutError, IncompleteRead, URLError) as exc:
            cause = exc.reason if isinstance(exc, URLError) else exc
            if isinstance(exc, HTTPError) or not isinstance(cause, (ConnectionResetError, TimeoutError, IncompleteRead)):
                raise
            if attempt == len(delays):
                raise ConnectionError(f"Connection interrupted after {attempt} attempts: {url}") from exc


def _get(url, state, previous):
    """Reuse only matching bodies, never stale responses after HTTP failures."""
    cached = state.get(url, {})
    if not isinstance(cached, dict):
        cached = {}
    headers = {"User-Agent": _AGENT, "Accept": "application/json"}
    if previous and hashlib.sha256(previous).hexdigest() == cached.get("digest"):
        if time.time() < cached.get("expires", 0):
            return previous
        if cached.get("etag"):
            headers["If-None-Match"] = cached["etag"]

    try:
        raw, response = _request(url, headers)
        etag = response.get("ETag")
    except HTTPError as exc:
        if exc.code != 304 or "If-None-Match" not in headers:
            raise
        raw, response = previous, exc.headers
        etag = response.get("ETag", headers["If-None-Match"])
        exc.close()

    control = response.get("Cache-Control", "").lower()
    if "no-store" in control:
        state.pop(url, None)
    else:
        match = re.search(r"\bmax-age=(\d+)", control)
        lifetime = int(match[1]) if match and "no-cache" not in control else 0
        state[url] = {
            "etag": etag,
            "digest": hashlib.sha256(raw).hexdigest(),
            "expires": time.time() + max(0, lifetime - int(response.get("Age", "0"))),
        }
    return raw


def download(directory: Path) -> None:
    """Validate the entire daily feed before replacing the previous snapshot."""
    directory.parent.mkdir(parents=True, exist_ok=True)
    cache = directory.with_name(f".{directory.name}.poe-ninja-cache")
    try:
        state = json.loads(cache.read_text(encoding="utf-8"))
    except (FileNotFoundError, ValueError):
        state = {}
    if not isinstance(state, dict) or not isinstance(state.get("leagues"), str):
        state = {}
    url = f"{_API}/leagues"
    leagues = _get(url, state, state.get("leagues", "").encode())
    active = json.loads(leagues)
    if (not isinstance(active, list) or not active or not isinstance(active[0], dict)
            or active[0].get("id") != LEAGUE):
        raise ValueError(f"{LEAGUE} is not the current challenge league")
    state["leagues"] = leagues.decode() if url in state else ""

    with tempfile.TemporaryDirectory(dir=directory.parent) as temp:
        stage = Path(temp)
        for kind in _MIN_ROWS:
            endpoint = "exchange/current" if kind in EXCHANGE else "stash/current/item"
            query = urlencode({"league": LEAGUE, "type": kind}, quote_via=quote)
            path = directory / f"{kind}.json"
            raw = _get(f"{_API}/{endpoint}/overview?{query}", state,
                       path.read_bytes() if path.is_file() else b"")
            (stage / path.name).write_bytes(raw)
        read_snapshot(stage)
        directory.mkdir(exist_ok=True)
        for path in stage.iterdir():
            path.replace(directory / path.name)
        metadata = stage / "metadata"
        metadata.write_text(json.dumps(state), encoding="utf-8")
        metadata.replace(cache)
