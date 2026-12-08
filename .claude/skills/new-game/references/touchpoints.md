# Game Portal — registration touchpoints

Every place a game must be registered. Placeholders: `<id>` = `towerdefense`, `<Pascal>` = `TowerDefense`, `<Title>` = `Neon Bastion`, `<field>` = `bestScoreTowerDefense`. The block numbers in `GameVisualGraphic.tsx` follow the last one (24 = Keystroke Comet today).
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
| `src/app/[locale]/games/<id>/page.tsx` | `export const generateMetadata = gameMetadata('<id>')` (`src/i18n/metadata.ts`: translated title, description, hreflang); wrapper is a `<div>` (layout already has `<main>`) |
| `src/app/[locale]/games/<id>/opengraph-image.tsx` | `gameOgImage('<id>')` (`src/lib/og.tsx`) |
| `src/i18n/messages/en.json` | `games.<id>.description` (the registry description, word for word) and `play.<id>` (every string of the game screen); `scaffold.py` adds both in English |
| `src/i18n/messages/{vi,zh,ja,ko}.json` | the same `games.<id>` and `play.<id>` keys, translated, with the same `{arguments}` and `<tags>` (`check_messages.py`) |

## 2. Registry & discovery — A B C ★

**`src/config/games.ts`** — append to `GAMES`, then add the id to `SCORE_GAMES` (A, and B if it also has a score like nonogram) or `MULTIPLAYER_GAMES` (C). Pure time-trial games (sudoku/minesweeper style) are in neither list.

```ts
{
  id: '<id>',
  title: '<Title>',
  description: '<One or two English sentences: what you do + the hook.>', // same text as games.<id>.description in en.json
  route: '/games/<id>',
  releasedAt: '<YYYY-MM-DD>', // release day: the home page's "New in the notebook" shows the game for 21 days
  minPlayers: 1,
  maxPlayers: 1,
  tags: ['Arcade', 'Single Player', 'Action', 'Reflex'], // include ≥1 catalog filter tag: Board Game, Puzzle, Strategy, Single Player, Action, Reflex
},
```

**`src/app/[locale]/page.tsx`**

- nothing required: the home page reads `GAMES` (new games show in "New in the notebook" through `getNewGames`, for 21 days after the `releasedAt` above).
- optional: `HOT_GAME_IDS` (6 slots, drawn in this order as a pile of same-size sticky notes — ask before reordering).
- graduating a teaser? remove its object from `COMING_SOON_GAMES`.

**`src/app/[locale]/games/page.tsx`** and **`src/components/landing/GameCard3D.tsx`** — both have a `GAME_DURATIONS` map (keep identical, en dash):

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

**`src/components/landing/GameVisualGraphic.tsx`**: add a `<Pascal>Art` doodle component and a line in the `id` switch. Rules (see `game-ui-polish` → "Preview doodle"):
- 192×112 plate with a **transparent ground** (the doodle sits on its genre's sticky note); subject inside x 12–180.
- Drawn like a notebook doodle with the file's constants: `INK` outlines, `PEN` for scores and hits, `LEAD`/`SOFT` graphite, coloured-pencil fills and `hatch()` shading.
- SMIL `<animateTransform>` / `<animate>` loops.
- **Prefix every `<defs>` id with the game id**: many previews render on one page, and ids are global.

```tsx
// A fragment of shapes: the shared <svg viewBox="0 0 192 112"> wrapper is drawn by GameVisualGraphic.
function <Pascal>Art() {
  return (
    <>
      {/* doodle … */}
    </>
  );
}
// LABELS (the svg's aria-label):
  '<id>': '<Title>',
// in the switch:
        {id === '<id>' && <<Pascal>Art />}
```

**`src/config/progression/quests.ts`** — `SCORE_TARGETS` (score-ranked games only): one-run score thresholds `[easy, medium, hard]` used by daily/weekly quests and the home page's daily challenge. Also consider an achievement set in `src/config/progression/achievements.ts` (`SCORE_SETS` or `WIN_SETS`) and, if runs can be revived, a `CONTINUE_RULES` entry in `src/config/progression/continues.ts`.

```ts
  '<id>': [1000, 3000, 6000],
```

## 3. Session & anti-cheat — A B ★ (C only if the client uses sessions)

**`src/config/gameRules.ts`** — the only list the session, renew, score and matches routes read:

- add `'<id>'` to `SESSION_GAMES` (else 400 "Invalid or missing gameType" and no score can ever be saved; `SCORE_GAMES` follows it);
- restart-heavy arcade game → `FAST_ARCADE_GAMES` (sessions 60 → 120/min, matches 25 → 60/min per IP);
- A+ checkpoint saves → `PROGRESSIVE_GAMES`; saved runs resumed later → `RESUMABLE_GAMES`;
- runs shorter or longer than the 2 h default → a `TOKEN_TTL_MS` entry (and `RUN_MAX_AGE_MS` if a run may outlive 2 × TTL).

```ts
  <id>: 60 * MIN,   // TOKEN_TTL_MS
```

**Turn-based / deal-based game?** Deal from the run seed so the server can replay it: put the rules in a pure `src/games/<id>/engine.ts` (`createRng(seed, '<id>')` from `src/lib/seededRandom.ts`), start each run with `await startSession(id, name, true)` then `start(getSeed() ?? localSeed())`, log the player's inputs, add a verifier in `src/lib/replay/verifiers/<id>.ts` + `VERIFIERS` and its log fields in `LOG_FIELDS` (`src/lib/replay/index.ts`).

**`src/lib/gameSecurity.ts`** — `case '<id>': { … return { valid: true }; }` inside `validateGameScore` (see `score-leaderboard` skill for calibration). English `reason` strings.

## 4. Database & APIs — A B ★ (C: see §6)

**`src/models/User.ts`** — three edits:

```ts
  <field>: number; // <Title>: best score                     (IUser)
    <field>: { type: Number, default: 0 },                     (UserSchema)
UserSchema.index({ <field>: -1 });                             (index; time-trial fields use 1)
```

**`src/models/Match.ts`** — add `"<id>"` to the `AllGameType` union **and** the `gameType.enum` array (missing → Mongoose validation error → `POST /api/matches` 500).

**`src/app/api/users/[id]/score/route.ts`** — two edits (the game list comes from `gameRules.ts`):

1. the write (the client sends `game: '<id>'`, never `gameType`). Writes are atomic MongoDB operators, never read-modify-`save()`:
   - plain best score: one line in the `SCORE_FIELD` map, `<id>: '<field>',` (applied with `$max`);
   - extra "higher is better" values: a `case '<id>':` calling `bestScore('<field>', body.<value>)`;
   - wins/totals of an online 1v1 game never go here: add the id to `SIGNED_RESULT_GAMES` (`gameRules.ts`) and count them from signed results in `POST /api/matches` (`STAT_FIELDS`);
   - time-trial: copy the `nonogram` case (`fasterTimes.push([field, time])`, a conditional `$set` that only lowers a time; `0` = never won).

2. response JSON: `<field>: user.<field>,`

**`src/app/api/auth/login/route.ts`** — `toClientUser`: `<field>: user.<field> ?? 0,`
**`src/components/auth/AuthProvider.tsx`** — `AuthUser`: `<field>?: number;`

## 5. Leaderboard UI — A B C ★

**`src/app/api/leaderboard/route.ts`** — one line in the board table: best score → `<id>: scoreBoard("<field>"),` in `SCORE_BOARDS` (extra columns: `scoreBoard("<field>", { col: (u) => num(u, "<other>") }, ["<other>"])`); 1v1 wins → `<id>: duelBoard("<id>Wins", "<id>Total"),`; time-trial → a `TIME_FIELDS` entry (`fallback` level + `levels` map, fastest first). Each board is one indexed `User.find` returning `{ game, level?, leaderboard: [{ rank, username, avatarUrl, ... }] }`; never select `avatarUrl` itself, it is the stored image.

**`src/components/leaderboard/board.ts`** — add `'<id>'` to `BOARD_IDS` (duels with the other duels, solo games with the solo ones; this is the rail order on /leaderboard). Duel boards read wins / win % automatically. A score game needs nothing more (it shows `<score> pts`); add a `case '<id>':` in `toRow` for a time trial (copy `nonogram`, and add its levels to `LEVELS`) or to show an extra detail (copy `aimtrainer`).

**`src/components/profile/records.ts`** (the `/players/[username]` profile page) — 3 edits: add `<field>?: number;` to `ProfileData`; add `'<field>'` to `MERGE_MAX_FIELDS` when higher is better; add a `RECORDS` entry (`<id>: (p) => score(p.<field>)`, or copy `minesweeper` for a time trial / `chess` for a duel). Optional: a match detail case in `matchDetail` in `src/components/profile/MatchHistory.tsx` (copy `tankbattle`).

## 6. Multiplayer extras — C ★ (details in the `multiplayer-socket` skill)

| File | Edit |
|---|---|
| `socket-server/types.ts` **and** `src/types/socket.ts` | `GameType` union, state interfaces, `ClientToServerEvents` / `ServerToClientEvents` (mirror both files) |
| `socket-server/games/<id>.ts` (new) **and** `socket-server/games/index.ts` | a `GameModule`: state `Map`, `start` / `resync` / `onPlayerLeave` / `cleanup` hooks and `registerEvents`; register it in `GAME_MODULES` (no edits to `handlers.ts`) |
| `src/app/api/matches/route.ts` | `MULTIPLAYER_GAMES`; `STAT_FIELDS` entry `<id>: ["<id>Wins", "<id>Total"]` (atomic `$inc`); fields in `sanitizeUser` |
| `src/models/User.ts` (+ login route, AuthProvider) | `<id>Wins`, `<id>Total`, compound index `{ <id>Wins: -1, <id>Total: -1 }` |
| `src/components/landing/ActiveRoomsBar.tsx` | `MULTIPLAYER_GAMES` entry if it should appear in the live-lobby strip |

## 7. Optional

- `README.md` games table — ask the user before editing docs.
- Leftover empty folders from earlier attempts (`find src -type d -empty`): an empty `src/app/[locale]/games/<x>/` leaves stale `.next/types` and makes `tsc` fail.
