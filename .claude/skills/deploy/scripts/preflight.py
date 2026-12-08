#!/usr/bin/env python3
"""Release preflight for the Game Portal (Vercel web app + Railway socket server).

Usage:
    python3 .claude/skills/deploy/scripts/preflight.py [--base origin/main]

Checks (read-only; secret values are never printed):
  1. env vars: every process.env.X used in src/ and socket-server/ is documented
     (.env.example, socket-server/.env.example or the deploy skill), and .env.local defines the web app's required names
  2. socket types mirrored: socket-server/types.ts vs src/types/socket.ts (ignoring `export` and comments)
  3. git: branch, uncommitted files, commits ahead/behind the base ref
  4. which deployables the diff against the base touches (web app / socket server / both)
  5. hard-coded localhost URLs outside the known env fallbacks

Output: ✔ ok · ✘ blocker · ⚠ check by hand · • info.   Exit code = number of ✘.
Standard library only. Python 3.9+ on macOS, Linux and Windows (Windows: `py -3 ...`).
"""

from __future__ import annotations

import argparse
import os
import re
import subprocess
import sys
from pathlib import Path

ENV_USE = re.compile(r"process\.env\.([A-Z][A-Z0-9_]*)")
ENV_LINE = re.compile(r"^\s*([A-Z][A-Z0-9_]*)\s*=")
LOCALHOST = re.compile(r"https?://(?:localhost|127\.0\.0\.1)(?::\d+)?")
# `process.env.X || 'http://localhost:…'` fallbacks and the dev CORS default are expected.
FALLBACK = re.compile(r"process\.env\.[A-Z_]+\s*(?:\|\||\?\?)\s*['\"]https?://localhost")
AUTO_VARS = {"NODE_ENV", "PORT", "RAILWAY_ENVIRONMENT", "RAILWAY_ENVIRONMENT_NAME", "VERCEL", "VERCEL_ENV", "VERCEL_URL", "VERCEL_GIT_COMMIT_SHA", "VERCEL_PROJECT_PRODUCTION_URL", "NEXT_RUNTIME"}
WEB_REQUIRED = ("MONGODB_URI", "NEXT_PUBLIC_SOCKET_URL", "GAME_SESSION_SECRET", "MATCH_RESULT_SECRET")
# Secrets with a public development fallback: a warning locally, fail-closed in production.
DEV_FALLBACK_SECRETS = {"GAME_SESSION_SECRET", "MATCH_RESULT_SECRET"}
CODE_EXT = (".ts", ".tsx", ".js", ".mjs")
SKIP_DIRS = {"node_modules", ".next", "dist", ".git"}


def use_utf8_output() -> None:
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(encoding="utf-8", errors="replace")


def find_root() -> Path:
    cwd = Path.cwd().resolve()
    for candidate in (cwd, *cwd.parents, *Path(__file__).resolve().parents):
        if (candidate / "src" / "config" / "games.ts").is_file():
            return candidate
    sys.exit("error: not inside the Game Portal repo (src/config/games.ts not found)")


class Report:
    def __init__(self) -> None:
        self.blockers = 0
        self.color = sys.stdout.isatty() and not os.environ.get("NO_COLOR")
        if self.color and os.name == "nt":
            os.system("")

    def _p(self, mark: str, code: int, label: str) -> None:
        mark = f"\033[{code}m{mark}\033[0m" if self.color else mark
        print(f"  {mark} {label}")

    def ok(self, label: str) -> None:
        self._p("✔", 32, label)

    def bad(self, label: str) -> None:
        self._p("✘", 31, label)
        self.blockers += 1

    def warn(self, label: str) -> None:
        self._p("⚠", 35, label)

    def info(self, label: str) -> None:
        self._p("•", 33, label)


def code_files(base: Path):
    for path, dirs, files in os.walk(base):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
        for name in files:
            if name.endswith(CODE_EXT):
                yield Path(path) / name


def env_names(path: Path) -> set[str]:
    try:
        lines = path.read_text(encoding="utf-8", errors="replace").splitlines()
    except OSError:
        return set()
    return {m.group(1) for line in lines if (m := ENV_LINE.match(line))}


def git(root: Path, *args: str) -> str | None:
    try:
        out = subprocess.run(["git", *args], cwd=root, capture_output=True, text=True, check=True)
    except (OSError, subprocess.CalledProcessError):
        return None
    return out.stdout.strip()


def normalise_types(text: str) -> list[str]:
    text = re.sub(r"/\*.*?\*/", "", text, flags=re.S)
    lines = []
    for line in text.splitlines():
        line = re.sub(r"//.*$", "", line).strip()
        line = re.sub(r"^export\s+", "", line)
        if line:
            lines.append(line)
    return lines


def main() -> int:
    use_utf8_output()
    parser = argparse.ArgumentParser(description="Read-only release preflight (exit code = blockers).")
    parser.add_argument("--base", default="origin/main", help="ref to compare against (default: origin/main)")
    args = parser.parse_args()
    root = find_root()
    r = Report()

    # 1. env vars
    print("── Environment variables")
    used: dict[str, set[str]] = {}
    for sub in ("src", "socket-server"):
        for f in code_files(root / sub):
            for name in ENV_USE.findall(f.read_text(encoding="utf-8", errors="replace")):
                used.setdefault(name, set()).add(sub)
    example = env_names(root / ".env.example") | env_names(root / "socket-server" / ".env.example")
    skill_text = (Path(__file__).resolve().parents[1] / "SKILL.md").read_text(encoding="utf-8", errors="replace")
    for name in sorted(used):
        where = "+".join(sorted(used[name]))
        if name in AUTO_VARS:
            r.info(f"{name} ({where}) — set by the platform")
        elif name in example:
            r.ok(f"{name} ({where}) — in an .env.example")
        elif f"`{name}`" in skill_text:
            r.warn(f"{name} ({where}) — documented in the deploy skill but missing from .env.example")
        else:
            r.bad(f"{name} ({where}) — undocumented: add it to .env.example (socket-server/.env.example for the socket server) and the deploy skill")
    local = env_names(root / ".env.local")
    if not (root / ".env.local").is_file():
        r.warn(".env.local not found (needed for `npm run build` locally)")
    else:
        for name in WEB_REQUIRED:
            if name in local:
                r.ok(f".env.local defines {name}")
            elif name in DEV_FALLBACK_SECRETS:
                r.warn(f".env.local lacks {name} (dev falls back to a built-in key; production refuses to run without it)")
            else:
                r.bad(f".env.local lacks {name}")
    r.info("production values live in Vercel / Railway — confirm GAME_SESSION_SECRET (fail-closed: missing = every session/score/match API returns 500) and CLIENT_ORIGIN there")
    r.info("Upstash Redis (UPSTASH_REDIS_REST_URL/TOKEN or KV_REST_API_URL/TOKEN) must be set on Vercel: without it /api/health reports `degraded` and rate limits are per instance")
    r.info("REPLAY_MODE: ship in shadow (default), read `[replay] mismatch` runtime logs, then set enforce")
    r.info("Online matches (all multiplayer games + Keystroke Comet duels): MATCH_RESULT_SECRET must be set to the SAME value on Vercel and Railway (fail-closed: the socket server will not start and the web app refuses socket/match tokens without it)")
    r.info("Match signature v2: deploy the web app BEFORE the socket server (the web app also accepts v1 two-player results until 2026-12-22)")

    # 2. socket types
    print("── Socket types")
    server_types = root / "socket-server" / "types.ts"
    client_types = root / "src" / "types" / "socket.ts"
    if server_types.is_file() and client_types.is_file():
        a = normalise_types(server_types.read_text(encoding="utf-8"))
        b = normalise_types(client_types.read_text(encoding="utf-8"))
        only_server = sorted(set(a) - set(b))
        only_client = sorted(set(b) - set(a))
        if not only_server and not only_client:
            r.ok("socket-server/types.ts ⇄ src/types/socket.ts mirrored")
        else:
            r.bad(f"socket types differ: {len(only_server)} line(s) only on the server, {len(only_client)} only in the client")
            for line in (only_server[:4] + only_client[:4]):
                print(f"      {line}")
    else:
        r.warn("socket type files not found")

    # 3. git state
    print("── Git")
    branch = git(root, "rev-parse", "--abbrev-ref", "HEAD")
    if branch is None:
        r.warn("not a git checkout")
    else:
        r.info(f"branch: {branch}")
        if branch in ("main", "master"):
            r.warn("on the default branch — release through a feature branch + PR")
        dirty = [line for line in (git(root, "status", "--porcelain") or "").splitlines() if line.strip()]
        if dirty:
            r.warn(f"{len(dirty)} uncommitted / untracked path(s) — they are not part of the deploy")
        else:
            r.ok("working tree clean")
        counts = git(root, "rev-list", "--left-right", "--count", f"{args.base}...HEAD")
        if counts:
            behind, ahead = counts.split()
            r.info(f"{ahead} commit(s) ahead, {behind} behind {args.base}")
            if int(behind) > 0:
                r.warn(f"branch is behind {args.base} — rebase or merge before releasing")
        else:
            r.warn(f"cannot compare with {args.base} (run `git fetch`?)")

    # 4. affected deployables
    print("── Affected services")
    changed = (git(root, "diff", "--name-only", f"{args.base}...HEAD") or "").splitlines()
    changed += [line[3:] for line in (git(root, "status", "--porcelain") or "").splitlines() if len(line) > 3]
    changed = sorted({c.strip() for c in changed if c.strip()})
    socket_changed = [c for c in changed if c.startswith("socket-server/")]
    web_changed = [c for c in changed if not c.startswith(("socket-server/", ".claude/")) and not c.endswith(".md")]
    protocol = any(c in ("socket-server/types.ts", "src/types/socket.ts") for c in changed)
    if socket_changed:
        r.info(f"socket server: {len(socket_changed)} file(s) → Railway deploy (the old server drains for SHUTDOWN_GRACE_MS, then drops rooms still running)")
    if web_changed:
        r.info(f"web app: {len(web_changed)} file(s) → Vercel deploy")
    if protocol:
        r.warn("socket protocol types changed → deploy the socket server first, keep it backward compatible")
    if any(c.startswith("src/models/") for c in changed):
        r.warn("models changed → check new indexes / field shapes (deploy skill §4)")
    if "src/models/GameSession.ts" in changed:
        r.warn("GameSession model changed → after deploying, run `npm run migrate:session-indexes` (dry run) then with `-- --apply` against production")
    if not changed:
        r.info(f"no changes against {args.base}")

    # 5. localhost URLs
    print("── Hard-coded localhost URLs")
    stray = []
    for sub in ("src", "socket-server"):
        for f in code_files(root / sub):
            for n, line in enumerate(f.read_text(encoding="utf-8", errors="replace").splitlines(), 1):
                if LOCALHOST.search(line) and not FALLBACK.search(line) and "CLIENT_ORIGIN" not in line:
                    stray.append(f"{f.relative_to(root).as_posix()}:{n}")
    if stray:
        r.warn(f"{len(stray)} localhost URL(s) outside env fallbacks — check they are dev-only:")
        for s in stray[:10]:
            print(f"      {s}")
    else:
        r.ok("only env-var fallbacks point at localhost")

    print()
    if r.blockers:
        print(f"{r.blockers} blocker(s) — fix before deploying.")
    else:
        print("No blockers. Next: tsc (web + socket), socket `npm run build`, `npm run build`, then deploy.")
    return min(r.blockers, 255)


if __name__ == "__main__":
    sys.exit(main())
