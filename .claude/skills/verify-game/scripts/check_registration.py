#!/usr/bin/env python3
"""Audit how completely a game is wired into the Game Portal.

Usage:
    python3 .claude/skills/verify-game/scripts/check_registration.py <game-id> [statField]

Examples:
    python3 .claude/skills/verify-game/scripts/check_registration.py spaceinvaders bestScoreSpaceInvaders
    python3 .claude/skills/verify-game/scripts/check_registration.py caro    # multiplayer: checks caroWins
    python3 .claude/skills/verify-game/scripts/check_registration.py typecomet bestScoreTypeComet --strict

Output: ✔ present · ✘ required touchpoint missing · ⚠ code-rule warning · • optional / informational.
Exit code = number of ✘ (0 = fully wired); with --strict, ⚠ warnings count too (use it for new games).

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
GAME_RULES = "src/config/gameRules.ts"
REPLAY_INDEX = "src/lib/replay/index.ts"
LEADERBOARD_BOARD = "src/components/leaderboard/board.ts"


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
        self.warnings = 0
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

    def warn(self, label: str) -> None:
        print(f"  {self.paint('⚠', 35)} {label}")
        self.warnings += 1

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
        """Lines from the first one containing `start` through the line closing the array literal ('];' or '] as const')."""
        lines: list[str] = []
        for line in self.text(path).split("\n"):
            if lines or start in line:
                lines.append(line)
                if "];" in line or "] as const" in line:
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


# ── Code rules (static scan of the game's own folder + route) ─────────────────

RAW_CTA = re.compile(r"(?<![\w-])(?:hover:)?bg-blue-(?:600|700)(?![\w/])")
GRADIENT = re.compile(r"bg-gradient-to-|<linearGradient|<radialGradient|createLinearGradient|createRadialGradient")
KEYDOWN = re.compile(r"addEventListener\(\s*['\"]keydown['\"]")
TYPING_GUARD = re.compile(r"isTypingTarget|isContentEditable|tagName|instanceof HTML(?:Input|TextArea)Element")
# Vietnamese-only letters (ă â đ ê ô ơ ư + the U+1EA0–U+1EF9 tone block); "×", "é" and pinyin tones pass.
VIETNAMESE = re.compile(r"[ăâđêôơưĂÂĐÊÔƠƯ\u1EA0-\u1EF9]")
EMOJI = re.compile(r"[\U0001F300-\U0001FAFF\u2600-\u27BF]")
AUDIO_EXT = (".mp3", ".wav", ".ogg", ".m4a", ".aac", ".flac")
COMMENT_LINE = re.compile(r"^\s*(//|\*|/\*)")
# `// rules-ok: <reason>` on a line (or the line above) silences the code-rule scan for that line.
PRAGMA = "rules-ok"


def source_files(root: Path, gid: str) -> list[Path]:
    files = [p for p in (root / "src" / "games" / gid).rglob("*") if p.suffix in (".ts", ".tsx")]
    route = root / "src" / "app" / "games" / gid / "page.tsx"
    if route.is_file():
        files.append(route)
    return sorted(files)


def hits(path: Path, pattern: re.Pattern[str], skip_comments: bool = False, limit: int = 3) -> list[int]:
    found: list[int] = []
    lines = path.read_text(encoding="utf-8", errors="replace").split("\n")
    for n, line in enumerate(lines, 1):
        if skip_comments and COMMENT_LINE.match(line):
            continue
        if PRAGMA in line or (n > 1 and PRAGMA in lines[n - 2]):
            continue
        if pattern.search(line):
            found.append(n)
            if len(found) >= limit:
                break
    return found


def check_code_rules(r: Report, root: Path, gid: str) -> None:
    """Design, input and copy rules from CLAUDE.md that a grep can catch. Legacy games will show warnings."""
    print("── Code rules (⚠ = fix in new code; legacy drift is fixed only when touched)")
    files = source_files(root, gid)
    if not files:
        r.info("no source files to scan")
        return
    clean = True

    def rel(p: Path) -> str:
        return p.relative_to(root).as_posix()

    for f in files:
        if lines := hits(f, RAW_CTA):
            clean = False
            r.warn(f"raw bg-blue-600/700 (use bg-cta / hover:bg-cta-hover / text-cta-foreground): {rel(f)}:{','.join(map(str, lines))}")
        if lines := hits(f, GRADIENT, skip_comments=True):
            clean = False
            r.warn(f"gradient in UI or canvas (DESIGN.md: none in new UI): {rel(f)}:{','.join(map(str, lines))}")
        text = f.read_text(encoding="utf-8", errors="replace")
        keydown = hits(f, KEYDOWN)
        if keydown and not TYPING_GUARD.search(text):
            clean = False
            r.warn(f"keydown listener without a typing-target guard (can hijack the LoginModal input): {rel(f)}:{keydown[0]}")
        language_data = gid == "wordchain" or "/words/" in rel(f)  # Word Chain's Vietnamese mode, word lists
        if not language_data and (lines := hits(f, VIETNAMESE, skip_comments=True)):
            clean = False
            r.warn(f"Vietnamese text (shipped copy must be English): {rel(f)}:{','.join(map(str, lines))}")
        if f.suffix == ".tsx" and (lines := hits(f, EMOJI, skip_comments=True)):
            clean = False
            r.warn(f"emoji in JSX (use SVG icons for controls and badges): {rel(f)}:{','.join(map(str, lines))}")

    game_dir = root / "src" / "games" / gid
    tests = [rel(p) for p in game_dir.rglob("*") if re.search(r"\.test\.tsx?$", p.name)]
    if tests:
        clean = False
        r.warn(f"test files (policy: none unless requested): {', '.join(tests)}")
    audio = [rel(p) for d in (game_dir, root / "public" / "games" / gid) if d.is_dir()
             for p in d.rglob("*") if p.suffix.lower() in AUDIO_EXT]
    if audio:
        clean = False
        r.warn(f"audio files (synthesize with Web Audio instead): {', '.join(audio)}")
    if clean:
        r.ok(f"no raw CTA colours, gradients, unguarded keydown, Vietnamese text, emoji, test or audio files ({len(files)} files)")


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
    parser.add_argument("--strict", action="store_true", help="count ⚠ code-rule warnings in the exit code (new games)")
    parser.add_argument("--no-rules", action="store_true", help="skip the code-rule scan")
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
    r.check(
        (root / "src" / "app" / "games" / gid / "opengraph-image.tsx").is_file(),
        f"src/app/games/{gid}/opengraph-image.tsx (link preview)",
        f"src/app/games/{gid}/opengraph-image.tsx missing: copy another game's and change the id (gameOgImage('{gid}'))",
    )

    print("── Registry & discovery")
    r.need(GAMES_TS, f"id: '{gid}'", "GAMES entry (config/games.ts)")
    if mode == "other":
        r.info("not in SCORE_GAMES or MULTIPLAYER_GAMES (fine only for time-trial/stat games like sudoku, minesweeper, wordle)")
    else:
        r.ok(f"listed in {mode.upper()}_GAMES")
    # The home page counts and lists games straight from GAMES (New arrivals: releasedAt), so it has no per-game list.
    if r.in_block(HOME_PAGE, "const HOT_GAME_IDS", f"'{gid}'"):
        r.info("featured in HOT_GAME_IDS")
    if r.in_block(HOME_PAGE, "const COMING_SOON_GAMES", f"id: '{gid}'"):
        r.bad("still listed in COMING_SOON_GAMES (remove when graduating)")
    r.need("src/app/games/page.tsx", f"'{gid}':", "GAME_DURATIONS (app/games/page.tsx)")
    r.need("src/components/landing/GameCard3D.tsx", f"'{gid}':", "GAME_DURATIONS (landing/GameCard3D.tsx)")
    r.need("src/components/landing/GameIcons.tsx", f"case '{gid}':", "getGameSvgIcon case (landing/GameIcons.tsx)")
    r.need("src/components/landing/GameVisualGraphic.tsx", f"id === '{gid}'", "preview graphic block (landing/GameVisualGraphic.tsx)")
    if mode == "score":
        # A key that is not a valid identifier ('2048') is quoted.
        r.check(
            r.matches("src/config/progression/quests.ts", rf"^[^\S\n]*'?{re.escape(gid)}'?:"),
            "SCORE_TARGETS quest thresholds (config/progression/quests.ts)",
            f"SCORE_TARGETS quest thresholds  →  src/config/progression/quests.ts (expected: {gid}: or '{gid}':)",
        )

    print("── Session & anti-cheat")
    r.check(
        r.in_block(GAME_RULES, "export const SESSION_GAMES", f"'{gid}'"),
        "SESSION_GAMES (config/gameRules.ts)",
        "SESSION_GAMES (config/gameRules.ts): without it no run can start and no score can be saved",
    )
    for route in (SESSION_ROUTE, SCORE_ROUTE, MATCHES_ROUTE):
        if r.matches(route, r"const (VALID_GAMES|isFastArcade|isProgressiveGame)\s*=\s*(\[|new Set|\()"):
            r.bad(f"{route} defines its own game list again: read it from config/gameRules.ts")
    if mode != "multiplayer":
        r.need("src/lib/gameSecurity.ts", f"case '{gid}':", "validateGameScore rule (lib/gameSecurity.ts)")
        if r.in_block(GAME_RULES, "export const FAST_ARCADE_GAMES", f"'{gid}'"):
            r.info("FAST_ARCADE_GAMES (raised session and match rate limits)")
    if r.matches(GAME_RULES, rf"^[^\S\n]*'?{key}'?:[^\S\n]*[0-9A-Z]"):
        r.info("custom token TTL / run age in config/gameRules.ts")
    else:
        r.info("default token TTL (2 h; a run may last 4 h)")
    if r.in_block(GAME_RULES, "export const PROGRESSIVE_GAMES", f"'{gid}'"):
        r.info("progressive game (checkpoint saves with isFinal:false)")
    if r.in_block(GAME_RULES, "export const RESUMABLE_GAMES", f"'{gid}'"):
        r.info("resumable game (a saved run continues with a renewed token)")
    if r.has(REPLAY_INDEX, f"  {key}: verify") or r.has(REPLAY_INDEX, f"  '{gid}': verify"):
        r.info("seeded replay verifier (lib/replay): deal from getSeed() and send the input log")
        if r.has(REPLAY_INDEX, f"  {key}: [") or r.has(REPLAY_INDEX, f"  '{gid}': ["):
            r.ok("replay log fields in LOG_FIELDS (kept out of stored matches)")
        elif any("actionLog" in f.read_text(encoding="utf-8", errors="replace") for f in source_files(root, gid)):
            # Line 98's `actionLog` doubles as a capped audit log that POST /api/matches keeps on purpose.
            r.info("replay input is the `actionLog` audit log (stored capped by POST /api/matches, not in LOG_FIELDS)")
        else:
            r.bad("LOG_FIELDS (lib/replay/index.ts): list the replay-only gameData fields")

    print("── Database & APIs")
    r.check(
        r.count("src/models/Match.ts", f'"{gid}"') >= 2,
        "Match.ts AllGameType + schema enum",
        f'Match.ts needs "{gid}" in BOTH AllGameType and the gameType enum',
    )
    if mode != "multiplayer":
        r.check(gid != "billiards", "SCORE_GAMES (config/gameRules.ts, every session game but billiards)")
        r.check(
            r.in_block(SCORE_ROUTE, "const SCORE_FIELD", f"{gid}:")
            or r.in_block(SCORE_ROUTE, "const SCORE_FIELD", f"'{gid}':")
            or r.has(SCORE_ROUTE, f"case '{gid}'"),
            "atomic write (score route SCORE_FIELD entry or case)",
            f"score route: add '{gid}' to SCORE_FIELD (best score) or a `case '{gid}':` (counters, times)",
        )
    lb = "src/app/api/leaderboard/route.ts"
    r.check(
        r.matches(lb, rf'^\s*["\']?{re.escape(gid)}["\']?\s*:\s*(scoreBoard|duelBoard|\{{)')
        or r.in_block(lb, "const TIME_FIELDS", f"{gid}:")
        or r.has(lb, f'game === "{gid}"'),
        "leaderboard board (api/leaderboard/route.ts)",
        f"leaderboard board  →  {lb} (expected: a `{gid}: scoreBoard(...)` / `duelBoard(...)` entry in SCORE_BOARDS or a TIME_FIELDS entry)",
    )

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
    r.need(LEADERBOARD_BOARD, f"'{gid}'", "BOARD_IDS entry (leaderboard/board.ts)")
    if mode == "multiplayer":
        r.ok("duel boards read wins / win % automatically (leaderboard/board.ts)")
    elif r.has(LEADERBOARD_BOARD, f"case '{gid}'"):
        r.ok("toRow formatting branch (leaderboard/board.ts)")
    else:
        r.info("no toRow case in leaderboard/board.ts (shown as '<score> pts'; add a case for time or extra detail)")
    if field and mode != "multiplayer":
        r.need("src/components/profile/records.ts", field, "profile stat (profile/records.ts)")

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
        r.need(MATCHES_ROUTE, f'{gid}: ["', "STAT_FIELDS entry (api/matches, atomic $inc of wins/total)")
        if r.has("src/components/landing/ActiveRoomsBar.tsx", f"id: '{gid}'"):
            r.ok("ActiveRoomsBar lobby list")
        else:
            r.info("not in ActiveRoomsBar MULTIPLAYER_GAMES (live lobby strip)")

    if not args.no_rules:
        check_code_rules(r, root, gid)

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
    if r.warnings:
        note = "counted in the exit code (--strict)" if args.strict else "not counted; pass --strict for new games"
        print(r.paint(f"{r.warnings} code-rule warning(s) — {note}.", 35))
    failures = r.missing + (r.warnings if args.strict else 0)
    return min(failures, 255)


if __name__ == "__main__":
    sys.exit(main())
