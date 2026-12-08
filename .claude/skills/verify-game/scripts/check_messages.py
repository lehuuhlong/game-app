#!/usr/bin/env python3
"""Interface translations gate: every language file matches the English source.

Usage:
    python3 .claude/skills/verify-game/scripts/check_messages.py [--allow-missing]

English (`src/i18n/messages/en.json`) is the source language. For every other locale in
`src/i18n/config.ts` this checks that the file:
  - parses as JSON and is an object;
  - has every English key (a missing key falls back to English at runtime, so `--allow-missing`
    turns these into warnings while a translation catches up) and no key English lacks;
  - keeps the same value shape (text, list of the same length, or group);
  - uses the same ICU arguments ({name}) and rich-text tags (<b>…</b>) as English, so a
    translation can never drop a number or break a styled span.
It also checks that every game in `src/config/games.ts` has `games.<id>.description` in English.

Output: ✔ ok · ✘ error · ! warning. Exit code = number of errors.
Standard library only. Python 3.9+ on macOS, Linux and Windows (Windows: `py -3 ...`).
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
MESSAGES = ROOT / "src" / "i18n" / "messages"
CONFIG = ROOT / "src" / "i18n" / "config.ts"
GAMES = ROOT / "src" / "config" / "games.ts"

TAG = re.compile(r"</?([A-Za-z][\w-]*)>")


def flatten(tree: object, prefix: str = "") -> dict[str, object]:
    """Leaf values by dotted key; lists stay whole (they are compared item by item)."""
    out: dict[str, object] = {}
    if isinstance(tree, dict):
        for key, value in tree.items():
            path = f"{prefix}.{key}" if prefix else str(key)
            if isinstance(value, dict):
                out.update(flatten(value, path))
            else:
                out[path] = value
    return out


def shape(value: object) -> str:
    if isinstance(value, str):
        return "text"
    if isinstance(value, list):
        return f"list[{len(value)}]"
    return type(value).__name__


def arguments(text: str) -> set[str]:
    """ICU argument names: "{count}", "{n, number}", and those of plural/select branches.
    Branch bodies ("{kind, select, Tier {Tier} other {Stage}}") are message text, not
    arguments, so they are scanned as text."""
    names: set[str] = set()
    i = 0

    def message(stop_at_close: bool) -> None:
        nonlocal i
        while i < len(text):
            ch = text[i]
            if ch == "{":
                i += 1
                argument()
            elif ch == "}" and stop_at_close:
                i += 1
                return
            else:
                i += 1

    def argument() -> None:
        nonlocal i
        end = i
        while end < len(text) and text[end] not in ",}":
            end += 1
        name = text[i:end].strip()
        if re.fullmatch(r"[A-Za-z_]\w*", name):
            names.add(name)
        i = end
        if i < len(text) and text[i] == "}":
            i += 1
            return
        i += 1  # the comma after the name
        end = i
        while end < len(text) and text[end] not in ",}":
            end += 1
        kind = text[i:end].strip()
        i = end
        if kind not in ("plural", "select", "selectordinal") or i >= len(text) or text[i] == "}":
            depth = 1
            while i < len(text) and depth:
                depth += {"{": 1, "}": -1}.get(text[i], 0)
                i += 1
            return
        i += 1  # the comma after the type
        while i < len(text):
            ch = text[i]
            if ch == "{":
                i += 1
                message(True)
            elif ch == "}":
                i += 1
                return
            else:
                i += 1

    message(False)
    return names


def tokens(text: str) -> tuple[set[str], set[str]]:
    return arguments(text), set(TAG.findall(text))


def locales() -> list[str]:
    match = re.search(r"LOCALES\s*=\s*\[([^\]]*)\]", CONFIG.read_text(encoding="utf-8"))
    if not match:
        raise SystemExit(f"✘ LOCALES not found in {CONFIG.relative_to(ROOT)}")
    return re.findall(r'"([a-z-]+)"', match.group(1))


def load(locale: str) -> dict:
    path = MESSAGES / f"{locale}.json"
    data = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(data, dict):
        raise ValueError("top level is not an object")
    return data


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("--allow-missing", action="store_true", help="report missing keys as warnings")
    args = parser.parse_args()

    errors = 0
    warnings = 0

    def error(msg: str) -> None:
        nonlocal errors
        errors += 1
        print(f"✘ {msg}")

    def warn(msg: str) -> None:
        nonlocal warnings
        warnings += 1
        print(f"! {msg}")

    try:
        english = flatten(load("en"))
    except (OSError, ValueError) as exc:
        print(f"✘ en.json: {exc}")
        return 1

    games_src = GAMES.read_text(encoding="utf-8")
    registry = games_src[games_src.index("export const GAMES") : games_src.index("export const MULTIPLAYER_GAMES")]
    for game_id in re.findall(r"^\s{4}id:\s*['\"]([^'\"]+)['\"]", registry, re.M):
        if f"games.{game_id}.description" not in english:
            error(f"en.json: games.{game_id}.description is missing (registry game)")

    for locale in locales():
        if locale == "en":
            continue
        try:
            translated = flatten(load(locale))
        except (OSError, ValueError) as exc:
            error(f"{locale}.json: {exc}")
            continue
        before = errors
        for key, source in english.items():
            if key not in translated:
                (warn if args.allow_missing else error)(f"{locale}.json: missing {key}")
                continue
            value = translated[key]
            if shape(value) != shape(source):
                error(f"{locale}.json: {key} is {shape(value)}, English is {shape(source)}")
                continue
            pairs = zip(source, value) if isinstance(source, list) else [(source, value)]
            for src, dst in pairs:
                if not isinstance(src, str) or not isinstance(dst, str):
                    continue
                (src_args, src_tags), (dst_args, dst_tags) = tokens(src), tokens(dst)
                if src_args != dst_args:
                    error(f"{locale}.json: {key} arguments {sorted(dst_args)} ≠ English {sorted(src_args)}")
                if src_tags != dst_tags:
                    error(f"{locale}.json: {key} tags {sorted(dst_tags)} ≠ English {sorted(src_tags)}")
                if not dst.strip():
                    error(f"{locale}.json: {key} is empty")
        for key in translated.keys() - english.keys():
            error(f"{locale}.json: {key} is not in en.json")
        if errors == before:
            print(f"✔ {locale}.json: {len(translated)} keys match en.json")

    print(f"{len(english)} English keys · {errors} error(s) · {warnings} warning(s)")
    return errors


if __name__ == "__main__":
    sys.exit(main())
