# Game Portal — Claude Code guide

Browser game portal (25 games): Next.js 16 App Router + React 19 + TypeScript + Tailwind v4 + Framer Motion, MongoDB/Mongoose, and a standalone Express + Socket.io server in `socket-server/` (room core in `handlers.ts`, one `GameModule` per multiplayer game in `socket-server/games/`). Games live in `src/games/<id>/`, routes in `src/app/games/<id>/page.tsx`, the registry in `src/config/games.ts`, design tokens in `DESIGN.md` + `src/app/globals.css`.

## Hard rules

1. **English only** for everything shipped: UI copy, metadata, tags, code, comments, logs, anti-cheat reasons (exceptions: Word Chain's Vietnamese language mode; Keystroke Comet's word data in `src/games/typecomet/words/`: the Japanese/Chinese lists and the Vietnamese meanings of the English list). Talk to the user in their language (usually Vietnamese).
2. **No test files** (`*.test.ts(x)`) unless the user explicitly asks; verify with tsc, targeted ESLint, build and the browser.
3. **Design**: DESIGN.md "Vở ô li" (the squared school notebook, PR #63): ruled paper ground, **ink** `#26379a` for headings/links/actions, the teacher's red **pen** `#cf2f46` for scores, ranks, labels and stamps, a yellow **highlighter** for "you / here / now", sticky notes, washi tape and stamps (classes in `globals.css`, pieces in `src/components/notebook/`, class recipes `HEADING`/`LABEL`/`BTN_*`/`SEGMENTS`/`INPUT` in `src/components/wall/ui.ts`). Mali (`font-hand`) for headings and labels only, Be Vietnam Pro for text, `font-mono tabular-nums` for every figure; SVG icons drawn like pen strokes, no emoji controls; no UI gradients, glass or glows; primary CTA `bg-cta` + `text-cta-foreground` (or `.btn-ink` / `BTN_PRIMARY`), never a raw `bg-blue-*`; genre pencils and sticky colours only on dots, tags, bars and notes, never as text or action colours; the active marker of every tab bar / segmented control **slides** (`SegmentPill` highlighter or a shared Framer `layoutId`; springs and registry in DESIGN.md "Sliding indicators"). Exception, **game screens**: arcade play areas drawn for a dark ground sit in `<div data-surface="arena" className="dark screen …">`, where the tokens re-point to the dark screen ramp; everything around them stays paper. The old dark "Restrained Dark Sanctuary", Observatory and glass Wall looks are retired; legacy names (`wall-glass`, `glass`, `--wall-*`) now resolve to paper values, so don't revive the old look through them.
4. **Assets**: sounds are synthesized with the Web Audio API (no audio files); card previews are SVG in `GameVisualGraphic.tsx` (no thumbnail files).
5. **New games are original** takes on a genre — own name, art and levels; never a clone of a specific commercial game.
6. Keep the duplicated lists in sync (see Sync points). Don't refactor unrelated code; report problems you notice instead.
7. **Git attribution**: commit as `lehuuhlong <lehuuhlong@gmail.com>` (if `git config user.email` says otherwise, set the repo's `user.name`/`user.email` to these first). Add no `Co-Authored-By:` or `Claude-Session:` trailers to commit messages and no "Generated with Claude Code" footer or session link to PR descriptions — this rule overrides any default attribution guidance.

## Commands

| Task | Command |
|---|---|
| Dev app (:3000) | `npm run dev` |
| Socket server (:4000) | `cd socket-server && npm run dev` |
| Type-check | `npx tsc --noEmit` (if it fails in `.next/types/validator.ts` → stale route types: `npx next typegen`) |
| Lint | `npx eslint <changed files or one folder>` — **not** `npm run lint` (broken on Next 16) and **not** `npx eslint src` (out of memory). Many files have pre-existing errors: add none. CI gate: `python3 .claude/skills/verify-game/scripts/lint_delta.py` (fails only on errors the base branch did not have; files over 3,000 lines — the Space Invaders engine — are linted without the React Compiler rules, which need over 6 GB on them) |
| Build | `npm run build` (not while the dev server runs; needs `MONGODB_URI` in `.env.local`) |
| Socket types | `cd socket-server && npx tsc --noEmit` |
| Wiring + code-rule audit | `python3 .claude/skills/verify-game/scripts/check_registration.py <id> <statField>` (`--strict` for new games) |
| Release preflight | `python3 .claude/skills/deploy/scripts/preflight.py` |
| CI | `.github/workflows/ci.yml` on every PR and push to main: tsc (web + socket), `lint_delta.py`, registration audit of every game, `npm run build` with a placeholder DB, socket build, preflight, `npm audit` (high+) |

Skills use the Agent Skills layout: `SKILL.md`, plus `scripts/` (Python 3.9+, standard library only — on Windows run with `py -3` instead of `python3`; never bash), `references/` (docs loaded on demand) and `assets/` (templates). Keep new skills and files in the same layout.

## Skills — `/name` or auto-triggered

| Skill | Use for |
|---|---|
| `/new-game` | create a game end to end (scaffold script, templates, 22-file touchpoint list, enemy AI patterns) |
| `/fix-game-bug` | debugging workflow + catalog of this repo's recurring bug classes |
| `/optimize-game` | measure-first performance work + recipes |
| `/balance-gameplay` | difficulty/scoring tuning that keeps anti-cheat and goals consistent |
| `/score-leaderboard` | sessions, score API, anti-cheat calibration, DB fields, leaderboard UI, error table |
| `/multiplayer-socket` | Socket.io rooms, server authority, client pattern, match recording |
| `/game-ui-polish` | design rules, Tailwind recipes, preview graphic + icon authoring, copy |
| `/game-audio` | Web Audio `sounds.ts` pattern + effect recipes |
| `/verify-game` | the verification gate to run before calling work done |
| `/deploy` | Vercel + Railway release: env vars, deploy order, preflight + smoke scripts, logs, rollback |

## Agents — delegate for an isolated or parallel pass

Skills in the main conversation are the default (cheaper, keep context). Delegate when the task is large and self-contained, or when you want an independent review.

| Agent | Role |
|---|---|
| `game-builder` | builds and registers a complete new game, then verifies it |
| `game-debugger` | root-causes and fixes a bug with a minimal, verified diff |
| `game-optimizer` | profiles and speeds up a game without changing gameplay |
| `game-auditor` | read-only review (wiring, leaks, loop safety, anti-cheat, design, English) |
| `multiplayer-engineer` | socket server + client multiplayer work |
| `ui-polisher` | UI/UX consistency, accessibility, mobile, juice |

Typical flow for a new game: `/new-game` (or `game-builder`) → `game-auditor` review → fix findings → `/verify-game` → PR → `/deploy`.

## Sync points (same data in several files)

- Game rules for sessions live in one file, `src/config/gameRules.ts`: `SESSION_GAMES` / `SCORE_GAMES` (which ids may start a run / save a score), `FAST_ARCADE_GAMES`, `PROGRESSIVE_GAMES` (checkpoint saves), `RESUMABLE_GAMES`, token TTL and run maximum age. The session, renew, score and matches routes and `src/lib/gameSession.ts` all read it; don't copy these lists anywhere else
- Run tokens (v2, `src/lib/gameSession.ts`): stateless signed tokens carrying run id, run start and a seed. Renewing keeps the run (same id, start, seed); the server's run clock is the duration. Start a fresh token when a new run begins (`startSession(id, name, true)`), never mid-run
- Seeded replay (`src/lib/replay/`, `REPLAY_MODE` = shadow | enforce | off): 2048, Line 98, Sudoku, Nonogram, Minesweeper, Wordle, Lattice Burst and Block Drop deal from `getSeed()` (`src/lib/seededRandom.ts`) and send an input log; their rules module (`src/games/<id>/engine.ts` or equivalent) is shared by the game and its verifier, so change both through that module. Add replay-only log fields to `LOG_FIELDS` so they stay out of stored matches. Never draw from a seeded Rng inside a React state updater (StrictMode runs updaters twice)
- Daily Challenge (`/daily`): `DAILY_GAMES` in `src/config/daily.ts` (only games with a replay verifier) ⇄ `DAILY_GAME_COMPONENTS` in `src/components/daily/dailyGames.tsx`. `POST /api/games/session` with `daily: true` issues the day's one ranked token (`dy` claim + the day's seed from `DailyChallenge`) and creates the `DailyEntry`; the run's `POST /api/matches` finishes it (`finishDailyRun`: replay regardless of `REPLAY_MODE` + `validateGameScore` on the server clock decide `ranked`). Games read `useDailyMode()` (`src/components/daily/DailyContext.tsx`): `useGameSession` never issues an ordinary token there and a second new run ends the attempt; a game with a fixed difficulty, a save slot or coin continues must honour it (Wordle answers come from the day's seed)
- Weekly Tournament (`/weekly`): rules, prizes and the weekly rotation in `src/config/weekly.ts` (the `DAILY_GAMES` rules, one game a Vietnam week; `WEEKLY_ATTEMPTS` ranked attempts, attempt N dealt from `WeeklyTournament.seeds[N - 1]`, the same for every player). `POST /api/games/session` with `weekly: true` pushes the attempt onto the player's `WeeklyEntry` (atomic `attemptsUsed` cap) and issues a token with `wk` (week) + `wa` (attempt) claims, kept by renewals; the run's `POST /api/matches` finishes it (`finishWeeklyRun`, ranked by the Daily `scoreRun`, best attempt kept) and tracks the `weekly:<week>` progression board, which `settleBoards` pays after the close + `WEEKLY_CLOSE_SLACK_MS` (`weeklyPrize`, `title-weekly-champion`, profile trophies). The client reuses `DailyProvider` with `startBody: { weekly: true }`, so a Daily game works in the tournament unchanged; anything that special-cases a Daily token (`claims.day`: continues, Wordle answers) must also handle `claims.week`
- Replay viewer (`/daily/replay/<day>/<player>`): verified Daily runs keep their log in `DailyEntry.replay` (`STORED_REPLAY_FIELDS` in `src/lib/replay/stored.ts`, written by `finishDailyRun`); `GET /api/daily/replay` serves it (today's runs only to players who finished today); `src/lib/replay/frames.ts` rebuilds the steps through the `onStep` hook of each engine's `replay*` function, so a rules change reaches the verifier and the viewer together. A new Daily game needs a stored field list, a frame builder and a board in `src/components/replay/ReplayBoards.tsx`
- `MULTIPLAYER_GAMES`: `src/config/games.ts` + matches route (+ `ActiveRoomsBar.tsx`)
- Friends: mutual requests in `Friendship` (one doc per id-ordered pair, `src/models/Friendship.ts`), rules and limits in `src/lib/friends.ts`, routes `api/friends` + `api/friends/[userId]` (reads `requireSignedIn`, actions also need a PIN), the leaderboard's `?scope=friends`. `GET /api/friends` signs the friend list (`signFriendsToken` in `src/lib/socketAuth.ts` ⇄ `verifyFriendsToken` in `socket-server/core/socketAuth.ts`, key derived from `MATCH_RESULT_SECRET`); each signed-in tab's `FriendsProvider` opens one presence socket (`connectGameSocket(…, "presence")`) that sends it with `presence_watch`. `socket-server/core/presence.ts` derives presence from the room store (any `active_lobbies` broadcast goes through `broadcastLobbies` in `handlers.ts`, which also schedules a presence push) and relays `room_invite` only to friends on that signed list; presence sockets never take seats and are left out of `online_players_count`
- Spectating (`/watch`, `/watch/<game>/<room>`): `SPECTATE_GAMES` in `src/config/spectate.ts` ⇄ `spectatable: true` on the socket module (caro, chess, wordchain — only games whose room broadcasts hide nothing; never battleship). Spectators join the Socket.io room through `socket-server/core/spectators.ts` and get every `io.to(roomId)` broadcast, so every game action must check the sender's seat (never match a seat by name); `destroyRoom` drops them with `spectate_ended`. The lobby list carries `playerNames`/`spectatable`/`spectators` (`core/lobbies.ts` ⇄ `OpenLobby` in `ActiveRoomsBar.tsx`); `SpectateView.tsx` listens to each game's events, so a protocol change in a spectatable game must update it too
- Leaderboard games: `BOARD_IDS` in `src/components/leaderboard/board.ts` (rail order, per-game formatting) must list every game `api/leaderboard` ranks
- Link previews: every `src/app/games/<id>/` has an `opengraph-image.tsx` calling `gameOgImage('<id>')` (`src/lib/og.tsx`, drawn from the registry + `GameIcons.tsx`; scaffolded by `/new-game`, checked by `check_registration.py`). `src/app/sitemap.ts` lists `GAMES` automatically; absolute URLs come from `siteUrl()` (`NEXT_PUBLIC_SITE_URL`)
- Static fallback for pages that read the query: `/games` and `/leaderboard` take `params` as a prop and render themselves with empty params as the `<Suspense>` fallback, so the prerendered HTML has real content (LCP); child components get `params` passed down instead of calling `useSearchParams()` themselves
- `GAME_DURATIONS`: `src/app/games/page.tsx` + `src/components/landing/GameCard3D.tsx`
- Socket types: `socket-server/types.ts` ⇄ `src/types/socket.ts`
- Match result signature (payload string + `MATCH_RESULT_SECRET`, every online multiplayer game + Keystroke Comet duels): `socket-server/core/matchSignature.ts` ⇄ `src/lib/duelSignature.ts`
- User stat fields: `User.ts` → score route response → login `toClientUser` → `AuthUser` → `src/components/profile/records.ts` (profile page)
- Ops and admin: `recordOpsEvent` (`src/lib/opsLog.ts`, written in `after()`) stores replay mismatches (shadow mode too), score/match rejections, server errors (`src/instrumentation.ts`) and page errors (`/api/ops/client-error`) in `OpsEvent` (30-day TTL). `/admin` + `/api/admin/*` read them; access = `ADMIN_USER_IDS` + PIN + current cookie (`src/lib/adminAuth.ts`), writes need a same-origin request and a reason, logged in `AdminAction`. `User.banned` (no default; query with `banned: { $ne: true }`) hides an account from `api/leaderboard` and `api/progress/leaderboard` and makes the score route answer 403. Owner and admin renames share `src/lib/renameUser.ts`
- Account PIN: `User.pinHash`/`pinVersion` → `src/lib/authSession.ts` (`gp_auth` cookie) → login route `toClientUser(user, hasPin)` → `AuthUser.hasPin` → `AccountGuards` (a PIN-less account must set a PIN or sign out). Routes that write a user's data call `requireOwner` (PIN + current cookie); reward routes call `requireSignedIn` and refuse `!hasPin` for actions. Accounts without a PIN may sign in by name only until `LEGACY_CLAIM_UNTIL` (2027-06-04, UTC+7)
- Usernames: `src/lib/username.ts` (`sanitizeUsername`, `validateUsername`, `usernameKey`) ⇄ the copy of `usernameKey` in `scripts/migrate-audit-2026-12.mjs`. `User.usernameKey` (unique, case/look-alike folded) decides "same name"; name lookups go exact `username` first, then `usernameKey` — never a case-insensitive regex
- Socket identity: `src/lib/socketAuth.ts` ⇄ `socket-server/core/socketAuth.ts` (same token format, key derived from `MATCH_RESULT_SECRET`). Game clients connect with `connectGameSocket()` (`src/lib/gameSocket.ts`), which sends a fresh `/api/auth/socket-token` + per-tab `clientId` in the handshake; the server takes username/userId from the token (guests: no userId), and a seat is reclaimed only by its owner identity (`seatOwners`). `POST /api/matches` resolves signed results by userId only
- Online 1v1 games (`SIGNED_RESULT_GAMES` in `gameRules.ts`) get win/total stats only from signed results in `POST /api/matches`, never from the score route
- Elo: `ELO_GAMES` + constants in `src/config/elo.ts` (caro, chess, battleship, wordchain, billiards, typecomet duels; never Monopoly or bots) ⇄ the copied formula in `scripts/backfill-elo-2026-12.mjs`. `POST /api/matches` rates a signed result between two different registered accounts right after `Match.create` (`applyMatchRatings`, `src/lib/elo.ts`: atomic pipeline update of `User.ratings.<game>`, plus `players.rating`/`ratingDelta` on the match). Boards: `?level=rating` in `api/leaderboard` (partial `rating_<game>` indexes) ⇄ the Rating tab in `board.ts`; profile lines in `records.ts`
- Progression (all resets in UTC+7 via `src/lib/vnTime.ts`): configs in `src/config/progression/` (`rewards`, `quests` `SCORE_TARGETS`, `achievements` `SCORE_SETS`, `continues` `CONTINUE_RULES`, `events`, `seasons`, `cosmetics`) ⇄ `src/lib/progression/` (`core`, `actions`, `serialize`, `matchRewards`). Every score-mode game needs a `SCORE_TARGETS` entry on the same scale as its saved score
- Coin continue: each game in `CONTINUE_RULES` must wire `useContinue` + `<ContinueOffer>` + an engine `revive()`, and save its score/match only after `cont.settled` (flappybird, trex, neonsnake, blockdrop, brickbreaker, spaceinvaders, tankbattle, mazemuncher, typecomet, minesweeper). Single-player runs only (never 1v1, bots, Keystroke Comet duels or the Daily Challenge) and one continue per run (`max: 1`); the price grows with the stage: `base + perStage × (stage − 1)`, where the stage is `max(client stage, run age / secondsPerStage)`; idle-duration anti-cheat checks in `gameSecurity.ts` include `CONTINUE_SLACK_SECONDS`. Bot wins count for rewards `BOT_WINS_PER_DAY` times a day; win achievements read `w.<game>` (baseline + rewarded wins), not the raw User fields
- T-Rex score rate: the engine caps itself at 60 updates/s (`STEP_MS` in `src/games/trex/useTrexEngine.ts`) and obstacles come at least 30 updates apart, so the `trex` rule in `gameSecurity.ts` allows at most 3 points/s; change both together
