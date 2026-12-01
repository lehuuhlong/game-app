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

## Session tokens — `src/lib/gameSession.ts`, `src/hooks/useGameSession.ts`

- Token = `sessionId.startMs.userSegment.hmac` (userSegment = userId or `guest`). Issuing is pure CPU; the `GameSession` doc is created only when the token is **consumed**.
- One token supports one `score` claim **and** one `match` claim (separate flags `scoreSubmitted` / `matchSubmitted`) → submit score first, then the match, with the same token.
- **Progressive games** (`isProgressiveGame`: pikachu, 2048, brickbreaker, tankbattle, mazemuncher) may submit many scores per token while `isFinal: false`; the `isFinal: true` submission closes it. The list exists in **two** places: `lib/gameSession.ts` and the score route.
- **Expiry**: `MAX_SESSION_AGE_MS` (server) and `GAME_TTL_MS` (client, renews at 75 %) must match; default 2 h. Renew mid-run with `startSession(id, name, true, true)` (`preserveStartTime`) so duration checks still see the full run.
- Client lifecycle (see the `new-game` component template or `GameBrickBreaker.tsx`): `startSession()` on mount → `startSession(…, true)` when `runId` changes → `ensureSessionToken()` right before submitting → retry once with a renewed token on 403/409.
- A `guest` token can be claimed by any userId — that is how a guest's pending score is saved after they log in from `LoginModal`.

## Score route — `src/app/api/users/[id]/score/route.ts`

- Body key is **`game`** (not `gameType`). Rate limit: 15 req/min per user+IP.
- Score = `body.score`, else `body.time`. The **whole body** is passed to `validateGameScore` as `extraData` (so `level`, `kills`, `lines`, `accuracy`… sent top-level are visible to rules).
- Duration = server-elapsed seconds; for `isPuzzleOrLongGame` it is `max(server elapsed, body.duration)`.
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
| 400 `Invalid or missing gameType` on session start | id missing from session route `VALID_GAMES` | add it |
| 400 `Invalid game type` on PATCH | id missing from score route `VALID_GAMES`, or client sent `gameType` | add / send `game` |
| 400 with an English reason | anti-cheat rule rejected the run | recalibrate thresholds from mechanics; check `duration` units (seconds) |
| 403 `Game session has expired…` | run longer than `MAX_SESSION_AGE_MS`, or client/server TTL maps differ | add the game to both maps; renew with `preserveStartTime` |
| 403 `Invalid session signature` | token issued for another `gameType` (e.g. copied hook with old id) | fix the id passed to `useGameSession` |
| 409 `Score has already been recorded…` | second submit with one token (double effect, missing per-run renewal, progressive game sent `isFinal: true` early) | de-dupe by `runId`, renew per run, checkpoints use `isFinal: false` |
| 429 | rate limits (15/min score, 25–60/min matches, 60–120/min sessions) | throttle client; consider `isFastArcade` |
| `POST /api/matches` 500 | id not in `Match.ts` enum | add to union + enum |
| Saved but UI still shows old best | field not in score response / `toClientUser` / `AuthUser`, or `refreshUser` not called | wire the field through |
| Leaderboard tab missing / empty | UI registration incomplete, or `$gt: 0` filter with no data | run `check_registration.py`; play one logged-in run |
| Guest score lost after login | no pending-score effect | copy the template's `pendingGuestScoreRef` flow |

## Known caveats (mention, don't silently change)

- Passwordless auth: the score route trusts the `:id` path param plus a valid (possibly guest) token.
- `GameSession` docs expire after 2 h (`createdAt` TTL) while some sessions may live 4–24 h, so a consumed long-lived token could be replayed after 2 h. Impact is low (bests only rise) but don't extend TTLs casually.
- `src/app/api/leaderboard/route.ts` has duplicate (dead) `neonsnake`/`blockdrop` branches.
