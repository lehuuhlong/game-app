#!/usr/bin/env python3
"""Scaffold a new Game Portal game from the templates in this skill's assets/ folder.

Usage:
    python3 .claude/skills/new-game/scripts/scaffold.py <game-id> <PascalName> "<Title>" <statField>

Example:
    python3 .claude/skills/new-game/scripts/scaffold.py tankbattle TankBattle "Cyber Tank 1990" bestScoreTankBattle

Creates src/games/<id>/{types.ts, sounds.ts, use<Name>Engine.ts, Game<Name>.tsx, index.ts}
and src/app/[locale]/games/<id>/{page.tsx, opengraph-image.tsx}, adds the English copy
(games.<id>.description and play.<id>) to src/i18n/messages/en.json, then lists the
placeholders left to fill in by hand. Never overwrites existing files or message keys. It does NOT register the game anywhere: follow
references/touchpoints.md for that, then run verify-game/scripts/check_registration.py.

Standard library only. Python 3.9+ on macOS, Linux and Windows (Windows: `py -3 ...`).
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

TEMPLATE_DIR = Path(__file__).resolve().parents[1] / "assets"  # <skill>/scripts/ → <skill>/assets/
REPO_MARKER = Path("src", "config", "games.ts")
AUTH_PROVIDER = Path("src", "components", "auth", "AuthProvider.tsx")
MESSAGES_DIR = Path("src", "i18n", "messages")
MESSAGES_TEMPLATE = "messages.en.json.tmpl"  # {"description": …, "play": {…}} for games.<id> / play.<id>
TRANSLATIONS = ("vi", "zh", "ja", "ko")

PLACEHOLDER = re.compile(r"__(GAME_ID|Name|TITLE|STAT_FIELD)__")
LEFTOVER = re.compile(r"__[A-Z_]+__|TODO\(game\)")

# The title is pasted into comments, a single-quoted TS string, JSX text and a
# double-quoted JSX attribute; any of these characters would break one of them.
TITLE_FORBIDDEN = frozenset('"`\\{}<>')


def use_utf8_output() -> None:
    """Windows pipes default to the ANSI code page; the output contains characters like ’ and —."""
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


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Create the six starter files of a new Game Portal game from the new-game templates.",
        epilog='example: %(prog)s tankbattle TankBattle "Cyber Tank 1990" bestScoreTankBattle',
    )
    parser.add_argument("game_id", metavar="game-id", help="lowercase letters and digits, e.g. tankbattle")
    parser.add_argument("name", metavar="PascalName", help="e.g. TankBattle")
    parser.add_argument("title", metavar="Title", help='display title, e.g. "Cyber Tank 1990"')
    parser.add_argument("stat_field", metavar="statField", help="camelCase User field, e.g. bestScoreTankBattle")
    args = parser.parse_args()

    if not re.fullmatch(r"[a-z0-9]+", args.game_id):
        parser.error("game-id must be lowercase letters/digits only (e.g. tankbattle)")
    if not re.fullmatch(r"[A-Z][A-Za-z0-9]*", args.name):
        parser.error("PascalName must be PascalCase (e.g. TankBattle)")
    if not re.fullmatch(r"[a-z][A-Za-z0-9]*", args.stat_field):
        parser.error("statField must be camelCase (e.g. bestScoreTankBattle)")

    title = args.title.strip()
    if not title or any(ch < " " for ch in title):
        parser.error("Title must be a single non-empty line")
    blocked = sorted(TITLE_FORBIDDEN.intersection(title))
    if blocked:
        parser.error(f"Title cannot contain {' '.join(blocked)} (it is pasted into TS strings and JSX)")
    # Titles end up inside single-quoted TS strings and JSX text: use a typographic apostrophe.
    args.title = title.replace("'", "’")
    return args


def main() -> int:
    use_utf8_output()
    args = parse_args()
    root = find_root()

    def rel(path: Path) -> str:
        return path.relative_to(root).as_posix()

    game_dir = root / "src" / "games" / args.game_id
    route_dir = root / "src" / "app" / "[locale]" / "games" / args.game_id
    plan = [
        ("types.ts.tmpl", game_dir / "types.ts"),
        ("sounds.ts.tmpl", game_dir / "sounds.ts"),
        ("engine-hook.ts.tmpl", game_dir / f"use{args.name}Engine.ts"),
        ("component.tsx.tmpl", game_dir / f"Game{args.name}.tsx"),
        ("index.ts.tmpl", game_dir / "index.ts"),
        ("page.tsx.tmpl", route_dir / "page.tsx"),
        ("opengraph-image.tsx.tmpl", route_dir / "opengraph-image.tsx"),
    ]

    existing = [dst for _, dst in plan if dst.exists()]
    if existing:
        for dst in existing:
            print(f"refusing to overwrite existing {rel(dst)}", file=sys.stderr)
        return 1

    values = {
        "GAME_ID": args.game_id,
        "Name": args.name,
        "TITLE": args.title,
        "STAT_FIELD": args.stat_field,
    }
    # Render everything before writing anything, so a missing template leaves no half-made game.
    rendered = []
    for template, dst in plan:
        with open(TEMPLATE_DIR / template, encoding="utf-8", newline="") as f:  # keep line endings as-is
            text = f.read()
        rendered.append((dst, PLACEHOLDER.sub(lambda m: values[m.group(1)], text)))

    # English copy for the new game: games.<id>.description and play.<id> in en.json.
    en_path = root / MESSAGES_DIR / "en.json"
    with open(TEMPLATE_DIR / MESSAGES_TEMPLATE, encoding="utf-8") as f:
        copy_text = PLACEHOLDER.sub(lambda m: values[m.group(1)], f.read())
    copy = json.loads(copy_text)
    messages = json.loads(en_path.read_text(encoding="utf-8"))
    taken = [f"{group}.{args.game_id}" for group in ("games", "play") if args.game_id in messages.get(group, {})]
    if taken:
        for key in taken:
            print(f"refusing to overwrite existing key {key} in {rel(en_path)}", file=sys.stderr)
        return 1
    messages.setdefault("games", {})[args.game_id] = {"description": copy["description"]}
    messages.setdefault("play", {})[args.game_id] = copy["play"]

    game_dir.mkdir(parents=True, exist_ok=True)
    route_dir.mkdir(parents=True, exist_ok=True)
    for dst, text in rendered:
        with open(dst, "x", encoding="utf-8", newline="") as f:  # "x" = fail instead of overwriting
            f.write(text)
        print(f"created {rel(dst)}")
    en_path.write_text(json.dumps(messages, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"added games.{args.game_id} and play.{args.game_id} to {rel(en_path)}")

    leftovers = [
        f"{rel(dst)}:{number}:{line}"
        for dst, text in rendered
        for number, line in enumerate(text.splitlines(), 1)
        if LEFTOVER.search(line)
    ] + [
        f"{rel(en_path)} ({key}): {line.strip()}"
        for key, line in (("games." + args.game_id, copy["description"]),)
        + tuple((f"play.{args.game_id}.{k}", v) for k, v in copy["play"].items())
        if LEFTOVER.search(line)
    ]
    print()
    print("Placeholders / TODOs left to fill in by hand:")
    print("\n".join(leftovers) if leftovers else "  (none)")
    print()
    try:
        field_known = args.stat_field in (root / AUTH_PROVIDER).read_text(encoding="utf-8")
    except OSError:
        field_known = False
    if not field_known:
        print(f"Note: tsc reports '{args.stat_field}' missing on AuthUser until you register it (touchpoints.md §4).")
    others = ", ".join(f"{lang}.json" for lang in TRANSLATIONS)
    print(f"Translate games.{args.game_id} and play.{args.game_id} into {others} (same keys and {{arguments}});")
    print("  check_messages.py fails until then (pass --allow-missing while drafting).")
    print("Next: register the game (.claude/skills/new-game/references/touchpoints.md), then run")
    print(f"  python3 .claude/skills/verify-game/scripts/check_registration.py {args.game_id} {args.stat_field}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
