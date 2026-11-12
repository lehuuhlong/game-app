---
name: game-ui-enhancer
description: >-
  Use this skill whenever the user asks to polish, modernize, or elevate the UI/UX of a game or portal page
  to look sleek, modern, and high-end ("trông xịn hơn"). Covers solid color palettes, glassmorphism, Framer Motion springs,
  game juice (screen shake, floating combo popups, particle bursts), Web Audio synthesizer sound design,
  and responsive mobile layout improvements.
---

# Game UI Enhancer Skill

This skill provides design recipes, micro-interactions, animation standards, and visual patterns to elevate any game in the portal from a functional prototype to a visually stunning ("xịn") arcade experience.

---

## 1. Visual Polish Principles ("The Modern Sanctuary Aesthetic")

To make any UI look high-end:

1. **Layered Depth & Subtle Glassmorphism**:
   - Use clean layered neutral surfaces with solid base backgrounds:
     - Base canvas: `bg-background` (`#050a18`)
     - Card / Panel: `bg-surface/80 backdrop-blur-md border border-border/80 shadow-md`
     - Nested Stat Pill: `bg-surface border border-border`
2. **Single-Color Restraint & Zero Gradients (STRICT: 1 Accent Color Only)**:
   - Never use garish multi-color rainbows, neon overload, or gradients (`bg-gradient-to-...`, `linearGradient`, `radialGradient`).
   - Pair neutral surfaces (`bg-surface`, `border-border`, `text-foreground*`) with **strictly 1 single solid accent color** (`accent` — `#3b82f6`):
     - Action CTA: `bg-accent hover:bg-accent-hover text-white`
     - Badges / Pills: `bg-accent/10 text-accent border border-accent/30` (keep HUD pills monochrome/single-accent rather than mixing amber, rose, purple, and green)
     - Canvas & Game Entities: Clean solid flat colors with restrained contrast — never flashy rainbow palettes.
3. **Dynamic Font Hierarchy & Monospace Numbers**:
   - Always use `tabular-nums font-mono` or `font-extrabold` for score counters, timers, and combos so numbers do not jump or jitter during rapid updates.
4. **Juice & Tactile Micro-Interactions**:
   - Buttons: `active:scale-95 transition-transform duration-100`
   - Cards: `hover:-translate-y-1 hover:border-accent/40 transition-all duration-200`
   - Success states: Pop with a spring scale `scale(1.15) -> scale(1.0)`
5. **English Language Standard (STRICT)**:
   - All enhanced UI elements, HUD stat pills, button labels, modal dialogues, floating combo popups (`Combo x2!`, `Perfect!`, `Level Up!`), and keyboard hints (`[WASD] to move`) must be strictly in English. Never inject Vietnamese or non-English copy into game UI components.

---

## 2. Essential UI Recipes

Refer to [ui-components-recipes.md](./references/ui-components-recipes.md) for full implementation code:

1. **Floating Score Popups (`FloatingScorePopup`)**:
   - When points are scored, spawn a floating `+50` or `+Combo x2!` text drifting upward and fading out with Framer Motion.
2. **Screen Shake Wrapper (`ScreenShake`)**:
   - On critical collisions, low health, or explosion events, briefly shake the viewport using an animated offset `[-4, 4, -2, 2, 0]`.
3. **Particle Burst (`ParticleCanvas` / `Confetti`)**:
   - Synthesize 15-25 restrained single-accent / neutral sparks (`#3b82f6`, `#f1f5f9`) on high-score or level clear (avoid rainbow confetti).
4. **Mobile Responsive D-Pad & Control Bar (`VirtualGamepad`)**:
   - Render touch-friendly ergonomic directional buttons and action pads when viewed on mobile screens.
5. **Modern Game Over / Victory Modal**:
   - Featuring star ratings (⭐⭐⭐), score breakdown with count-up animations, medal badges, and an immediate replay action (`Space` hotkey) with solid CTA button.

---

## 3. UI Upgrade Audit Checklist

When asked to "make a game look xịn hơn", perform this audit:

- [ ] **Single-Color Restraint & Zero Gradients**: UI uses neutral surfaces + **strictly 1 solid accent color** (`accent`), with zero gradients and zero multi-color rainbow badges or glows.
- [ ] **Canvas borders**: Replace plain square canvas with `rounded-2xl border border-border/80 shadow-xl overflow-hidden`.
- [ ] **Scoreboard**: Upgrade raw numbers into dedicated HUD cards with uppercase tracking labels and solid accent numbers.
- [ ] **Sounds**: Ensure every interaction (tap, move, match, hit, game over, victory) triggers an immediate, satisfying Web Audio frequency sweep.
- [ ] **Controls Hint**: Display sleek `<kbd>` tags below the board (e.g. `[WASD] to move`, `[Space] to jump`, `[R] to restart`).
- [ ] **Mobile Responsiveness**: Verify the board shrinks gracefully on mobile displays using dynamic viewport measurement (`containerRef.clientWidth`).
- [ ] **Pause & Game Over Overlays**: Use blurred glassmorphic backdrops (`backdrop-blur-md bg-background/80`) rather than jarring opaque screens.
- [ ] **100% English Compliance**: Verify all HUD labels, buttons, combo popups, modals, and control hints are exclusively in English.

---

## 4. Companion Skill: `ui-ux-pro-max`

For deeper UX ergonomics, accessibility (focus traps, WCAG contrast, `prefers-reduced-motion`, touch spacing), typography hierarchy, and Next.js/React/Tailwind implementation guidance, consult `~/.gemini/config/plugins/ui-ux-pro-max/.claude/skills/ui-ux-pro-max/SKILL.md` and run focused queries:

```bash
python3 ~/.gemini/config/plugins/ui-ux-pro-max/.claude/skills/ui-ux-pro-max/scripts/search.py "touch target" --domain ux -n 3
python3 ~/.gemini/config/plugins/ui-ux-pro-max/.claude/skills/ui-ux-pro-max/scripts/search.py "<concern>" --stack nextjs -n 3
python3 ~/.gemini/config/plugins/ui-ux-pro-max/.claude/skills/ui-ux-pro-max/scripts/search.py "<concern>" --stack html-tailwind -n 3
```

> [!IMPORTANT]
> **Color Override**: Never apply multi-color palettes or gradients from `ui-ux-pro-max` outputs. Keep all UI strictly neutral + **1 solid accent color (`accent`)**, and prefer SVG icons over emojis for structural UI controls.
