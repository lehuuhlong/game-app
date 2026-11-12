---
name: Game Portal
description: Modern web gaming portal featuring classic logic puzzles and real-time multiplayer games
colors:
  primary: "#60a5fa"
  primary-solid: "#2563eb"
  primary-solid-hover: "#1d4ed8"
  primary-hover: "#3b82f6"
  background: "#050a18"
  background-secondary: "#0c1425"
  surface: "#111827"
  surface-hover: "#1e293b"
  foreground: "#f1f5f9"
  foreground-secondary: "#94a3b8"
  foreground-muted: "#64748b"
  border: "#1e293b"
  border-hover: "#334155"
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
rounded:
  sm: "10px"
  md: "16px"
  lg: "24px"
  full: "9999px"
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

## Colors

The palette pairs deep neutral navy/slate surfaces with **1 single blue accent family** for primary actions and active states.

### Primary Accent (Single Hue)
- **Accent Text / Border (`--accent`)** (`#60a5fa`): High-visibility blue used for text highlights, icons, active indicators, and focus outlines on dark surfaces.
- **Solid CTA Fill (`--accent-solid`)** (`#2563eb`): Accessible solid blue fill (`>= 4.5:1` contrast with `#ffffff` white text) reserved for primary action buttons.
- **Solid CTA Hover (`--accent-solid-hover`)** (`#1d4ed8`) / **Accent Hover (`--accent-hover`)** (`#3b82f6`): Pressed and hover states within the same blue hue.

### Neutral
- **Abyssal Navy** (`#050a18`): Deep base canvas background.
- **Nightfall Secondary** (`#0c1425`): Sub-surface canvas for nested game arenas and board containers.
- **Deep Slate Surface** (`#111827`): Elevated surface layer for cards, sidebars, and dialog modals.
- **Slate Surface Hover** (`#1e293b`): Interactive surface hover color and primary border tone.
- **Crisp Foreground** (`#f1f5f9`): Primary high-contrast text and icon color.
- **Muted Slate** (`#94a3b8`): Secondary descriptive text and sub-labels.
- **Faint Slate** (`#64748b`): Tertiary text, disabled states, and subtle placeholder hints.

### Named Rules
**The Single-Accent Restraint Rule.** Deep neutral backgrounds anchor the entire viewport. Only 1 solid accent color (`accent` blue) is used in UI chrome—reserved strictly for primary CTAs, active tabs, and key score/focus indicators. Never mix secondary rainbow accents (amber, violet, emerald, rose) or gradients into portal UI chrome.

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

## Layout

- **Max Width Containers:** Main content uses a structured 1280px max-width container (`max-w-7xl`) centered with responsive gutters (`px-4 sm:px-6 lg:px-8`).
- **Responsive Game Grid:** Game catalogs dynamically scale from 1 column on mobile screens (`grid-cols-1`), to 2 columns on tablets (`sm:grid-cols-2`), and 3-4 columns on desktop displays (`lg:grid-cols-3 xl:grid-cols-4`).
- **Game Arena Centering:** In-game play screens center the active board (Sudoku 9x9, Caro grid, 2048 tiles, Wordle board) vertically and horizontally with sticky header HUD controls.
- **Rhythm & Spacing:** Standard spatial increments follow 8px steps (8px, 16px, 24px, 32px, 48px), with minimum `44px` interactive touch targets on mobile (`375px` viewport baseline).

## Elevation & Depth

Game Portal utilizes clean, restrained elevation combining flat dark canvas layers, subtle frosted glass surfaces, and crisp drop shadows (without heavy neon halos).

### Shadow Vocabulary
- **Shadow Sub-surface** (`box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.3)`): Subtle edge separation for chips and small buttons.
- **Shadow Card Hover** (`box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.6), 0 8px 10px -6px rgba(0, 0, 0, 0.5)`): Clean tactile shadow during card hover elevation.

### Named Rules
**The Glass Depth Hierarchy Rule.** The base canvas rests flat at `#050a18`. Interactive cards and navigation rise into subtle frosted layers (`rgba(17, 24, 39, 0.8)` with `backdrop-filter: blur(16px)` and `1px` `#1e293b` borders), and active modals float with crisp dark drop shadows.

## Shapes

- **Base Radius:** 16px (`--radius: 16px` / `rounded-2xl`) for game cards, lobby panels, and dialogue windows.
- **Small Radius:** 10px (`--radius-sm: 10px` / `rounded-xl`) for text inputs, action buttons, and individual game board tiles.
- **Large Radius:** 24px (`--radius-lg: 24px` / `rounded-3xl`) for hero banners and leaderboard containers.
- **Pill Geometry:** 9999px (`rounded-full`) for player avatar containers, tag chips, and status badges.
- **Border Treatment:** Consistent 1px subtle strokes (`#1e293b`) with hover transition to `#334155`.

## Components

### Primary Buttons
- **Shape:** 12px rounded rectangular button (`rounded-xl`), minimum `44px` height for touch accessibility.
- **Color:** Solid blue fill (`#2563eb`) with white `#ffffff` text (`>= 4.5:1` contrast) — zero gradients.
- **Hover / Focus:** Smooth transition to `#1d4ed8`, visible 2px `:focus-visible` outline (`#60a5fa`), `active:scale-95` tactile press.

### Game Cards
- **Structure:** Clean card with restrained neutral header, framed SVG preview (`GameVisualGraphic.tsx`), title, concise description, neutral tag chips, and single-accent CTA.
- **Hover Effect:** Subtle `-translate-y-1` lift and `#334155` / `accent/40` border highlight (tilt/animation suppressed under `prefers-reduced-motion`).
- **Background:** `#111827` surface with 1px `#1e293b` border.

### Inputs / Text Fields
- **Style:** Dark background `#050a18`, 1px `#1e293b` border, 10px radius (`rounded-xl`), 12px 16px padding.
- **Focus:** 1px `#60a5fa` border with accessible 2px focus ring.

### Navigation Bar
- **Style:** Sticky top-0 glass bar (`rgba(17, 24, 39, 0.8)` with `backdrop-filter: blur(16px)`), 64px height, 1px bottom border.
- **Active State:** Single-accent underline indicator (`bg-accent`) with spring layout transition (`layoutId="nav-indicator"`).

### Stat & Badge Chips
- **Style:** Neutral background (`#050a18` or `#111827`) with subtle `1px` border (`#1e293b`) and crisp inline SVG icons (no structural emojis).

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
