---
name: arcade-space-shooter
description: >-
  Expert guide for designing and implementing high-octane 2D space shooters, bullet-hell arcade games,
  and Galaga/Space Invaders formations in the Game Portal. Covers Canvas 2D game loops, parametric bezier curves
  for swooping dive attacks, particle explosion systems, Web Audio laser synthesis, and anti-cheat sanity checks.
---

# Arcade Space Shooter Skill

This skill provides specialized architecture blueprints, mechanics algorithms, and audio synthesis recipes for building retro arcade space shooters (Galaga, Space Invaders, 1942, bullet hell) inside the Next.js 16 + React 19 + Canvas 2D environment.

---

## 1. Core Mechanics & Mathematical Foundations

### 1A. Galaga-Style Parametric Dive-Bomb Curves
Instead of stationary grid shifts, arcade space shooters feel alive when squad units break formation to swoop down on the player. Use cubic Bézier curves:

```typescript
export interface BezierCurve {
  p0: { x: number; y: number }; // Start (formation position)
  p1: { x: number; y: number }; // Control point 1 (outward sweep)
  p2: { x: number; y: number }; // Control point 2 (apex swoop near player)
  p3: { x: number; y: number }; // Target point (bottom exit or loop-back)
}

export function sampleBezier(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const oneMinusT = 1 - t;
  return (
    oneMinusT * oneMinusT * oneMinusT * p0 +
    3 * oneMinusT * oneMinusT * t * p1 +
    3 * oneMinusT * t * t * p2 +
    t * t * t * p3
  );
}
```

### 1B. Spatial Hash / Bounding Box Collision
In space shooters with hundreds of projectiles and particles:
- Use lightweight Circle-to-Circle or AABB (Axis-Aligned Bounding Box) checks.
- Keep bullets and particles in pre-allocated arrays to eliminate garbage collection pauses.

### 1C. Weapon Archetypes & Spread Patterns
- **Single Laser**: Direct vertical beam with high velocity.
- **Dual / Triple Spread**: Angular offset `dx = Math.sin(angle) * speed`, `dy = -Math.cos(angle) * speed`.
- **EMP Blast**: Radial shockwave expanding at fixed speed `dr/dt`, deleting bullets inside radius and applying damage to enemies.

---

## 2. Audio Engine Synthesis Patterns (`sounds.ts`)

Synthesize all retro arcade sound effects via Web Audio API:
- **Laser Blaster**: Fast pitch bend `880Hz -> 220Hz` on a triangle/sawtooth oscillator over 120ms.
- **Explosion**: Filtered noise buffer passed through a decaying low-pass filter (cutoff `800Hz -> 60Hz`).
- **Power-Up Pickup**: Rapid ascending 4-note arpeggio (C5 -> E5 -> G5 -> C6) with sine wave.
- **EMP Shockwave**: White noise bandpass filter sweep with sub-bass resonance.
- **Boss Siren**: Alternating dual-tone frequency modulation (LFO) with menacing pulse.

---

## 3. Strict Quality & Localization Rules
- **100% English Game UI**: HUD (`Score`, `Best`, `Wave`, `Shield`, `Multiplier`), Start modal, Pause modal, Game Over modal, and tutorial tooltips.
- **No Unit Test Files**: Strictly verify through `npx tsc --noEmit` and `npm run build`.
- **60 FPS Performance Target**: All hot loops execute inside `requestAnimationFrame` with zero React re-renders during gameplay.

---

## 4. Visual Rendering Standards: Solid Colors Only (No Gradients)
- **100% Solid Color Palette**: Always render ships, lasers, shields, and space backgrounds using clean, crisp single solid colors (`#050a18`, `#0f172a`, `#38bdf8`, `#22d3ee`, `#fbbf24`, `#f43f5e`, `#1c1917`).
- **Zero Canvas & SVG Gradients**: Avoid `createLinearGradient`, `<linearGradient>`, and multi-stop CSS gradient utilities (`bg-gradient-to-...`). Solid colors maximize high-contrast readability, vector precision, and authentic retro arcade aesthetics.
- **Crisp Vector Geometry**: Rely on high-contrast strokes and flat fills with subtle glow halos (`ctx.shadowBlur` / SVG drop-shadow filters) rather than muddy gradient shading.
