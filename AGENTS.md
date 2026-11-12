# Game Portal — Agent Development Guidelines & Repository Rules

Welcome to the **Game Portal** codebase. This file serves as the primary rulebook and architectural blueprint for AI agents working within this repository. Follow these principles strictly when adding new games, refining UI/UX, or maintaining existing features.

---

## 1. Tech Stack & Architecture Overview

- **Framework**: [Next.js 16](./next.config.ts) (App Router), [React 19](./package.json), TypeScript 5.
- **Styling**: [Tailwind CSS v4](./src/app/globals.css) with `@theme inline` design tokens, pure CSS custom variables.
- **Animation**: [Framer Motion](./package.json) (springs, layout animations, presence exit/entry, respecting `prefers-reduced-motion`).
- **Game Physics & 3D**: Matter.js (2D rigid body physics), Three.js (3D rendering), Chess.js (chess rules engine).
- **Audio Engine**: Pure Web Audio API synthesized audio (Zero external MP3/WAV dependencies).
- **Multiplayer / Backend**: Standalone Express + Socket.io server in [socket-server/](./socket-server).
- **Database**: MongoDB with Mongoose ([src/models/](./src/models)).
- **State Management**: React custom hooks + Zustand for persistent client state.

---

## 2. Design System: Restrained Dark Sanctuary (Single-Color Accent)

All games and UI components must adhere to the design language defined in [DESIGN.md](./DESIGN.md):

- **Single-Color Restraint (STRICT)**:
  - Keep UI clean, modern, and **never garish or rainbow-colored**. Use neutral dark surfaces + **strictly 1 solid accent color (`accent`)**.
  - **Zero UI Gradients & Zero Heavy Glows**: Never use `bg-gradient-to-*`, `linearGradient`, `radialGradient`, or heavy colored neon blur halos inside game UI, HUDs, buttons, modals, or landing chrome.
- **Palette**:
  - Dark Canvas: `#050a18` (`bg-background`), `#0c1425` (`bg-background-secondary`).
  - Surfaces: `#111827` (`bg-surface`), `#1e293b` (`bg-surface-hover`).
  - Borders: `#1e293b` (`border-border`), `#334155` (`border-border-hover`).
  - Single Solid Accent (Blue): `#60a5fa` (`text-accent`, `border-accent` on dark surfaces), `#3b82f6` (`accent-hover`), and high-contrast solid CTA fill (`#2563eb` / `blue-600`, meeting WCAG 4.5:1 with white text).
  - Text: High contrast `#f1f5f9` (`text-foreground`), `#94a3b8` (`text-foreground-secondary`), `#64748b` (`text-foreground-muted`).
- **Subtle Glassmorphism & Icons**:
  - Use `backdrop-blur-md bg-surface/80 border border-border/80 shadow-md` for floating cards, HUD headers, and modals.
  - Use crisp inline SVG icons (or `GameIcons.tsx`) instead of emojis for structural UI controls and badges.
- **Interactive Polish ("Juice")**:
  - Smooth hover lifts (`hover:-translate-y-1 transition-all duration-200`).
  - Tactile button active states (`active:scale-95`) and visible `:focus-visible` outlines.
  - Stable numeric counters (`font-mono tabular-nums`), single-accent floating score pops (`+100`), and subtle screen shake respecting `prefers-reduced-motion`.

---

## 3. Language & Localization Policy: English Only (STRICT)

Whenever creating, scaffolding, or updating any game in the portal:
- **100% English Game UI & Content**: ALL in-game UI copy, HUD labels (`Score`, `Best`, `Level`, `Time`, `Combo`, `Lives`), start screen guides, pause overlays, game over/victory dialogs, rules modals, difficulty options, button labels (`Play Now`, `Try Again`, `Resume`), and interactive tooltips **MUST BE IN ENGLISH**.
- **100% English Metadata**: Game titles, descriptions in [src/config/games.ts](./src/config/games.ts), route SEO metadata in `src/app/games/<game-id>/page.tsx`, tags, and daily spotlight goals in [src/components/landing/DailySpotlight.tsx](./src/components/landing/DailySpotlight.tsx) must be strictly in English.
- **100% English Code & Security Logs**: Variable names, code comments, console warnings, and anti-cheat rejection reasons in [src/lib/gameSecurity.ts](./src/lib/gameSecurity.ts) must be written in English.
- **Zero Non-English In-Game Text**: Never use Vietnamese or other non-English languages for in-game content, game UI text, or game metadata.

---

## 4. No Test File Policy (STRICT)

Whenever creating, scaffolding, or updating any game in the portal:
- **Do NOT create, scaffold, or update `.test.ts`, `*.test.tsx`, or test files**.
- Only create and modify the core game source files: `types.ts`, `sounds.ts`, `use<Game>Engine.ts`, `Game<Game>.tsx`, and `index.ts`.
- Verification must be conducted strictly via TypeScript checking (`npx tsc --noEmit`), linting (`npm run lint`), and Next.js production builds (`npm run build`), plus runtime browser checks (`chrome-devtools` when available).
- Do NOT generate or update unit tests, stress tests, or mock tests unless the user explicitly and specifically asks for them.

---

## 5. Mandatory 7-Point Checklist for Adding Any New Game

When adding a new game with identifier `<game-id>` (e.g. `brickbreaker`), you **MUST** complete all 7 steps (ensuring all user-facing copy and metadata are strictly in English):

1. **Game Implementation Folder** in `src/games/<game-id>/`:
   - `types.ts`: Game state, entities, difficulty, and action interfaces.
   - `use<Game>Engine.ts` (or `use<Game>Logic.ts`): Custom React hook containing game loop, tick, input listeners, score state, and cleanup.
   - `sounds.ts`: Pure Web Audio API synthesizer for all in-game sound effects (jump, hit, score, win, lose).
   - `Game<Game>.tsx`: Main component with responsive canvas/board, HUD scoreboard, keyboard & mobile controls, pause/game over modal (all labels in English), and `useGameSession`.
   - `index.ts`: Re-export `Game<Game>`.

2. **Next.js App Route**:
   - `src/app/games/<game-id>/page.tsx`: Route page with English metadata (title, description, keywords), layout container, and game component.

3. **Dynamic Visual Graphic (Bento Card Preview)**:
   - In [src/components/landing/GameVisualGraphic.tsx](./src/components/landing/GameVisualGraphic.tsx), add animated SVG graphic for the Bento card preview (supports light/dark mode).
   - *(Do NOT create static `public/games/<game-id>/thumbnail.svg` files; preview visuals are rendered exclusively via `GameVisualGraphic.tsx`)*.

4. **Game Registry**:
   - In [src/config/games.ts](./src/config/games.ts), add entry to `GAMES` with English `title`, `description`, `tags`, and an understated card `color` (no `thumbnail` required), AND register `<game-id>` in `SCORE_GAMES` or `MULTIPLAYER_GAMES`.

5. **Home & Discovery Pages**:
   - [src/app/page.tsx](./src/app/page.tsx): Add `<game-id>` to `COMPLETED_GAME_IDS` (and `HOT_GAME_IDS` if featured; remove from `COMING_SOON_GAMES` if graduating).
   - [src/app/games/page.tsx](./src/app/games/page.tsx): Add estimated session duration.
   - [src/components/landing/GameCard3D.tsx](./src/components/landing/GameCard3D.tsx): Add estimated duration map.
   - [src/components/landing/GameIcons.tsx](./src/components/landing/GameIcons.tsx): Add 24x24 SVG icon component and case in `getGameSvgIcon()`.
   - [src/components/landing/DailySpotlight.tsx](./src/components/landing/DailySpotlight.tsx): Add daily spotlight target goal with English `goal`, `reward`, and `difficulty`.

6. **Session, Security, Database & Leaderboard Integration**:
   - [src/app/api/games/session/route.ts](./src/app/api/games/session/route.ts): Add `<game-id>` to `VALID_GAMES` (and `isFastArcade` if quick-restart).
   - [src/lib/gameSession.ts](./src/lib/gameSession.ts) (`MAX_SESSION_AGE_MS`) & [src/hooks/useGameSession.ts](./src/hooks/useGameSession.ts) (`GAME_TTL_MS`): Configure session TTL if different from the 2-hour default.
   - [src/lib/gameSecurity.ts](./src/lib/gameSecurity.ts): Add anti-cheat threshold rule for `<game-id>` with English rejection reasons.
   - [src/models/User.ts](./src/models/User.ts) & [src/models/Match.ts](./src/models/Match.ts): Add score/stat fields + B-tree index in `User.ts`, and register `<game-id>` in `AllGameType` / `MatchSchema` enum in `Match.ts`.
   - [src/app/api/users/[id]/score/route.ts](./src/app/api/users/[id]/score/route.ts): Add `<game-id>` to `VALID_GAMES`, update logic in `PATCH`, and include field in response (client submits `game: '<game-id>'`, NOT `gameType`).
   - [src/app/api/auth/login/route.ts](./src/app/api/auth/login/route.ts) & [src/components/auth/AuthProvider.tsx](./src/components/auth/AuthProvider.tsx): Expose `bestScore<Game>` on the authenticated user object/type.
   - [src/app/api/leaderboard/route.ts](./src/app/api/leaderboard/route.ts), [src/app/leaderboard/page.tsx](./src/app/leaderboard/page.tsx), [src/components/leaderboard/PlayerProfileModal.tsx](./src/components/leaderboard/PlayerProfileModal.tsx), [src/components/leaderboard/LiveMatchFeed.tsx](./src/components/leaderboard/LiveMatchFeed.tsx), & [src/app/api/matches/route.ts](./src/app/api/matches/route.ts): Wire leaderboard queries, UI tab/table, profile stats, and match feed formatting.

7. **Multiplayer (If applicable)**:
   - [socket-server/src/types.ts](./socket-server/src/types.ts) & [socket-server/src/handlers.ts](./socket-server/src/handlers.ts): Register room events and server-side state.

---

## 6. Performance & Memory Safety Guidelines

1. **Canvas Lifecycle**:
   - Always cancel `requestAnimationFrame(animId)` in the `useEffect` cleanup return.
   - Remove all window keydown/touch event listeners when unmounting.
2. **Web Audio Safety**:
   - Never initialize `AudioContext` until user interaction occurs (browser autoplay policy).
   - Reuse a single lazily-created `AudioContext` instance.
   - Always call `gainNode.disconnect()` or ramp volume to 0 to prevent audio clicking.
3. **Responsive Scaling**:
   - Ensure games dynamically scale to mobile viewport widths (`< 480px`, tested down to `375px`).
   - Provide virtual on-screen touch controls (D-Pad, swipe, or touch tap) for mobile touchscreens with `touch-action: none`.

---

## 7. Skills & Specialized Agents Available

The workspace includes custom skills and agents in `.agents/`, paired with global UI/UX skills:
- **Workspace Skills** (`.agents/skills/`):
  - `game-creator`: Complete guide & templates to scaffold and register new games across all portal touchpoints.
  - `game-ui-enhancer`: Recipes for restrained single-accent UI, animations, Web Audio sound design, and mobile responsiveness.
  - `game-multiplayer-engine`: Protocols for real-time multiplayer with Socket.io.
  - `game-database-leaderboard`: End-to-end guide and templates for MongoDB persistence, session tokens, anti-cheat validation, score APIs, and leaderboard integration.
  - `arcade-space-shooter`: Guide for Canvas 2D shooters, cubic Bézier swooping trajectories, particle systems, and laser synthesis.
- **Global UI/UX Plugin Skills** (`~/.gemini/config/plugins/ui-ux-pro-max/.claude/skills/`):
  - `ui-ux-pro-max` (with `scripts/search.py`), `ui-styling`, `design-system`, `design`, `brand`, `banner-design`, `slides` — used for layout structure, accessibility, typography, and Next.js/React/Tailwind best practices while strictly enforcing the **single-accent monochrome restraint** (ignore multi-color/gradient palette suggestions).
- **Agents** (`.agents/agents/`):
  - `game-architect`: Specialist in mechanics, loop timing, math, and code generation.
  - `ui-polisher`: Specialist in restrained single-accent UI aesthetics, subtle glassmorphism, Framer Motion, game juice, and Web Audio synthesis.
  - `db-leaderboard-specialist`: Specialist in MongoDB persistence, game session security, score endpoints, and leaderboard integration.
  - `game-debugger-auditor`: Specialist in TypeScript auditing, memory leaks, anti-cheat validation, UI/a11y checks, and runtime browser verification.
  - `space-arcade-specialist`: Specialist in retro space shooters, Galaga dive-bomb pathfinding, and boss wave orchestration.
