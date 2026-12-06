#!/usr/bin/env python3
"""ESLint gate that adds no errors: lint the changed files and compare with the base branch.

Usage:
    python3 .claude/skills/verify-game/scripts/lint_delta.py [--base origin/main] [files...]

Many files carry ESLint errors from before the current rules, so "zero errors" would fail
almost any change that touches them. This gate fails only when a changed file has MORE errors
than the same file on the base ref (a new file starts from zero). Warnings are reported, not
counted. `npx eslint src` runs out of memory, so only the changed files are linted.

Without file arguments it takes the src/ files changed between the base ref and HEAD plus
uncommitted edits. The base version is linted through `--stdin --stdin-filename`, so the same
config applies to both.

Output: ✔ no new errors · ✘ more errors than the base · • info. Exit code = files with more errors.
Standard library only. Python 3.9+ on macOS, Linux and Windows (Windows: `py -3 ...`).
"""

from __future__ import annotations

import argparse
import json
import shutil
import subprocess
import sys
from pathlib import Path

LINTED = (".ts", ".tsx", ".js", ".jsx", ".mjs")
CHUNK = 40
# The React Compiler rules of eslint-plugin-react-hooks cannot analyse the 5,400-line Space
# Invaders engine hook: over 6 GB of memory and 7 minutes, more than a CI runner has. Files this
# long are linted on their own with those rules off (rules-of-hooks and exhaustive-deps stay on).
HUGE_LINES = 3000
COMPILER_RULES = (
    "static-components", "use-memo", "void-use-memo", "preserve-manual-memoization",
    "incompatible-library", "immutability", "globals", "refs", "set-state-in-effect",
    "error-boundaries", "purity", "set-state-in-render", "unsupported-syntax", "config", "gating",
)
NO_COMPILER = [arg for rule in COMPILER_RULES for arg in ("--rule", f"react-hooks/{rule}: off")]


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


def git(root: Path, *args: str, stdin: bytes | None = None) -> subprocess.CompletedProcess:
    return subprocess.run(["git", *args], cwd=root, capture_output=True, input=stdin)


def changed_files(root: Path, base: str) -> list[str]:
    names: set[str] = set()
    diff = git(root, "diff", "--name-only", "--diff-filter=ACMR", f"{base}...HEAD")
    if diff.returncode != 0:
        sys.exit(f"error: cannot diff against {base} (fetch it first: git fetch origin main)")
    names.update(diff.stdout.decode().split())
    names.update(git(root, "diff", "--name-only", "--diff-filter=ACMR", "HEAD").stdout.decode().split())
    names.update(git(root, "ls-files", "--others", "--exclude-standard").stdout.decode().split())
    return sorted(n for n in names if n.startswith("src/") and n.endswith(LINTED) and (root / n).is_file())


def eslint_cmd() -> list[str]:
    npx = shutil.which("npx") or shutil.which("npx.cmd")
    if not npx:
        sys.exit("error: npx not found (install Node.js and run npm ci)")
    return [npx, "--no-install", "eslint", "--format", "json"]


def parse(stdout: bytes) -> list[dict]:
    try:
        return json.loads(stdout.decode("utf-8", errors="replace") or "[]")
    except ValueError:
        return []


def is_huge(path: Path) -> bool:
    with open(path, "rb") as f:
        return sum(1 for _ in f) > HUGE_LINES


def extra_rules(root: Path, path: str) -> list[str]:
    return NO_COMPILER if is_huge(root / path) else []


def lint_head(root: Path, files: list[str]) -> dict[str, dict]:
    results: dict[str, dict] = {}
    huge = [f for f in files if is_huge(root / f)]
    normal = [f for f in files if f not in huge]
    batches = [(NO_COMPILER, [f]) for f in huge]
    batches += [([], normal[i : i + CHUNK]) for i in range(0, len(normal), CHUNK)]
    for extra, chunk in batches:
        proc = subprocess.run([*eslint_cmd(), *extra, "--", *chunk], cwd=root, capture_output=True)
        reports = parse(proc.stdout)
        if not reports and proc.returncode not in (0, 1):
            sys.exit(f"error: eslint failed:\n{proc.stderr.decode(errors='replace')[-2000:]}")
        for report in reports:
            rel = Path(report["filePath"]).resolve().relative_to(root).as_posix()
            results[rel] = report
    return results


def base_errors(root: Path, base: str, path: str) -> int:
    shown = git(root, "show", f"{base}:{path}")
    if shown.returncode != 0:
        return 0  # new file
    proc = subprocess.run(
        [*eslint_cmd(), *extra_rules(root, path), "--stdin", "--stdin-filename", path],
        cwd=root,
        capture_output=True,
        input=shown.stdout,
    )
    reports = parse(proc.stdout)
    return sum(r.get("errorCount", 0) for r in reports)


def main() -> int:
    use_utf8_output()
    parser = argparse.ArgumentParser(description="ESLint on changed files; fail only on errors the base did not have.")
    parser.add_argument("--base", default="origin/main", help="ref to compare against (default: origin/main)")
    parser.add_argument("files", nargs="*", help="files to check (default: changed src/ files)")
    args = parser.parse_args()
    root = find_root()

    files = sorted({Path(f).as_posix() for f in args.files}) if args.files else changed_files(root, args.base)
    if not files:
        print(f"  • no changed lintable files under src/ against {args.base}")
        return 0
    print(f"── ESLint on {len(files)} changed file(s), compared with {args.base}")
    head = lint_head(root, files)
    worse = 0
    for path in files:
        report = head.get(path)
        if report is None:
            print(f"  • {path}: ignored by the ESLint config")
            continue
        if is_huge(root / path):
            print(f"  • {path}: over {HUGE_LINES} lines, linted without the React Compiler rules")
        now = report.get("errorCount", 0)
        warnings = report.get("warningCount", 0)
        before = base_errors(root, args.base, path) if now else 0
        tail = f", {warnings} warning(s)" if warnings else ""
        if now > before:
            worse += 1
            print(f"  ✘ {path}: {now} error(s), {before} on {args.base}{tail}")
            for msg in report.get("messages", []):
                if msg.get("severity") == 2:
                    print(f"      {msg.get('line')}:{msg.get('column')}  {msg.get('ruleId')}  {msg.get('message')}")
        elif now:
            print(f"  ✔ {path}: {now} pre-existing error(s), none added{tail}")
        else:
            print(f"  ✔ {path}: clean{tail}")
    print()
    print("No new ESLint errors." if not worse else f"{worse} file(s) gained ESLint errors.")
    return min(worse, 255)


if __name__ == "__main__":
    sys.exit(main())
