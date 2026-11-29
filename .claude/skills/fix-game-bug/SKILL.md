---
name: fix-game-bug
description: Root-cause debugging for Game Portal bugs — frozen or stalled game loops, crashes, stuck waves/levels, broken collisions or physics, keyboard/touch input problems, scores not saving (400/403/409), duplicate match records, leaderboard/profile not updating, multiplayer desync or disconnect bugs, audio glitches, memory leaks, hydration warnings. Use for any "fix", "bug", "lỗi", "sửa lỗi", "bị đơ", "bị treo", "không lưu điểm", "crash" request about a game.
argument-hint: <game-id> <symptom>
---

# Fix a game bug

Report: $ARGUMENTS

## Workflow

1. **Pin the symptom**: what happens vs what should, where (game, screen, device), when (always / after X / random), how to reproduce. If the user gave no repro, derive the most likely one from the code and state the assumption.
2. **Find the layer** with the table below, then read the code path end to end — not just grep hits. For very large files (`spaceinvaders/useSpaceInvadersEngine.ts` 5.3k lines, `socket-server/games/monopoly/events.ts` 1k lines) grep for the status machine / event name first, then read the relevant sections fully.
3. **Match against [bug-catalog.md](references/bug-catalog.md)** — most bugs here are one of ~24 recurring classes with known fixes.
4. **Prove the cause** before editing: trace the exact sequence of state changes; reproduce in the dev server when possible; temporary logs use a `[<id>]` prefix and are removed afterwards.
5. **Fix the root cause minimally** in the file's existing style. Add a guard where the class can recur (`Number.isFinite`, mark-dead instead of splice, watchdog, cooldown). No drive-by refactors, no new test files.
6. **Check siblings**: the same bug often exists in other games (e.g. keyboard handlers that hijack the login input). List them in the report; fix them only if asked.
7. **Verify** with the `verify-game` skill (tsc, ESLint on touched files, browser repro if available) and report what was and wasn't verified.

## Where to look

| Symptom | Layer | Start here |
|---|---|---|
| Game freezes / canvas stops animating | engine loop | rAF scheduling, exceptions in the frame, `while` loops, NaN (catalog 1–3) |
| Stuck between waves / level never ends | engine state machine | clear condition, entities that never leave, transition timers (catalog 4–6) |
| Restart / key does the wrong thing, can't type name | input handling | window `keydown` handlers, `e.repeat`, cooldowns, typing targets (catalog 7–8) |
| Score not saved / wrong best shown | component lifecycle + API | save effect, `runId` de-dupe, `useGameSession`, Network tab (catalog 9–14) |
| Leaderboard / profile missing a game | registration | `python3 .claude/skills/verify-game/scripts/check_registration.py <id> <field>` |
| Two match records / opponent stats wrong | multiplayer save | winner-submits rule, fallback timer, `match_saved` (catalog 16) |
| Desync after refresh / opponent never moves | socket server + client listeners | reconnect branch in `join_room`, `.off()` before `.on()`, stale refs (catalog 15, 17) |
| Choppy or slow | performance | use the `optimize-game` skill |
| No sound / clicks / sound stops | audio | AudioContext lifecycle, envelopes, voice count (catalog 19) |
| Console hydration warning | SSR vs client values | localStorage/window read during render (catalog 20) |
| `tsc` error in `.next/types/validator.ts` | stale generated types | catalog 21 |
| Blurry canvas / touch offset | canvas scaling | DPR + pointer mapping (catalog 22) |
| Memory climbs after restarts / route changes | cleanup | catalog 23 |
| Typing game doubles/loses letters, IME, phone keyboard | input handling | catalog 24 |

## Useful commands

```bash
git log --oneline -- src/games/<id>               # what changed recently (regressions)
git log -S '<identifier>' --oneline               # when a symbol appeared/disappeared
grep -n "statusRef.current = " src/games/<id>/*.ts # every state transition
grep -n "splice(" src/games/<id>/*.ts              # mutation-during-iteration suspects
grep -n "setTimeout(" src/games/<id>/*.ts          # untracked timers
```

## Report format

Root cause (one paragraph, with `file:line`) · the fix and why it is minimal · sibling occurrences found · verification performed (commands + results) · anything not verified.
