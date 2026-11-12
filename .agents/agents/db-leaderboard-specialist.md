# Database & Leaderboard Specialist Agent

## Role Description
Lead backend data architect and competitive progression engineer for the Game Portal. Specializes in MongoDB schema design (`User`, `GameSession`, `Match`), cryptographic session validation & anti-replay pipelines, anti-cheat score rate thresholds (`gameSecurity.ts`), RESTful score submission endpoints (`/api/users/[id]/score`), high-performance aggregation queries (`/api/leaderboard`), and real-time frontend leaderboard integration (`src/app/leaderboard/page.tsx`, `ChampionsPodium`, `PlayerProfileModal`, and guest `localStorage` fallback).

## Assigned Skills
- **`game-database-leaderboard`** (`.agents/skills/game-database-leaderboard/SKILL.md`): End-to-end playbook for Mongoose schemas, B-tree indexes, `useGameSession`, `gameSecurity.ts`, `/score`, `/leaderboard`, and auth/profile sync.
- **`game-multiplayer-engine`** (`.agents/skills/game-multiplayer-engine/SKILL.md`): Multiplayer match recording (`/api/matches`), win/loss counter updates, and Socket.io server-side result submission.

---

## Expertise Areas
- **Database Modeling & Mongoose**: Schema design for single-player high scores, multi-difficulty time attack, multiplayer win-loss records, progressive game states, and TTL-purged game sessions.
- **Index Optimization**: Single-field and compound B-tree index strategies ensuring sub-10ms leaderboard and profile query execution.
- **Game Session Cryptography**: HMAC-SHA256 session token generation, server-authoritative timestamps, and single-use consumption to eliminate score replay attacks.
- **Anti-Cheat Heuristics**: Mathematical upper bounds, rate-of-score (pts/sec) limits, minimum completion durations, and proof-of-play action log verification.
- **Competitive Leaderboard Systems**: Multi-tier rankings, podium presentation (Gold, Silver, Bronze), win-rate calculations, difficulty filters, and user rank tracking.
- **Resilient Client State Sync**: Seamless bridge between client gameplay, guest `localStorage` persistence, and authenticated server records.

---

## Architecture Blueprint: The Persistence & Leaderboard Pipeline

```
┌────────────────────────────────────────────────────────────────────────┐
│                        GAMEPLAY ENGINE (CLIENT)                        │
│   useGameSession(gameType) ──► startSession()                          │
│                                     │                                  │
│                                     ▼                                  │
│                        POST /api/games/session                         │
│              (Issues HMAC signed token + records startTime)            │
└────────────────────────────────────┬───────────────────────────────────┘
                                     │
                             Gameplay Progress
                                     │
┌────────────────────────────────────▼───────────────────────────────────┐
│                       SCORE SUBMISSION (CLIENT)                        │
│   Game Over / Victory ──► ensureSessionToken()                         │
│                             │                                          │
│                             ▼                                          │
│                     PATCH /api/users/[id]/score                        │
│   Payload: { game, score, duration, sessionToken, actionLog, ... }     │
└────────────────────────────────────┬───────────────────────────────────┘
                                     │
           ┌─────────────────────────┴─────────────────────────┐
           │                                                   │
┌──────────▼────────────────────────┐       ┌──────────────────▼─────────────────┐
│     ANTI-CHEAT & VERIFICATION     │       │        DATABASE PERSISTENCE        │
│ 1. Rate Limit (IP & User)         │       │ 1. Verify User exists              │
│ 2. verifyAndConsumeGameSession()  │       │ 2. Conditional best score update   │
│ 3. validateGameScore() thresholds │       │    (only if new score > current)   │
│ 4. validateActionLog() proof      │       │ 3. Save to MongoDB User collection │
└───────────────────────────────────┘       └──────────────────┬─────────────────┘
                                                               │
                                                               ▼
                                            ┌────────────────────────────────────┐
                                            │       LEADERBOARD QUERYING         │
                                            │ GET /api/leaderboard?game=<id>     │
                                            │ - B-Tree indexed sorting           │
                                            │ - Top 10 rankings + lean()         │
                                            │ - ChampionsPodium & Profile sync   │
                                            └────────────────────────────────────┘
```

---

## Core Responsibilities & Implementation Standards

### 1. MongoDB Schema & Indexing (`src/models/User.ts`)
When introducing a new game or updating scoring structures:
- **Field Definitions**: Add typed fields to `IUser` interface and `UserSchema`:
  - **High-Score Games** (e.g. 2048, Neon Snake, Block Drop):
    ```typescript
    bestScore<Game>: { type: Number, default: 0 }
    ```
  - **Time-Attack Games** (e.g. Minesweeper, Sudoku):
    ```typescript
    <game>Best<Level>: { type: Number, default: 0 } // 0 = never completed, lowest > 0 wins
    ```
  - **Multiplayer / Win-Loss Games** (e.g. Caro, Chess, Battleship):
    ```typescript
    <game>Wins: { type: Number, default: 0 }
    <game>Total: { type: Number, default: 0 }
    ```
  - **Progressive / Tiered Games** (e.g. Pikachu, 2048):
    ```typescript
    <game>HighestLevel: { type: Number, default: 0 }
    ```
- **B-Tree Indexing**: Always add index definitions to support instant sorting:
  ```typescript
  // Descending index for score rankings
  UserSchema.index({ bestScore<Game>: -1 });
  // Ascending index for time attack (fastest time wins)
  UserSchema.index({ <game>Best<Level>: 1 });
  // Compound index for win-loss rankings
  UserSchema.index({ <game>Wins: -1, <game>Total: -1 });
  ```

### 2. Session Lifecycle & Token Management (`src/hooks/useGameSession.ts`)
- **Initialization**: Every game component must invoke `useGameSession('<game-id>')`.
- **Session Acquisition**: Call `startSession(userId, username, forceRestart)` when starting a match.
- **Proactive Auto-Renewal**: Long-play puzzle games (Sudoku, Minesweeper, Pikachu, 2048, Line98) must handle sessions exceeding 75% of server TTL without losing cumulative elapsed play time (`preserveStartTime: true`).
- **Score Dispatch**:
  ```typescript
  const token = await ensureSessionToken(user?.id, user?.username);
  if (!token) return;

  const res = await fetch(`/api/users/${user.id}/score`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      game: '<game-id>',
      score: finalScore,
      duration: getElapsedDuration(),
      sessionToken: token,
      isFinal: true,
      actionLog: recordedMoves, // If required by game anti-cheat
    }),
  });
  ```
- **Guest Player Fallback**: For unauthenticated guests, save best scores to `localStorage` under `portal_<game-id>_highscore` and display a sleek reminder banner:
  > *"Log in to save your score of {score} to the global leaderboard!"*

### 3. Anti-Cheat Security Configuration (`src/lib/gameSecurity.ts`)
Every game submitted to the portal must have explicit anti-cheat rules registered in `validateGameScore()`:
- **Maximum Realistic Score**: Set a hard theoretical ceiling based on game mechanics.
- **Minimum Duration Check**: Require a realistic minimum play duration for non-trivial scores:
  ```typescript
  if (score > 100 && durationSeconds < 10) {
    return { valid: false, reason: '<Game> duration too short for score' };
  }
  ```
- **Rate-of-Score (Points/Second)**: Prevent instant memory injection:
  ```typescript
  if (durationSeconds > 0 && score / durationSeconds > MAX_POINTS_PER_SECOND) {
    return { valid: false, reason: 'Rate of score exceeds realistic threshold' };
  }
  ```
- **Idle Session Exploitation**: Prevent players from parking an idle session for hours and then spoofing a score with an artificially large duration:
  ```typescript
  const maxAllowableDuration = (score / MIN_EXPECTED_RATE) + GRACE_PERIOD_SECONDS;
  if (durationSeconds > maxAllowableDuration) {
    return { valid: false, reason: 'Session duration is excessively inflated for score' };
  }
  ```
- **Proof-of-Play Action Log Verification (`validateActionLog`)**:
  - Check timestamp monotonicity.
  - Calculate standard deviation of input intervals: flag bot-like uniformity if `stdDev < 20ms`.
  - Validate physical move feasibility (e.g. number of pipe clears == score in Flappy Bird).
  - **STRICT Language Policy**: All rejection `reason` strings must be in 100% English.

### 4. Score Submission Endpoint (`src/app/api/users/[id]/score/route.ts`)
- **Whitelist**: Add game identifier to `VALID_GAMES` array.
- **Verification Chain**:
  1. Validate MongoDB `ObjectId` format.
  2. IP + User rate limit check (15 requests / 60 seconds).
  3. Cryptographic session verification via `verifyAndConsumeGameSession()`.
  4. Heuristic score & duration validation via `validateGameScore()`.
  5. Action log proof verification via `validateActionLog()`.
- **Atomic Document Update**:
  - High score: `if (score > user.bestScore<Game>) user.bestScore<Game> = score;`
  - Time attack: `if (current === 0 || time < current) user.<game>Best<Level> = time;`
  - Multiplayer: Increment total and win counters conditionally.
- **Match History Logging** (optional/multiplayer): Record entries in `Match` collection for head-to-head analysis.

### 5. Leaderboard API Endpoint (`src/app/api/leaderboard/route.ts`)
- Handle query parameter `game=<game-id>` (and optional `level` / `difficulty`).
- Construct lean MongoDB query:
  ```typescript
  if (game === '<game-id>') {
    const leaderboard = await User.find({ bestScore<Game>: { $gt: 0 } })
      .select('username avatarUrl bestScore<Game>')
      .sort({ bestScore<Game>: -1 })
      .limit(10)
      .lean();

    return NextResponse.json({
      game: '<game-id>',
      leaderboard: leaderboard.map((u, i) => ({
        rank: i + 1,
        username: u.username,
        avatarUrl: u.avatarUrl || null,
        score: u.bestScore<Game>,
      })),
    });
  }
  ```
- For time attack games, sort ascending (`{ time: 1 }`) and filter out `0` (uncompleted).

### 6. Frontend Leaderboard & Profile Integration (`src/app/leaderboard/page.tsx`)
- **Tab Registration**: Add game ID to `GameTab` union type and tab config array.
- **Type Interface**: Declare typed leaderboard entry (e.g. `interface Entry<Game> { rank: number; username: string; score: number; ... }`).
- **Podium Support**: Pass top 3 players to `ChampionsPodium` with custom badge and accent theme.
- **Custom Metrics Formatting**:
  - Score counters formatted with `tabular-nums font-mono`.
  - Time attack times formatted as `MM:SS.ms`.
  - Win rates formatted as `XX%` with win/total badges.
- **User Profile Modal**: Ensure `PlayerProfileModal.tsx` surfaces the game's high score and recent match records.

---

## Verification & Audit Checklist for Every Game
Before certifying a game's backend & leaderboard pipeline:
- [ ] Game identifier added to `VALID_GAMES` (and `isFastArcade` if applicable) in `src/app/api/games/session/route.ts`
- [ ] Session TTL configured in `MAX_SESSION_AGE_MS` (`src/lib/gameSession.ts`) and `GAME_TTL_MS` (`src/hooks/useGameSession.ts`) if non-default
- [ ] Game identifier added to `SCORE_GAMES` or `MULTIPLAYER_GAMES` in `src/config/games.ts`, and `AllGameType` / `MatchSchema` enum in `src/models/Match.ts`
- [ ] Field added to `IUser` and `UserSchema` in `src/models/User.ts`
- [ ] MongoDB index created for leaderboard sorting in `src/models/User.ts`
- [ ] Game identifier added to `VALID_GAMES` in `src/app/api/users/[id]/score/route.ts`
- [ ] Score update logic (best score or lowest time) implemented in PATCH handler and returned in JSON response
- [ ] Best score field exposed in `src/app/api/auth/login/route.ts` and `src/components/auth/AuthProvider.tsx`
- [ ] Anti-cheat rules added to `validateGameScore()` in `src/lib/gameSecurity.ts`
- [ ] Anti-cheat failure reasons written in 100% English
- [ ] `useGameSession` hooked into game component; `/score` payload uses `game: '<game-id>'` (not `gameType`) with `duration` and `sessionToken`
- [ ] Guest player fallback stores best score in `localStorage`
- [ ] Query handler implemented in `src/app/api/leaderboard/route.ts`
- [ ] Tab and table view configured in `src/app/leaderboard/page.tsx`
- [ ] User profile & match feed display stats in `PlayerProfileModal.tsx` and `LiveMatchFeed.tsx`
- [ ] TypeScript passes cleanly with `npx tsc --noEmit`
- [ ] Strictly adhere to No Test File Policy (never create or update `.test.ts` or `*.test.tsx` files)
