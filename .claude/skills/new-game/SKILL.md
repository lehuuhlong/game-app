---
name: new-game
description: Build a brand-new Game Portal game end to end — engine hook, canvas/DOM component, Web Audio sounds, route page, landing card/icon/animated preview, session + anti-cheat + MongoDB + leaderboard wiring, and Socket.io for multiplayer. Use whenever the user asks to add, create, scaffold or "graduate" a game (e.g. "tạo game mới", "thêm game", "làm game thủ thành", "add a tower defense game", or graduating an entry from `COMING_SOON_GAMES`).
argument-hint: <game-id> [concept / genre]
---

# New Game — end-to-end workflow

Request: $ARGUMENTS

A score game touches **~22 existing files, the five message files and 7 new ones**. Missing one fails silently (wrong icon, 500 on match save, score never stored), so work through every step and finish with the registration checker.

## 0. Non-negotiables

- **English source, translated interface.** Code, comments, logs, anti-cheat reasons, registry tags and the registry description are English. Every string a player sees comes from the message files through next-intl: `games.<id>.description` and `play.<id>` (+ the shared `play.common`) in `src/i18n/messages/en.json`, with the same keys in `vi.json`, `zh.json`, `ja.json` and `ko.json`. Never a hard-coded string in the component. The game title stays English. Canvas text is translated at draw time (pass the engine a labels object, like Egg Pop or Keystroke Comet) while the engine keeps English strings. Reply to the user in their own language.
- **Original game**: genre and mechanics are fine; names, characters, art and levels are our own. Name it like the repo does ("Neon Maze Muncher", "Cyber Tank 1990", "Retro Block Drop") — never a commercial title.
- **No test files** unless the user asks. **No audio files** (Web Audio only). **No thumbnail files** (preview lives in `GameVisualGraphic.tsx`).
- **Design**: the "Vở ô li" notebook (DESIGN.md, `game-ui-polish` skill). The page is paper, with an ink title, red-pen HUD boxes and sticky-note rules and results. Only a play area drawn for a dark ground sits in a `data-surface="arena"` `.screen`. No UI gradients, glass, glows or emoji icons.

## 1. Pin down the spec (ask only what you can't infer)

- `game-id`: lowercase letters/digits, no separators (`towerdefense`). `PascalName` (`TowerDefense`). Title. If it is in `COMING_SOON_GAMES` (`src/app/[locale]/page.tsx`), reuse that id/title/description.
- **Persistence category** — decides the wiring:

| Category | Examples to copy | Metric | User field(s) |
|---|---|---|---|
| **A. Score** (higher wins) | `typecomet`, `neonsnake`, `spaceinvaders` | best score | `bestScore<Pascal>` (index `-1`) |
| **A+ Progressive score** (checkpoint saves in one run) | `tankbattle`, `mazemuncher` (level clears), `brickbreaker`, `2048`, `pikachu` | best score | same + `PROGRESSIVE_GAMES` (`config/gameRules.ts`) |
| **B. Time-trial per difficulty** (lower wins) | `nonogram` (score + times), `minesweeper`, `sudoku` | fastest time per level | `<prefix>BestEasy/Medium/Hard` (0 = never won, index `1`) |
| **C. Multiplayer** (wins / total) | `caro`, `chess`, `battleship`, `billiards` | wins, win rate | `<id>Wins`, `<id>Total` |

Default to **A**. For **C**, also load the `multiplayer-socket` skill.

## 2. Write a short design brief (in your reply, not a file)

Core loop · **what makes it ours** (the twist that separates it from the best-known game of the genre) · controls (keyboard **and** touch) · status machine (`IDLE → PLAYING ⇄ PAUSED → GAME_OVER`, plus e.g. `STAGE_CLEAR`) · scoring formula with **max realistic points/second** and **minimum seconds to reach a big score** (feeds anti-cheat) · difficulty ramp · power-ups · sound list · typical session length (feeds session TTL) · HUD fields · screen palette (inside the `.screen`; the page around it stays paper) · the player-facing strings (they become `play.<id>` keys).

## 3. Scaffold from the templates

```bash
python3 .claude/skills/new-game/scripts/scaffold.py <game-id> <PascalName> "<Title>" <statField>
# e.g. python3 .claude/skills/new-game/scripts/scaffold.py towerdefense TowerDefense "Neon Bastion" bestScoreTowerDefense
```

Creates `src/games/<id>/{types.ts, sounds.ts, use<Name>Engine.ts, Game<Name>.tsx, index.ts}` and `src/app/[locale]/games/<id>/{page.tsx, opengraph-image.tsx}` (the link-preview image, drawn by `src/lib/og.tsx` from the registry entry and the `GameIcons.tsx` icon; never overwrites; rejects titles with quotes, backslashes, braces or angle brackets, and turns `'` into `’`). It also adds the English copy, `games.<id>.description` and the `play.<id>` block the component reads, to `src/i18n/messages/en.json` (refusing if either key exists). Fill in its `__…__` placeholders, add a key for every string you add, and translate the same keys into `vi.json`, `zh.json`, `ja.json` and `ko.json`: `check_messages.py` fails until they match (`--allow-missing` while drafting). The generated files pass the repo's ESLint (React Compiler rules) as-is, and `tsc` as soon as `<statField>` is added to `AuthUser` in the registration step (until then tsc reports it missing — expected). Keep their structure:

- **Refs for the hot path, React state only for the HUD** (`syncHud()` on events + every 120 ms while playing).
- **One rAF loop**, scheduled at the top of `frame()` inside `try/catch`; cancelled in cleanup; effect deps are stable `useCallback`s.
- **dt in seconds, clamped** (`maxDt`), all speeds in px/s. Fixed logical canvas (`V_WIDTH × V_HEIGHT`), DPR-backed, CSS-scaled to the container.
- **Entities get `dead = true`** and arrays are compacted once per frame — never `splice` from helpers while a loop iterates. `Number.isFinite` guards on positions/velocities.
- **Input**: keyboard handler ignores typing targets (the guest `LoginModal` input), ignores `e.repeat`, `preventDefault` for Space/Arrows; 750 ms restart cooldown after game over; pause on `visibilitychange`; clear keys on `blur`; on-screen controls call `pressKey()`.
- **Persistence**: `useGameSession('<id>')` → fresh token per run → `PATCH /api/users/:id/score` with `game: '<id>'` → `POST /api/matches`; guest gets `LoginModal` and the pending score is saved after login.
- localStorage keys: `<id>-high-score`, `<id>-sound-muted`.

Then replace the placeholder "dodge" gameplay with the real game. Enemies, pathfinding, telegraphed attacks and bosses: start from **[ai-patterns.md](references/ai-patterns.md)**. Keep the hook under ~800 lines: put level data, collision math, AI and drawing helpers in sibling modules (`levels.ts`, `physics.ts`, `render.ts`). The 5.3k-line Space Invaders hook needs an 8 GB heap and ~7 min just to lint — don't repeat that. Copy the module split of the newest games instead: `tankbattle/` (`config` · `levels` · `simulation` · `physics` · `combat` · `ai` · `boss` · `hazards` · `render*`), `mazemuncher/` (`config` · `maze` · `walker` · `ai` · `render`) and `typecomet/` (`waves` · `typing` · `words/<lang>` · `render`) — each keeps its engine hook at ~800 lines with every tunable in one `CONFIG`.

DOM/grid games (puzzles like 2048, sudoku, nonogram) skip the canvas: keep logic in a `use<Name>Logic.ts` reducer-style hook, render cells with `React.memo`, and reuse the same session/score lifecycle from the component template.

## 4. Register the game everywhere

Follow **[touchpoints.md](references/touchpoints.md)** row by row for your category. Mirror the closest existing game — `grep -rn "spaceinvaders" src` shows every site for a score game; `nonogram` for time-trial; `billiards`/`caro` for multiplayer.

## 5. Anti-cheat rule

Add `case '<id>':` to `validateGameScore` in `src/lib/gameSecurity.ts`, derived from the brief (method + template in the `score-leaderboard` skill). A missing case means **no protection** (default `valid: true`).

## 6. Verify (`verify-game` skill)

```bash
python3 .claude/skills/verify-game/scripts/check_registration.py <id> <statField> --strict   # exit 0: all touchpoints + no ⚠ code-rule warnings
npx tsc --noEmit
npx eslint src/games/<id> src/app/[locale]/games/<id> <other changed files>        # never `npm run lint`
```

Then `npm run build` and a browser pass (desktop + 375 px): start, pause, die, game over, restart, mute, logged-in save (PATCH 200 + POST /api/matches 201), leaderboard tab, profile modal, guest login prompt.

## 7. Report back

Files created/edited, the anti-cheat thresholds and why, controls, what was verified (commands + results) and what was not (e.g. no browser available).
