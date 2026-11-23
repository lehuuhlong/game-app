# Game Portal — registration touchpoints

Every place a game must be registered. Placeholders: `<id>` = `tankbattle`, `<Pascal>` = `TankBattle`, `<Title>` = `Cyber Tank 1990`, `<field>` = `bestScoreTankBattle`.
Fastest way to see real examples: `grep -rn "spaceinvaders" src` (score), `grep -rn "nonogram" src` (time-trial), `grep -rn "billiards" src socket-server/*.ts` (multiplayer).
When done: `python3 .claude/skills/verify-game/scripts/check_registration.py <id> <field>`.

Legend: **A** score · **B** time-trial · **C** multiplayer · ★ required for that category.

---

## 1. Game code (new files) — A B C ★

| File | Notes |
|---|---|
| `src/games/<id>/types.ts` | status union, entities, `HudState` |
| `src/games/<id>/sounds.ts` | Web Audio synth (template) |
| `src/games/<id>/use<Pascal>Engine.ts` (or `use<Pascal>Logic.ts`) | engine hook |
| `src/games/<id>/Game<Pascal>.tsx` | UI + session/score lifecycle |
| `src/games/<id>/index.ts` | `export { Game<Pascal> } from './Game<Pascal>';` |
| `src/app/games/<id>/page.tsx` | English metadata; wrapper is a `<div>` (layout already has `<main>`) |

## 2. Registry & discovery — A B C ★

**`src/config/games.ts`** — append to `GAMES`, then add the id to `SCORE_GAMES` (A, and B if it also has a score like nonogram) or `MULTIPLAYER_GAMES` (C). Pure time-trial games (sudoku/minesweeper style) are in neither list.

```ts
{
  id: '<id>',
  title: '<Title>',
  description: '<One or two English sentences: what you do + the hook.>',
  route: '/games/<id>',
  minPlayers: 1,
  maxPlayers: 1,
  tags: ['Arcade', 'Single Player', 'Action', 'Reflex'], // include ≥1 catalog filter tag: Board Game, Puzzle, Strategy, Single Player, Action, Reflex
  color: 'from-sky-500 to-sky-500', // rendered as `bg-gradient-to-br ${color}` — identical stops = solid, single accent
},
```

**`src/app/page.tsx`**

- add `'<id>'` to `COMPLETED_GAME_IDS` (drives the "N Playable Games" counters).
- optional: `HOT_GAME_IDS` (6 slots; the first two render as wide cards — ask before reordering).
- graduating a teaser? remove its object from `COMING_SOON_GAMES`.

**`src/app/games/page.tsx`** and **`src/components/landing/GameCard3D.tsx`** — both have a `GAME_DURATIONS` map (keep identical, en dash):

```ts
  '<id>': '3–8m',
```

**`src/components/landing/GameIcons.tsx`** — new 24×24 stroke icon + switch case (missing case silently falls back to the 2048 icon):

```tsx
export function <Pascal>Icon({ className = '', size = 20 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      {/* simple silhouette; fills only via currentColor / fillOpacity */}
    </svg>
  );
}
// in getGameSvgIcon():
    case '<id>':
      return <<Pascal>Icon className={className} size={size} />;
```

**`src/components/landing/GameVisualGraphic.tsx`** — add a numbered block after the last one (before the closing `</div>`). Rules: viewBox `0 0 192 112`, dark `bg-[#050a18]`, SMIL `<animateTransform>` loops, one accent + neutrals, and **prefix every `<defs>` id with the game id** (several previews render on one page, ids are global):

```tsx
      {/* ── 22. <TITLE IN CAPS> ─────────────────────────────── */}
      {id === '<id>' && (
        <div className="relative h-full w-full overflow-hidden bg-[#050a18]">
          <svg viewBox="0 0 192 112" className="absolute inset-0 h-full w-full"
            preserveAspectRatio="xMidYMid slice" role="img" aria-label="<Title>">
            {/* scene … */}
          </svg>
        </div>
      )}
```

**`src/components/landing/DailySpotlight.tsx`** — `DAILY_CHALLENGES`:

```ts
  '<id>': { goal: 'Reach Stage 3 and score 2,500+ points in one run', reward: '+250 Arcade XP', difficulty: 'Reflex' },
```

## 3. Session & anti-cheat — A B ★ (C only if the client uses sessions)

**`src/app/api/games/session/route.ts`** — add `"<id>"` to `VALID_GAMES` (else 400 "Invalid or missing gameType" and no score can ever be saved). If players restart within seconds (arcade), add `gameType === "<id>" ||` to `isFastArcade` (60 → 120 sessions/min/IP).

**`src/app/api/matches/route.ts`** — `isFastArcade` is duplicated here (25 → 60 matches/min/IP): keep it identical to the session route.

**`src/lib/gameSession.ts`** — `MAX_SESSION_AGE_MS` if a run can last longer (or should be shorter) than the 2 h default; add the id to `isProgressiveGame` for A+ games.
**`src/hooks/useGameSession.ts`** — `GAME_TTL_MS` **must mirror** `MAX_SESSION_AGE_MS` (the client renews at 75 % of it).

```ts
    <id>: 60 * 60 * 1000,   // in BOTH maps
```

**`src/lib/gameSecurity.ts`** — `case '<id>': { … return { valid: true }; }` inside `validateGameScore` (see `score-leaderboard` skill for calibration). English `reason` strings.

## 4. Database & APIs — A B ★ (C: see §6)

**`src/models/User.ts`** — three edits:

```ts
  <field>: number; // <Title>: best score                     (IUser)
    <field>: { type: Number, default: 0 },                     (UserSchema)
UserSchema.index({ <field>: -1 });                             (index; time-trial fields use 1)
```

**`src/models/Match.ts`** — add `"<id>"` to the `AllGameType` union **and** the `gameType.enum` array (missing → Mongoose validation error → `POST /api/matches` 500).

**`src/app/api/users/[id]/score/route.ts`** — four edits:

1. `'<id>'` in `VALID_GAMES`.
2. update branch (the client sends `game: '<id>'`, never `gameType`):

   ```ts
   } else if (game === '<id>') {
     const { score } = body;
     if (typeof score === 'number' && score > (user.<field> || 0)) {
       user.<field> = score;
     }
   }
   ```

   Time-trial: copy the `nonogram` branch (`NONOGRAM_FIELD_MAP`, lower time wins, `0` = never won).

3. response JSON: `<field>: user.<field>,`
4. if A+: add to the local `isProgressiveGame`; if a run can be long/puzzle-like: add to `isPuzzleOrLongGame` (uses max(server elapsed, reported duration)).

**`src/app/api/auth/login/route.ts`** — `toClientUser`: `<field>: user.<field> ?? 0,`
**`src/components/auth/AuthProvider.tsx`** — `AuthUser`: `<field>?: number;`

## 5. Leaderboard UI — A B C ★

**`src/app/api/leaderboard/route.ts`** — copy the `spaceinvaders` block (`.find({ <field>: { $gt: 0 } }).select('username avatarUrl <field>').sort({ <field>: -1 }).limit(10).lean()` → `{ game, leaderboard: [{ rank, username, avatarUrl, score }] }`). Time-trial: copy `nonogram` (`level` param, ascending sort). Multiplayer: copy `billiards` (wins/total/winRate). Note: `neonsnake`/`blockdrop` branches appear twice — the second copies are dead code, don't copy them.

**`src/app/leaderboard/page.tsx`** — 8 edits (copy every `spaceinvaders` occurrence):

1. `type GameTab = … | "<id>";`
2. `ALL_GAMES`: `{ id: "<id>", label: "<Short Label>", category: "singleplayer" }` (`"multiplayer"` for C)
3. `GAME_ICONS`: `<id>: (<svg width="14" height="14" …/>)` — `Record<GameTab, …>`, so tsc fails if missing
4. `TAB_INDEX`: `<id>: <next number>,`
5. state: `const [data<Pascal>, setData<Pascal>] = useState<EntryLine98[]>([]);` (`EntryLine98` = `{rank, username, avatarUrl, score}`; C uses `EntryMultiplayer`, B `EntryNonogram`)
6. fetch dispatch: `else if (activeGame === "<id>") setData<Pascal>(json.leaderboard || []);` (B also appends `&level=` to the URL)
7. podium `useMemo`: `if (activeGame === "<id>") {…}` **and** add `data<Pascal>` to its dependency array
8. table: `{activeGame === "<id>" && (<>…</>)}` — copy the Cyber Space Invaders block; prefer `text-accent` for the score

**`src/components/leaderboard/PlayerProfileModal.tsx`** — 4 edits: add `<field>?: number;` to the profile interface; in the current-user merge add `<field>: Math.max(matchedUser.<field> ?? 0, currentUser.<field> ?? 0),`; add a stat card (copy "Cyber Space Invaders"); add a recent-match detail to the `isScoreGame` chain (`m.gameType === '<id>' && m.gameData?.level ? \`• Lvl ${m.gameData.level}\` : …`).

**`src/components/leaderboard/LiveMatchFeed.tsx`** — in `renderSinglePlayerOutcome`, add a branch rendering `{score} pts • <detail>` from `p.score ?? gameData.score` (copy `spaceinvaders`).

## 6. Multiplayer extras — C ★ (details in the `multiplayer-socket` skill)

| File | Edit |
|---|---|
| `socket-server/types.ts` **and** `src/types/socket.ts` | `GameType` union, state interfaces, `ClientToServerEvents` / `ServerToClientEvents` (mirror both files) |
| `socket-server/games/<id>.ts` (new) **and** `socket-server/games/index.ts` | a `GameModule`: state `Map`, `start` / `resync` / `onPlayerLeave` / `cleanup` hooks and `registerEvents`; register it in `GAME_MODULES` (no edits to `handlers.ts`) |
| `src/app/api/matches/route.ts` | `MULTIPLAYER_GAMES`; wins/total increment branch; fields in `sanitizeUser` |
| `src/models/User.ts` (+ login route, AuthProvider) | `<id>Wins`, `<id>Total`, compound index `{ <id>Wins: -1, <id>Total: -1 }` |
| `src/components/leaderboard/HeadToHeadExplorer.tsx` | `<option value="<id>"><Title></option>` |
| `src/components/landing/ActiveRoomsBar.tsx` | `MULTIPLAYER_GAMES` entry if it should appear in the live-lobby strip |

## 7. Optional

- `README.md` games table — ask the user before editing docs.
- Leftover empty folders from earlier attempts (`find src -type d -empty`): an empty `src/app/games/<x>/` leaves stale `.next/types` and makes `tsc` fail.
