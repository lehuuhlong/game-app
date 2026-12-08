---
name: game-ui-polish
description: Game Portal visual & UX standards ("Vở ô li" squared-notebook system in DESIGN.md) with ready-to-paste Tailwind v4 recipes — notebook page pieces (sheets, sticky notes, tape, stamps, highlighter), game title rows and HUD boxes, dark game screens and their overlays, buttons, segmented controls, dialogs, mobile controls, motion, accessibility, the notebook preview doodles (GameVisualGraphic.tsx) and 24×24 icons (GameIcons.tsx), plus English copy rules. Use for any UI/UX, styling, layout, responsiveness or animation work, e.g. "làm đẹp UI", "sửa giao diện", "responsive mobile", "đồng bộ header", "bỏ gradient", "redesign HUD".
argument-hint: <game-id | component> [what to change]
---

# Game UI polish

Target: $ARGUMENTS

Source of truth: `DESIGN.md` for tokens and rules, and `src/app/globals.css` for the `:root` tokens, `@theme inline`, notebook classes and keyframes. Reusable pieces live in `src/components/notebook/` (`GameNote`, `ArtNote`, `ResultNote`, `Prize`, `doodles`) and the class recipes in `src/components/wall/ui.ts` (`HEADING`, `LABEL`, `BTN_PRIMARY`, `BTN_SECONDARY`, `BTN_SMALL`, `SEGMENTS`, `segment()`, `INPUT`, `FOCUS`, `GENRES`, `genreOf`). Import these; don't retype them.

## Rules

1. **Paper with two writing colours.** Pages are paper (`bg-paper`, white `bg-surface` sheets, `border-border`, graphite `text-foreground` / `-secondary` / `-muted`).
   - **Ink** (`text-accent`, `bg-cta`, `#26379a`) is for headings, links, focus and actions.
   - **Pen** (`text-pen`, `#cf2f46`) is for scores, ranks, HUD labels, group labels, stamps and errors.
   - **Highlighter** (`bg-highlighter`, `.hl`) means "you / here / now".
2. **Game screens are the only dark thing.** A canvas or board drawn for a dark ground sits in `<div data-surface="arena" className="dark screen …">`. Inside, the tokens re-point to the dark ramp, so `bg-surface`, `text-foreground`, `bg-cta`, `text-accent` and `dark:` all work. Everything around the screen (title, HUD boxes, hints, rules, results) stays on paper.
3. **Primary CTA = `BTN_PRIMARY` / `.btn-ink` / `bg-cta hover:bg-cta-hover text-cta-foreground`.**
   - Secondary actions use `BTN_SECONDARY` / `BTN_SMALL` (`.btn-pencil`).
   - `.btn-pen` is for a destructive or "give up" action only.
   - Never use a raw `bg-blue-*`, `bg-accent text-white`, or ink text on a highlighter-filled button.
4. **No UI gradients, glass or glows.** No `bg-gradient-*`, gradient text, `backdrop-blur` panels on paper, `blur-3xl` lights, coloured or black shadows on paper. Use `--shadow-*` / `shadow-surface-*`. The paper ruling, `.hl` and doodle hatching are the only gradients. Semantic colour is fine inside a playfield (danger red, gold reward).
5. **Genre pencils and sticky colours** (`GENRES[genreOf(game)]`) go on dots, tag outlines, bars and note backgrounds only. Never use them as text colour on paper or on actions.
6. **Type.**
   - `font-hand` (Mali) for headings, labels, nav, stamps and note titles: a few words at a time. Never paragraphs, inputs or tables.
   - Be Vietnam Pro (default sans) for everything else.
   - `font-mono tabular-nums` for every figure: it renders Be Vietnam Pro on paper and Geist Mono inside a screen.
7. **SVG icons, not emojis**, for controls, badges and navigation, and no emoji in shell copy. Icons are drawn like pen strokes: `stroke="currentColor"`, 24×24 viewBox, round caps and joins.
8. **Contrast.** Graphite muted `#64636d` is the floor on paper (5.7:1). Pen on paper is 4.9:1. Inside `.sticky-note` the pen re-points to `#b3263b` (4.6:1 or better on every note colour), so `text-pen` labels on notes pass; body lines on notes stay `#5b5230` (6.2:1) or ink. Pen on a `bg-sticky` element that is not a `.sticky-note` is still 4.0:1: large text or icons only.
9. **Interaction.**
   - 44px touch targets (`min-h-11`; `.btn-*` already have them) and `FOCUS` rings (2px ink).
   - `.lift` on clickable cards (hover devices only).
   - Buttons squash on press (built into `.btn-*`).
   - Transitions run 150–300ms on `--ease-out`.
10. **Motion is drawn, stamped, stuck or swiped** (`.ink-draw`, `.stamp-in`, `.swipe-in`, `.drop-in`, `.write-in`, `.pop`, `.wiggle-hover`). Content is visible at rest. `useReducedMotion()` / `motion-safe:` jump to the end state; shake and particles turn off.
11. **Shapes:**
    - Notes 2px.
    - Taped sheets `rounded-[4px]`.
    - HUD boxes `rounded-[6px]`.
    - Segment items 7px.
    - Controls, inputs and trays `rounded-[10px]`.
    - Sheets 12px (`.sheet`).
    - Screens and large panels 16px.
    - Avatars and stamps round.
12. **Tilt like paper.** Notes and taped sheets turn ±0.5–2.5° (`[--note-rot:…]`, `[--tape-rot:…]`); alternate the sign across a row. Text, inputs and tables stay straight.
13. **English copy**, short and verb-first: `Play`, `Play again`, `Resume`, `Restart`, `How to play`. HUD labels: `Score`, `Best`, `Level`, `Lives`, `Time`, `Combo`, `Moves`.
14. **Mobile first:** works at 375px with no horizontal scroll (`overflow-x-clip` on wrappers that hold tilted notes), and the board or screen scales to the container.

### Known drift (legacy: don't copy; fix only when asked or when touching that element)

- Monopoly's chance and property cards are drawn dark with raw colours (`bg-slate-900`, amber borders) over the warm scrim, and its board uses `dark:` variants that never apply on paper; a full restyle onto paper notes is still open. Every other game screen is on screen tokens (copy Flappy Bird, Neon Snake, Line 98, Block Drop or Space Invaders), and no frosted glass (`backdrop-blur-md` and up) is left in `src`.
- Canvas art still uses gradients for shading (Flappy Bird sky, Egg Pop eggs, Billiards balls, Brick Breaker); that is game art inside a screen, not UI.
- Unicode arrows remain only as key labels in control hints (`↑`, `← →`); icons everywhere else are `Glyph` or hand-drawn SVG, and `check_registration.py` flags any emoji that comes back.

`check_registration.py <id>` lists the code-rule drift per game under "Code rules".

## Recipes

**Game title row + HUD boxes** (the current standard; see `GameFlappyBird.tsx`, `2048/ScoreBoard.tsx`):

```tsx
<div className="flex w-full flex-col items-center justify-between gap-4 sm:flex-row">
  <div className="text-center sm:text-left">
    <h1 className="font-hand text-[clamp(2rem,4.4vw,2.75rem)] font-bold leading-tight tracking-[-0.005em] text-accent">Title</h1>
    <p className="mt-0.5 text-sm text-foreground-secondary">One-line pitch.</p>
  </div>
  <div className="flex items-center gap-3">
    <div className="flex min-w-[80px] flex-col items-center rounded-[6px] border border-border bg-surface px-4 py-1.5 shadow-surface-sm">
      <span className="font-hand text-[12px] font-bold uppercase leading-tight tracking-[0.1em] text-pen">Score</span>
      <span className="font-mono text-lg font-bold tabular-nums text-foreground">1,250</span>
    </div>
    {/* …Best (value in text-accent), Level */}
  </div>
</div>
```

Bump a changing value with `<motion.span key={value} initial={{ scale: 1.3, opacity: 0.7 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 20 }}>`, or the `.pop` class.

**Page head (portal pages)**

```tsx
import { HEADING } from '@/components/wall/ui';
import { Squiggle } from '@/components/notebook/doodles';

<h1 className={`${HEADING} relative inline-block text-[clamp(2.4rem,5vw,3.4rem)] leading-none`}>
  Page
  <Squiggle className="absolute -bottom-3 left-0 h-3 w-full text-highlighter" draw={false} />
</h1>
<p className="mt-7 max-w-xl text-pretty text-[15px] leading-relaxed text-foreground-secondary">One or two sentences.</p>
```

**Buttons**: `BTN_PRIMARY` (ink), `BTN_SECONDARY` (pencil outline), `BTN_SMALL` (36px pencil). Icon-only buttons are 44px squares with `aria-label` and a `title` naming the shortcut (`Mute (M)`):

```ts
const ICON_BTN = `inline-flex h-11 w-11 items-center justify-center rounded-[10px] border border-border bg-surface text-foreground-secondary shadow-surface-sm transition-colors hover:border-border-hover hover:text-accent ${FOCUS}`;
```

**Sheet / taped sheet / sticky note**

```tsx
<div className="sheet p-5 sm:p-7">…</div>
<div className="sheet taped relative rounded-[4px] p-5 [--tape-rot:-2deg] [--tape-w:96px] sm:p-7">…</div>
<div className="sticky-note taped relative px-6 pb-6 pt-7 [--note-rot:-1.5deg] [--tape-w:72px]">
  <p className="font-hand text-[20px] font-bold leading-snug">Note title</p>
  <p className="mt-1 text-sm leading-snug text-[#5b5230]">One line.</p>
  <button type="button" className={`${BTN_PRIMARY} mt-5`}>Action</button>
</div>
```

Colour a note with `[--note-color:var(--sticky-pink)]`, a tape with `[--tape-color:var(--tape-blue)]`.

**Stamp** (one per view): `<span className="stamp stamp-in h-16 w-16 text-[15px]">New<br/>best</span>`; tilt with `[--stamp-rot:-8deg]`.

**Keyboard hint**: `<kbd className="rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-[10px] text-foreground-secondary">Space</kbd>`. Hide the hint row on mobile (`hidden sm:flex`) and show a touch hint instead.

**Dark game screen + overlays**

```tsx
<div data-surface="arena" className="dark screen relative overflow-hidden" style={{ width, height }}>
  <canvas className="block touch-none select-none" style={{ width, height }} aria-label="<Title> game arena" />
  <AnimatePresence>
    {status === 'PAUSED' && (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="absolute inset-0 z-10 flex items-center justify-center bg-background/75 p-4">
        <div className="w-full max-w-[300px] rounded-2xl border border-border bg-surface/95 p-5 text-center shadow-xl">
          <p className="font-hand text-[13px] font-bold uppercase tracking-[0.12em] text-pen">Paused</p>
          …<button type="button" className="btn-ink mt-4 w-full">Resume</button>
        </div>
      </motion.div>
    )}
  </AnimatePresence>
</div>
```

The tokens inside are the screen's (ink becomes `#4b68d6`, pen `#ff7387`), so the same classes read correctly. Don't hard-code `#050a18` / `slate-950`.

**Results.** Show a duel's end with `ResultNote` (`outcome="win" | "loss" | "draw"`, `title`, `detail`, actions as children). A solo run's end is a sticky note or taped sheet beside or under the board:
- a pen label;
- a big `font-hand` / `font-mono tabular-nums` score;
- `Best` in ink;
- a stamp when it is a new best;
- `BTN_PRIMARY` "Play again".

**How to play**: three tilted sticky notes under the board, each with a Mali pen step number, a Mali title and one `#5b5230` line (see the end of `GameFlappyBird.tsx`).

**Dialogs**: use `PortalDialog`, which supplies the paper sheet over the warm scrim, Escape and backdrop close, focus trap and restore. Use `surface="arena"` only for content drawn for a screen.

**Segmented control**

```tsx
import { SEGMENTS, segment } from '@/components/wall/ui';
import { SegmentPill } from '@/components/wall/Segment';

<div role="tablist" aria-label="Level" className={SEGMENTS}>
  {LEVELS.map((l) => (
    <button key={l.id} role="tab" aria-selected={level === l.id} onClick={() => setLevel(l.id)} className={segment(level === l.id)}>
      {level === l.id && <SegmentPill id="<area>-level" />}
      <span className="relative">{l.label}</span>
    </button>
  ))}
</div>
```

Give each control a unique `id`; when a component is rendered twice at once, derive it from `useId()`. Add the control to the registry table in DESIGN.md "Sliding indicators". Inside a screen, use a `bg-cta` pill instead (same springs: 520 / 40 / 0.9; underlines 380 / 32; `{ duration: 0 }` under reduced motion).

**Chips / tags**: `inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2.5 py-0.5 text-[11px] font-semibold text-foreground-secondary`. A genre tag adds a pencil dot: `<span className="h-2 w-2 rounded-full" style={{ backgroundColor: GENRES[g].color }} />`.

**Mobile controls** use the same input path as the keyboard, via `pressKey(code, down)`:

```tsx
<div className="mt-4 flex w-full max-w-[480px] items-center gap-3 sm:hidden">
  <button type="button" aria-label="Move left" className={`${BTN_SECONDARY} h-14 flex-1 touch-none`}
    onPointerDown={() => pressKey('ArrowLeft', true)} onPointerUp={() => pressKey('ArrowLeft', false)}
    onPointerLeave={() => pressKey('ArrowLeft', false)} onPointerCancel={() => pressKey('ArrowLeft', false)}>…</button>
</div>
```

Drag steering: `setPointerCapture` on pointer down, then map `clientX` through `getBoundingClientRect()` to logical coordinates.

**Responsive board**: a `ResizeObserver` on the container sets `width = min(480, containerWidth)` and `height = width × V_HEIGHT / V_WIDTH`; never let the board exceed the viewport width.

## Juice (subtle, on-theme)

- Score pop: a floating `+100` in pen (on paper) or the screen accent, drifting up ~30px over 0.8s.
- New record: `.stamp-in` stamp plus a `.swipe-in` highlighter under the number.
- Screen shake: 4–8px decaying over ~0.2s, inside screens only; off with reduced motion.
- Particles: 6–14 per event, capped (see `optimize-game`).
- Pair every visual event with a sound (`game-audio` skill).

## Preview doodle (`src/components/landing/GameVisualGraphic.tsx`)

- Write one `<Id>Art` component that returns a fragment of shapes (the shared `<svg viewBox="0 0 192 112">` wrapper is already there), add its name to `LABELS` (the svg's `aria-label`), and add an `{id === '<id>' && <IdArt />}` line to the switch.
- Draw on the 192×112 plate with a **transparent ground**: the doodle sits on its genre's sticky note (`GameNote`, `ArtNote`). Keep the subject inside x 12–180 so a `slice` crop never cuts it.
- Draw like a notebook doodle, using the file's constants: `INK` outlines, `PEN` for scores and hits, `LEAD`/`SOFT` graphite for quiet parts, coloured-pencil fills and `hatch()` shading. Use `box()` for freehand rectangles and round caps everywhere.
- Animate with SMIL (`<animateTransform … repeatCount="indefinite">`, `<animate>`), 2–4s loops, no JS. `usePausedSvg` holds off-screen doodles still.
- Show the core mechanic at a glance: player, threat and goal.
- Prefix every `<defs>` id (`<id>-clip`): ids are page-global and many notes render together.

## Icon (`src/components/landing/GameIcons.tsx`)

24×24, `fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"`, 3–8 primitives, readable at 15px. Fills only via `currentColor` + `fillOpacity`. Register it in `getGameSvgIcon()`: the leaderboard and profile reuse it at 14px, so there is no second copy to maintain.

## Check before finishing

- 375px and desktop pass, keyboard-only pass (Tab order, focus rings, Escape closes dialogs), reduced-motion pass.
- No new gradients, glass, glows or emoji controls in your diff: `git diff -U0 | grep -nE '^\+.*(bg-gradient-|linearGradient|radialGradient|backdrop-blur-(md|lg|xl)|blur-3xl)'`. Hatching inside doodles is fine.
- No hard-coded dark values outside a screen: `git diff -U0 | grep -nE '^\+.*(#050a18|slate-950|bg-slate-9)'`.
- All copy English.
