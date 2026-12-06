---
name: score-leaderboard
description: Game Portal persistence & fair-play layer — HMAC game sessions (useGameSession), PATCH /api/users/[id]/score, POST /api/matches, anti-cheat rules in src/lib/gameSecurity.ts, MongoDB User/Match fields + indexes, leaderboard API/UI and player profile stats. Use when adding or changing scoring or leaderboards, when scores don't save or are rejected (400/403/409/429), when calibrating anti-cheat thresholds, or for "bảng xếp hạng", "lưu điểm", "điểm không lưu", "chống gian lận".
argument-hint: <game-id> [what to change or the error you see]
---

# Scores, sessions, anti-cheat & leaderboards

Request: $ARGUMENTS

## How a score travels

```
Game<Pascal>.tsx ──useGameSession('<id>').startSession()──▶ POST /api/games/session   (stateless HMAC, no DB write)
   │  run ends (GAME_OVER / checkpoint)
   ├─ ensureSessionToken() ─▶ PATCH /api/users/:userId/score  { game, score|time, duration, isFinal, sessionToken, …extra }
   │        └─ verifyAndConsumeGameSession → validateGameScore → (validateActionLog) → User.save() → returns all stat fields
   └─ POST /api/matches { gameType, players[], duration, gameData, sessionToken }   → Match doc (Live feed, profile history, H2H)
refreshUser({ <field> }) → AuthProvider state + localStorage 'game-portal-user' + 'userProfileUpdated' event
```

## Run tokens — `src/lib/gameSession.ts`, `src/hooks/useGameSession.ts`, `src/config/gameRules.ts`

- Token (v2) = `v2.<base64url claims>.<HMAC>`: key id, token id (`s`), **run id** (`r`), game, owner (userId or `guest`), **run start**, issue time, expiry and the run's **seed**. Signed with a key derived from `GAME_SESSION_SECRET` (HKDF, purpose `session`); `GAME_SESSION_SECRET_PREVIOUS` keeps tokens signed before a rotation valid. Issuing is pure CPU; a `GameSession` doc is written only when a token is **consumed**. Old 4-part v1 tokens are accepted until 2027-01-15.
- All per-game rules are in **`src/config/gameRules.ts`** (one place): `SESSION_GAMES`, `SCORE_GAMES`, `FAST_ARCADE_GAMES`, `PROGRESSIVE_GAMES`, `RESUMABLE_GAMES`, `TOKEN_TTL_MS` (default 2 h) and `RUN_MAX_AGE_MS` (default 2 × TTL). The client learns the lifetime from `expiresAt` in the response; nothing is mirrored in the browser.
- `POST /api/games/session` starts a run; `POST /api/games/session/renew` gives a fresh token for the **same run** (same run id, start and seed), even after the old token expired, until the run reaches its maximum age. The hook renews in the background at 75 % of the lifetime, and when a guest run's player signs in (the run moves to the account; an account's run never moves to another).
- Owner: the `gp_auth` cookie when present, else the body `userId`. A `guest` token can be recorded for any account (that is how a guest's pending score is saved after they log in from `LoginModal`).
- One token supports one `score` claim **and** one `match` claim (`scoreSubmitted` / `matchSubmitted`) → submit the score first, then the match, with the same token. A run is also recorded once: a renewed token of a run whose match or final score is already recorded gets 409.
- **Progressive games** (`PROGRESSIVE_GAMES`) may submit many scores per token while `isFinal: false`; the `isFinal: true` submission closes it.
- Client lifecycle (`useGameSession(gameId)`): `startSession(id, name, true)` **when a new run begins** (it deals the seed: `getSeed()`), `startSession(id, name)` when the signed-in user changes (rebinds the same run), `ensureSessionToken()` right before submitting, `startSession(id, name, true, true)` to renew the same run (retry once on 403/409), `resumeSession(token)` to continue a saved run (resumable games). Never force a new token mid-run: the server clock would restart and rate checks would reject the run.

## Seeded replay — `src/lib/replay/`

- Turn-based games (2048, Line 98, Sudoku, Nonogram, Minesweeper, Wordle, Lattice Burst, Block Drop) deal from the run's seed (`createRng(seed, stream)` in `src/lib/seededRandom.ts`) and send an input log (`moves`, `actionLog`, `entries`, `filled`, `actions`, `guesses`+`proof`, `log`+`origin`, `locks`). The game's rules module (`src/games/<id>/engine.ts` or similar) is pure and shared with its verifier in `src/lib/replay/verifiers/`, which replays the log and compares score/result.
- `REPLAY_MODE`: `shadow` (default; mismatches are logged as `[replay] mismatch game=… where=… run=…`), `enforce` (mismatch → 400 with the reason), `off`. Runs whose token has no seed (v1) are skipped. Watch the shadow logs before enforcing.
- Wordle never sends the answer to the client for a saved game: `POST /api/games/wordle/guess` checks each guess against `HMAC(seed key, runId)` and returns a signed proof chain.
- New log fields go into `LOG_FIELDS` (replay index) so they are left out of stored `Match` documents.
- Never draw from a seeded Rng inside a React state updater (StrictMode calls updaters twice → the deal diverges from the server's); keep authoritative state in refs or create a fresh Rng from `(seed, stream)` per use.

## Score route — `src/app/api/users/[id]/score/route.ts`

- Body key is **`game`** (not `gameType`). Rate limit: 15 req/min per user+IP.
- Score = `body.score`, else `body.time`. The **whole body** is passed to `validateGameScore` as `extraData` (so `level`, `kills`, `lines`, `accuracy`… sent top-level are visible to rules).
- Duration = the server's run clock (now − run start, kept across renewals). Resumable games use `max(server, min(body.duration, run max age))`; v1 tokens keep the old rule.
- Seeded games: `checkReplay()` runs after the session check (see Seeded replay).
- Action-log proof of play: required for `flappybird` (score > 5, pipe/flap events) and `line98` (score > 200, moves). Model new high-stakes games on `validateActionLog`.
- Updates only ever raise a best score (or lower a best time); totals (`wordleTotal`, `<id>Total`) increment per submission.
- **Writes are atomic**: `$max` for best scores, `$inc` for counters, a conditional `updateOne` (`$or: [missing, <= 0, > time]`) for best times. Never `findById` → compare → `save()`: two submissions arriving together would overwrite each other. `POST /api/matches` follows the same rule for win/total stats.

## Designing an anti-cheat rule — `src/lib/gameSecurity.ts`

Derive every number from the game's real mechanics and leave a 2–3× safety margin: a false positive deletes a real player's record, a rare cheater only ranks high.

1. **Hard ceiling**: highest score reachable in a very long, perfect session.
2. **Max rate**: max points per event × max events per second → reject `score / duration > maxRate`.
3. **Minimum duration** for big scores (stepped like `line98`/`spaceinvaders`).
4. **Idle-session cap** for continuously moving games (flappybird/trex/neonsnake): reject durations far longer than the score could take.
5. **Consistency** with extra fields the client sends (kills vs score, lines vs level, level vs score).
6. Time-trial games: per-difficulty humanly-impossible minimum times + a maximum (e.g. 4 h).

```ts
    case '<id>': {
      // <Title>: <pts per event> pts per <event>, at most ~<n> events/s even with power-ups.
      if (score > 2_000_000) {
        return { valid: false, reason: '<Title> score exceeds maximum realistic threshold' };
      }
      if (score > 5_000 && durationSeconds < 10) {
        return { valid: false, reason: 'Duration too short for <Title> score' };
      }
      if (durationSeconds > 0 && score / durationSeconds > 400) {
        return { valid: false, reason: 'Rate of score exceeds maximum realistic threshold for <Title>' };
      }
      const level = Number(extraData.level ?? 1);
      if (Number.isFinite(level) && score > level * 20_000) {
        return { valid: false, reason: '<Title> score is inconsistent with the level reached' };
      }
      return { valid: true };
    }
```

Sanity-check thresholds against a few realistic runs without writing a test file (`tsx` ships with the socket server's dev dependencies; run `cd socket-server && npm install` once if missing):

```bash
socket-server/node_modules/.bin/tsx -e "import { validateGameScore } from './src/lib/gameSecurity'; console.log(validateGameScore('<id>', 12000, 95, { level: 4 }))"
```

When scoring or speed is rebalanced, recalibrate the rule in the same change (`balance-gameplay` skill). Never "fix" rejections by deleting the rule — `brickbreaker` currently has no validation at all; that is a known gap, not a pattern.

## Database — `src/models/User.ts`, `src/models/Match.ts`

- Naming: new score games use `bestScore<Pascal>`; time-trials `<prefix>Best<Easy|Medium|Hard>` (0 = never won); multiplayer `<id>Wins` / `<id>Total`. Older games have legacy names (`pikachuBestScore`, `aimTrainerBestScore`, `bestScoreFlappy`) — don't rename existing fields, it would orphan stored data.
- Index every leaderboard field (`-1` for scores, `1` for times, compound `{wins:-1,total:-1}`).
- `Match.gameType` is an enum: add new ids to both the TS union and the schema array.
- Every new field must also be returned by the score route response, `toClientUser` (login route) and typed in `AuthUser`.
- **Avatars**: `User.avatarUrl` holds the image (`select: false`). API responses expose `avatarUrl: avatarSrc(user)` (`src/lib/avatar.ts`), the cacheable URL `/api/users/<id>/avatar?v=<avatarVersion>`; queries select `avatarVersion`, never `avatarUrl`. Uploads are resized client-side (`src/lib/resizeAvatar.ts`, 256 px WebP) and capped at `MAX_AVATAR_CHARS`.
- **Match duplicates**: a verified session token is single-use (`GameSession.matchSubmitted`), so token-bearing solo posts skip the 30 s window; tokenless solo posts dedupe only an identical result (same names + score). Signed results are unique in the database (`uniq_duel_signature`, `uniq_signed_signature`); a lost insert race (E11000) returns the stored match. Existing databases need `npm run migrate:match-indexes -- --apply` once.

## Leaderboard & profile

- API `GET /api/leaderboard?game=<id>[&level=]` returns the top 10 with `$gt: 0` filters.
- UI lives in `src/components/leaderboard/`: `board.ts` (which games have a board and how a row reads), `ChampionStage.tsx` (Rankings), `Rivalry.tsx` (Head-to-head), `Results.tsx` (Match history); `src/app/leaderboard/page.tsx` only holds the tabs and sends player clicks to the profile page `/players/[username]` (data + per-game record builders in `src/components/profile/records.ts`). Exact snippets: `.claude/skills/new-game/references/touchpoints.md` §5.

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| 400 `Invalid or missing gameType` on session start | id missing from `SESSION_GAMES` (`config/gameRules.ts`) | add it |
| 400 `Invalid game type` on PATCH | id not in `SCORE_GAMES`, or client sent `gameType` | add / send `game` |
| 400 with an English reason | anti-cheat rule rejected the run | recalibrate thresholds from mechanics; check `duration` units (seconds) |
| 403 `Game session has expired…` | token past its lifetime and the background renewal did not run (tab asleep) | renew the run: `startSession(id, name, true, true)`; raise `TOKEN_TTL_MS` if runs are long |
| 403 `This run is too old…` | run older than `RUN_MAX_AGE_MS` | raise it in `gameRules.ts` if real runs last that long |
| 400 rate rejection right after a restart | a new token was forced mid-run (server clock restarted) | force a new token only when a run begins |
| 400 with a replay reason (enforce) / `[replay] mismatch` log (shadow) | client rules and engine diverged, a seeded Rng drawn in a React updater, or a forged log | reproduce with the logged run; keep rules in the shared engine module |
| 403 `Invalid session signature` | token issued for another `gameType` (e.g. copied hook with old id) | fix the id passed to `useGameSession` |
| 409 `Score has already been recorded…` | second submit with one token or one run (double effect, missing new token per run, progressive game sent `isFinal: true` early) | de-dupe by `runId`, a new token per run, checkpoints use `isFinal: false` |
| 429 | rate limits (15/min score, 25–60/min matches, 60–120/min sessions, 60/min renewals) | throttle client; consider `FAST_ARCADE_GAMES` |
| `POST /api/matches` 500 | id not in `Match.ts` enum | add to union + enum |
| Saved but UI still shows old best | field not in score response / `toClientUser` / `AuthUser`, or `refreshUser` not called | wire the field through |
| Leaderboard tab missing / empty | UI registration incomplete, or `$gt: 0` filter with no data | run `check_registration.py`; play one logged-in run |
| Guest score lost after login | no pending-score effect | copy the template's `pendingGuestScoreRef` flow |

## Known caveats (mention, don't silently change)

- Passwordless auth: the score route trusts the `:id` path param plus a valid (possibly guest) token.
- `GameSession` docs expire after 2 h (`createdAt` TTL) while some sessions may live 4–24 h, so a consumed long-lived token could be replayed after 2 h. Impact is low (bests only rise) but don't extend TTLs casually.
- `src/app/api/leaderboard/route.ts` has duplicate (dead) `neonsnake`/`blockdrop` branches.
