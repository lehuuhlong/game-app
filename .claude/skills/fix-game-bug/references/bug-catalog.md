# Bug catalog — recurring bug classes in this repo

Each entry: **symptom → cause → fix**, with the commit or file where it happened. Check these before inventing a new theory.

## Game loop & simulation

### 1. Exception inside the frame kills the loop (total freeze)

- **Symptom**: canvas stops; HUD frozen; an error once in the console.
- **Cause**: `requestAnimationFrame(loop)` is called at the *end* of the frame, so any throw stops scheduling forever.
- **Fix**: schedule first, then `try { … } catch (err) { console.error('[<id>] frame error', err) }` (Space Invaders `7d7641e`; the new-game engine template does this). Still fix the underlying exception.

### 2. Mutating an array while something iterates it

- **Symptom**: random `TypeError: Cannot read properties of undefined`, entities skipped or hit twice.
- **Cause**: a helper (explosion, wave clear, power-up) `splice`s `projectilesRef.current` while the outer update loop is iterating it → indexes shift.
- **Fix**: never splice from helpers; set `dead = true` (or move the entity off-screen) and compact once per frame with `filter`; guard `if (!p) continue;`. Only splice inside the loop that owns the index, iterating backwards (Space Invaders `7d7641e`).

### 3. NaN / Infinity propagation and runaway loops

- **Symptom**: entities vanish, freeze, or the tab hangs.
- **Cause**: division by a zero duration, `Math.tan` near ±π/2, angle normalisation with `while (diff > Math.PI) diff -= 2π` (never ends for `Infinity`), NaN positions spreading through collisions.
- **Fix**: `Math.atan2(Math.sin(d), Math.cos(d))` for normalisation; `Number.isFinite` guards with safe fallbacks on positions, velocities, durations and angles; never loop unbounded on a float (Space Invaders `7d7641e`, `ce71981`).

### 4. Level never clears (stall)

- **Symptom**: wave/level counter stuck, empty screen, nothing happens.
- **Cause**: the clear condition counts entities that can never be destroyed or leave (asteroid fragments flying upward, enemies parked off-screen, unbreakable bricks counted as remaining).
- **Fix**: enforce invariants (minimum downward velocity, clamp positions, exclude unbreakables), plus watchdogs: if the screen has no targets for > 3 s → purge stragglers and advance; if a transition flag is stuck > 3.2 s → force the next wave (Space Invaders `ce71981`, `f4f109c`; Brick Breaker filters `type !== 'unbreakable'`).

### 5. Premature wave skip

- **Symptom**: a wave ends before it starts / mini-events (UFO) never appear.
- **Cause**: "level complete" evaluated while spawns are still pending (only on-screen enemies counted).
- **Fix**: track spawn quotas / pending spawns and require `pending === 0 && alive === 0` (Space Invaders `96587f5`).

### 6. Timers that outlive the run

- **Symptom**: after restart, stray bullets/effects from the previous run appear, or state flips unexpectedly.
- **Cause**: bare `setTimeout` inside game logic (e.g. boss skill follow-ups around `useSpaceInvadersEngine.ts:2870`) are not cleared on reset/unmount and only partially guarded.
- **Fix**: prefer in-loop timers (accumulate `dt` in entity/state fields). If you must use `setTimeout`, store the id in a ref, clear it in `reset` and in the effect cleanup, and check the `runId` captured at scheduling time before acting.

## Input

### 7. Held or fast keys skip Game Over (score never saved)

- **Cause**: Space is held for firing; at game over the same key immediately restarts → a new run replaces the finished one before the save effect runs.
- **Fix**: 750 ms restart cooldown after `GAME_OVER`, ignore `e.repeat` (Brick Breaker `9b1ca61`).

### 8. Global key handlers hijack text inputs

- **Symptom**: while typing in a text field on a game page (the game-over "Save your score" `LoginModal`, the Navbar login modal, the profile username field) spaces/arrows don't type, and letters fire game shortcuts (e.g. in Brick Breaker R restarts the run, M toggles mute; in Flappy Bird Space/W flap).
- **Cause**: `window.addEventListener('keydown', …)` handlers call `preventDefault()` and act on keys without checking `e.target`. Handlers without a typing-target guard (as of 2026-11): 2048, battleship, billiards, blockdrop, brickbreaker, eggpop, flappybird, neonsnake, spaceinvaders, sudoku, trex (impact varies per game); mazemuncher, tankbattle, typecomet, wordle and nonogram already guard. Re-check with `grep -rLE "isTypingTarget|tagName" $(grep -rlE "addEventListener\\(['\"]keydown" src/games)`.
- **Fix**: first line of the handler: `if (isTypingTarget(e.target)) return;` (input/textarea/select/contentEditable — helper in the engine template).

## Saving scores & stats

### 9. Score-save race conditions

- **Causes**: the save effect re-runs (deps change) → double PATCH → 409; restart before the async save finishes → values read after `await` belong to the next run; guest logs in after game over → score dropped.
- **Fix** (Brick Breaker `9b1ca61`, mirrored in the component template): de-dupe with a ref keyed by `runId` (+ stage for checkpoints); capture score/level **before** any `await`; force a new session per run; retry once with a renewed token on 403/409; keep a pending guest score and submit it when `user.id` appears.

### 10. Session expired on long runs

- **Cause**: the token passed its lifetime while the background renewal could not run (tab asleep, offline), or the run passed `RUN_MAX_AGE_MS` ("This run is too old…").
- **Fix**: renew the same run before saving with `startSession(id, name, true, true)` (renewal works on an expired token until the run's maximum age); give long games a `TOKEN_TTL_MS` / `RUN_MAX_AGE_MS` entry in `src/config/gameRules.ts`.

### 10b. Rate rejection ("…physically impossible") right after starting

- **Cause**: duration is the server's run clock since the run's first token. A game that forces a new token mid-run (`startSession(…, true)` on pause/resume, a phase change or a continue) restarts that clock, so the run looks too fast.
- **Fix**: force a new token only when a new run begins; a coin continue keeps the run's token.

### 10c. `[replay] mismatch` in logs (or 400 with `REPLAY_MODE=enforce`)

- **Cause**: the client's rules and the shared engine diverged (logic added in the component instead of `engine.ts`), a seeded Rng drawn inside a React state updater (StrictMode runs it twice, so the deal shifts), a piece/action applied twice in one frame, or a forged log.
- **Fix**: replay the run with the game's `replay…()` function from the logged seed and log; move rules into the engine; compute state outside updaters (refs) or build a fresh `createRng(seed, stream)` per draw.

### 11. 409 "Score has already been recorded"

- **Cause**: two score submissions with one token (or one run: a renewed token cannot record a finished run again) in a non-progressive game, or a progressive game sent `isFinal: true` on a checkpoint.
- **Fix**: a new token per run; checkpoints send `isFinal: false`; add the game to `PROGRESSIVE_GAMES` in `src/config/gameRules.ts`.

### 12. Anti-cheat rejects legitimate scores (400 + reason)

- **Cause**: scoring or speed was rebalanced but `validateGameScore` thresholds were not; or duration was sent in ms instead of seconds.
- **Fix**: recalibrate from mechanics (`score-leaderboard` skill). Don't delete the rule.

### 13. `POST /api/matches` 500

- **Cause**: the id is missing from the `Match.ts` enum (Mongoose validation error).

### 14. Saved but the UI shows a stale best / 0

- **Cause**: the stat field is missing from the score route response, `toClientUser` (login route), `AuthUser`, `MERGE_MAX_FIELDS` in `src/components/profile/records.ts`, or `refreshUser` isn't called after a successful save (`a1e17a1` synced local and DB highs).

## Multiplayer

### 15. Stale closures / duplicate listeners

- **Cause**: socket handlers registered once read old React state; re-joining adds a second set of listeners.
- **Fix**: mirror values in refs (`userRef`, `boardRef`, `refreshUserRef`), call `.off(event)` before `.on(event)` in `setupSocket` (`f0a3918`, `306c399`).

### 16. Duplicate or missing match records

- **Fix**: only the winner (host on draw) submits; the loser's 6 s fallback is cancelled by `match_saved`; keep `gameData.roomId` + `moves` so the server de-dupes (`88223b1`, `e12b34c`).

### 17. Desync after refresh / reconnect

- **Fix**: server re-sends state to a socket re-joining with the same username; the client must treat `*_game_started` as both "start" and "resync" (`0ecf0f9`). Optimistic UI must reconcile with the server result (`eb5588e`, Battleship `localShotsRef`).

### 18. Turn/word logic diverges between client and server

- **Fix**: the server is the source of truth for validity and turns; the client only renders server state (`52589af`).

## Platform

### 19. Audio problems

- No sound on first play → `AudioContext` created/resumed outside a user gesture; call `unlockAudio()` from Start. Clicks → missing gain envelope. Sound dies after a while → a new `AudioContext` per effect (browsers cap them) or nodes never disconnected. Distortion → too many simultaneous voices; throttle repeats.

### 20. Hydration mismatch warnings

- **Cause**: reading `localStorage` / `window` during render or in a `useState` initializer (server renders 0, client renders the stored value).
- **Fix**: hydrate on the first animation frame or in an event callback (engine template), or `suppressHydrationWarning` on the single element that differs.

### 21. `tsc` fails in `.next/types/validator.ts`

- **Symptom**: `Cannot find module '../../src/app/[locale]/games/<x>/page.js'`.
- **Cause**: stale generated route types for a route folder that is now empty or deleted (the registration script lists empty directories).
- **Fix**: delete the empty folder, or regenerate (`npx next typegen`) / `rm -rf .next/types`. Not a source bug.

### 22. Blurry canvas or touch lands in the wrong place

- **Fix**: back the canvas with `devicePixelRatio` (cap 2) + `ctx.setTransform(dpr,…)`; map pointers with `(clientX - rect.left) / rect.width * V_WIDTH`; `touch-none` on the canvas; pointer capture for drags.

### 23. Leaks after restarts or navigation

- Checklist: `cancelAnimationFrame` in cleanup; every `addEventListener` has a matching remove; `ResizeObserver.disconnect()`; intervals/timeouts cleared; Three.js geometries/materials/renderer `dispose()` (if a Three.js scene is added); Matter.js `World.clear` + `Engine.clear` (`billiards/usePhysicsEngine.ts`); `socket.disconnect()` on unmount.

### 24. Typing games: doubled or lost letters, IME, mobile keyboard

- **Symptom**: each letter counts twice on Android, Japanese/Chinese input commits garbage, the phone keyboard never opens, browser shortcuts (Ctrl+R) get eaten.
- **Cause**: the game listens to both `keydown` and the mobile `<input>`'s `input` event and handles the same key twice; `keydown` fires with `isComposing`/`keyCode 229` during IME composition; a canvas cannot focus a soft keyboard.
- **Fix** (`typecomet/useTypeCometEngine.ts`): skip `keydown` while `e.isComposing || e.keyCode === 229`; let a transparent `<input>` over the arena forward `input` text, and de-dupe it against the last `keydown` within `CONFIG.keydownDedupeMs`; exempt only the game's own input from `isTypingTarget`; ignore keys with Ctrl/Meta/Alt.
