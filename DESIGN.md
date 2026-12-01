---
name: Game Portal
description: Modern web gaming portal featuring classic logic puzzles and real-time multiplayer games
colors:
  primary: "#60a5fa"
  primary-solid: "#5070b8"
  primary-solid-hover: "#4a66b0"
  primary-hover: "#3b82f6"
  background: "#050a18"
  background-secondary: "#0c1425"
  surface: "#111827"
  surface-hover: "#1e293b"
  foreground: "#f1f5f9"
  foreground-secondary: "#94a3b8"
  foreground-muted: "#8b9cb3"
  accent-light: "rgba(59, 130, 246, 0.12)"
  border: "#1e293b"
  border-hover: "#334155"
  landing-ground: "#03050b"
  landing-panel: "#05070d"
  landing-signal: "#93c5fd"
  landing-hairline: "rgba(255, 255, 255, 0.09)"
  landing-hairline-strong: "rgba(255, 255, 255, 0.25)"
typography:
  display:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: "clamp(2rem, 5vw, 3.5rem)"
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: "clamp(1.5rem, 3vw, 2.25rem)"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "normal"
  body:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "normal"
  label:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "0.05em"
  landing-display:
    fontFamily: "Saira, system-ui, sans-serif"
    fontSize: "clamp(2.4rem, 5.4vw, 4.75rem)"
    fontWeight: 200
    lineHeight: 1.02
    letterSpacing: "0.03em"
    fontVariation: "'wdth' 118"
  landing-headline:
    fontFamily: "Saira, system-ui, sans-serif"
    fontSize: "clamp(1.75rem, 3.4vw, 2.75rem)"
    fontWeight: 200
    lineHeight: 1.08
    letterSpacing: "0.06em"
    fontVariation: "'wdth' 118"
  landing-title:
    fontFamily: "Saira, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: "0.2em"
    fontVariation: "'wdth' 112"
  landing-label:
    fontFamily: "Saira, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: "0.3em"
    fontVariation: "'wdth' 112"
  landing-label-sm:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 400
    lineHeight: 1.3
    letterSpacing: "0.2em"
  landing-body:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.75
    letterSpacing: "0.02em"
rounded:
  sm: "10px"
  md: "16px"
  lg: "24px"
  full: "9999px"
  landing-plate: "14px"
  landing-tile: "16px"
  landing-card: "20px"
  landing-panel: "22px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.primary-solid}"
    textColor: "#ffffff"
    rounded: "{rounded.md}"
    padding: "12px 24px"
  button-primary-hover:
    backgroundColor: "{colors.primary-solid-hover}"
  card-base:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.md}"
    padding: "20px 24px"
  input-base:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.sm}"
    padding: "12px 16px"
  landing-button-primary:
    backgroundColor: "{colors.primary-solid}"
    textColor: "#ffffff"
    rounded: "{rounded.full}"
    height: "48px"
    padding: "0 8px 0 28px"
  landing-button-primary-hover:
    backgroundColor: "{colors.primary-solid-hover}"
  landing-button-ghost:
    backgroundColor: "transparent"
    textColor: "#e2e8f0"
    rounded: "{rounded.full}"
    height: "48px"
    padding: "0 28px"
  landing-panel:
    backgroundColor: "{colors.landing-panel}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.landing-panel}"
    padding: "28px"
  landing-plate-card:
    backgroundColor: "{colors.landing-panel}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.landing-card}"
    padding: "8px"
---

# Design System: Game Portal

## Overview

**Creative North Star: "The Restrained Dark Sanctuary"**

Game Portal is a crisp, distraction-free gaming sanctuary designed for immediate playability across desktop and mobile devices. Built upon deep neutral dark-slate canvas tones, subtle frosted glassmorphic surfaces, and **strictly 1 solid blue accent color**, the interface stays calm, legible, and refined — never garish or cluttered with rainbow gradients.

The visual interface prioritizes clarity: interactive cards lift smoothly on hover; navigation and modal sheets float naturally above dark canvas backdrops; and crisp typography ensures score counters, turn timers, and logic board tiles are legible at a glance.

**Key Characteristics:**
- Deep dark-mode canvas (`#050a18`) paired with neutral slate surfaces (`#111827`).
- Subtle frosted glassmorphism (`16px` blur with `1px` `#1e293b` borders) across headers, cards, and modals.
- **Strictly 1 accent hue (Blue)** + neutral slates — zero multi-color UI gradients and zero heavy neon halos.
- Tactile micro-interactions: clean elevation lift, `active:scale-95` press feedback, and `prefers-reduced-motion` support.

**Scope (Observatory + Arena Architecture).** Game Portal connects two complementary dark surfaces under one steel-blue action (`#5070b8` `--cta`) and tabular-numeric system across **25 browser games** (including **7 live online multiplayer titles**):
- **Observatory (`[data-surface="observatory"]` / `.observatory`)** governs portal navigation & discovery pages (`/`, `/games`, `/leaderboard`, `/players/*`) plus the global `⌘K` `QuickJumpModal`: near-black space ground (`#03050b`), hairline 1px rings and panels, Saira extralight expanded uppercase display, wide-tracked HUD labels (11px floor), and Instrument Gold wayfinding.
- **Arena (`[data-surface="arena"]`)** governs all 25 `/games/*` play routes: Abyssal Navy canvas (`#050a18`), Deep Slate surfaces (`#111827`), `Inter` UI typography, `GameStage` and `MatchLobby` shells, and `#5070b8` actions. `Navbar` and `Footer` adapt seamlessly between `#03050b` on Observatory routes and `#050a18` on Arena routes (with a slim single-row Arena utility footer on `/games/*`) so there is never a two-tone seam.

## Colors

The palette pairs deep neutral navy/slate surfaces with **1 single blue accent family** for primary actions and active states.

### Primary Accent (Single Hue)
- **Accent Text / Border (`--accent`)** (`#60a5fa`): High-visibility blue used for text highlights, icons, active indicators, and focus outlines on dark surfaces.
- **CTA Fill (`--cta`, Tailwind `bg-cta`)** (`#5070b8`): Soft steel blue taken from the cold side of the hero orbit ring, reserved for primary action buttons. White `--cta-foreground` text holds 4.8:1. About half the saturation of the retired `#2563eb`, so it reads calm on the near-black grounds instead of glaring.
- **CTA Hover (`--cta-hover`, `hover:bg-cta-hover`)** (`#4a66b0`): One step darker on hover (5.5:1 with white). A lighter hover cannot keep white text at 4.5:1.
- **Accent Hover (`--accent-hover`)** (`#3b82f6`): Hover tone for accent text and icons.

### Neutral
- **Abyssal Navy** (`#050a18`): Deep base canvas background.
- **Nightfall Secondary** (`#0c1425`): Sub-surface canvas for nested game arenas and board containers.
- **Deep Slate Surface** (`#111827`): Elevated surface layer for cards, sidebars, and dialog modals.
- **Slate Surface Hover** (`#1e293b`): Interactive surface hover color and primary border tone.
- **Crisp Foreground** (`#f1f5f9`): Primary high-contrast text and icon color.
- **Muted Slate** (`#94a3b8`): Secondary descriptive text and sub-labels.
- **Faint Slate** (`#8b9cb3`): Tertiary text, disabled states, and subtle placeholder hints (`>= 4.5:1` WCAG AA contrast on `#111827` and `#050a18`).

### Named Rules
**The Single-Accent Restraint Rule.** Deep neutral backgrounds anchor the entire viewport. Only 1 solid accent color (`accent` blue) is used in UI chrome—reserved strictly for primary CTAs, active tabs, and key score/focus indicators. Never mix secondary rainbow accents (amber, violet, emerald, rose) or gradients into portal UI chrome. Exception: the Observatory pages (`/`, `/games`, `/leaderboard`, `/players/*`) use the black hole's warm gold for frames and current state; see the gold rules under Do's and Don'ts.

### Landing observatory
- **Deep Space Ground** (`landing-ground`): the landing page canvas, darker and more neutral than Abyssal Navy, so the hero artwork's light reads as the only luminous thing on the page.
- **Instrument Black** (`landing-panel`): panel and plate-card fill, laid at 80% over the ground for HUD panels and solid for game plate cards; target and mode-strip cards use a near-identical `#04060c` at 70%.
- **Signal Blue** (`landing-signal`, Tailwind `blue-300`): orbit and radar markers, the live dot and hover arrows. `blue-100` carries the daily challenge game name.
- **Instrument Gold** (Tailwind `amber-200`/`amber-300`): `.frame-gold` frames on the hero cards, the closing call and the /leaderboard panels, the active nav item and every current/selected state. Never actions, never section labels.
- **Hairline** (`landing-hairline`, white at 9%) and **Hairline Strong** (`landing-hairline-strong`, white at 25%): the full stroke vocabulary runs white at 7–25% (7% dividers, 8–12% panel and plate edges, 15–20% chip and icon rings, 25% hover). Icon disc rings go to 35%; HUD corner ticks sit at 60%.
- **Text:** `slate-100`/white for titles, `slate-300` body, `slate-400` labels, notes and timestamps. `slate-500` only for decorative glyphs (hover arrows), never for readable text: it fails AA at 11–12px on the ground.

**The Hero-Only Heat Rule.** The cold-blue to warm-amber glow (the accretion ring, its radial washes and warm star specks) lives only inside the hero orbit artwork: the canvas and the SVG HUD drawn over it (user decision 2026-11-23). Outside the art, warm colour is limited to the gold hairline frames and current-state marks below; buttons, labels, cards and chips stay neutral hairline plus blue, and no glow or warm fill leaves the hero.

## Typography

**Display Font:** Inter (with system-ui, -apple-system, sans-serif fallback)
**Body Font:** Inter (with system-ui, -apple-system, sans-serif fallback)
**Label / Number Font:** Geist Mono / Inter Mono (for timers, scores, and move notations)

**Character:** Modern, clean, geometric sans-serif delivering razor-sharp legibility across high-DPI displays and compact mobile screens, paired with tabular mono digits for jitter-free score counters.

### Hierarchy
- **Display** (800 / Extrabold, clamp(2rem, 5vw, 3.5rem), line-height: 1.1): Hero portal title and section headlines.
- **Headline** (700 / Bold, clamp(1.5rem, 3vw, 2.25rem), line-height: 1.2): Section headers ("All Games", "Global Leaderboard").
- **Title** (700 / Bold, 1.25rem, line-height: 1.3): Game card titles, modal headers, and player name badges.
- **Body** (400 / Regular, 0.875rem, line-height: 1.5): Game descriptions, lobby chat messages, and rules explanations.
- **Label** (600 / Semibold, 0.75rem, letter-spacing: 0.05em, uppercase): Player count badges, difficulty chips, and column headers.

### Named Rules
**The Stable Numerics Rule.** All timer counters, high scores, and live move clocks must use monospace / tabular font variants (`font-mono tabular-nums`) to prevent visual jitter and layout width shifts during rapid countdowns.

### Landing observatory
**Display / HUD Font:** Saira variable (loaded via `next/font` as `--font-display`, width axis `wdth` enabled), scoped to the landing page wrapper.
**Body Font:** Inter, as site-wide. **Figures:** `font-mono tabular-nums`, as site-wide.

**Character:** an extralight, stretched, all-caps instrument voice over plain Inter reading text; the display is quiet by weight and loud only by size and width.

- **Landing Display** (200 / Extralight, uppercase, `font-stretch: 118%`, clamp(2.4rem, 5.4vw, 4.75rem), line-height 1.02, tracking 0.03em): the hero headline only.
- **Landing Headline** (200 / Extralight, uppercase, stretch 118%, clamp(1.75rem, 3.4vw, 2.75rem), line-height 1.08, tracking 0.06em): section titles ("Daily challenge", "Open rooms", "Featured games"). Game names shown as targets use the same face at 26–34px with 0.12–0.14em tracking in `blue-100` or white; the closing call goes up to clamp(2rem, 4.2vw, 3.5rem).
- **Landing Title** (400, uppercase, stretch 112%, 13px, tracking 0.2em): game names on plate cards, match tiles and room rows.
- **HUD Label ramp**, all uppercase and wide-tracked:
  - 11px, tracking 0.3em, stretch 112%, Saira: panel section labels in `slate-400`.
  - 11px, tracking 0.12–0.2em, Inter: stat terms (`dt`) and metric names in `slate-400` (single line); the satellite caption in the hero art uses Saira at 11px / 0.3em.
  - 11px, tracking 0.08em (0.2em from `sm`), Saira: genre-strip segment names.
  - Nothing on the landing page goes below 11px.
  - 13px is the title step above.
- **Landing Body** (400, 15px, line-height 1.75, tracking 0.02em, `slate-300`): hero subcopy and section copy, kept to 32–40rem measure.

**The Thin Voice Rule.** The Saira display is always extralight (200) and stretched (112–118%); never bold it, never set it in sentence case, never use it for running text or numbers.

## Layout

- **Max Width Containers:** Main content uses a structured 1280px max-width container (`max-w-7xl`) centered with responsive gutters (`px-4 sm:px-6 lg:px-8`).
- **Responsive Game Grid:** Game catalogs dynamically scale from 1 column on mobile screens (`grid-cols-1`), to 2 columns on tablets (`sm:grid-cols-2`), and 3-4 columns on desktop displays (`lg:grid-cols-3 xl:grid-cols-4`).
- **Game Arena Centering:** In-game play screens center the active board (Sudoku 9x9, Caro grid, 2048 tiles, Wordle board) vertically and horizontally with sticky header HUD controls.
- **Rhythm & Spacing:** Standard spatial increments follow 8px steps (8px, 16px, 24px, 32px, 48px), with minimum `44px` interactive touch targets on mobile (`375px` viewport baseline).

### Landing observatory
- **Container:** the same `max-w-7xl` with `px-4 sm:px-6 lg:px-8` gutters.
- **Hero:** two columns from `lg`, copy left (`minmax(0,1fr)`) and orbit artwork right (`minmax(0,1.05fr)`, artwork capped at 760px; 520px on `sm`, 300px on phones, where it stacks above the copy).
- **Section rhythm:** sections open with `pt-24 sm:pt-32`; the closing call adds matching bottom padding. Panels pad 20px on phones and 28px from `sm`.
- **Grids:** match tiles go 1 to 3 columns; featured plate cards go 1, 2, then 3 columns with 16px gaps.

## Elevation & Depth

Game Portal utilizes clean, restrained elevation combining flat dark canvas layers, subtle frosted glass surfaces, and crisp drop shadows (without heavy neon halos).

### Shadow Vocabulary
- **Shadow Sub-surface** (`box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.3)`): Subtle edge separation for chips and small buttons.
- **Shadow Card Hover** (`box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.6), 0 8px 10px -6px rgba(0, 0, 0, 0.5)`): Clean tactile shadow during card hover elevation.

### Named Rules
**The Glass Depth Hierarchy Rule.** The base canvas rests flat at `#050a18`. Interactive cards and navigation rise into subtle frosted layers (`rgba(17, 24, 39, 0.8)` with `backdrop-filter: blur(16px)` and `1px` `#1e293b` borders), and active modals float with crisp dark drop shadows.

### Landing observatory
The landing page is flat. Depth comes from the hero artwork's light against the near-black ground and from hairline strokes, not from shadows or glass: panels carry no box-shadow and no frosted blur (the target card's 2px backdrop blur is the only exception). Hover raises a hairline from 9% to 25% white instead of lifting the element.

## Shapes

- **Base Radius:** 16px (`--radius: 16px` / `rounded-2xl`) for game cards, lobby panels, and dialogue windows.
- **Small Radius:** 10px (`--radius-sm: 10px` / `rounded-xl`) for text inputs, action buttons, and individual game board tiles.
- **Large Radius:** 24px (`--radius-lg: 24px` / `rounded-3xl`) for hero banners and leaderboard containers.
- **Pill Geometry:** 9999px (`rounded-full`) for player avatar containers, tag chips, and status badges.
- **Border Treatment:** Consistent 1px subtle strokes (`#1e293b`) with hover transition to `#334155`.

### Landing observatory
Soft instrument geometry: large nested radii stepping down from panel to tile, every action a pill, every icon a hairline disc.
- **Radius ladder:** panels 22px (`landing-panel`), plate cards 20px (`landing-card`), target card and mode strip 18px, match tiles 16px (`landing-tile`), plate frames and mode segments 14px (`landing-plate`), the closing call 28px.
- **Pills and discs:** buttons, chips, status pills and icon holders are `rounded-full`.
- **Rings:** hairline circles, dotted orbits (`1 6` / `1 7` dashes) and tick scales are the recurring silhouette, drawn in SVG at slate 14–35% opacity.
- **Corner ticks:** observation plates carry four 10px L-shaped ticks inset 10px from each corner, 1px white at 60%.

## Components

### Primary Buttons
- **Shape:** 12px rounded rectangular button (`rounded-xl`), minimum `44px` height for touch accessibility.
- **Color:** `bg-cta` steel-blue fill (`#5070b8`) with `text-cta-foreground` white text (4.8:1) — zero gradients. Use the tokens, never a raw `bg-blue-600`; existing `bg-blue-600` buttons inside game screens are legacy and move to `bg-cta` when touched.
- **Hover / Focus:** Smooth transition to `hover:bg-cta-hover` (`#4a66b0`), visible 2px `:focus-visible` outline (`#60a5fa`), `active:scale-95` tactile press.

### Game Cards
- **Structure:** Clean card with restrained neutral header, framed SVG preview (`GameVisualGraphic.tsx`), title, concise description, neutral tag chips, and single-accent CTA.
- **Hover Effect:** Spring 3D tilt with a `sky-500` border highlight at 50% on the card (40% on the preview frame and icon tile) and a soft `shadow-xl` (tilt/animation suppressed under `prefers-reduced-motion`).
- **Background:** `#111827` surface with 1px `#1e293b` border.

### Inputs / Text Fields
- **Style:** Dark background `#050a18`, 1px `#1e293b` border, 10px radius (`rounded-xl`), 12px 16px padding.
- **Focus:** 1px `#60a5fa` border with accessible 2px focus ring.

### Navigation Bar
- **Style:** Sticky top-0 frosted bar (`16px` blur, `64px` height, `1px` bottom border) adapting automatically to `[data-surface="observatory"]` (`#03050b/85`, `border-white/[0.08]`) on portal pages and `[data-surface="arena"]` (`#050a18/85`, `border-border`) on `/games/*` routes.
- **Controls & Ergonomics:** All interactive targets enforce a `>= 44px` (`min-h-11`) touch floor, including the `Jump · ⌘K` quick-launch trigger (`QuickJumpModal`), sign-in/profile action, and mobile menu toggle. Modals (`LoginModal`, `QuickJumpModal`) render into `document.body` via `PortalDialog`.
- **Active State:** Gold hairline underline anchored cleanly at `bottom-0` with spring layout transition (`layoutId="nav-indicator"`).

### Shared Arena Infrastructure (`GameStage` & `MatchLobby`)
- **GameStage:** Canonical `<div>` wrapper (never nested `<main>`) with unified top utility row (`← Games`, `Leaderboard`, `?` Rules drawer via `PortalDialog`, Mute/Pause/Restart buttons with auto-`.blur()` and `min-h-11 min-w-11`), aligned title/subtitle/mode badge, and optional stats strip.
- **MatchLobby & RematchBar:** Unified multiplayer create/join flow across all 7 live-room games (`caro`, `chess`, `battleship`, `wordchain`, `monopoly`, `billiards`, `typecomet`), featuring `?room=` / `?mode=multiplayer` deep-linking, 1-click invite URL copy, `3:00` countdown, honest Socket-offline notice, `HeadToHeadBadge` with Crossed-Orbit SVG, and two-player rematch ready-check.

### Stat & Badge Chips
- **Style:** Neutral background (`#050a18` or `#111827`) with subtle `1px` border (`#1e293b`) and crisp inline SVG icons (no structural emojis).

### Landing observatory
Refined and instrument-like: hairline, pill-shaped, uppercase, never filled except for the one blue action.

- **Primary pill:** `bg-cta` fill (`#5070b8`), `text-cta-foreground` white 12px Saira uppercase at 0.28em tracking and 112% stretch, 48px tall, `rounded-full`, padded 28px left / 8px right so a 32px hairline arrow disc (`border-current/30`) sits at the trailing edge. Hover darkens to `bg-cta-hover` (`#4a66b0`) in 200ms. Compact variant in room rows: 36px tall, 11px, 0.2em.
- **Ghost pill:** transparent with a white-20% hairline, `slate-200` text, same type and height; hover raises the stroke to white 45% and text to white.
- **Focus:** every landing control shows a 2px `blue-400` outline at 2px offset.
- **HUD panel:** Instrument Black at 80%, 22px radius, white-9% hairline; internal splits are hairline dividers (white 7–9%), never nested cards.
- **Observation plate card:** solid Instrument Black, 20px radius, 8px inner padding, holding a 14px-radius black plate (white-8% edge) with the four corner ticks (the shared `Plate` component in `CatalogCard.tsx`), and a Landing Title name plus mono meta line beneath. The preview inside sits at 75% opacity and 70% saturation and comes up to full on hover.
- **Genre strip** ("Pick a genre"): sits above the hero's Play button it drives, defaults to a solo game, one tab stop with arrow-key movement. A five-segment radio group in an 18px hairline tray; the active segment is outlined `amber-200` at 55% over `amber-300` at 7% with `amber-100` text, sliding between segments with a spring (instant under reduced motion).
- **Stat rows:** 11px uppercase term over `font-mono tabular-nums` value, separated from the card body by a white-9% top rule.
- **Live dot:** a 6px `blue-400` dot labelled "Connected", a pulsing `slate-400` dot for "Connecting…", and `slate-500` with "Game server offline" once reconnection gives up. Offline, live counts show "—" (never a confident 0) and Host actions are withdrawn.
- **Page order:** Hero → Featured games → Daily challenge → Live now (latest matches + live metrics + open rooms in one section) → In development → Closing call. Games come before telemetry so a quiet arcade never greets a visitor with empty counters.
- **Games catalog (`/games`), console launcher:** a stage (up to 80vh) where the selected game's art fills the right side at 60–70% opacity: each featured game has a stage-resolution illustration in `HeroArt.tsx` (1600×1000 SVG, subject right of centre and above the rail, light from the upper left, no glow); any other game falls back to `ArtFrame`, the card graphic scaled with cover semantics. The art layer fills the right ~74% and fades into the ground toward the copy and the rail through a CSS mask, never an overlay colour or glow. Bottom-left: the game title in Landing Display, the first sentence of its description, a `bg-cta` "Play now" (plus a ghost "Duel online" for live-duel games) and a mono players · duration row with line icons. Along the stage floor, a rail of eight featured covers (radio group, one tab stop, arrows move, the pointer selects after resting 90ms, a second click or Enter on the selected cover starts the game; only the selected cover animates); the selected cover lifts 4px with an `amber-200/70` border and a gold tick beneath. It opens on Chess, whose art is calm; neon art never opens the page. The stage advances to the next featured game every 6s: the gold tick under the selected cover is the countdown bar (fills left to right, then the next cover takes the stage). It holds while the pointer is on the rail, while keyboard focus is inside the stage, while the stage is offscreen or the tab hidden, and when paused with the round pause/resume button above the rail's right end; under reduced motion it never auto-advances and the button is hidden. Below, the **Library**: genre tabs identical to the home page's genre strip (All · Arcade · Puzzle · Strategy · Duels · Words, gold selected pill, `?genre=` in the URL) over an A–Z grid of 16:10 plates (4 / 3 / 2 columns) with only the name and one mono meta line; a blue Play pill appears centred on hover or keyboard focus. No search, sort, view toggle or description text in the catalog.
- **Leaderboard (`/leaderboard`), champion's stage:** one gold segmented control of view links (`<nav>` with `aria-current`; Rankings · Head-to-head · Match history, `?view=` in the URL; "History" on phones). The selected game and level also live in the URL (`?game=`, `&level=`), so a title fight is linkable and survives switching views. Rail badges and title counts come from one cached `/api/leaderboard/champions` request; only the board on stage loads its top 10 ("Top 10" when the list is full). The stage art uses `STAGE_ART_BOX_DEEP`, a mask that keeps the art clear of the title column and fades it before the rail. **Rankings** reuses the launcher stage (`StageArt`, `STAGE_ART_BOX`): the game title in Landing Display, difficulty pills for level games, then the reigning champion: a gold-ringed monogram under a small SVG crown, the username in Saira light **in its own case** (never uppercased), the record in mono and one lead line ("7 wins clear of King2048"), and a single blue action ("Challenge" for duels, "Beat the record" for solo, "Be the first" when vacant). Ranks 2–10 sit in a near-solid cool-frame panel with one dashed invitation row for the next place (never padded with empty rows); the signed-in visitor's row carries a gold inset ring, a "You" tag and a climb line ("3 wins to #3"). A lone champion shows "No challengers yet" instead of a panel; no champion shows a dashed "Vacant" seat. Along the floor, a rail of all 25 covers (duels, a hairline, then solo games), each with its champion's initial badge, gold on the selected cover. **Head-to-head**: two facing monograms (gold ring on the leader); each name is its own picker (name, chevron, hairline underline) that opens a search combobox in place, with a round swap button under the score; the series score in Landing Display, a white-vs-slate split bar, per-game diverging bars and the last five meetings, all from real `/api/matches/h2h` data; never-met pairs get "Start a duel". **Match history**: day-grouped ledger with paused art thumbnails, an All/Duels/Solo filter, consecutive solo runs by one player folded into one row ("· 12 runs", best score), and duel rows as winner-bright / loser-dim names. Results are white vs slate, never blue (blue stays on actions) and never gold.

## Do's and Don'ts

### Do:
- **Do** keep UI chrome strictly neutral + **1 solid accent color (`accent` blue)**.
- **Do** use crisp inline SVG icons for controls, indicators, and badges.
- **Do** preserve high contrast (`#f1f5f9` text on `#111827` surfaces, `>= 4.5:1` on buttons and body text).
- **Do** use monospace tabular digits (`font-mono tabular-nums`) for timers, scores, and turn counters.
- **Do** respect `prefers-reduced-motion` and test mobile responsiveness down to `375px`.

### Don't:
- **Don't** use multi-stop gradients, rainbow badges, or garish neon blur halos in UI chrome.
- **Don't** mix multiple bright accent hues (amber, violet, emerald, rose) across HUDs, cards, or landing sections.
- **Don't** use emojis as structural UI icons or navigation indicators.
- **Don't** use sharp unrounded corners; adhere to the 10px / 16px / 24px continuous radius curve.
- **Don't** use abrupt instantaneous state transitions; always apply smooth 150–250ms transitions (`cubic-bezier(0.4, 0, 0.2, 1)`).

### Landing observatory
- **Do** keep the landing ground at `#03050b` and build structure from white hairlines (7–25%) and rings, not fills or shadows.
- **Do** set landing display and HUD labels in Saira extralight, uppercase, stretched 112–118%, with wide tracking; keep reading text in Inter.
- **Do** keep the single CTA a `bg-cta` pill and every secondary action a hairline pill.
- **Do** keep every figure on the landing page in `font-mono tabular-nums`.
- **Do** use the black hole's warm gold for structure and wayfinding: `.frame-gold` hairline frames on the hero cards, the closing call and the /leaderboard panels (warm gold top-left, neutral sides, cool blue trace bottom-right, faint warm corner wash). Content panels built from `PANEL` (Live now, Open rooms, In development) use the cool frame instead: the same hairline with only the blue bottom-right trace and no gold or warm wash (user decision, 2026-11-24); and the active nav item (`text-amber-200` with a gold gradient underline, no marker glyph) (user decision, 2026-11-23). Section labels are `slate-400` and tile hover borders white 25%, so gold keeps one meaning: frame + where you are.
- **Do** mark every current state in gold: selected mode, filter, tab, view toggle, pagination page and rival chip use an `amber-200/55` hairline over an `amber-300/[0.07]` wash with `text-amber-100` (user decision, 2026-11-23).
- **Don't** use gold for actions: primary buttons stay `bg-cta` steel blue, so gold reads as "where you are" and blue as "what you can do". Keep gold gradients to hairlines and faint washes; no gold fills, gradient text or glows outside the hero art.
- **Do** let portal pages (`/`, `/games`, `/leaderboard`, `/players/*`) opt into `[data-surface="observatory"]` / `.observatory` and game pages (`/games/*`) use `[data-surface="arena"]`; shared overlays (`PortalDialog`) inherit the active surface cleanly.
- **Don't** carry Observatory tokens (Saira display, `#03050b`, the 14–28px radius ladder) into in-game arena boards; game arenas keep the `#050a18` Arena sanctuary system.
- The 10px / 16px / 24px radius rule above does not bind the landing page, which uses its own ladder (14 / 16 / 18 / 20 / 22 / 28px).
