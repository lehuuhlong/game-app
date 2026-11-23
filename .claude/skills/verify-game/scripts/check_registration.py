#!/usr/bin/env python3
"""Audit how completely a game is wired into the Game Portal.

Usage:
    python3 .claude/skills/verify-game/scripts/check_registration.py <game-id> [statField]

Examples:
    python3 .claude/skills/verify-game/scripts/check_registration.py spaceinvaders bestScoreSpaceInvaders
    python3 .claude/skills/verify-game/scripts/check_registration.py caro    # multiplayer: checks caroWins

Output: ✔ present · ✘ required touchpoint missing · • optional / informational.
Exit code = number of ✘ (0 = fully wired).

Standard library only. Python 3.9+ on macOS, Linux and Windows (Windows: `py -3 ...`).
"""

from __future__ import annotations

import argparse
import os
import re
import sys
from pathlib import Path

REPO_MARKER = Path("src", "config", "games.ts")

GAMES_TS = "src/config/games.ts"
HOME_PAGE = "src/app/page.tsx"
SESSION_ROUTE = "src/app/api/games/session/route.ts"
SCORE_ROUTE = "src/app/api/users/[id]/score/route.ts"
MATCHES_ROUTE = "src/app/api/matches/route.ts"
LIB_SESSION = "src/lib/gameSession.ts"
HOOK_SESSION = "src/hooks/useGameSession.ts"
LEADERBOARD_PAGE = "src/app/leaderboard/page.tsx"


def use_utf8_output() -> None:
    """Windows pipes default to the ANSI code page; the report uses ✔ ✘ • → ─."""
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(encoding="utf-8", errors="replace")


def find_root() -> Path:
    """The repo that contains the current directory (so git worktrees work), else the one holding this script."""
    cwd = Path.cwd().resolve()
    for candidate in (cwd, *cwd.parents, *Path(__file__).resolve().parents):
        if (candidate / REPO_MARKER).is_file():
            return candidate
    sys.exit(f"error: not inside the Game Portal repo ({REPO_MARKER.as_posix()} not found)")


def yn(flag: bool) -> str:
    return "y" if flag else "n"


class Report:
    """Reads repo files (a missing file reads as empty) and prints ✔ / ✘ / • lines."""

    def __init__(self, root: Path) -> None:
        self.root = root
        self.missing = 0
        self._files: dict[str, str] = {}
        self._color = sys.stdout.isatty() and not os.environ.get("NO_COLOR")
        if self._color and os.name == "nt":
            os.system("")  # turns on ANSI colour handling in the classic Windows console

    # ── output
    def paint(self, text: str, code: int) -> str:
        return f"\033[{code}m{text}\033[0m" if self._color else text

    def ok(self, label: str) -> None:
        print(f"  {self.paint('✔', 32)} {label}")

    def bad(self, label: str) -> None:
        print(f"  {self.paint('✘', 31)} {label}")
        self.missing += 1

    def info(self, label: str) -> None:
        print(f"  {self.paint('•', 33)} {label}")

    def check(self, present: bool, label: str, missing_label: str | None = None) -> None:
        if present:
            self.ok(label)
        else:
            self.bad(missing_label or label)

    def need(self, path: str, literal: str, label: str) -> None:
        self.check(self.has(path, literal), label, f"{label}  →  {path} (expected: {literal})")

    # ── file queries
    def text(self, path: str) -> str:
        if path not in self._files:
            try:
                self._files[path] = (self.root / path).read_text(encoding="utf-8", errors="replace")
            except OSError:
                self._files[path] = ""
        return self._files[path]

    def has(self, path: str, literal: str) -> bool:
        return literal in self.text(path)

    def count(self, path: str, literal: str) -> int:
        return self.text(path).count(literal)

    def matches(self, path: str, pattern: str) -> bool:
        return re.search(pattern, self.text(path), re.MULTILINE) is not None

    def block(self, path: str, start: str) -> str:
        """Lines from the first one containing `start` through the next line containing '];' (an array literal)."""
        lines: list[str] = []
        for line in self.text(path).split("\n"):
            if lines or start in line:
                lines.append(line)
                if "];" in line:
                    break
        return "\n".join(lines)

    def in_block(self, path: str, start: str, needle: str) -> bool:
        return needle in self.block(path, start)

    def after(self, path: str, literal: str, extra_lines: int) -> str:
        """Like `grep -A <extra_lines>`: every line containing `literal` plus the lines after it."""
        lines = self.text(path).split("\n")
        return "\n".join(
            "\n".join(lines[i : i + extra_lines + 1]) for i, line in enumerate(lines) if literal in line
        )


def main() -> int:
    use_utf8_output()
    parser = argparse.ArgumentParser(
        description="Audit how completely a game is wired into the Game Portal (exit code = missing touchpoints).",
        epilog="example: %(prog)s spaceinvaders bestScoreSpaceInvaders",
    )
    parser.add_argument("game_id", metavar="game-id", help="e.g. spaceinvaders")
    parser.add_argument(
        "stat_field",
        metavar="statField",
        nargs="?",
        default="",
        help="User stat field, e.g. bestScoreSpaceInvaders (multiplayer default: <id>Wins)",
    )
    args = parser.parse_args()
    gid = args.game_id
    field = args.stat_field
    key = re.escape(gid)

    root = find_root()
    r = Report(root)

    if r.in_block(GAMES_TS, "export const MULTIPLAYER_GAMES", f"'{gid}'"):
        mode = "multiplayer"
    elif r.in_block(GAMES_TS, "export const SCORE_GAMES", f"'{gid}'"):
        mode = "score"
    else:
        mode = "other"
    if not field and mode == "multiplayer":
        field = f"{gid}Wins"

    print(f"Game: {gid}   mode: {mode}   stat field: {field or '<not given>'}")

    print("── Game folder & route")
    r.check((root / "src" / "games" / gid / "index.ts").is_file(), f"src/games/{gid}/index.ts", f"src/games/{gid}/index.ts missing")
    r.check((root / "src" / "app" / "games" / gid / "page.tsx").is_file(), f"src/app/games/{gid}/page.tsx", f"src/app/games/{gid}/page.tsx missing")
    game_dir = root / "src" / "games" / gid
    if game_dir.is_dir() and any(re.search(r"\.test\.tsx?$", p.name) for p in game_dir.rglob("*")):
        r.info(f"test files present in src/games/{gid} (policy: none unless requested)")

    print("── Registry & discovery")
    r.need(GAMES_TS, f"id: '{gid}'", "GAMES entry (config/games.ts)")
    if mode == "other":
        r.info("not in SCORE_GAMES or MULTIPLAYER_GAMES (fine only for time-trial/stat games like sudoku, minesweeper, wordle)")
    else:
        r.ok(f"listed in {mode.upper()}_GAMES")
    r.check(r.in_block(HOME_PAGE, "const COMPLETED_GAME_IDS", f"'{gid}'"), "COMPLETED_GAME_IDS (app/page.tsx)")
    if r.in_block(HOME_PAGE, "const HOT_GAME_IDS", f"'{gid}'"):
        r.info("featured in HOT_GAME_IDS")
    if r.in_block(HOME_PAGE, "const COMING_SOON_GAMES", f"id: '{gid}'"):
        r.bad("still listed in COMING_SOON_GAMES (remove when graduating)")
    r.need("src/app/games/page.tsx", f"'{gid}':", "GAME_DURATIONS (app/games/page.tsx)")
    r.need("src/components/landing/GameCard3D.tsx", f"'{gid}':", "GAME_DURATIONS (landing/GameCard3D.tsx)")
    r.need("src/components/landing/GameIcons.tsx", f"case '{gid}':", "getGameSvgIcon case (landing/GameIcons.tsx)")
    r.need("src/components/landing/GameVisualGraphic.tsx", f"id === '{gid}'", "preview graphic block (landing/GameVisualGraphic.tsx)")
    r.need("src/components/landing/DailySpotlight.tsx", f"'{gid}':", "DAILY_CHALLENGES (landing/DailySpotlight.tsx)")

    print("── Session & anti-cheat")
    r.check(r.in_block(SESSION_ROUTE, "const VALID_GAMES", f'"{gid}"'), "VALID_GAMES (api/games/session)", "VALID_GAMES (api/games/session/route.ts)")
    if mode != "multiplayer":
        r.need("src/lib/gameSecurity.ts", f"case '{gid}':", "validateGameScore rule (lib/gameSecurity.ts)")

        session_fast = r.has(SESSION_ROUTE, f'gameType === "{gid}"')
        matches_fast = r.has(MATCHES_ROUTE, f'gameType === "{gid}"')
        if session_fast != matches_fast:
            r.bad(f"isFastArcade out of sync: session route={yn(session_fast)}, matches route={yn(matches_fast)}")
        elif session_fast:
            r.info("isFastArcade (raised rate limits) in both routes")

    ttl_entry = rf'^[^\S\n]*"?{key}"?:[^\S\n]*[0-9]'
    server_ttl = r.matches(LIB_SESSION, ttl_entry)
    client_ttl = r.matches(HOOK_SESSION, ttl_entry)
    if server_ttl != client_ttl:
        r.bad(
            f"session TTL out of sync: MAX_SESSION_AGE_MS={yn(server_ttl)} (lib/gameSession.ts)"
            f" vs GAME_TTL_MS={yn(client_ttl)} (hooks/useGameSession.ts)"
        )
    elif server_ttl:
        r.ok("session TTL in both MAX_SESSION_AGE_MS and GAME_TTL_MS")
    else:
        r.info("no custom session TTL (2 h default)")

    lib_progressive = f'"{gid}"' in r.after(LIB_SESSION, "isProgressiveGame =", 2)
    api_progressive = f"'{gid}'" in r.after(SCORE_ROUTE, "isProgressiveGame =", 2)
    if lib_progressive != api_progressive:
        r.bad(f"isProgressiveGame out of sync: lib/gameSession.ts={yn(lib_progressive)}, score route={yn(api_progressive)}")
    elif lib_progressive:
        r.info("progressive game (checkpoint saves with isFinal:false)")

    print("── Database & APIs")
    r.check(
        r.count("src/models/Match.ts", f'"{gid}"') >= 2,
        "Match.ts AllGameType + schema enum",
        f'Match.ts needs "{gid}" in BOTH AllGameType and the gameType enum',
    )
    if mode != "multiplayer":
        r.check(r.in_block(SCORE_ROUTE, "const VALID_GAMES", f"'{gid}'"), "VALID_GAMES (score route)", "VALID_GAMES (api/users/[id]/score/route.ts)")
        r.need(SCORE_ROUTE, f"game === '{gid}'", "update branch (score route)")
    r.need("src/app/api/leaderboard/route.ts", f'game === "{gid}"', "leaderboard query (api/leaderboard/route.ts)")

    if field:
        found = r.count("src/models/User.ts", field)
        r.check(found >= 3, f"User.ts interface + schema + index ({field})", f"User.ts needs {field} in IUser, UserSchema and an index (found {found})")
        r.need("src/app/api/auth/login/route.ts", f"{field}:", "toClientUser field (api/auth/login)")
        r.need("src/components/auth/AuthProvider.tsx", field, "AuthUser field (auth/AuthProvider.tsx)")
        if mode == "multiplayer":
            r.need(MATCHES_ROUTE, field, "stats increment + sanitizeUser (api/matches)")
        else:
            r.need(SCORE_ROUTE, f"{field}: user.{field}", "field returned in score response")
    else:
        r.info("pass the stat field (e.g. bestScoreXyz) to check User.ts / login / AuthProvider / responses")

    print("── Leaderboard UI")
    lb = LEADERBOARD_PAGE
    r.need(lb, f'| "{gid}"', "GameTab union")
    r.need(lb, f'id: "{gid}"', "ALL_GAMES entry")
    r.check(r.matches(lb, rf'^[^\S\n]+"?{key}"?: \('), "GAME_ICONS entry", f"GAME_ICONS entry ({lb})")
    r.check(r.matches(lb, rf'^[^\S\n]+"?{key}"?: [0-9]+,'), "TAB_INDEX entry", f"TAB_INDEX entry ({lb})")
    blocks = r.count(lb, f'activeGame === "{gid}"')
    r.check(blocks >= 3, f"fetch dispatch + podium + table ({lb})", f'need fetch dispatch, podium and table blocks for "{gid}" in {lb} (found {blocks})')
    if field and mode != "multiplayer":
        r.need("src/components/leaderboard/PlayerProfileModal.tsx", field, "profile stat (leaderboard/PlayerProfileModal.tsx)")
    if r.has("src/components/leaderboard/LiveMatchFeed.tsx", f"'{gid}'"):
        r.ok("LiveMatchFeed outcome formatting")
    else:
        r.info("no LiveMatchFeed branch (falls back to generic formatting)")

    if mode == "multiplayer":
        print("── Multiplayer (socket server + match stats)")
        r.need("socket-server/types.ts", f'"{gid}"', "GameType (socket-server/types.ts)")
        r.need("src/types/socket.ts", f'"{gid}"', "GameType mirror (src/types/socket.ts)")
        module_file = next(
            (p for p in (f"socket-server/games/{gid}.ts", f"socket-server/games/{gid}/index.ts") if (root / p).is_file()),
            None,
        )
        r.check(module_file is not None, f"GameModule file ({module_file})",
                f"GameModule file  →  socket-server/games/{gid}.ts or socket-server/games/{gid}/index.ts")
        r.check(r.matches("socket-server/games/index.ts", rf'^\s*"?{re.escape(gid)}"?\s*:'),
                "GameModule registered (socket-server/games/index.ts)",
                f"GameModule registered  →  socket-server/games/index.ts (expected: {gid}: <module> in GAME_MODULES)")
        r.check(r.in_block(MATCHES_ROUTE, "const MULTIPLAYER_GAMES", f'"{gid}"'), "MULTIPLAYER_GAMES (api/matches)", "MULTIPLAYER_GAMES (api/matches/route.ts)")
        r.need(MATCHES_ROUTE, f'gameType === "{gid}"', "wins/total increment branch (api/matches)")
        r.need("src/components/leaderboard/HeadToHeadExplorer.tsx", f'value="{gid}"', "H2H game <option>")
        if r.has("src/components/landing/ActiveRoomsBar.tsx", f"id: '{gid}'"):
            r.ok("ActiveRoomsBar lobby list")
        else:
            r.info("not in ActiveRoomsBar MULTIPLAYER_GAMES (live lobby strip)")

    print("── Workspace hygiene")
    empty_dirs = sorted(
        Path(path).relative_to(root).as_posix()
        for path, subdirs, files in os.walk(root / "src")
        if not subdirs and not files
    )
    if empty_dirs:
        r.info("empty directories (an empty src/app route dir leaves stale .next types → tsc error):")
        for path in empty_dirs:
            print(f"      {path}")

    print()
    if r.missing == 0:
        print(r.paint("All required touchpoints present.", 32))
    else:
        print(r.paint(f"{r.missing} required touchpoint(s) missing.", 31))
    return min(r.missing, 255)


if __name__ == "__main__":
    sys.exit(main())
