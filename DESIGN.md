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
  wall-ground: "#0a0c11"
  wall-well: "#0d1220"
  wall-card: "#1b2130"
  wall-glass: "rgba(27, 33, 48, 0.58)"
  wall-raised: "#262e40"
  wall-line: "#2c3446"
  wall-line-strong: "#43506a"
  wall-ink: "#f1f3f7"
  wall-ink-secondary: "#cfd5e0"
  wall-ink-muted: "#a3acbf"
  wall-cta: "#4a6fd4"
  wall-cta-hover: "#3f61c2"
  wall-you: "#8fb0ff"
  genre-arcade: "#e3967a"
  genre-puzzle: "#a8c49a"
  genre-strategy: "#8fbcb8"
  genre-duels: "#c49ab5"
  genre-words: "#dcc08a"
  podium-gold: "#f2c14e"
  podium-silver: "#cdd5df"
  podium-bronze: "#df9361"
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
  wall-heading:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: "clamp(2.25rem, 5vw, 3.25rem)"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.02em"
  wall-section:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: "18px"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "normal"
  wall-card-title:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: "16px"
    fontWeight: 700
    lineHeight: 1.375
    letterSpacing: "normal"
  wall-label:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "0.08em"
rounded:
  sm: "10px"
  md: "16px"
  lg: "24px"
  full: "9999px"
  landing-plate: "14px"
  landing-tile: "16px"
  landing-card: "20px"
  landing-panel: "22px"
  wall-segment: "8px"
  wall-control: "12px"
  wall-card: "16px"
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
  wall-button-primary:
    backgroundColor: "{colors.wall-cta}"
    textColor: "#ffffff"
    rounded: "{rounded.wall-control}"
    height: "44px"
    padding: "0 20px"
  wall-button-primary-hover:
    backgroundColor: "{colors.wall-cta-hover}"
  wall-button-secondary:
    backgroundColor: "{colors.wall-raised}"
    textColor: "{colors.wall-ink}"
    rounded: "{rounded.wall-control}"
    height: "44px"
    padding: "0 20px"
  wall-card:
    backgroundColor: "{colors.wall-glass}"
    textColor: "{colors.wall-ink}"
    rounded: "{rounded.wall-card}"
    padding: "14px 16px"
  wall-art-window:
    backgroundColor: "{colors.wall-well}"
    rounded: "{rounded.wall-control}"
    padding: "10px"
  wall-input:
    backgroundColor: "{colors.wall-glass}"
    textColor: "{colors.wall-ink}"
    rounded: "{rounded.wall-control}"
    height: "40px"
    padding: "0 14px"
  wall-segment-active:
    backgroundColor: "{colors.wall-ink}"
    textColor: "#0f131c"
    rounded: "{rounded.wall-segment}"
    height: "36px"
    padding: "0 14px"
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

**Scope (Observatory + Wall + Arena).** Game Portal connects three dark surfaces under one blue action family and one tabular-numeric system across **25 browser games** (including **7 live online multiplayer titles**):
- **Wall (`[data-surface="wall"]`)** governs the browse-and-rank pages `/games` and `/leaderboard` (user redesign, 2026-12-03/04) and `/rewards` (moved onto the Wall, 2026-12-06): a blue-black ground, raised ink-navy glass cards that share the navy of the game art, five muted genre accents and a bright steel-blue action. See the **Wall surface** subsections below.
- **Observatory (`[data-surface="observatory"]` / `.observatory`)** governs the landing page and player profiles (`/`, `/players/*`): near-black space ground (`#03050b`), hairline 1px rings and panels, Saira extralight expanded uppercase display, wide-tracked HUD labels (11px floor), and Instrument Gold wayfinding.
- **Arena (`[data-surface="arena"]`)** governs all 25 `/games/*` play routes: Abyssal Navy canvas (`#050a18`), Deep Slate surfaces (`#111827`), `Inter` UI typography, `GameStage` shells, and `#5070b8` actions. `Navbar` and `Footer` adapt seamlessly between `#03050b` on Observatory routes, `#080a0f` on Wall routes and `#050a18` on Arena routes (with a slim single-row Arena utility footer on `/games/*`) so there is never a two-tone seam.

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
**The Single-Accent Restraint Rule.** Deep neutral backgrounds anchor the entire viewport. Only 1 solid accent color (`accent` blue) is used in UI chrome—reserved strictly for primary CTAs, active tabs, and key score/focus indicators. Never mix secondary rainbow accents (amber, violet, emerald, rose) or gradients into portal UI chrome. Exceptions: the Observatory pages (`/`, `/players/*`) use the black hole's warm gold for frames and current state (see the gold rules under Do's and Don'ts), and the Wall pages (`/games`, `/leaderboard`, `/rewards`) carry five muted genre accents and podium metals under their own rules below.

### Landing observatory
- **Deep Space Ground** (`landing-ground`): the landing page canvas, darker and more neutral than Abyssal Navy, so the hero artwork's light reads as the only luminous thing on the page.
- **Instrument Black** (`landing-panel`): panel and plate-card fill, laid at 80% over the ground for HUD panels and solid for game plate cards; target and mode-strip cards use a near-identical `#04060c` at 70%.
- **Signal Blue** (`landing-signal`, Tailwind `blue-300`): orbit and radar markers, the live dot and hover arrows. `blue-100` carries the daily challenge game name.
- **Instrument Gold** (Tailwind `amber-200`/`amber-300`): `.frame-gold` frames on the hero cards, the closing call and the /leaderboard panels, the active nav item and every current/selected state. Never actions, never section labels.
- **Hairline** (`landing-hairline`, white at 9%) and **Hairline Strong** (`landing-hairline-strong`, white at 25%): the full stroke vocabulary runs white at 7–25% (7% dividers, 8–12% panel and plate edges, 15–20% chip and icon rings, 25% hover). Icon disc rings go to 35%; HUD corner ticks sit at 60%.
- **Text:** `slate-100`/white for titles, `slate-300` body, `slate-400` labels, notes and timestamps. `slate-500` only for decorative glyphs (hover arrows), never for readable text: it fails AA at 11–12px on the ground.

**The Hero-Only Heat Rule.** The cold-blue to warm-amber glow (the accretion ring, its radial washes and warm star specks) lives only inside the hero orbit artwork: the canvas and the SVG HUD drawn over it (user decision 2026-11-23). Outside the art, warm colour is limited to the gold hairline frames and current-state marks below; buttons, labels, cards and chips stay neutral hairline plus blue, and no glow or warm fill leaves the hero.

### Wall surface (`/games`, `/leaderboard`, `/rewards`)
**Color strategy:** restrained ink-navy neutrals, one blue action family, and five warm genre accents held to one lightness so they sort without shouting. The navy is taken from the game art itself: every `GameVisualGraphic` preview sits on a navy ground, so cards and art windows in the same family make each preview read as one piece with its card. The warm accents are the navy's complements.
- **Ground** (`wall-ground`, `#0a0c11`): blue-black, never pure black. `body` follows the navbar's surface.
- **Art window** (`wall-well`, `#0d1220`): solid navy behind every game preview, matching the art's own ground.
- **Card** (`wall-card`, `#1b2130`; as glass `wall-glass`, the same navy at 58%): every card, panel, input and segmented tray.
- **Raised** (`wall-raised`, `#262e40`): secondary buttons, avatar fills, hover rows.
- **Lines** (`wall-line` `#2c3446`, `wall-line-strong` `#43506a`); glass edges are white at 9%, 16% on hover.
- **Ink** (`wall-ink` `#f1f3f7` titles, `wall-ink-secondary` `#cfd5e0` body, `wall-ink-muted` `#a3acbf` meta; muted holds AA on the card).
- **Action** (`wall-cta` `#4a6fd4`, hover `#3f61c2`): `--cta` is re-pointed inside the Wall scope, so `bg-cta` stays the one class for primary actions; white text holds about 4.6:1. Brighter than the Observatory steel blue so it reads on navy cards.
- **You** (`wall-you` `#8fb0ff`): focus rings, the visitor's own leaderboard row (blue wash + inset ring), the "You" tag. Blue means "you" or "what you can do".
- **Genre accents** (matched lightness): Arcade clay `#e3967a`, Puzzle sage `#a8c49a`, Strategy sea `#8fbcb8`, Duels mauve `#c49ab5`, Words sand `#dcc08a`. A game's accent comes from its first genre tag (`genreOf` in `src/components/wall/ui.ts`). They appear only as dots, tinted pills (accent at 17% behind accent text) and duration or comparison bars; never as a fill behind running text and never on actions.
- **Podium metals:** gold `#f2c14e`, silver `#cdd5df`, bronze `#df9361` for place labels, avatar rings and the champion card's border; the trophy art carries full five-step metal ramps (see Components).

**The Matched-Accent Rule.** Genre colour sorts, it never decorates: one accent per game, at the shared lightness, on small marks only. A new genre gets a new hue at the same lightness and chroma, never a brighter one.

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

### Wall surface
Inter throughout, no Saira: the Wall is a working browse surface, not an instrument.
- **Wall Heading** (800, clamp(2.25rem, 5vw, 3.25rem), line-height 1, tracking -0.02em): the page title ("Games", "Leaderboard") and the board's game title (clamp(1.75rem, 3.4vw, 2.5rem)).
- **Wall Section** (700, 18px): "Featured", "All games", a genre's name when filtered.
- **Card Title** (700, 15–16px, one line, `truncate` with a `title` tooltip): game titles never wrap, so cards keep one height. Featured titles go to 20px extrabold.
- **Wall Label** (600, 12px, uppercase, tracking 0.08em, `wall-ink-muted`): sidebar headings ("Genre", "Players") and picker group names. Pills are 11px bold, podium place names 10–11px bold uppercase at 0.12em in their metal.
- **Figures** in `font-mono tabular-nums` as everywhere: counts, durations, scores, ranks ("04").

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

### Wall surface
- **Container:** `max-w-7xl` on `/games`, `max-w-5xl` on `/leaderboard` (heading row and content share it), standard gutters.
- **/games:** heading row, then a two-column grid from `lg` (`15rem` filter sidebar, sticky at `top-24`, and `minmax(0,1fr)` content; a single `minmax(0,1fr)` column below `lg` so inner scrollers never widen the page). Content: Featured (3 cards from `xl`, 2 from `sm`, a horizontal snap strip at 78% width on phones; shown only while no filter is active), then the library grid (2 / 3 / 4 columns, 12–16px gaps).
- **/leaderboard:** heading + view tabs, board header card, level segments, podium (3 columns at every width, 8–16px gaps), lead line, table.
- **Rhythm:** 24–40px between blocks, 44px minimum controls, 40px filter rows.

## Elevation & Depth

Game Portal utilizes clean, restrained elevation combining flat dark canvas layers, subtle frosted glass surfaces, and crisp drop shadows (without heavy neon halos).

### Shadow Vocabulary
- **Shadow Sub-surface** (`box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.3)`): Subtle edge separation for chips and small buttons.
- **Shadow Card Hover** (`box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.6), 0 8px 10px -6px rgba(0, 0, 0, 0.5)`): Clean tactile shadow during card hover elevation.

### Named Rules
**The Glass Depth Hierarchy Rule.** The base canvas rests flat at `#050a18`. Interactive cards and navigation rise into subtle frosted layers (`rgba(17, 24, 39, 0.8)` with `backdrop-filter: blur(16px)` and `1px` `#1e293b` borders), and active modals float with crisp dark drop shadows.

### Landing observatory
The landing page is flat. Depth comes from the hero artwork's light against the near-black ground and from hairline strokes, not from shadows or glass: panels carry no box-shadow and no frosted blur (the target card's 2px backdrop blur is the only exception). Hover raises a hairline from 9% to 25% white instead of lifting the element.

### Wall surface
The Wall is the one surface with real depth: cards float off the ground.
- **Card shadow** (`--shadow-card`): `0 2px 4px rgb(0 0 0 / .6), 0 16px 36px -8px rgb(0 0 0 / .9)`; hover `0 4px 8px … , 0 26px 48px -10px rgb(0 0 0 / .95)` with a 2px lift (none under reduced motion).
- **Glass** (`.wall-glass`): `wall-card` at 58% with `backdrop-filter: blur(18px) saturate(150%)` and a white-9% edge. Used on cards, panels, the search field, segmented trays and podium cards. Art windows stay solid so previews keep their contrast; the game picker's panel is solid `#141a28` so the list never shows text through it.
- **Art backdrop** (`WallBackdrop`): behind the page head, two or three real game previews held still, blurred 70px at 38% opacity and masked to fade out by ~900px; `/games` uses the featured games, `/leaderboard` the selected game, `/rewards` the games of today's quests. This is the only thing the glass refracts; it is art, not a glow, and nothing else on the page emits light.
- **WebKit fallback:** under `[data-engine="webkit"]` the backdrop is not rendered and `.wall-glass` falls back to solid `wall-card` with no blur (a grid of filtered cards stalls Safari); browsers without `backdrop-filter` get the same solid card.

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

### Wall surface
- **Radius ladder:** cards and panels 16px (`rounded-2xl`), art windows and controls 12px (`rounded-xl`), segment pills and inner thumbnails 8px (`rounded-lg`), pills and avatars full.
- **Podium cards:** 16px cards whose height differs only by top padding (taller for the champion); trophies are drawn SVG, not icons.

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
- **Controls & Ergonomics:** All interactive targets enforce a `>= 44px` (`min-h-11`) touch floor, including the sign-in/profile action, and mobile menu toggle. Modals (`LoginModal`) render into `document.body` via `PortalDialog`.
- **Active State:** Gold hairline underline anchored cleanly at `bottom-0` with spring layout transition (`layoutId="nav-indicator"`).

### Sliding indicators (tabs, segmented controls, view toggles)
Every control that marks one current item among siblings (tab bar, segmented control, view or difficulty toggle, nav link) marks it with an indicator that **slides** from the old item to the new one. Swapping a background colour from item to item is not enough.

- **How:** a Framer Motion `motion.span` with a shared `layoutId`, rendered **only inside the active item**. When the active item changes, Framer animates it from the old item's box to the new one.
- **Structure:** the item is `relative`; the indicator is `absolute` (`inset-0` for a pill, `inset-x-* bottom-0 h-px`/`h-[2px]` for an underline) and `aria-hidden="true"`; the label sits in a `relative` span so it stays above the pill. The item keeps `transition-colors` for its text colour, and its `role="tab"` / `aria-selected` (or `radio` / `aria-checked`).
- **Springs** (keep these numbers so every slide feels the same):
  - Pills: `{ type: "spring", stiffness: 520, damping: 40, mass: 0.9 }`.
  - Underlines and hairlines: `{ type: "spring", stiffness: 380, damping: 32 }`.
  - `prefers-reduced-motion`: `{ duration: 0 }` (read it with `useReducedMotion()`); the indicator then jumps.
- **`layoutId`:** unique per control on the page, named `<area>-<control>` (`rewards-tab`, `nav-indicator`). A component rendered twice at once (two copies of the same toggle) wraps each copy in `<LayoutGroup id="…">` so the pill never flies between them.
- **Colour per surface:**
  - Sanctuary pages (game pages): a `bg-cta` pill with `text-cta-foreground` on the active label.
  - Wall (`/games`, `/leaderboard`, `/rewards`, profile records): the ink `SegmentPill` (`src/components/wall/Segment.tsx`).
  - Observatory (landing, navbar): a gold hairline underline or gold-edged pill.
  - In-game toggles: an `accent` underline.
- **Only the indicator slides:** the panel content switches instantly (or with a fade of 200 ms or less). Never animate layout of whole panels with the same `layoutId`.

Current sliding indicators (keep this list up to date):

| Control | File | Indicator | `layoutId` | Spring |
|---|---|---|---|---|
| Rewards tabs (Today / Achievements / Season / Event / Shop) | `src/app/rewards/page.tsx` | ink `SegmentPill` | `rewards-tab` | 520 / 40 / 0.9 |
| Rewards achievements filter (All / Games / Milestones / Secret) | `src/components/rewards/OtherTabs.tsx` | ink `SegmentPill` | `achievements-filter` | 520 / 40 / 0.9 |
| Wall segmented controls (leaderboard views, levels, Everyone / Friends scope (`board-scope`), history filters, players filter, genre list) | `src/components/wall/Segment.tsx` (`SegmentPill`) | ink pill | per control (`id` prop) | 520 / 40 / 0.9 |
| Navbar links | `src/components/shared/Navbar.tsx` | gold hairline underline | `nav-indicator` | 380 / 32 |
| Landing mode strip | `src/components/landing/observatory/ObservatoryHero.tsx` | gold-edged pill | `mode-active` | 380 / 34 |
| Minesweeper difficulty tabs | `src/games/minesweeper/GameMinesweeper.tsx` | `accent` 2px underline | `ms-tab` | 400 / 30 |
| Landing "Featured games" cover rail (the gold countdown tick under the selected cover) | `src/components/landing/observatory/Launcher.tsx` | gold 2px tick; the rail is a `motion.div` with `layoutScroll` because it scrolls on phones | `launcher-cover-tick` | 380 / 32 |
| Bot setup pickers (level, side) | `src/components/shared/BotSetupCard.tsx` (`RovingRadioGroup`) | `accent` edge + `bg-accent/15` pill, `rounded-xl` | `bot-option-pill-${useId()}` (one per group: the card renders two) | 520 / 40 / 0.9 |
| Replay speed (1× / 2× / 4× / 8×) | `src/components/replay/ReplayViewer.tsx` | `bg-cta` pill | `replay-speed` | 520 / 40 / 0.9 |

A control inside a scrolling container needs `layoutScroll` on that container (as a `motion.div`), or the indicator starts from the wrong place after the container scrolls.

### Shared Arena Infrastructure (`GameStage` & room invite links)
- **GameStage:** Canonical `<div>` wrapper (never nested `<main>`) with unified top utility row (`← Games`, `Leaderboard`, `?` Rules drawer via `PortalDialog`, Mute/Pause/Restart buttons with auto-`.blur()` and `min-h-11 min-w-11`), aligned title/subtitle/mode badge, and optional stats strip.
- **Room invite links:** each of the 7 live-room games (`caro`, `chess`, `battleship`, `wordchain`, `monopoly`, `billiards`, `typecomet`) keeps its own create/join lobby. A `/games/<id>?room=CODE` link (friend invites, "Rooms open now") goes through `useRoomDeepLink` (`src/lib/roomDeepLink.ts`): the code fills the join input and the game joins the room the way its Join button does, after the username prompt for a guest.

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
- The `/games` console launcher and the `/leaderboard` champion's stage that used to live here were replaced by the Wall surface (2026-12-03/04); `Launcher.tsx` and `StageArt`'s leaderboard box are no longer used by those routes.

### Wall surface
Components live in `src/components/wall/` (`ui.ts` recipes, `Genre.tsx`, `GameCard.tsx`, `FeaturedCard.tsx`, `Segment.tsx`, `Backdrop.tsx`) and `src/components/leaderboard/` (`ChampionStage.tsx`, `GamePicker.tsx`, `Rivalry.tsx`, `Results.tsx`).
- **Game card:** glass card; a 10px solid navy art window (16:10) whose preview animates only on hover; overlay chips top-left ("New" in solid ink, "Played" with a check for signed-in players with a record); title on one line with the duration (mono) to its right; a meta row with the genre pill (hidden on phones), players and "Duel" or "N rooms open" in the Duels accent (live lobbies from the socket server); a 3px duration bar in the genre accent whose length is the session's upper bound over 45 minutes.
- **Featured card:** same glass and art window at 16:9, genre and Duel pills with the duration, a 20px title, the first sentence of the description held to two lines (`min-h-[2lh]`) so actions align, then `bg-cta` "Play" and, for live-duel games, a secondary "Duel online", both 40px tall.
- **Filter sidebar:** glass search field (magnifier above the glass layer), a "Genre" list (All, New, Arcade, Puzzle, Strategy, Duels, Words: genre dot, name, mono count; `?genre=` in the URL) and a "Players" segmented control (Any / Solo / 2+ players). Below `lg` the genre list becomes a horizontal chip row. No results shows a dashed panel with "Clear filters".
- **Segmented control:** a glass tray with 36px items; the active item sits on an ink pill (`SegmentPill`) that slides between items with a spring (`layoutId`, stiffness 520 / damping 40; instant under reduced motion). Used for leaderboard views, difficulty levels, history filters, the players filter, and (as a vertical slide) the genre list.
- **Board header:** glass card with the game's art thumbnail, the game title as the **game picker** trigger (genre dot, title, chevron tile that flips when open), genre pills, the visitor's title count, and one `bg-cta` action ("Challenge" for duels, "Beat the record" for solo, "Be the first" when vacant). It sits at `z-20` so the picker opens over the podium.
- **Game picker:** an opaque `#141a28` panel (22rem) with a "Find a game" combobox, then Duels and Solo groups; each option shows a paused art thumbnail, genre dot, title and "#1 holder" or "Vacant", with a blue check on the current game. Arrow keys move, Enter picks, Escape closes and returns focus, outside clicks close.
- **Podium:** places 2–1–3, each a glass card with one shared bottom stack (avatar in a 2px metal ring, name, mark, detail) so those rows align across the podium; the champion's card is taller with a gold border, larger trophy and a lead line beneath the podium ("long11 · 7 wins clear of King2048"). Cards rise once per board (18px, 0.5s, staggered 3rd, 2nd, 1st). An empty place shows a dashed seat with "Open · Take #N".
- **Trophy:** drawn SVG (`Trophy` in `ChampionStage.tsx`) in five-step metal ramps (gold `#fff4c2 → #f7d154 → #d9a21c → #9c6b06 → #5e3f02`, silver and bronze likewise): a cylindrical horizontal ramp across the bowl, a vertical white glint and specular spot, an embossed star, a rim with a dark inner lip, curled two-layer handles, a knotted stem and a two-tier base with an engraved plate, plus a soft drop shadow. Gradients are confined to this illustration.
- **Rank table:** ranks 4–10 in one glass panel: mono rank, avatar, name and detail, a comparison bar against the leader in the game's genre accent (hidden on phones; clear times compare inversely), and the mark. The visitor's row is washed blue with an inset `#8fb0ff` ring and a "You" tag. One dashed invitation row for the next place, then a footer ("Top 10" / "N ranked", the visitor's climb line or "You hold this title").
- **Head-to-head and Match history:** the same glass panels, Inter type, mono scores; the score split bar runs clay vs sea.

## Do's and Don'ts

### Do:
- **Do** keep UI chrome strictly neutral + **1 solid accent color (`accent` blue)**.
- **Do** use crisp inline SVG icons for controls, indicators, and badges.
- **Do** preserve high contrast (`#f1f5f9` text on `#111827` surfaces, `>= 4.5:1` on buttons and body text).
- **Do** use monospace tabular digits (`font-mono tabular-nums`) for timers, scores, and turn counters.
- **Do** respect `prefers-reduced-motion` and test mobile responsiveness down to `375px`.
- **Do** slide the active indicator of every tab bar and segmented control (shared `layoutId`, the springs in "Sliding indicators"); don't just swap the active background.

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
- **Do** let portal pages (`/`, `/players/*`) opt into `[data-surface="observatory"]` / `.observatory` and game pages (`/games/*`) use `[data-surface="arena"]`; shared overlays (`PortalDialog`) inherit the active surface cleanly.
- **Don't** carry Observatory tokens (Saira display, `#03050b`, the 14–28px radius ladder) into in-game arena boards; game arenas keep the `#050a18` Arena sanctuary system.
- The 10px / 16px / 24px radius rule above does not bind the landing page, which uses its own ladder (14 / 16 / 18 / 20 / 22 / 28px).

### Wall surface
- **Do** keep the ground blue-black and lift content on raised navy cards with real shadows; depth is the Wall's signature.
- **Do** keep art windows solid navy and let the glass refract only the blurred game-art backdrop.
- **Do** give every game exactly one genre accent from `genreOf`, on dots, pills and bars only.
- **Do** keep titles on one line and pin actions and meta rows to the bottom of cards so grids stay level.
- **Do** slide active segment pills with `SegmentPill`, and honour reduced motion.
- **Don't** add a brighter or sixth accent, tint text blocks with genre colour, or put genre colour on actions.
- **Don't** carry Observatory gold, Saira or hairline-only panels onto the Wall, or Wall glass and genre accents into Arena boards or the landing page.
- **Don't** use native `<select>` for game choice on the Wall; use the game picker.
- **Don't** add glows; the only luminous thing is the blurred art behind the page head, and WebKit renders without it.

## Rewards & seasonal events

### Rewards surfaces
`/rewards` (tabs: Today, Achievements, Season, Event, Shop; components in `src/components/rewards/`), the navbar `RewardsChip` (coins, streak, level), the toast stack and the coin-continue dialog (`src/components/progress/`). `/rewards` sits on the Wall surface (2026-12-06): `.wall-glass` cards (`CARD` in `rewards/ui.tsx`), `chalk` text tokens, Wall `HEADING`/`LABEL`, `SEGMENTS` + `SegmentPill` for its tabs and filters, and a `WallBackdrop`; the chip, toasts and dialog stay on the base sanctuary rules. Everywhere: `bg-cta` for every claim/buy/continue action, `font-mono tabular-nums` for coins, XP, streaks and countdowns, SVG icons from `progress/icons.tsx`.
- **Coin:** a stroked SVG disc (`CoinIcon`) with its amount in `text-tape-gold` (`Coins` in `rewards/ui.tsx`; `text-amber-200/90` outside the Wall), the only warm hue in rewards chrome; it marks currency, never actions.
- **Toasts** (`ToastStack.tsx`): a burst is revealed one at a time (420 ms apart, at most 3 on screen, the rest queued); each slides in from the right on a spring (380/34), leaves by sliding right with a 260 ms ease-in, and the toasts below glide up (`AnimatePresence mode="popLayout"` + `layout="position"`). A waiting toast enters only 320 ms after one leaves, once the stack has settled. Hover or focus pauses a toast's 5.2 s clock. Reduced motion: opacity only.
- **Attention dots:** the Event tab dot and the navbar Rewards dot mean "something to claim now" (`eventNeedsAttention` in `progress/attention.ts`: today's gift unopened or a finished event quest unclaimed), never just "an event is running".
- **Quest tiers:** easy / medium / hard / weekly use the muted `TIER_COLOR` dots; achievement tiers are bronze / silver / gold / secret on the medal only.
- **Avatar frames:** drawn SVG rings (`AvatarFrame.tsx`) are cosmetics, so they may carry their own colours and ornaments; they never wrap UI controls.
- **Continue dialog:** small centred card over a 60% black scrim with a 10-second ring countdown in `--cta`; Enter continues (a fresh press, after a 0.7 s grace so jump/restart keys held as the run ended never pay; Space never pays), Escape ends the run. It captures keys, also while the price is being checked, so the game underneath never restarts. Players who can't afford the cheapest continue get no dialog.

### Seasonal event theming
The one sanctioned break from "one blue accent": while an event in `src/config/progression/events.ts` runs, `SeasonalProvider` sets `data-event="<theme>"` on `<html>` and the `--event-accent`, `--event-accent-soft` and `--event-secondary` variables. Each holiday has its own look:
- Christmas (snow, pine and berry), New Year (gold sparks), Tết (apricot petals, red and gold), Valentine (rising hearts), Women's Day (flowers), Reunification Day and National Day (stars), Summer (bubbles), Mid-Autumn (lanterns), Halloween (leaves).
- **Where it appears:** the navbar `EventStrip` (a thin drawn ornament strip per theme), the home `EventBanner`, the Event tab and the theme's particle canvas. Nowhere else: game arenas (`/games/*`) get no strip and no particles, and buttons stay `bg-cta`.
- **Particles:** canvas at `z-40`, pointer-events none, at most 42 small flakes (14 lanterns), off under `prefers-reduced-motion`, in arenas, and when the player turns "Holiday effects" off on `/rewards` (`localStorage gp-event-fx`).
- **Preview:** `?event=<theme>` on any page (e.g. `/?event=tet`) pins a theme for the tab; `?event=none` clears it.
- **Don't** use event colours for actions, body text or game boards, and don't add glows; event art is flat SVG and canvas shapes.
