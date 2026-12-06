---
name: game-ui-polish
description: Game Portal visual & UX standards ("Restrained Dark Sanctuary" in DESIGN.md) with ready-to-paste Tailwind v4 recipes — HUD scoreboards, control bars, arena overlays, buttons, modals, mobile controls, motion/juice, accessibility, the Bento card preview graphic (GameVisualGraphic.tsx) and 24×24 icons (GameIcons.tsx), plus English copy rules. Use for any UI/UX, styling, layout, responsiveness or animation work, e.g. "làm đẹp UI", "sửa giao diện", "responsive mobile", "đồng bộ header", "bỏ gradient", "redesign HUD".
argument-hint: <game-id | component> [what to change]
---

# Game UI polish

Target: $ARGUMENTS

Source of truth: `DESIGN.md` (tokens & rules) and `src/app/globals.css` (`@theme inline` tokens). This skill turns them into concrete classes and calls out where legacy code drifts.

## Rules

1. **One accent.** Neutral dark surfaces + blue accent only. Tokens: `bg-background` `#050a18`, `bg-background-secondary` `#0c1425`, `bg-surface` `#111827`, `bg-surface-hover` `#1e293b`, `border-border` / `border-border-hover`, `text-foreground` / `-secondary` / `-muted`, `text-accent` `#60a5fa`.
2. **No gradients, no neon halos** in new UI chrome (`bg-gradient-*`, `linearGradient`/`radialGradient` in UI, big colored `blur-3xl` glows, colored `shadow-*`). Semantic color is allowed sparingly *inside* the playfield (danger red for hazards, gold for rewards).
3. **Primary CTA = `bg-cta hover:bg-cta-hover text-cta-foreground`** (soft steel blue `#5070b8`, white text 4.8:1; tokens in `globals.css`). Never a raw `bg-blue-600` (retired — legacy buttons move to `bg-cta` when touched) or `bg-accent text-white` (only 2.5:1).
4. **SVG icons, not emojis,** for controls, badges and navigation (`stroke="currentColor"`, 24×24 viewBox).
5. **Numbers**: `font-mono tabular-nums` for scores, timers, counters.
6. **Interaction**: 150–250 ms transitions, `hover:-translate-y-0.5`/`-1` on cards, `active:scale-95` on buttons, visible `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent`, touch targets ≥ 44 px (`min-h-11`).
7. **Motion respects `prefers-reduced-motion`** (`useReducedMotion()` from framer-motion; screen shake off).
8. **Radii**: 10 px (`rounded-xl`) inputs/buttons/tiles · 16 px (`rounded-2xl`) cards/panels/modals · 24 px (`rounded-3xl`) hero/leaderboard containers · `rounded-full` chips/avatars.
9. **English copy**, short and verb-first: `Play Now`, `Resume`, `Play Again`, `Restart`, `How to Play`; HUD labels `Score`, `Best`, `Level`, `Lives`, `Time`, `Combo`.
10. Mobile first: works at 375 px with no horizontal scroll; the arena scales to the container.

### Known drift (legacy — don't copy, fix only when asked or when touching that element)

emoji controls (🔊 📖 ❤️) and multi-colored score text in leaderboard rows; `bg-accent text-white` buttons in game overlays. `check_registration.py <id>` lists the drift per game under “Code rules”.

## Recipes

**Page header + scoreboard** (portal standard, matches Flappy Bird / Brick Breaker):

```tsx
<div className="flex w-full flex-col items-center justify-between gap-4 sm:flex-row">
  <div className="text-center sm:text-left">
    <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">Title</h1>
    <p className="mt-0.5 text-sm text-foreground-secondary">One-line pitch.</p>
  </div>
  <div className="flex items-center gap-3">
    <div className="flex min-w-[80px] flex-col items-center rounded-xl border border-border bg-surface px-4 py-2 shadow-sm">
      <span className="text-[10px] font-semibold uppercase tracking-wider text-foreground-muted">Score</span>
      <span className="font-mono text-lg font-bold tabular-nums text-foreground">1,250</span>
    </div>
    {/* …Level, Best (value in text-accent) */}
  </div>
</div>
```

**Buttons**

```ts
const BTN_PRIMARY = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-cta px-5 text-sm font-semibold text-cta-foreground shadow-sm transition-all duration-200 hover:bg-cta-hover active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';
const BTN_SECONDARY = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 text-sm font-medium text-foreground-secondary transition-all duration-200 hover:border-border-hover hover:bg-surface-hover hover:text-foreground active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';
```

Icon-only buttons need `aria-label` (+ `title` with the shortcut, e.g. `Mute (M)`).

**Keyboard hint**: `<kbd className="rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-[10px] text-foreground-secondary">Space</kbd>` — hide the hint row on mobile (`hidden sm:flex`) and show a touch hint instead.

**Arena + overlays**

```tsx
<div className="relative overflow-hidden rounded-2xl border border-border bg-background shadow-2xl" style={{ width, height }}>
  <canvas className="block touch-none select-none" style={{ width, height }} aria-label="Game arena" />
  <AnimatePresence>
    {status === 'PAUSED' && (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="absolute inset-0 z-10 flex items-center justify-center bg-background/75 p-4 backdrop-blur-[3px]">
        <div className="w-full max-w-[300px] rounded-2xl border border-border bg-surface/95 p-5 text-center shadow-2xl backdrop-blur-md">…</div>
      </motion.div>
    )}
  </AnimatePresence>
</div>
```

Game Over card: small uppercase muted label, big `font-mono tabular-nums` score, `Best:` in `text-accent`, a 2-col grid of mini stats (`rounded-xl border border-border bg-background-secondary/60 p-2`), then `Play Again` (primary).

**Floating panels / modals**: `backdrop-blur-md bg-surface/80 border border-border/80 shadow-md rounded-2xl`; full-screen modal backdrop `fixed inset-0 z-50 bg-background/80 backdrop-blur-md`; close on Escape and backdrop click; lock body scroll like `LoginModal`.

**Chips / badges**: `inline-flex items-center gap-1 rounded-full border border-border bg-background px-2.5 py-0.5 text-[11px] font-semibold text-foreground-secondary`; active state `border-accent/40 text-accent`.

**Mobile controls** (same input path as the keyboard via `pressKey(code, down)`):

```tsx
<div className="mt-4 flex w-full max-w-[480px] items-center gap-3 sm:hidden">
  <button type="button" aria-label="Move left" className={`${BTN_SECONDARY} h-14 flex-1 touch-none`}
    onPointerDown={() => pressKey('ArrowLeft', true)} onPointerUp={() => pressKey('ArrowLeft', false)}
    onPointerLeave={() => pressKey('ArrowLeft', false)} onPointerCancel={() => pressKey('ArrowLeft', false)}>…</button>
</div>
```

Drag steering: `setPointerCapture` on pointer down, map `clientX` through `getBoundingClientRect()` to logical coordinates.

**Responsive arena**: `ResizeObserver` on the container → `width = min(480, containerWidth)`, `height = width × V_HEIGHT / V_WIDTH`; never let the arena exceed the viewport width.

## Sliding tab / segment indicator

Every tab bar, segmented control or view toggle slides its active marker between items (DESIGN.md "Sliding indicators": structure, springs, colours per surface, and the registry table to update). On the Wall use `SegmentPill`; elsewhere:

```tsx
const reduce = useReducedMotion();
<div role="tablist" className="flex gap-1 rounded-full border border-white/[0.08] p-1">
  {TABS.map((t) => (
    <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}
      className={`relative min-h-10 rounded-full px-4 text-xs transition-colors ${tab === t.id ? 'text-cta-foreground' : 'text-slate-400 hover:text-white'}`}>
      {tab === t.id && (
        <motion.span layoutId="<area>-tab-pill" aria-hidden="true"
          transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 520, damping: 40, mass: 0.9 }}
          className="absolute inset-0 rounded-full bg-cta" />
      )}
      <span className="relative">{t.label}</span>
    </button>
  ))}
</div>
```

- Underline variant: `absolute inset-x-3 bottom-0 h-[2px] bg-accent`, spring `380 / 32`.
- One unique `layoutId` per control; two live copies of one component → wrap each in `<LayoutGroup id>`.
- Forgetting `relative` on the label span hides the text under the pill.

## Juice (subtle, single accent)

- Score pop: floating `+100` in the accent color drifting up ~30 px over 0.8 s.
- Screen shake: 4–8 px decaying over ~0.2 s; off with reduced motion.
- Counters: `motion.span` with a short spring or a key change for a quick scale bump.
- Particles: 6–14 per event, capped (see `optimize-game`).
- Pair every visual event with a sound (`game-audio` skill).

## Bento card preview (`src/components/landing/GameVisualGraphic.tsx`)

- One `{id === '<id>' && (…)}` block, numbered comment header; wrapper `relative h-full w-full overflow-hidden bg-[#050a18]`.
- `<svg viewBox="0 0 192 112" preserveAspectRatio="xMidYMid slice" role="img" aria-label="<Title>">`.
- Animate with SMIL (`<animateTransform … repeatCount="indefinite">`, `<animate>`), 2–4 s loops, no JS.
- Show the core mechanic at a glance (player + threat + goal), mostly neutrals + the accent.
- Prefix every `<defs>` id (`<id>-glow`, `<id>-grid`) — ids are page-global and several cards render together.

## Icon (`src/components/landing/GameIcons.tsx`)

24×24, `fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"`, 3–8 primitives, readable at 15 px; fills only via `currentColor` + `fillOpacity`. Register it in `getGameSvgIcon()` — the leaderboard and profile modal reuse it at 14 px, so there is no second copy to maintain.

## Check before finishing

375 px and desktop screenshots/pass; keyboard-only pass (Tab order, focus rings, Escape closes modals); no new `bg-gradient-` / emoji controls in your diff (`git diff | grep -nE "bg-gradient-|linearGradient|radialGradient"`); all copy English.
