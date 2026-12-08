---
name: Game Portal
description: Browser game portal drawn as a squared school notebook, with dark game screens taped onto the page
colors:
  paper: "#fbfbf7"
  background-secondary: "#f2f1ea"
  surface: "#ffffff"
  surface-hover: "#f6f5ef"
  foreground: "#23222a"
  foreground-secondary: "#4a4954"
  foreground-muted: "#64636d"
  ink: "#26379a"
  ink-hover: "#1b2a7e"
  ink-light: "rgb(38 55 154 / 0.08)"
  pen: "#cf2f46"
  pen-hover: "#b3263b"
  pen-light: "rgb(207 47 70 / 0.08)"
  highlighter: "rgb(255 219 51 / 0.66)"
  sticky: "#ffe56e"
  sticky-pink: "#ffcfdb"
  sticky-blue: "#cfe5ff"
  sticky-green: "#d4f0c2"
  sticky-peach: "#ffd9c4"
  sticky-lilac: "#e6dcfa"
  sticky-ink: "#2b2614"
  sticky-ink-secondary: "#5b5230"
  rule-major: "rgb(122 98 196 / 0.2)"
  rule-minor: "rgb(122 98 196 / 0.08)"
  margin-rule: "rgb(224 96 122 / 0.8)"
  card-rule: "rgb(80 112 184 / 0.11)"
  card-margin: "rgb(224 96 122 / 0.45)"
  tape: "rgb(222 212 180 / 0.8)"
  tape-pink: "rgb(244 172 190 / 0.75)"
  tape-blue: "rgb(160 196 238 / 0.75)"
  tape-mint: "rgb(168 220 190 / 0.75)"
  border: "#dcdbd2"
  border-hover: "#b6b5ab"
  genre-arcade: "#e0653a"
  genre-puzzle: "#3a9659"
  genre-strategy: "#2d79b8"
  genre-duels: "#a04ab3"
  genre-words: "#c9890f"
  tape-gold: "#e9b425"
  tape-silver: "#a3acb7"
  tape-bronze: "#cc8150"
  screen-background: "#0b1020"
  screen-background-secondary: "#10172a"
  screen-surface: "#151c31"
  screen-surface-hover: "#1e2740"
  screen-foreground: "#f1f5f9"
  screen-foreground-secondary: "#a6b2c8"
  screen-foreground-muted: "#8d9bb3"
  screen-accent: "#82a3ff"
  screen-cta: "#4b68d6"
  screen-cta-hover: "#3f5bc4"
  screen-pen: "#ff7387"
  screen-border: "#242d47"
typography:
  display:
    fontFamily: "Mali, 'Comic Sans MS', cursive"
    fontSize: "clamp(2.35rem, 5.2vw, 4.1rem)"
    fontWeight: 700
    lineHeight: 1.08
    letterSpacing: "-0.01em"
  page-heading:
    fontFamily: "Mali, 'Comic Sans MS', cursive"
    fontSize: "clamp(2.4rem, 5vw, 3.4rem)"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.005em"
  section-heading:
    fontFamily: "Mali, 'Comic Sans MS', cursive"
    fontSize: "clamp(1.9rem, 3.6vw, 2.6rem)"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "normal"
  game-title:
    fontFamily: "Mali, 'Comic Sans MS', cursive"
    fontSize: "clamp(2rem, 4.4vw, 2.75rem)"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.005em"
  label:
    fontFamily: "Mali, 'Comic Sans MS', cursive"
    fontSize: "13px"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "0.12em"
  hud-label:
    fontFamily: "Mali, 'Comic Sans MS', cursive"
    fontSize: "12px"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "0.1em"
  body:
    fontFamily: "'Be Vietnam Pro', system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "normal"
  ui:
    fontFamily: "'Be Vietnam Pro', system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "normal"
  figures-paper:
    fontFamily: "'Be Vietnam Pro', system-ui, sans-serif"
    fontSize: "inherit"
    fontWeight: 700
    lineHeight: "inherit"
    letterSpacing: "normal"
    fontFeature: "tnum"
  figures-screen:
    fontFamily: "'Geist Mono', ui-monospace, monospace"
    fontSize: "inherit"
    fontWeight: 700
    lineHeight: "inherit"
    letterSpacing: "normal"
    fontFeature: "tnum"
rounded:
  note: "2px"
  sheet: "3px"
  sheet-cut: "4px"
  hud-box: "6px"
  segment: "7px"
  control: "10px"
  card: "12px"
  panel: "16px"
  screen: "16px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  rule: "32px"
components:
  button-ink:
    backgroundColor: "{colors.ink}"
    textColor: "#ffffff"
    rounded: "{rounded.control}"
    height: "44px"
    padding: "0 20px"
  button-ink-hover:
    backgroundColor: "{colors.ink-hover}"
  button-pencil:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    height: "44px"
    padding: "0 20px"
  button-pen:
    backgroundColor: "{colors.pen}"
    textColor: "#ffffff"
    rounded: "{rounded.control}"
    height: "44px"
    padding: "0 20px"
  sheet:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.sheet}"
    padding: "20px 28px"
  sticky-note:
    backgroundColor: "{colors.sticky}"
    textColor: "{colors.sticky-ink}"
    rounded: "{rounded.note}"
    padding: "28px 24px 24px"
  hud-box:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.pen}"
    rounded: "{rounded.hud-box}"
    padding: "6px 16px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.control}"
    height: "44px"
    padding: "0 14px"
  segment-tray:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.control}"
    padding: "4px"
  segment-active:
    backgroundColor: "{colors.highlighter}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.segment}"
    height: "36px"
    padding: "0 14px"
  screen:
    backgroundColor: "{colors.screen-background}"
    textColor: "{colors.screen-foreground}"
    rounded: "{rounded.screen}"
---

# Design System: Game Portal

## Overview

**Creative North Star: "Vở ô li" (the squared school notebook).**

The whole portal is one sheet of a Vietnamese squared school notebook. The page is bright paper with violet ô-li ruling and a pink-red margin rule down the left. Headings and actions are written in ballpoint **ink** blue. Scores, ranks and stamps are marked in the teacher's red **pen**. Secondary text is graphite. A yellow **highlighter** marks "you are here". Games are doodled on **sticky notes**, cut sheets are stuck down with **washi tape**, and results come back with a red stamp. The one thing that is not paper is a **game screen**: arcade play areas are dark screens taped onto the page.

The notebook replaced the dark "Restrained Dark Sanctuary" look, its Observatory landing and its glass Wall in December 2026 (PR #63). Class and token names from the old system remain where code still uses them (`wall-glass`, `glass`, `SegmentPill` in `src/components/wall/`, `--wall-*` aliases). They now resolve to notebook values. Don't revive the old look through them.

**Key characteristics:**
- Paper ground (`--paper` `#fbfbf7`) ruled into 32px ô-li squares, each split by three faint writing lines. The ruling scrolls with the content.
- Two writing colours do all the work: **ink** `#26379a` for headings, links and primary actions, and **pen** `#cf2f46` for scores, ranks, labels and stamps.
- Depth comes from paper physics: sheets cast soft warm shadows, sticky notes sit crooked, tape holds things down, and cards lift like a card picked up off the desk.
- Hand-lettered Mali for headings, labels and stamps. Be Vietnam Pro for reading and UI text, so Vietnamese usernames render correctly.
- Every animation is something drawn, stamped, stuck or swiped onto the page, and it ends in the resting state. Reduced motion jumps straight to that state.

**Surfaces.** There are two.
- **Paper** is the default everywhere: home, `/games`, `/leaderboard`, `/rewards`, `/daily`, `/friends`, `/watch`, profiles, dialogs, and the game pages themselves (header, HUD boxes, lobbies, waiting rooms, rules and result notes).
- **Screen** (`.screen` + `data-surface="arena"` + `dark`) is a dark frame for play areas drawn for a dark ground: Space Invaders, Neon Snake, Tank Battle, Brick Breaker, Maze Muncher, Lattice Burst, Egg Pop and the replay board. Inside a screen the tokens re-point to the dark ramp (see Colors), so `bg-surface`, `text-foreground`, `bg-cta` and the `dark:` variants all read correctly there. Board games (2048, Sudoku, Caro, Chess, Nonogram, Pikachu, Minesweeper…) sit directly on paper.

## Colors

Tokens live in `src/app/globals.css` (`:root`, mirrored to Tailwind in `@theme inline`). Always use the token classes (`bg-paper`, `bg-surface`, `text-accent`, `text-pen`, `bg-highlighter`, `bg-sticky-*`, `border-border`), never the literal values. The literals are only for SVG presentation attributes, which cannot read CSS variables (see the constants in `GameVisualGraphic.tsx` and `Prize.tsx`).

### Paper and graphite
- **Paper** (`--paper` / `--background`, `#fbfbf7`): the page.
- **Paper secondary** (`--background-secondary`, `#f2f1ea`): wells, skeletons, inset trays.
- **Surface** (`--surface`, `#ffffff`): sheets, HUD boxes, inputs, segment trays, name tags. **Surface hover** (`#f6f5ef`).
- **Graphite text:** `--foreground` `#23222a` (15.2:1 on paper), `--foreground-secondary` `#4a4954` (8.5:1), `--foreground-muted` `#64636d` (5.7:1). Muted is the floor for readable text.
- **Lines:** `--border` `#dcdbd2`, `--border-hover` `#b6b5ab`.
- **Ruling:** `--rule-major` (violet at 20%) for the 32px squares, `--rule-minor` (violet at 8%) for the writing lines, `--margin-rule` (pink-red) for the margin. Ruling is background art and never carries meaning.

### Ink (the one action colour)
- **Ink** (`--accent` = `--cta`, `#26379a`): headings, links, focus rings, primary buttons, icons on paper. White on ink is 10:1; ink on paper is 9.7:1.
- **Ink hover** (`--cta-hover` / `--accent-hover`, `#1b2a7e`). **Ink light** (`--accent-light`, ink at 8%): pencil-button hover and soft selection washes.
- Primary actions use `bg-cta text-cta-foreground hover:bg-cta-hover`, or the `.btn-ink` class, which does the same. Never use a raw `bg-blue-*`.

### Pen (the teacher's red)
- **Pen** (`--pen`, `#cf2f46`; hover `#b3263b`; light `--pen-light`): scores and ranks, HUD labels, small caps section labels, the stamp, error and loss marks, and the "New" marker. Pen on paper is 4.9:1 and on white 5.1:1, so it is fine for small text there.
- **Pen on a sticky note**: the page pen would drop to 4.0:1 on yellow, so `.sticky-note` re-points `--pen` to `#b3263b` (4.6:1 or better on every note colour) and small pen labels pass there. Body text on notes is `#5b5230` (6.2:1) or ink (8:1). On a `bg-sticky` element that is not a `.sticky-note`, pen is for large text or icons only.
- Pen is a mark, not an action. The one exception is `.btn-pen` for a destructive or "give up" action, at most one per view.

### Highlighter and sticky notes
- **Highlighter** (`--highlighter`, yellow at 66%): the active nav item, the active segment, the visitor's own row, and `.hl` swipes behind a key phrase. It means "you / here / now". It is never a button fill and never sits behind more than a phrase of running text. Lighter tints of the same yellow mark a hovered or focused menu row, a selected board cell or a switch that is on; write them as `bg-[rgb(255_219_51/0.3)]`-style arbitrary values (0.18–0.55), the current convention across `src`.
- **Sticky notes** (`--sticky` yellow, `-pink`, `-blue`, `-green`, `-peach`, `-lilac`): note backgrounds only. Text on a note is `#2b2614` (12:1 on yellow) with `#5b5230` for secondary lines. Outcome notes use green for a win, pink for a loss and yellow for a draw (`ResultNote`).
- **Tape** (`--tape`, `-pink`, `-blue`, `-mint`; the trophy tapes `--tape-gold`, `-silver`, `-bronze`): only on `.taped` / `.taped-corners` strips and podium marks.

### Genre pencils
Five coloured pencils sort the catalogue: Arcade `#e0653a`, Puzzle `#3a9659`, Strategy `#2d79b8`, Duels `#a04ab3`, Words `#c9890f`. Each has a matching sticky-note colour for its game notes: peach, green, blue, lilac and yellow (`GENRES` in `src/components/wall/ui.ts`). A game's genre comes from its first tag (`genreOf`).

**The Pencil Rule.** Genre pencils appear only as dots, tag outlines, bars, hatching inside doodles, and note colours. Never use them as text colour on paper, as an action colour, or behind running text.

### Screen tokens (`[data-surface="arena"]`)
Inside a screen, the tokens re-point to the dark ramp the arcade games were drawn for. The ramp runs `--background` `#0b1020` and `-secondary` `#10172a`, `--surface` `#151c31` (hover `#1e2740`), and text `#f1f5f9` / `#a6b2c8` / `#8d9bb3`. Accents are `--accent` `#82a3ff`, `--cta` `#4b68d6` (white 4.9:1) and `--pen` `#ff7387`, with `--border` `#242d47`. Shadows go black, and `font-mono` becomes Geist Mono. These values never appear outside a screen.

### Seasonal colours
While an event runs, `SeasonalProvider` sets `data-event` and `--event-accent*` (see "Rewards & seasonal events"). This is the one sanctioned extra hue.

## Typography

Fonts load in `src/app/fonts.ts`:
- **Mali** (`--font-mali`, Tailwind `font-hand`, also `--font-display`) is the hand-lettered voice for headings, nav links, labels, stamps, note titles and big result numbers.
- **Be Vietnam Pro** (`--font-be-vietnam`, `font-sans`) carries reading text, UI controls, table cells and figures on paper.
- **Geist Mono** loads lazily and is used only inside screens.

`font-mono` follows `--font-num`: on paper that is Be Vietnam Pro, and inside a screen it is Geist Mono. Write `font-mono tabular-nums` on every figure either way. The digits then stay a fixed width and pick up the right face for the surface.

### Hierarchy
- **Display** (Mali 700, clamp(2.35rem, 5.2vw, 4.1rem), leading 1.08, tracking -0.01em, ink): the home hero line only.
- **Page heading** (`HEADING` in `src/components/wall/ui.ts`: Mali 700, ink; clamp(2.4rem, 5vw, 3.4rem), leading 1): `/games`, `/leaderboard`, `/rewards`, `/friends`, `/daily`. It is often underlined with a highlighter `Squiggle` (`src/components/notebook/doodles.tsx`).
- **Section heading** (Mali 700, clamp(1.9rem, 3.6vw, 2.6rem), ink): home sections and large page sections.
- **Game title** (Mali 700, clamp(2rem, 4.4vw, 2.75rem), ink): the title row on every game page, with a one-line `text-sm text-foreground-secondary` pitch beneath.
- **Label** (`LABEL`: Mali 700, 13px, uppercase, tracking 0.12em; colour from the caller, usually `text-pen`): group names, notes under a heading, toast kinds. Never an eyebrow above a heading.
- **HUD label** (Mali 700, 12px, uppercase, tracking 0.1em, `text-pen`) above a `font-mono text-lg font-bold tabular-nums` value.
- **Body** (Be Vietnam Pro 400, 14–15px, leading 1.6, `text-foreground-secondary`, max ~36rem measure).
- **UI** (Be Vietnam Pro 600, 13–15px): buttons, segments, inputs, table text.

**The Stable Numerics Rule.** Scores, timers, ranks, coins, counts and clocks use `font-mono tabular-nums` (or `.num`). Big result numerals may be Mali, but they still need `tabular-nums` when they change live.

**The Hand-Only-For-Short Rule.** Mali is for a few words at a time: headings, labels, stamps, note titles, nav. Never set paragraphs, form fields or tables in it.

**The Translated-Text Rule.** The interface ships in English, Vietnamese, Simplified Chinese, Japanese and Korean (next-intl; see `.claude/CLAUDE.md`). Mali and Be Vietnam Pro carry Latin and Vietnamese only, so Chinese, Japanese and Korean fall back to the system face, where uppercase and letter-spacing do nothing. Vietnamese strings run longest. Size labels, buttons, tabs and HUD boxes to their content (no fixed widths on text), let a line wrap or `truncate` it, and check `/vi` and `/ja` at 375px as well as English.

## Layout

- **Containers:** `max-w-7xl` with `px-4 sm:px-6 lg:px-8` for the frame (navbar, footer, `/games`). Reading pages run narrower: `/leaderboard` `max-w-5xl`, `/friends` and settings-like pages `max-w-2xl`. Game pages size to their board.
- **The margin rule** is one fixed element in the root layout (`.margin-rule`). It sits left of the 1280px column on wide screens and 5px from the edge on phones. Nothing is laid out against it; keep content clear of it on phones (the 16px gutter does).
- **Ruled rhythm:** the 32px ô-li square is the page's natural step. Space blocks at 24–40px and sections at `pt-16`–`pt-24`.
- **Crooked, not chaotic:** notes and taped sheets tilt by ±0.5–2.5°. Alternate the sign across a row (`tilt`, `--note-rot`, `--tape-rot`), so a grid looks tossed down while its columns stay aligned. Text inside never tilts on its own.
- **Touch:** 44px minimum targets (`min-h-11`, `.btn-*` already do this). Pages work at 375px with no horizontal scroll; tilted notes keep their bounding box inside the gutter (`overflow-x-clip` on the page wrapper).
- **Game pages:** title row and HUD boxes on top (stacked on phones, side by side from `sm`), then the board or screen centred, then keyboard hints (`hidden sm:flex`) or touch controls, then rules notes.

## Elevation & Depth

Paper physics, not glass and not glow.
- **Shadows** are warm and soft: `--shadow-sm` (chips, segment trays), `--shadow-paper` (`.sheet`: a 1px offset edge and a soft drop), `--shadow-md` (cards at rest), `--shadow-lg` (hover lift, open popovers), `--shadow-xl` (dialogs). The colour is a brown-grey `rgb(52 44 20 / …)`, never black and never coloured.
- **Sticky notes** have their own two-step shadow (`rgb(80 64 0 / …)`), which reads like a note curling off the page.
- **Lift** (`.lift`): on hover, a card rises 3px, turns −0.5° (`--lift-rot`) and takes `--shadow-lg`. Only on `(hover: hover)` devices.
- **Note stack** (`.note-link` / `.note-stack` / `.note-under` / `.note-tag`, used by `GameNote.tsx`): the game note, the ruled sheet under it and its name tag sit at different depths and fan out under the pointer. Use the component; don't rebuild the stack.
- **Dialogs** (`PortalDialog`) are paper sheets over a warm scrim `rgb(36 32 22 / 0.5)` with a 2px blur (no blur on WebKit). `surface="arena"` keeps a dialog on screen tokens for content drawn for a screen.
- **Screens** carry their own frame shadow: a dark 1px edge plus a long soft drop.
- **No glow.** `--shadow-glow` is a 4px highlighter ring kept for legacy callers; don't add halos, neon or `blur-3xl` lights.

## Shapes

- **Radius ladder:**
  - Sticky notes 2px.
  - Cut sheets and taped panels 4px (`rounded-[4px]`).
  - HUD boxes 6px.
  - Segment items 7px.
  - Controls, inputs, segment trays and buttons 10px (`--radius-sm`).
  - Ruled index cards (`.sheet`) 3px; other cards 12px (`--radius`).
  - Large panels and screens 16px (`--radius-lg`).
  - Avatars, dots and the stamp are round.
- **Hand-drawn lines:** doodles, underlines and arrows are SVG paths with round caps that are a hair off straight (`box()` and `hatch()` in `GameVisualGraphic.tsx`; `Squiggle`, `PenArrow`, `CurlyArrow`, `Tick`, `PenCircle`, `DoodleStar`, `Tally` in `src/components/notebook/doodles.tsx`). Reuse them before drawing new ones.
- **Borders:** 1px `border-border` on sheets and inputs; 1.5–2px ink on pencil buttons and avatar discs.

## Components

Notebook pieces live in `src/app/globals.css` (classes) and `src/components/notebook/` (`GameNote`, `ArtNote`, `ResultNote`, `Prize` with `PrizeDoodle`/`PLACE_TONES`, `doodles`, `Glyph`). A player's look is drawn by `src/components/progress/` (`FramedAvatar`/`FrameRing` in `AvatarFrame.tsx`, `PlayerBadges`/`PlayerTitle` in `PlayerLook.tsx`). Class recipes for pages are in `src/components/wall/ui.ts`: `HEADING`, `LABEL`, `BTN_PRIMARY`, `BTN_SECONDARY`, `BTN_SMALL`, `SEGMENTS`/`segment()`, `INPUT`, `FOCUS`, `GENRES`/`genreOf`. Import those instead of retyping classes.

### Buttons
- **Ink** (`.btn-ink`, `BTN_PRIMARY`): the primary action. Ink fill, white bold text, a soft ink shadow, and a squash on press (`translate 1px`, `scale .97`). One per view where possible.
- **Pencil** (`.btn-pencil`, `BTN_SECONDARY`; `BTN_SMALL` 36px with a 1.5px border): secondary actions. White fill, 2px ink outline and ink text, with an ink-light hover.
- **Pen** (`.btn-pen`): a destructive or "give up" action only.
- **Text link** (`.scribble-link`): ink text with a hand-drawn underline that thickens on hover.
- **Disabled:** 45% opacity, no pointer events. **Focus:** 2px ink outline at a 2px offset everywhere (`FOCUS`).
- Icon-only buttons are 44px squares with an SVG icon, an `aria-label`, and a `title` naming the shortcut.

### Sheets, notes, tape and stamps
- **Sheet** (`.sheet`): a white index card ruled with faint blue lines every 28px (`--card-rule`) and a pink margin line 9px from the left edge (`--card-margin`), with a 1px border, a 3px radius and `--shadow-paper`. Add `.taped` (one strip, `--tape-x` / `--tape-w` / `--tape-rot` / `--tape-color`) or `.taped-corners`, plus `rounded-[4px]`, for a cut sheet stuck down. `.ruled` gives any element its own ô-li ruling.
- **Sticky note** (`.sticky-note`): `--note-color` and `--note-rot`. Use it for callouts, sign-in prompts, empty states, toasts, rules cards and game results. Put the title in Mali 17–22px bold, body in 12–16px `#5b5230`, and the action in `BTN_PRIMARY`.
- **Stamp** (`.stamp` + `.stamp-in`): a red-pen circle in Mali, rotated −10° (`--stamp-rot`). It marks an outcome or a record ("Win", "New best", "#1"). Use at most one per view.
- **Highlighter** (`.hl`, `.swipe-in`): a swipe behind a key phrase or the visitor's name.

### Navigation bar
Sticky, `bg-paper` with a bottom border and 64px tall. The brand sits on the left, then Mali 17px nav links. The active link sits on a skewed highlighter swipe that slides between links (`nav-indicator`). The right side holds the Rewards chip, the Friends button, the `LanguageSwitcher` (a globe and the Mali language code; the drawer and the footer use its `variant="list"` row) and the `AccountMenu` or sign-in. Below `lg`, links move into a drawer that closes on Escape, an outside click and navigation.
- **Account menu** (`src/components/shared/AccountMenu.tsx`): the avatar (and the name from `md`) opens a `.sheet` dropdown on hover, click or keyboard (`role="menu"`, arrow keys, Escape). It shows the name in Mali ink with the level in pen, then Profile and Settings rows with ink stroke icons, then Sign out in pen below a dashed rule. Rows tint with the highlighter on hover and focus; Sign out tints `bg-pen-light`.

### Game notes and previews
- **GameNote** (`src/components/notebook/GameNote.tsx`) is how a game is shown in lists: its doodle on the genre's sticky note, a ruled sheet underneath, and a name tag (title, players, duration, a "New" / "Played" / "Duel" / "N rooms open" mark) taped across the lower edge. `layout="wide"` puts the tag beside the note from `sm` up.
- **ArtNote** is the decorative doodle note for page heads and banners. The surrounding page names the game.
- **Preview doodles** (`GameVisualGraphic.tsx`, 192×112 plate, subject inside x 12–180, transparent ground): ink outlines, pen for scores and hits, graphite for quiet parts, coloured-pencil fills and hatching. They animate with SMIL loops and hold still off-screen via `usePausedSvg`.

### Segmented controls and tabs
A white tray (`SEGMENTS`: 10px radius, border, `shadow-surface-sm`, 4px padding) holds 36px items (`segment(active)`). The active item carries `SegmentPill`, a highlighter swipe that slides between items. See "Sliding indicators".

### Game page shell
- **Title row:** the game title in Mali ink and its pitch on the left. On the right are **HUD boxes**, red-pen boxes written on the page: `rounded-[6px] border-[1.5px] border-pen/55 bg-paper/60 px-4 py-1.5 min-w-[80px]` with no shadow, a Mali pen label over a mono value. "Best" takes `text-accent`. The value pops (spring scale) when it changes.
- **Keyboard hints:** `kbd` chips (`rounded border border-border bg-surface font-mono text-[10px]`) on `sm` and up; touch hints or on-screen controls below that.
- **Boards on paper:** a white or `bg-background-secondary` board with ink grid lines and pen marks.
- **Screens:** `<div data-surface="arena" className="dark screen …">`. Overlays inside a screen use screen tokens (a `bg-background` scrim at 75%, a `bg-surface` card at 95%, a `bg-cta` action).
- **Results:** a duel's end is a `ResultNote` (outcome-coloured sticky note, stamp, actions as children). A solo run's end is a sticky note or a taped sheet with a stamp for a new best, a big score and `BTN_PRIMARY` "Play again".
- **Lobbies and waiting rooms** are taped sheets on paper; each online game draws its own. A lobby (play vs bot, create a room, join a room) is **one** taped sheet split into sections by dashed pencil rules (`divide-y divide-dashed divide-border-hover`), never a stack of separate cards; `BotSetupCard` takes `section` to sit inside it. A `/games/<id>?room=CODE` invite link (friend invites, "Rooms open now") goes through `useRoomDeepLink` (`src/lib/roomDeepLink.ts`): the code fills the join input and the game joins the room the way its Join button does, after the username prompt for a guest.
- **Rules / how to play:** a row of three tilted sticky notes under the board (step number in Mali pen, title, one line).

### Leaderboard
- **Board head:** a taped sheet with the game's `ArtNote`, the game picker (a combobox listing Duels and Solo with paused doodles), genre tags and one `BTN_PRIMARY`.
- **Podium:** places 2–1–3, with `PrizeDoodle` cups and avatar rings in `PLACE_TONES` (gold, silver and bronze pencil pairs).
- **Table:** a sheet with pen ranks and mono marks. The visitor's row sits on the highlighter with a "You" tag.

### Toasts and dialogs
- **Toasts** (`ToastStack.tsx`) are taped sticky notes with an ink icon disc, the title, a Mali pen kind label under it and a detail line.
- **Dialogs** (`PortalDialog`, `LoginModal`, `PinDialog`, `ContinueOffer`) are sheets or notes over the warm scrim, closed by Escape and a backdrop click, with focus restored on close.

### Settings, switches and the chat dock
- **Settings** (`/settings`, `src/components/settings/SettingsPage.tsx`): one ruled `.sheet` (`rounded-[6px]`) per section, its rows split by dashed rules; each row has a label and a muted hint on the left and its control on the right (stacked below `sm`). Results of an action are a Mali line in ink (done) or pen (error) under the row.
- **Switch** (the `Switch` in `SettingsPage.tsx`): a 56×32 rounded-full track with a 1.5px border and a 22px knob that **slides** 24px (`transition-transform`, none under reduced motion). Off is a pencil border on card white with a paper knob; on is an ink border, a highlighter tint and an ink knob. `role="switch"` + `aria-checked` + `aria-label`. Copy it (or lift it into a shared component) rather than inventing another toggle look.
- **Chat dock** (`src/components/friends/ChatDock.tsx`): a `.sheet` `role="dialog"` docked bottom right at `sm` and up (23rem wide, 12px radius) and a bottom sheet on phones, at `z-[85]`. The friend's avatar carries an ink presence dot; the log is `aria-live="polite"`; send errors sit in a `bg-pen-light` pen box. Unread counts are round pen badges with white `font-mono tabular-nums` figures (17–18px) on the navbar Friends button and each friend's chat button.

### Player look
A player's frame, title and up to three pinned badges follow their name on leaderboards, the rewards boards, friend lists and profiles. `FramedAvatar` draws the avatar inside its cosmetic `FrameRing`; `PlayerTitle` writes the title small in Mali, uppercase and muted; `PlayerBadges` sticks the badges on as small round `BadgeSticker`s in their achievement tier colour, tilted ±6° in turn. The owner edits the look in `LookEditor` on their profile (frame and title pickers are segmented controls; see "Sliding indicators").

### Sliding indicators (tabs, segmented controls, view toggles)
Every control that marks one current item among siblings (tab bar, segmented control, view or difficulty toggle, nav link) marks it with an indicator that **slides** from the old item to the new one. Swapping a background colour from item to item is not enough.

- **How:** a Framer Motion `motion.span` with a shared `layoutId`, rendered **only inside the active item**. On paper this is `SegmentPill` (`src/components/wall/Segment.tsx`), a highlighter swipe.
- **Structure:** the item is `relative`. The indicator is `absolute` (`inset-0` for a pill; for an underline, `inset-x-* bottom-*` with a few px of height) and `aria-hidden="true"`. The label sits in a `relative` span so it stays above the swipe. The item keeps `transition-colors` for its text colour, and its `role="tab"` / `aria-selected` (or `radio` / `aria-checked`).
- **Springs** (keep these numbers so every slide feels the same):
  - Pills: `{ type: "spring", stiffness: 520, damping: 40, mass: 0.9 }`.
  - Underlines and the nav swipe: `{ type: "spring", stiffness: 380, damping: 32 }`.
  - `prefers-reduced-motion`: `{ duration: 0 }` (read it with `useReducedMotion()`), so the indicator jumps.
- **`layoutId`:** unique per control on the page, named `<area>-<control>` (`rewards-tab`, `nav-indicator`). When one component is rendered twice at once (two copies of the same toggle), wrap each copy in `<LayoutGroup id="…">` or derive the id from `useId()`, so the swipe never flies between them.
- **Colour:** the highlighter on paper (`SegmentPill`). Inside a screen, use a `bg-cta` pill or an `accent` underline in screen tokens.
- **Only the indicator slides:** the panel content switches instantly (or with a fade of 200 ms or less). Never animate the layout of whole panels with the same `layoutId`.
- A control inside a scrolling container needs `layoutScroll` on that container (as a `motion.div`). Otherwise the indicator starts from the wrong place after the container scrolls.

Current sliding indicators (keep this list up to date):

| Control | File | Indicator | `layoutId` | Spring |
|---|---|---|---|---|
| Navbar links | `src/components/shared/Navbar.tsx` | skewed highlighter swipe | `nav-indicator` | 380 / 32 |
| Rewards tabs (Today / Achievements / Season / Event / Shop) | `src/app/[locale]/rewards/page.tsx` | `SegmentPill` | `rewards-tab` | 520 / 40 / 0.9 |
| Rewards achievements filter | `src/components/rewards/OtherTabs.tsx` | `SegmentPill` | `achievements-filter` | 520 / 40 / 0.9 |
| Rewards equip pickers (frame, title) | `src/components/rewards/OtherTabs.tsx` | `SegmentPill` | `equip-frame`, `equip-title` | 520 / 40 / 0.9 |
| Profile look editor (frame, title) | `src/components/profile/LookEditor.tsx` | `SegmentPill` | `look-frame`, `look-title` | 520 / 40 / 0.9 |
| /games genre list and players filter | `src/app/[locale]/games/page.tsx` | `SegmentPill` | `games-genre`, `games-players` | 520 / 40 / 0.9 |
| Leaderboard view tabs | `src/app/[locale]/leaderboard/page.tsx` | `SegmentPill` | `leaderboard-view` | 520 / 40 / 0.9 |
| Leaderboard levels and Everyone / Friends scope | `src/components/leaderboard/ChampionStage.tsx` | `SegmentPill` | `level-<game>`, `board-scope` | 520 / 40 / 0.9 |
| Leaderboard rivalry and results filters | `Rivalry.tsx`, `Results.tsx` in `src/components/leaderboard/` | `SegmentPill` | `rivals-<player>`, `results-filter` | 520 / 40 / 0.9 |
| Profile records filter | `src/components/profile/ProfileRecords.tsx` | `SegmentPill` | `record-filter` | 520 / 40 / 0.9 |
| Bot setup pickers (level, side) | `src/components/shared/BotSetupCard.tsx` | `SegmentPill` | `bot-option-pill-${useId()}` (one per group) | 520 / 40 / 0.9 |
| Replay speed (1× / 2× / 4× / 8×) | `src/components/replay/ReplayViewer.tsx` | `SegmentPill` | `replay-speed` | 520 / 40 / 0.9 |
| Minesweeper / Sudoku / Nonogram difficulty | `GameMinesweeper.tsx`, `GameSudoku.tsx`, `GameNonogram.tsx` | `SegmentPill` | `ms-tab`, `sudoku-level`, `nonogram-level` | 520 / 40 / 0.9 |
| Word Chain language | `src/games/wordchain/GameWordChain.tsx` | `SegmentPill` | `wordchain-language-pill` | 520 / 40 / 0.9 |

## Motion

Everything is drawn, stamped, stuck or swiped onto the page. Content is visible at rest, so each animation ends in the resting state and never gates first paint on hydration.
- `.ink-draw`: an SVG path draws itself (give the path `pathLength="1"`; `--draw-dur`, `--draw-delay`).
- `.stamp-in`: a rubber stamp pressed on (0.5 s).
- `.swipe-in`: a highlighter swiped left to right.
- `.drop-in`: a note dropped onto the page.
- `.write-in`: copy written on at first paint.
- `.wiggle-hover`: a quick wiggle on hover.
- `.pop`: a number that just changed.
- Durations run 150–700 ms on `--ease-out` (`--ease-stamp` for the pop overshoot). Stagger a group with the delay variables, never with JS timers.
- `prefers-reduced-motion`: the CSS keyframes and Framer springs must land on the resting state at once (`useReducedMotion()`; `motion-safe:` for pulses). Screen shake and particles turn off.

## Do's and Don'ts

### Do:
- **Do** build pages from the notebook pieces: paper, `.sheet`, `.sticky-note`, tape, the stamp, the highlighter, doodles and `GameNote`. Reuse the `src/components/wall/ui.ts` recipes for headings, labels, buttons, segments and inputs.
- **Do** keep ink for headings, links and actions, and pen for scores, ranks, labels and stamps. The highlighter means "you / here / now".
- **Do** use `bg-cta` / `.btn-ink` for the primary action, so a screen re-points it correctly.
- **Do** use SVG icons drawn like pen strokes (24×24, `stroke="currentColor"`, round caps) for every control.
- **Do** reach for `Glyph` (`src/components/notebook/Glyph.tsx`, 24-unit line icons such as trophy, bolt, flame, shield, medal, mine, flag, dice, house and arrows) for icons inside game screens, HUD chips, guides and result overlays, and for the hand-drawn marks `PenArrow`, `Squiggle`, `Tally` and `DoodleStar` (`src/components/notebook/doodles.tsx`) on paper.
- **Do** put every figure in `font-mono tabular-nums`.
- **Do** tilt notes slightly and alternate the tilt across a row; keep text, inputs and tables straight.
- **Do** slide the active marker of every tab bar and segmented control (shared `layoutId`, the springs above).
- **Do** put dark-ground play areas in a `.screen` with `data-surface="arena"` and `dark`, and keep everything around them on paper.
- **Do** check 375px and desktop, keyboard only, and reduced motion, and look at a translated page (`/vi`, `/ja`) as well as English.
- **Do** take every interface string from the message files (`useTranslations` / `getTranslations`); a design change that adds words adds keys to `en.json` and the four translations.

### Don't:
- **Don't** bring back the dark sanctuary: no page-level dark grounds, frosted glass panels, neon halos, `blur-3xl` lights or Saira display type. Screen tokens stay inside screens.
- **Don't** use UI gradients. The only `linear-gradient`s are the paper ruling, the `.hl` swipe and the doodles' hatching. Don't add `bg-gradient-*`, gradient text or gradient buttons.
- **Don't** use genre pencils or sticky colours as text colour, button fill or a background for paragraphs.
- **Don't** set small pen text on a yellow surface that is not a `.sticky-note` (4:1); inside `.sticky-note` the pen is darkened for you.
- **Don't** use emoji or unicode glyphs (★ ✓ → ⚡) as icons, controls or decoration, in the shell or inside game screens; draw them as SVG.
- **Don't** put an eyebrow or kicker above a heading; write the note under it.
- **Don't** put a coloured bar down one side of a rounded box; use a full border or a tint.
- **Don't** set paragraphs, tables or inputs in Mali.
- **Don't** add a second stamp, a second ink button group, or a red pen action beside a primary action in the same view.
- **Don't** use black or coloured shadows on paper; use the warm `--shadow-*` tokens.

## Rewards & seasonal events

### Rewards surfaces
These are:
- `/rewards` (tabs: Today, Achievements, Season, Event, Shop; components in `src/components/rewards/`).
- The navbar `RewardsChip` (coins, streak, level).
- The toast stack.
- The coin-continue dialog (`src/components/progress/`).

All of them are paper. Cards are `.sheet`s (`CARD` in `src/components/rewards/ui.tsx`), headings and labels use the `src/components/wall/ui.ts` recipes, and tabs and filters use `SEGMENTS` + `SegmentPill`. Every claim, buy and continue action is `bg-cta` / `BTN_PRIMARY`. Coins, XP, streaks and countdowns use `font-mono tabular-nums`, and icons come from `src/components/progress/icons.tsx`.
- **Coin:** a stroked SVG disc (`CoinIcon`) with its amount in `text-tape-gold`. It marks currency, never an action.
- **Toasts** (`ToastStack.tsx`):
  - A burst is revealed one toast at a time, 420 ms apart, with at most 3 on screen and the rest queued.
  - Each toast slides in from the right on a spring (380/34) and leaves by sliding right with a 260 ms ease-in, while the toasts below glide up (`AnimatePresence mode="popLayout"` + `layout="position"`).
  - A waiting toast enters only 320 ms after one leaves, once the stack has settled.
  - Hover or focus pauses a toast's 5.2 s clock. Under reduced motion, toasts only fade.
- **Attention dots:** the Event tab dot and the navbar Rewards dot mean "something to claim now" (`eventNeedsAttention` in `src/components/progress/attention.ts`): today's gift is unopened or a finished event quest is unclaimed. They never mean just "an event is running".
- **Quest tiers:** easy, medium, hard and weekly use the muted `TIER_COLOR` dots. Achievement tiers (bronze, silver, gold, secret) appear on the medal only.
- **Avatar frames:** drawn SVG rings (`AvatarFrame.tsx`) are cosmetics, so they may carry their own colours and ornaments. They never wrap UI controls.
- **Continue dialog:**
  - A small note over the warm scrim, with a 10-second ring countdown in `--cta`.
  - Enter continues, but only as a fresh press after a 0.7 s grace, so jump or restart keys held as the run ended never pay. Space never pays.
  - Escape ends the run.
  - It captures keys, also while the price is being checked, so the game underneath never restarts.
  - Players who can't afford the cheapest continue get no dialog.

### Seasonal event theming
This is the one sanctioned extra hue. While an event in `src/config/progression/events.ts` runs, `SeasonalProvider` sets `data-event="<theme>"` on `<html>` and the `--event-accent`, `--event-accent-soft` and `--event-secondary` variables. Each holiday has its own look:
- Christmas: snow, pine and berry.
- New Year: gold sparks.
- Tết: apricot petals, red and gold.
- Valentine: rising hearts.
- Women's Day: flowers.
- Reunification Day and National Day: stars.
- Summer: bubbles.
- Mid-Autumn: lanterns.
- Halloween: leaves.

Rules:
- **Where it appears:** the navbar `EventStrip`, the home `EventBanner`, the Event tab and the theme's particle canvas. Nowhere else: game screens and boards get no strip and no particles, and buttons stay `bg-cta`.
- **Particles:** a canvas at `z-40` with pointer-events none, at most 42 small flakes (14 lanterns). They are off under `prefers-reduced-motion`, on game pages, and when the player turns "Holiday effects" off on `/rewards` (`localStorage gp-event-fx`). They keep to the page gutters (`--fx-gutter` on `.fx-layer`) and drift outward at most 48px, so they never cross the text column.
- **Preview:** `?event=<theme>` on any page (e.g. `/?event=tet`) pins a theme for the tab; `?event=none` clears it.
- **Don't** use event colours for actions, body text or game boards, and don't add glows. Event art is flat SVG and canvas shapes.
