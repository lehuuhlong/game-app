---
name: balance-gameplay
description: Tune Game Portal gameplay — difficulty curves, enemy/boss HP and damage, attack telegraphs and fire rates, spawn rates, speeds, power-up drop rates, scoring and combo formulas — while keeping anti-cheat thresholds, daily challenge goals and leaderboards consistent. Use for "cân bằng", "quá khó", "quá dễ", "rebalance", "boss level 10 khó quá", "tăng độ khó", "điểm tăng quá nhanh".
argument-hint: <game-id> <what feels wrong>
---

# Balance gameplay

Request: $ARGUMENTS

## 1. Turn the feeling into a measurable goal

"Level 10 boss is too hard" → e.g. "a decent player beats the Sector-1 boss in 60–90 s while losing ≤ 2 lives". Write the goal, the player skill assumed, and what must **not** change (other levels, controls, score comparability).

## 2. Find the levers

Tunables are often inline magic numbers (Space Invaders' last rebalance `5270a8d` touched an inline `bossHpTable`, projectile speed/radius/damage, `attackTimer` thresholds, warning windows and escort counts inside a 5k-line hook). Grep the update path and list each lever with its current value:

```bash
grep -nE "Timer >= [0-9.]+|[Ss]peed\b.*[0-9]|damage: [0-9]+|hp|HP|Table = \[|spawn|interval|Math\.(min|max)\([0-9.]+" src/games/<id>/*.ts | head -80
```

Typical levers: HP / hits to kill · damage · projectile speed & size · fire interval · **telegraph/warning time** (the fairest knob: more warning ≫ less damage) · minion/escort count · spawn interval · entity speed · gap/size (Flappy: `gapSize = max(120, 166 - score * 1.25)`) · power-up drop rate & duration · lives · scoring per event & combo multipliers.

When you touch a cluster of magic numbers, lift them into a named `CONFIG`/table at the top of the module (`CONFIG.bossHp[sector]`) in the same change — future tuning becomes one-line edits. Don't reformat unrelated code.

## 3. Shape the curve

- Ramp with clamps: `value = clamp(base + (level - 1) * step, min, max)`, or multiplicative per loop (Space Invaders `loopMult = 1 + (loop - 1) * 0.55`).
- Monotonic difficulty within a run; a short breather after bosses/level-ups.
- Change few levers per pass, by bounded steps (±10–30 %), and prefer telegraph/readability fixes over raw stat cuts.
- Keep the first 30 seconds easy — it's where most players quit.

## 4. Keep dependent systems consistent (same change)

- **Anti-cheat** (`src/lib/gameSecurity.ts`): if points per event, combo multipliers or speed changed, recompute max rate, minimum durations and ceilings, and sanity-check them with the `tsx` one-liner from the `score-leaderboard` skill. Otherwise legitimate runs start failing with 400.
- **Quest score targets** (`SCORE_TARGETS` in `src/config/progression/quests.ts`, used by daily/weekly quests, the home page's daily challenge and event leaderboards) and achievement thresholds (`src/config/progression/achievements.ts`) must stay achievable.
- **Copy**: game description / guide text that quotes numbers (lives, levels, timers).
- **Leaderboard fairness**: a scoring change that inflates scores makes old records incomparable — tell the user; never rewrite stored scores.

## 5. Playtest

- `npm run dev`, play the affected section several times; for late content add a **temporary** debug shortcut (e.g. start at level N behind `process.env.NODE_ENV !== 'production'`) and remove it before finishing.
- Watch: time-to-clear, lives lost, whether attacks are readable, frame rate when everything is on screen.

## 6. Report

Before/after table of every lever changed, the goal it serves, anti-cheat/daily-goal adjustments, and how it was playtested (or that it wasn't).
