# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Casual players, friends, and puzzle enthusiasts looking for quick, frictionless browser gaming on both mobile and desktop devices. Users engage solo during short breaks, practice against built-in bots, or compete socially in real-time private rooms.

## Product Purpose

Provide an accessible, responsive, and crafted web portal for classic single-player logic/arcade games and real-time online multiplayer duels. Success means zero-friction onboarding, crisp low-latency gameplay, honest telemetry, and a cohesive "Vở ô li" notebook experience across desktop and mobile.

## Positioning

A zero-friction, modern web gaming hub uniting **25 browser games**—18 single-player puzzle, word, logic, reflex, and arcade games alongside **7 real-time multiplayer duel titles** (`Caro`, `Chess`, `Battleship`, `Word Chain`, `Monopoly`, `8 Ball Pool`, and `Keystroke Comet`)—drawn as one squared school notebook ("Vở ô li"), without passwords or downloads.

## Operating Context

- Cross-platform web browsers (Desktop Chrome/Firefox/Safari/Edge and mobile touch browsers down to 375px).
- Fast casual and competitive sessions (1 to 45 minutes) with instant restarts and responsive touch/keyboard controls.
- Real-time multiplayer rooms with `?room=CODE` invite URLs, 6-character room codes, live room expiry countdowns, head-to-head rivalry records, and mutual rematch ready-checks.

## Capabilities and Constraints

- **Frontend**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Framer Motion, Matter.js, `chess.js`.
- **Backend / Real-time**: Standalone Node.js Express server running Socket.io (`socket-server/`) for multiplayer rooms, turn timers, and live lobby metrics.
- **Database**: MongoDB with Mongoose for persistent user profiles, score/time/duel records, match history, and global leaderboards.
- **Authentication**: Username accounts (2–20 chars; look-alike and case variants count as the same name) protected by a PIN and a signed `gp_auth` cookie. Accounts without a PIN may still sign in by name until 2027-06-04 (UTC+7), after which every account needs a PIN.
- **Single-Player & Arcade Games (18 dedicated + dual-mode)**: `2048`, `Minesweeper` (Beginner/Intermediate/Expert), `Wordle`, `Sudoku` (Easy/Medium/Hard), `T-Rex Runner`, `Flappy Bird`, `Aim Trainer`, `Pikachu`, `Line 98`, `Neon Snake`, `Retro Block Drop`, `Dino Egg Pop`, `Neon Nonogram` (5×5/10×10/15×15), `Cyber Space Invaders`, `Neon Brick Breaker`, `Cyber Tank`, `Neon Maze Muncher`, `Lattice Burst`, plus `Keystroke Comet` solo mode.
- **Multiplayer Games (7 with live rooms)**: `Caro` (online + bot practice), `Chess` (online + bot practice), `Battleship` (online), `Word Chain` (English & Vietnamese online), `Monopoly` (2–4 players online), `8 Ball Pool` (online duel + local 2P), and `Keystroke Comet` (EN/JA/ZH solo + 1v1 online duel).

## Brand Commitments

- **Name**: Game Portal.
- **Visual Feel**: "Vở ô li", a squared school notebook (see `DESIGN.md`) — warm paper with a 32px ruling and a pink margin rule, Mali handwriting for headings, two inks (ink blue `#26379a` for actions, X and player 1; red pen `#cf2f46` for scores, stamps, O and player 2), a yellow highlighter for "you are here", ruled index cards, washi tape and pastel sticky notes for results and toasts. Video games play inside dark `.screen` arenas set into the page; paper games (Caro, Sudoku, Nonogram, Minesweeper, Wordle) are drawn on the sheet.
- **Tone**: Calm, crisp, tactile, instrument-grade, and distraction-free.

## Evidence on Hand

- Fully functional codebase with Next.js frontend (`src/`), shared arena/shell primitives (`src/components/shared/`), and standalone WebSocket server (`socket-server/`).
- All 25 implemented games located in `src/games/`: `2048`, `aimtrainer`, `battleship`, `billiards`, `blockdrop`, `brickbreaker`, `caro`, `chess`, `eggpop`, `flappybird`, `latticeburst`, `line98`, `mazemuncher`, `minesweeper`, `monopoly`, `neonsnake`, `nonogram`, `pikachu`, `spaceinvaders`, `sudoku`, `tankbattle`, `trex`, `typecomet`, `wordchain`, `wordle`.
- MongoDB models in `src/models/` and shared socket/security types in `src/types/` and `src/lib/`.

## Product Principles

1. **Zero-Friction Access**: Players launch any game or join a room within seconds—no lengthy forms, passwords, or blocking guest traps.
2. **Instant & Responsive**: Viewport-fitted boards/canvases (`useViewportArena`), HiDPI rendering, zero-asset Web Audio (`useArcadeAudio`), and responsive socket sync.
3. **Cohesive Polish**: Every game shares one notebook shell (Mali title, red-pen HUD boxes, a dark `.screen` for video games, sticky-note results, one-sheet lobbies) while preserving its signature gameplay character.
4. **Touch & Desktop Parity**: `>= 44px` interactive targets, keyboard/arrow navigation, roving focus, and touch-ready controls across every view.
5. **Fair & Transparent Play**: Honest server/socket status notices, anti-cheat session verification, clear rules drawers, and transparent leaderboard & head-to-head tracking.

## Accessibility & Inclusion

- Global `:focus-visible` outlines, skip-to-content navigation, ARIA dialog focus trapping (`PortalDialog`), and `prefers-reduced-motion` support across CSS and Framer Motion.
- WCAG AA contrast (`#f1f5f9`, `#94a3b8`, and `#8b9cb3` on `#111827` and `#050a18` surfaces).
- Clear visual state indicators without relying on color alone or structural emojis.
