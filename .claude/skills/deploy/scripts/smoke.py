#!/usr/bin/env python3
"""Post-deploy smoke test for the Game Portal.

Usage:
    python3 .claude/skills/deploy/scripts/smoke.py --socket https://<socket-host> [--site https://<web-domain>]
    python3 .claude/skills/deploy/scripts/smoke.py --socket http://localhost:4000 --site http://localhost:3000

Socket server: GET /health (status ok), /stats (onlinePlayers), /lobbies (lobbies list), and a CORS
preflight from --site's origin (catches a CLIENT_ORIGIN mismatch).
Web app: /, /games, /leaderboard and /api/leaderboard?game=spaceinvaders answer 200; /api/health
reports the database reachable (a `degraded` status = production without shared rate limits).

Read-only GET/OPTIONS requests with a generic User-Agent. Exit code = number of failures.
Standard library only. Python 3.9+ on macOS, Linux and Windows (Windows: `py -3 ...`).
"""

from __future__ import annotations

import argparse
import json
import sys
import time
import urllib.error
import urllib.request
from urllib.parse import urlsplit

UA = "game-portal-smoke/1.0"
failures = 0


def use_utf8_output() -> None:
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(encoding="utf-8", errors="replace")


def result(ok: bool, label: str) -> None:
    global failures
    print(f"  {'✔' if ok else '✘'} {label}")
    if not ok:
        failures += 1


def request(url: str, method: str = "GET", headers: dict[str, str] | None = None, timeout: float = 15.0):
    req = urllib.request.Request(url, method=method, headers={"User-Agent": UA, **(headers or {})})
    start = time.monotonic()
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            body = resp.read(200_000)
            return resp.status, dict(resp.headers), body, time.monotonic() - start
    except urllib.error.HTTPError as err:
        return err.code, dict(err.headers or {}), err.read(2_000), time.monotonic() - start
    except (urllib.error.URLError, TimeoutError, OSError) as err:
        return None, {}, str(err).encode(), time.monotonic() - start


def get_json(url: str):
    status, _, body, secs = request(url)
    try:
        data = json.loads(body) if status == 200 else None
    except ValueError:
        data = None
    return status, data, secs


def check_socket(base: str, site: str | None) -> None:
    print(f"── Socket server {base}")
    status, data, secs = get_json(f"{base}/health")
    result(status == 200 and isinstance(data, dict) and data.get("status") == "ok", f"/health → {status} ({secs:.2f}s)")
    status, data, secs = get_json(f"{base}/stats")
    online = data.get("onlinePlayers") if isinstance(data, dict) else None
    result(status == 200 and isinstance(online, int), f"/stats → {status}, onlinePlayers={online}")
    status, data, secs = get_json(f"{base}/lobbies")
    lobbies = data.get("lobbies") if isinstance(data, dict) else None
    result(status == 200 and isinstance(lobbies, list), f"/lobbies → {status}, {len(lobbies) if isinstance(lobbies, list) else '?'} open")
    if site:
        parts = urlsplit(site)
        origin = f"{parts.scheme}://{parts.netloc}"
        status, headers, _, _ = request(
            f"{base}/socket.io/?EIO=4&transport=polling",
            headers={"Origin": origin},
        )
        allowed = {k.lower(): v for k, v in headers.items()}.get("access-control-allow-origin")
        result(allowed == origin, f"CORS for {origin} → allow-origin={allowed!r} (CLIENT_ORIGIN must list the site origin)")


def check_site(base: str) -> None:
    print(f"── Web app {base}")
    for path in ("/", "/games", "/leaderboard"):
        status, _, _, secs = request(f"{base}{path}")
        result(status == 200, f"{path} → {status} ({secs:.2f}s)")
    status, _, body, secs = request(f"{base}/api/health")
    try:
        health = json.loads(body)
    except ValueError:
        health = None
    state = health.get("status") if isinstance(health, dict) else None
    commit = health.get("commit") if isinstance(health, dict) else None
    result(status == 200 and state in ("ok", "degraded"), f"/api/health → {status}, status={state!r}, commit={commit!r} ({secs:.2f}s)")
    if state == "degraded":
        print("      ⚠ no Upstash Redis in production: rate limits are per instance — set UPSTASH_REDIS_REST_URL/TOKEN")
    status, data, secs = get_json(f"{base}/api/leaderboard?game=spaceinvaders")
    result(status == 200 and isinstance(data, dict), f"/api/leaderboard?game=spaceinvaders → {status} ({secs:.2f}s, MongoDB reachable)")


def main() -> int:
    use_utf8_output()
    parser = argparse.ArgumentParser(description="Post-deploy smoke test (exit code = failures).")
    parser.add_argument("--socket", help="socket server base URL, e.g. https://game-socket.up.railway.app")
    parser.add_argument("--site", help="web app base URL, e.g. https://example.vercel.app")
    args = parser.parse_args()
    if not args.socket and not args.site:
        parser.error("pass --socket and/or --site")
    if args.socket:
        check_socket(args.socket.rstrip("/"), args.site.rstrip("/") if args.site else None)
    if args.site:
        check_site(args.site.rstrip("/"))
    print()
    print("All smoke checks passed." if failures == 0 else f"{failures} smoke check(s) failed.")
    return min(failures, 255)


if __name__ == "__main__":
    sys.exit(main())
