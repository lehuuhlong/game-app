<div align="center">

# Game Portal

**A browser game portal with 24 original takes on classic genres: solo arcade and puzzle games, plus real-time online rooms.**

No installs and no passwords. Play as a guest, pick a username to keep your scores, and climb the global leaderboards.

[Live site](https://game-portal-client.vercel.app) · [Games](#games) · [Architecture](#architecture) · [Getting started](#getting-started) · [Deployment](#deployment)

![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=next.js&logoColor=white)
![React](https://img.shields.io/badge/React-19-20232a?logo=react&logoColor=61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-0f172a?logo=tailwindcss&logoColor=38bdf8)
![Socket.io](https://img.shields.io/badge/Socket.io-4-010101?logo=socket.io&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose_9-47a248?logo=mongodb&logoColor=white)

</div>

---

## Overview

Game Portal is a Next.js 16 application paired with a standalone Socket.io server.

- **Solo games** run entirely in the browser: canvas or DOM, a single `requestAnimationFrame` loop, and procedurally synthesized Web Audio.
- **Scores** are submitted against a signed, server-issued game session and checked by per-game plausibility rules before they reach the leaderboard.
- **Online games** are authoritative on the socket server: rooms, turn validation, clocks and reconnects. Finished matches are recorded once to MongoDB.

### Highlights

- **25 games**: 6 online multiplayer games and 19 solo games (Keystroke Comet also has 1v1 online duels), 15 of which rank on score leaderboards.
- **Fair play by design**:
  - HMAC-signed game sessions
  - per-game anti-cheat rules calibrated from each game's own scoring formula (max points per second, minimum stage times, counter consistency)
  - rate limiting on the session, score and match endpoints
- **Leaderboards and profiles**: per-game rankings, a champions podium, player profiles, recent matches, head-to-head records and rivals.
- **Zero asset weight for sound and card art**:
  - every sound effect is synthesized with the Web Audio API, with no audio files
  - every game card preview is an inline animated SVG, with no thumbnails
- **One design system**: "Vở ô li", a squared school notebook. Warm ruled paper, Mali handwriting for headings, ink blue for actions, a teacher's red pen for scores and stamps, a yellow highlighter for "you are here", index cards, washi tape and sticky notes. Arcade games play inside dark screens taped onto the page. Every counter uses tabular numerals, and reduced motion is supported. See [`DESIGN.md`](DESIGN.md).
- **Five interface languages**: English, Vietnamese, Simplified Chinese, Japanese and Korean (next-intl). The language is in the URL (`/games`, `/vi/games`, …). Every page, toast and game screen is translated, and canvas text is translated at draw time.
- **Mobile-ready**: touch controls (swipe, on-screen pads, tap targeting) and layouts verified at 375 px.

---

## Games

### Online multiplayer

Room codes, a live lobby list and reconnect handling, all served by the socket server.

| Game | Players | Notes |
| --- | --- | --- |
| [Chess](src/games/chess) | 1v1 | Standard rules via `chess.js`, 15-minute clocks; practice bot with three difficulty levels |
| [Caro](src/games/caro) | 1v1 | Five in a row on a large grid; local play and a three-level bot |
| [Battleship](src/games/battleship) | 1v1 | Fleet placement, fog of war, turn-based shots |
| [Word Chain](src/games/wordchain) | 1v1 | Each word starts with the previous word's last letter; English and Vietnamese |
| [Monopoly](src/games/monopoly) | 2–4 | Property trading, houses and hotels, rent and bankruptcy |
| [8 Ball Pool](src/games/billiards) | 1v1 | Matter.js physics; local or online |

### Arcade (score-based)

| Game | Notes |
| --- | --- |
| [Cyber Tank](src/games/tankbattle) | Hover-tank arena: uplinks, ricochets, cannon heat, nine unit types, a boss core every fourth sector |
| [Neon Maze Muncher](src/games/mazemuncher) | A new procedural maze every stage; streak scoring and four shape-coded sentinels with patrol/alert AI |
| [Keystroke Comet](src/games/typecomet) | Typing defense in English (CEFR A1–C2), Japanese (JLPT N5–N1, romaji) or Chinese (HSK 1–6, pinyin); Learn / Hint / Master assist levels |
| [Cyber Space Invaders](src/games/spaceinvaders) | Wave shooter with dive attacks, power-ups and multi-phase bosses |
| [Neon Brick Breaker](src/games/brickbreaker) | Multi-ball, lasers and boss bricks |
| [Neon Snake](src/games/neonsnake) | Speed-ramping snake on a neon grid |
| [Flappy Bird](src/games/flappybird) | Endless pipes with shrinking gaps |
| [T-Rex Runner](src/games/trex) | Endless runner with jump and duck |
| [Aim Trainer](src/games/aimtrainer) | 60-second precision and reaction drill |
| [Dino Egg Pop](src/games/eggpop) | Bubble shooter with wall bounces and cluster drops |

### Puzzle

| Game | Mode | Notes |
| --- | --- | --- |
| [Retro Block Drop](src/games/blockdrop) | Score | Falling blocks with rotation, ghost piece and line-clear combos |
| [Lattice Burst](src/games/latticeburst) | Score | Place three pieces at a time on an 8×8 lattice; full rows and columns burst, chains build a streak |
| [2048](src/games/2048) | Score | Sliding tiles with keyboard and swipe |
| [Pikachu](src/games/pikachu) | Score | Tile-connect: link pairs with at most two turns, against the clock |
| [Line 98](src/games/line98) | Score | Align five or more balls on a 9×9 board |
| [Neon Nonogram](src/games/nonogram) | Score + time | Picture logic puzzles with row and column clues |
| [Minesweeper](src/games/minesweeper) | Time trial | Three board sizes, chording and flags |
| [Sudoku](src/games/sudoku) | Time trial | Three difficulties, pencil notes and highlighting |
| [Wordle](src/games/wordle) | Win rate | Five-letter word in six guesses, with guess distribution |

All games are original implementations of their genres: their own names, art, levels and rules.

---

## Architecture

```mermaid
flowchart LR
    subgraph Browser["Browser (Next.js 16 · React 19)"]
        Games["Game engines<br/>canvas / DOM · rAF loop · Web Audio"]
        Session["useGameSession<br/>signed session token"]
        SocketClient["socket.io-client"]
    end

    subgraph Web["Next.js route handlers (Vercel)"]
        SessionAPI["POST /api/games/session"]
        ScoreAPI["PATCH /api/users/:id/score"]
        MatchAPI["POST /api/matches"]
        BoardAPI["GET /api/leaderboard"]
        Security["gameSecurity.ts<br/>per-game validation · rate limits"]
    end

    subgraph Realtime["Socket server (Railway)"]
        Rooms["Room core<br/>handlers.ts · core/"]
        Modules["Game modules<br/>games/*.ts"]
    end

    DB[("MongoDB<br/>User · Match · GameSession")]

    Games --> Session --> SessionAPI
    Games -->|"score + token"| ScoreAPI --> Security
    Games -->|"match result"| MatchAPI --> Security
    SocketClient <-->|"WebSocket"| Rooms --- Modules
    SessionAPI --> DB
    Security --> DB
    BoardAPI --> DB
```

### Score integrity

1. **Session**: when a run starts, the client asks `POST /api/games/session` for a token. The token is HMAC-SHA256 signed with `GAME_SESSION_SECRET` and bound to the game and start time.
2. **Submission**: the score (`PATCH /api/users/:id/score`) and the match record (`POST /api/matches`) carry that token. The server verifies the signature and the session age before anything else.
3. **Validation**: `src/lib/gameSecurity.ts` applies the game's own rules. These cover an absolute ceiling, points-per-second limits, minimum durations for score milestones, and consistency between the score and the counters the client reports (stages, pickups, keystrokes and so on).
4. **Throttling**: the session, score and match endpoints are rate-limited per IP, and duplicate match submissions are rejected.

### Multiplayer

The socket server (`socket-server/`) is an Express + Socket.io service.

- `handlers.ts` and `core/` own rooms, lobbies, timers and reconnects.
- Each online game is one module in `socket-server/games/`, which validates moves server-side.
- The Next.js app only renders state and records the final result.

---

## Tech stack

| Area | Tools |
| --- | --- |
| Framework | Next.js 16 (App Router, Turbopack), React 19, TypeScript 5 |
| Styling and motion | Tailwind CSS 4, Framer Motion, Lenis |
| Game runtime | HTML5 Canvas 2D, Matter.js (billiards), `chess.js`, `react-chessboard`, Web Audio API |
| Real-time | Socket.io 4 (Express server + `socket.io-client`) |
| Data | MongoDB with Mongoose 9 |
| Hosting | Vercel (web app, Web Analytics), Railway (socket server) |

---

## Getting started

### Prerequisites

- Node.js 20.9 or newer
- A MongoDB database (local or [Atlas](https://www.mongodb.com/atlas))

### 1. Install

```bash
git clone https://github.com/lehuuhlong/game-app.git
cd game-app
npm install
npm --prefix socket-server install
```

### 2. Configure

Create `.env.local` in the project root:

```env
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>/game-portal
NEXT_PUBLIC_SOCKET_URL=http://localhost:4000
GAME_SESSION_SECRET=<a long random string>
```

The socket server reads `PORT` (default `4000`) and `CLIENT_ORIGIN` (the web app origin, e.g. `http://localhost:3000`; several origins may be comma-separated).

### 3. Run

```bash
# Web app on http://localhost:3000
npm run dev

# Socket server on http://localhost:4000 (only needed for online games)
npm --prefix socket-server run dev
```

### Quality checks

| Check | Command |
| --- | --- |
| Types | `npx tsc --noEmit` (if it fails in `.next/types/validator.ts`, run `npx next typegen`) |
| Lint | `npx eslint <changed files or one folder>` (`npm run lint` is not supported on Next 16) |
| Production build | `npm run build` (needs `MONGODB_URI`) |
| Socket server types | `cd socket-server && npx tsc --noEmit` |
| Game wiring audit | `python3 .claude/skills/verify-game/scripts/check_registration.py <id> <statField>` |
| Translations | `python3 .claude/skills/verify-game/scripts/check_messages.py` (every language file has the keys of `en.json`) |

---

## Project structure

```text
game-app/
├── src/
│   ├── app/                # App Router: [locale]/ pages and /games/<id> routes, /api route handlers
│   ├── games/<id>/         # One folder per game: engine hook, component, sounds, render helpers
│   ├── components/         # Landing, leaderboard, auth and shared UI
│   ├── config/games.ts     # Game registry (titles, tags, categories)
│   ├── hooks/              # useGameSession and shared hooks
│   ├── i18n/               # next-intl routing and messages/<locale>.json (en, vi, zh, ja, ko)
│   ├── lib/                # MongoDB connection, sessions, anti-cheat rules, rate limiting
│   ├── models/             # Mongoose models: User, Match, GameSession
│   └── types/              # Shared types, including socket events
├── socket-server/          # Express + Socket.io server: core/, games/, handlers.ts
├── .claude/                # Claude Code skills and agents for building and auditing games
├── DESIGN.md               # Design system
└── PRODUCT.md              # Product context
```

### Adding a game

New games follow a documented workflow that registers a game across every layer: route, registry, card preview, icon, session TTL, anti-cheat rule, database field, leaderboard and profile.

- Workflow: `.claude/skills/new-game/SKILL.md`, including a scaffold script and the full touchpoint list.
- Wiring check: `check_registration.py`.
- Contributor rules (English source code and copy, every UI string translated through next-intl, no audio or thumbnail files, design tokens, sync points between duplicated lists): [`.claude/CLAUDE.md`](.claude/CLAUDE.md).

---

## Deployment

| Service | Host | Root | Build → start | Environment |
| --- | --- | --- | --- | --- |
| Web app | Vercel | repository root | `next build` | `MONGODB_URI`, `NEXT_PUBLIC_SOCKET_URL`, `GAME_SESSION_SECRET`, `MATCH_RESULT_SECRET`, Upstash Redis |
| Socket server | Railway | `socket-server/` | `npm run build` → `npm start` | `CLIENT_ORIGIN`, `MATCH_RESULT_SECRET`, `PORT` (injected) |

Notes:

- `NEXT_PUBLIC_SOCKET_URL` is inlined at build time. Changing it requires a redeploy.
- Always set `GAME_SESSION_SECRET` in production. Without it, every session, score and match request fails with 500 (fail-closed).
- `CLIENT_ORIGIN` takes a comma-separated list, so a stable preview or staging domain can join online rooms too.
- On a redeploy the socket server stops opening rooms, lets matches in progress finish for `SHUTDOWN_GRACE_MS` (default 25 s), then exits; a match still running then is cancelled (nobody is awarded the win). Railway kills the process `RAILWAY_DEPLOYMENT_DRAINING_SECONDS` after SIGTERM (default 0), so set that variable above the grace period.
- `GET /api/health` pings MongoDB and reports the deployed commit; point an uptime monitor at it and at the socket server's `/health`.
- `/admin` (accounts listed in `ADMIN_USER_IDS`, with a PIN) shows replay mismatches, anti-cheat rejections and server/page errors per game, and can suspend an account, reset a stat or rename it. Every change needs a reason and is kept in an audit log.
- When a change touches the socket protocol, deploy the socket server first.

The full release checklist, preflight and smoke-test scripts live in `.claude/skills/deploy/`.

---

## Contributing

1. Create a branch from `main` (`feat/<topic>`, `fix/<topic>`, `style/<topic>`).
2. Follow [`.claude/CLAUDE.md`](.claude/CLAUDE.md) and [`DESIGN.md`](DESIGN.md).
3. Run the quality checks above, then open a pull request with a summary and verification notes.

## License

This repository does not include an open-source license. All rights reserved by the author.

<div align="center">
<sub>Built by <a href="https://github.com/lehuuhlong">Le Huu Hoang Long</a>.</sub>
</div>
