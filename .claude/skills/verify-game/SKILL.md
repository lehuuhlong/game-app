---
name: verify-game
description: Verification gate for Game Portal changes — registration completeness script, TypeScript check, targeted ESLint (npm run lint is broken on Next 16 and linting all of src runs out of memory), production build, socket-server type check, rule checks (gradients, non-English UI text, test files) and a runtime browser checklist at 375 px and desktop. Use after creating or changing any game and before reporting work as done, or when asked to "kiểm tra", "verify", "check lint/build".
argument-hint: "[game-id] [statField]"
---

# Verify a change

Target: $ARGUMENTS

Run what applies, in order, and report each step's actual result. Never claim a step passed without running it; say explicitly what couldn't be run.

## 1. Registration (new or renamed games)

```bash
python3 .claude/skills/verify-game/scripts/check_registration.py <game-id> <statField>
```

✘ lines are required fixes; ⚠ lines are code-rule warnings from a static scan of `src/games/<id>/` + its route (raw `bg-blue-600`, gradients, keydown without a typing guard, Vietnamese text, emoji in JSX, test or audio files); • lines are informational. Exit code = number of ✘; add `--strict` to count ⚠ too — **required for new games**, while legacy games still show drift you fix only when you touch it. A deliberate exception gets `// rules-ok: <reason>` on that line or the line above. Existing examples it already passes for: `spaceinvaders bestScoreSpaceInvaders`, `brickbreaker bestScoreBrickBreaker`, `caro`.

## 2. Types (~5 s)

```bash
npx tsc --noEmit
```

- `.next/types/validator.ts … Cannot find module '../../src/app/[locale]/games/<x>/page.js'` = stale generated route types (an empty or deleted route folder; the registration script lists empty directories under “Workspace hygiene”). Not your bug: remove the empty folder or regenerate (`npx next typegen`), then re-run.
- `.claude/` is not part of the TS program; templates there are `.tmpl` on purpose.

## 3. Lint — only the files you touched

```bash
CHANGED=$( { git diff --name-only --diff-filter=ACMR HEAD; git ls-files --others --exclude-standard; } | grep -E '\.(ts|tsx)$' | grep -v '^socket-server/' | sort -u )
[ -n "$CHANGED" ] && npx eslint $CHANGED
```

CI runs the same rule as a gate: `python3 .claude/skills/verify-game/scripts/lint_delta.py [--base origin/main]` lints the `src/` files changed against the base ref and fails only when a file has more errors than its base version (pre-existing errors pass). Run it locally before pushing to see what CI will say.

- **Never `npm run lint`** — Next 16 removed `next lint` (it fails with "Invalid project directory … /lint").
- **Never `npx eslint src`** — runs out of memory. Folder-level is fine (`npx eslint src/games/<id>`).
- `src/games/spaceinvaders/useSpaceInvadersEngine.ts` alone needs `NODE_OPTIONS=--max-old-space-size=8192` and ~7 min; lint it only if you changed it.
- The config includes React Compiler rules (`react-hooks/refs`, `set-state-in-effect`, `immutability`, `preserve-manual-memoization`). Many existing files already fail them (baseline: most game folders have pre-existing errors). Rule: **introduce no new errors**; mention pre-existing ones in touched files, fix them only if asked.

## 4. Socket server (if `socket-server/` or `src/types/socket.ts` changed)

```bash
cd socket-server && npx tsc --noEmit && cd ..
```

Also diff the mirrored types: `diff <(sed 's/^export //' socket-server/types.ts) <(sed 's/^export //' src/types/socket.ts)` — only comments/order should differ.

## 5. Project rules on the diff

```bash
git diff -U0 HEAD | grep -nE '^\+.*(bg-gradient-|linearGradient|radialGradient)'           # no new gradients in UI
{ git diff --name-only HEAD; git ls-files --others --exclude-standard; } | grep -E '\.test\.(ts|tsx)$'  # no test files
git diff -U0 HEAD -- src | perl -CSD -ne 'print if /^\+/ && /[\x{00C0}-\x{1EF9}]/'           # no Vietnamese/accented UI text
```

(Word Chain's Vietnamese mode and `socket-server/src/data/vietnamese-words.txt` are the only allowed exceptions; translations live in `src/i18n/messages/*.json`, which the check above does not scan.) Also eyeball: English copy, SVG icons instead of emoji controls, `font-mono tabular-nums` on numbers.

Translated UI (anything under `src/i18n/` or a component that calls `useTranslations`): every new string is a key in `en.json` plus the same key in `vi.json`, `zh.json`, `ja.json` and `ko.json`, and the gate passes:

```bash
python3 .claude/skills/verify-game/scripts/check_messages.py   # same keys, {arguments} and <tags> in every language
```

## 6. Production build (structural changes: new routes, API/model edits, before the final report)

```bash
lsof -nP -iTCP:3000 -sTCP:LISTEN   # if a dev server is running, ask before building (both write .next/)
npm run build
```

Needs `.env.local` with `MONGODB_URI` (the module throws at import without it).

## 7. Runtime (browser)

Start `npm run dev` (+ `cd socket-server && npm run dev` for multiplayer, + `/api` needs MongoDB). If a browser tool is available (Claude in Chrome, the built-in browser, or a chrome-devtools MCP) use it; otherwise hand the user this checklist:

- `/games/<id>` at **desktop** and **375 px** wide: no horizontal scroll, arena fits, controls ≥ 44 px, console clean.
- Play: start → move/act → pause (P / tab switch) → resume → lose lives → game over → restart (held Space must not skip the game-over screen) → mute (M) persists after reload.
- Logged in: Network shows `POST /api/games/session` 201, `PATCH /api/users/<id>/score` 200 and one `POST /api/matches` 201; Best updates; `/leaderboard` tab lists the score; profile modal shows the stat; Live Feed shows the run.
- Guest: game over → "Save your score!" modal → typing a name with spaces and the letters R/M/P works → after login the score is saved.
- Landing: `/` and `/games` show the card, icon, duration and animated preview.

## 8. Report

List each step with its real outcome (pass / fail + key output / skipped + reason). Don't call it done while a required step fails.
