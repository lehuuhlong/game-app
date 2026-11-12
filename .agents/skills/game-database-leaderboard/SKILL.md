---
name: game-database-leaderboard
description: >-
  Use this skill whenever integrating or maintaining score persistence, game sessions, anti-cheat validation,
  and leaderboard systems for any game in the Game Portal. Guides you through Mongoose schema updates in User.ts,
  B-tree index optimization, useGameSession cryptographic lifecycle, anti-cheat rate-of-score rules in gameSecurity.ts,
  PATCH /api/users/[id]/score endpoints, GET /api/leaderboard aggregation queries, and frontend leaderboard views
  with ChampionsPodium and PlayerProfileModal.
---

# Game Database & Leaderboard Integration Skill

This skill provides the definitive engineering playbook for persisting player scores, securing game sessions with cryptographic tokens, preventing automated cheating, and publishing high scores to the global leaderboard.

---

## 1. System Architecture & Data Flow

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

## 2. Step-by-Step Integration Protocol

### Step 1: Update MongoDB Schema (`src/models/User.ts`)

Every game requires typed fields on the `IUser` interface and `UserSchema`:

#### A. Select the Appropriate Field Pattern

| Game Archetype | Interface Property | Schema Definition | Sorting Order |
|---|---|---|---|
| **High Score** (e.g. 2048, Neon Snake, Block Drop) | `bestScore<Game>: number;` | `{ type: Number, default: 0 }` | Descending (`-1`) |
| **Time Attack** (e.g. Minesweeper, Sudoku) | `<game>Best<Level>: number;` | `{ type: Number, default: 0 }` | Ascending (`1`, fastest wins) |
| **Win / Loss Ratio** (e.g. Caro, Chess, Battleship) | `<game>Wins: number;`<br>`<game>Total: number;` | `{ type: Number, default: 0 }`<br>`{ type: Number, default: 0 }` | Compound (`{ wins: -1, total: -1 }`) |
| **Progressive / Levels** (e.g. Pikachu, Nonogram) | `<game>HighestLevel: number;` | `{ type: Number, default: 0 }` | Descending (`-1`) |

#### B. Add B-Tree Indexes
Always add a corresponding index at the bottom of `src/models/User.ts`:

```typescript
// Score leaderboard index (Descending)
UserSchema.index({ bestScore<Game>: -1 });

// Time-attack leaderboard index (Ascending)
UserSchema.index({ <game>Best<Level>: 1 });

// Multiplayer win-rate index (Compound)
UserSchema.index({ <game>Wins: -1, <game>Total: -1 });
```

---

### Step 2: Client-Side Session Hooking (`useGameSession`)

Wire `useGameSession` in your game component (`src/games/<game-id>/Game<Game>.tsx`):

```typescript
import { useGameSession } from '@/hooks/useGameSession';
import { useAuth } from '@/components/auth';

export default function GameMyGame() {
  const { user } = useAuth();
  const { startSession, ensureSessionToken, getElapsedDuration } = useGameSession('mygame');
  const scoreSavedRef = useRef(false);

  // 1. Start session on initial play or restart
  const handleStartGame = async () => {
    scoreSavedRef.current = false;
    await startSession(user?.id, user?.username, true);
    // ... initialize game state
  };

  // 2. Submit score on Game Over
  useEffect(() => {
    if (gameState.status !== 'GAME_OVER' || scoreSavedRef.current) return;
    scoreSavedRef.current = true;

    const submit = async () => {
      // Guest mode fallback
      if (!user) {
        const localBest = Number(localStorage.getItem('portal_mygame_best') || 0);
        if (gameState.score > localBest) {
          localStorage.setItem('portal_mygame_best', String(gameState.score));
        }
        return;
      }

      // Authenticated submission
      try {
        const token = await ensureSessionToken(user.id, user.username);
        if (!token) return;

        await fetch(`/api/users/${user.id}/score`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            game: 'mygame',
            score: gameState.score,
            duration: getElapsedDuration(),
            sessionToken: token,
            isFinal: true,
            actionLog: gameState.actionLog, // If anti-cheat proof-of-play is required
          }),
        });
      } catch (err) {
        console.error('Failed to submit score:', err);
      }
    };

    submit();
  }, [gameState.status, gameState.score, user, ensureSessionToken, getElapsedDuration]);

  // ...
}
```

> [!IMPORTANT]
> **Long-Play / Progressive Games**: For games that last tens of minutes or span multiple levels (e.g. Sudoku, Minesweeper, Pikachu, Line 98), `useGameSession` auto-renews tokens when nearing 75% of server TTL. Always pass `preserveStartTime: true` during mid-game session renewals so `getElapsedDuration()` tracks cumulative total play time.

---

### Step 3: Anti-Cheat Rules Registration (`src/lib/gameSecurity.ts`)

Add a dedicated case in `validateGameScore()` within `src/lib/gameSecurity.ts`:

```typescript
case 'mygame': {
  // 1. Theoretical Maximum Threshold
  const MAX_THEORETICAL_SCORE = 50000;
  if (score > MAX_THEORETICAL_SCORE) {
    return { valid: false, reason: 'MyGame score exceeds maximum threshold' };
  }

  // 2. Minimum Duration Check (score > 100 requires at least 8 seconds)
  if (score > 100 && durationSeconds < 8) {
    return { valid: false, reason: 'Duration too short for MyGame score' };
  }

  // 3. Rate-of-Score (Points per second)
  const MAX_PTS_PER_SEC = 25;
  if (durationSeconds > 0 && score / durationSeconds > MAX_PTS_PER_SEC) {
    return { valid: false, reason: 'Rate of score exceeds realistic threshold' };
  }

  // 4. Idle Session Detection (prevent sitting idle for hours then submitting)
  if (score > 50) {
    const MIN_PTS_PER_SEC = 0.5;
    const GRACE_PERIOD = 300; // 5 minutes grace
    const maxAllowedSeconds = (score / MIN_PTS_PER_SEC) + GRACE_PERIOD;
    if (durationSeconds > maxAllowedSeconds) {
      return { valid: false, reason: 'Session duration is excessively inflated for score' };
    }
  }

  return { valid: true };
}
```

> [!WARNING]
> **STRICT English Policy**: All `reason` strings in `validateGameScore()` and `validateActionLog()` must be written strictly in 100% English.

---

### Step 4: Score Endpoint Handler (`src/app/api/users/[id]/score/route.ts`)

1. **Add to `VALID_GAMES`**:
   ```typescript
   const VALID_GAMES = [
     '2048',
     // ...
     'mygame',
   ];
   ```

2. **Add Update Logic in `PATCH` Handler**:
   ```typescript
   } else if (game === 'mygame') {
     const { score } = body;
     if (typeof score === 'number' && score > (user.bestScoreMyGame || 0)) {
       user.bestScoreMyGame = score;
     }
   }
   ```

---

### Step 5: Leaderboard Query Route (`src/app/api/leaderboard/route.ts`)

Add the query handler block in `src/app/api/leaderboard/route.ts`:

```typescript
if (game === 'mygame') {
  const leaderboard = await User.find({ bestScoreMyGame: { $gt: 0 } })
    .select('username avatarUrl bestScoreMyGame')
    .sort({ bestScoreMyGame: -1 })
    .limit(10)
    .lean();

  return NextResponse.json({
    game: 'mygame',
    leaderboard: leaderboard.map((u, i) => ({
      rank: i + 1,
      username: u.username,
      avatarUrl: u.avatarUrl || null,
      score: (u as any).bestScoreMyGame,
    })),
  });
}
```

---

### Step 6: Frontend Leaderboard UI (`src/app/leaderboard/page.tsx`)

1. **Register Game in `GameTab`**:
   ```typescript
   type GameTab =
     | 'caro'
     | 'chess'
     // ...
     | 'mygame';
   ```

2. **Add Tab Metadata**:
   ```typescript
   { id: 'mygame', name: 'My Game', icon: Gamepad2, category: 'singleplayer' }
   ```

3. **Render Top 3 Podium & Leaderboard Table**:
   - Provide podium entry conversion for `ChampionsPodium`.
   - Render score columns using `font-mono tabular-nums text-foreground`.
   - Provide clickable user rows opening `PlayerProfileModal`.

---

## 3. Testing & Verification Checklist

Before considering the database and leaderboard pipeline complete, verify all items:

- [ ] **Session Whitelist & TTL**: Game key added to `VALID_GAMES` (and `isFastArcade` if applicable) in `src/app/api/games/session/route.ts`, plus `MAX_SESSION_AGE_MS` in `src/lib/gameSession.ts` and `GAME_TTL_MS` in `src/hooks/useGameSession.ts` if non-default.
- [ ] **Game Classification**: Game ID added to `SCORE_GAMES` or `MULTIPLAYER_GAMES` in `src/config/games.ts`, and `Match.ts` (`AllGameType` + `MatchSchema` enum).
- [ ] **Mongoose Schema**: Field added to `IUser` and `UserSchema` in `src/models/User.ts` with correct default value.
- [ ] **B-tree Index**: `UserSchema.index(...)` exists and matches sorting direction.
- [ ] **Auth & Profile Exposure**: User best-score field included in `src/app/api/auth/login/route.ts`, `src/components/auth/AuthProvider.tsx`, `src/components/leaderboard/PlayerProfileModal.tsx`, and `src/components/leaderboard/LiveMatchFeed.tsx`.
- [ ] **Game Whitelist**: Game key exists in `VALID_GAMES` in `src/app/api/users/[id]/score/route.ts`, and client payload sends `game: '<game-id>'` (not `gameType`).
- [ ] **Anti-Cheat Thresholds**: Realistic upper bounds, min duration, and rate-of-score configured in `src/lib/gameSecurity.ts`.
- [ ] **English Logs**: All anti-cheat rejection reasons are 100% in English.
- [ ] **Session Consumption**: Single-use token properly verified and consumed.
- [ ] **Guest Storage**: Unauthenticated scores stored in `localStorage` under `portal_<game-id>_best`.
- [ ] **Leaderboard Route**: `GET /api/leaderboard?game=<id>` returns formatted Top 10 with ranks.
- [ ] **Leaderboard Page**: Game appears in tabs (`src/app/leaderboard/page.tsx`), shows podium for Top 3, and renders ranking rows.
- [ ] **TypeScript Build**: `npx tsc --noEmit` runs with 0 errors.
- [ ] **No Test Files**: Strictly adhere to No Test File Policy (never create or update `.test.ts` or `*.test.tsx` files).
