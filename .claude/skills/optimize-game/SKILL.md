---
name: optimize-game
description: Measure-first performance work for Game Portal games and pages — low FPS, jank, input lag, high CPU/GPU or battery drain, memory growth across restarts, slow page loads or heavy bundles, excessive React re-renders, expensive canvas drawing, physics or collision hot spots, Three.js/Matter.js cleanup. Use for "optimize", "tối ưu", "giật lag", "chậm", "tốn pin", "nóng máy", "FPS thấp".
argument-hint: <game-id | page> [symptom]
---

# Optimize a game

Target: $ARGUMENTS

Rule zero: **measure → change one thing → measure again**. Report numbers, not impressions. Gameplay feel (speeds, timings, difficulty) must not change unless the user asks.

## 1. Measure

- **FPS & frame cost**: Chrome DevTools → Performance → record 10 s of real play (CPU 4× throttle to mimic phones). Look at long frames, scripting vs rendering vs painting, GC sawtooth.
- **React re-renders**: React DevTools Profiler / "Highlight updates". During play, only the HUD should re-render (~8×/s), never the whole game component per frame.
- **Memory**: heap snapshot → play → restart 5× → snapshot. Growing arrays, detached canvases, AudioNodes or listeners mean leaks.
- **Bundle / load**: `npm run build` route table (first-load JS per route); `npx next experimental-analyze` (Turbopack) for a breakdown.
- **In-game FPS probe** (temporary, or permanent like Space Invaders' auto eco mode): average `1/rawDt` over ~1 s.

## 2. Usual hot spots in this codebase (check in this order)

1. **setState in the frame loop** → move per-frame values to refs; sync the HUD on events + every ~120 ms (`syncHud` pattern).
2. **Per-frame allocations**: `filter/map/slice/spread`, object literals, closures and template strings in hot loops → in-place updates, swap-remove, object pools for bullets/particles, preallocated arrays.
3. **Canvas cost**: `shadowBlur` (very expensive — cache glows into sprites or drop them; the design system avoids heavy glows anyway), gradients created per frame, setting `font`/`fillStyle` per item instead of batching by style, `save/restore` per entity, drawing off-screen entities, fractional coordinates on sprite blits.
4. **Collision complexity**: O(n²) pair checks → AABB early-out, squared distances (no `Math.hypot`/`sqrt` in tight loops), uniform grid buckets.
5. **Unbounded collections**: cap particles/trails/floating texts (Space Invaders: 25 eco / 60 normal particles).
6. **Work while invisible**: pause on `visibilitychange`; landing visuals pause via `IntersectionObserver` (`landing/observatory/usePausedSvg.ts` holds off-screen SVG previews still).
7. **Timers**: `setInterval` game ticks drift and stack → rAF + fixed-step accumulator (`neonsnake`, `billiards/usePhysicsEngine.ts`).
8. **DOM grid games**: `React.memo` cells with stable props/callbacks (Caro's 25×25 board), keys by id, CSS transforms instead of layout properties, avoid Framer Motion `layout` on hundreds of nodes.
9. **Audio**: dozens of nodes per second → throttle repeated effects, reuse the noise buffer, disconnect on `ended`.
10. **Heavy libraries**: `three`, `matter-js`, `chess.js`, `react-chessboard` must only be imported by routes that use them; client-only heavy visuals can load with `next/dynamic` from a client component.
11. **Data**: Mongo queries with `.select()` + `.lean()` + an index on the sort field; leaderboard/profile fetches de-duplicated.

Code for each fix: **[perf-recipes.md](references/perf-recipes.md)**.

## 3. Adaptive quality (low-end devices)

Follow Space Invaders' eco mode: a persisted toggle (`<id>-eco` in localStorage) + automatic switch after sustained low FPS (> 50 slow frames) that lowers particle caps, star counts and disables glow passes. Expose it in the HUD so players can override.

## 4. Verify & report

- Before/after table: avg FPS, worst frame (ms), JS heap after 5 restarts, first-load JS — under the same conditions.
- Re-check behaviour: same speeds, same scoring, no new console errors; `npx tsc --noEmit`; ESLint on touched files (`verify-game` skill).
