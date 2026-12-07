# Performance recipes

Drop-in patterns for the hot spots listed in `SKILL.md`. Adapt names; keep the repo's style.

## Throttled HUD sync (refs in the loop, React only for the HUD)

```ts
const hudTimerRef = useRef(0);
// inside frame(), while PLAYING:
hudTimerRef.current += dt;
if (hudTimerRef.current >= 0.12) {
  hudTimerRef.current = 0;
  syncHud(); // one setState with a fresh snapshot built from refs
}
// …and call syncHud() immediately on discrete events: status change, life lost, level up
```

## Swap-remove (O(1) removal when order doesn't matter)

```ts
function swapRemove<T>(arr: T[], i: number): void {
  arr[i] = arr[arr.length - 1];
  arr.pop();
}
// iterate backwards when removing inside the owning loop
for (let i = bullets.length - 1; i >= 0; i--) {
  if (bullets[i].y < -10) swapRemove(bullets, i);
}
```

## Object pool (bullets, particles)

```ts
interface Bullet { x: number; y: number; vy: number; active: boolean }
const POOL_SIZE = 256;
const pool: Bullet[] = Array.from({ length: POOL_SIZE }, () => ({ x: 0, y: 0, vy: 0, active: false }));

function spawnBullet(x: number, y: number, vy: number): void {
  const b = pool.find((p) => !p.active); // or keep a free-list index for O(1)
  if (!b) return; // pool exhausted → drop (cap)
  b.x = x; b.y = y; b.vy = vy; b.active = true;
}
// update/draw: for (const b of pool) if (b.active) { … if (off) b.active = false; }
```

## Uniform grid broad-phase (replaces O(n²) collision checks)

```ts
const CELL = 64;
const grid = new Map<number, Entity[]>();
const key = (cx: number, cy: number) => cy * 1024 + cx;

function buildGrid(entities: Entity[]): void {
  grid.clear();
  for (const e of entities) {
    const k = key(Math.floor(e.x / CELL), Math.floor(e.y / CELL));
    const bucket = grid.get(k);
    if (bucket) bucket.push(e); else grid.set(k, [e]);
  }
}

function nearby(x: number, y: number, out: Entity[]): Entity[] {
  out.length = 0;
  const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL);
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      const b = grid.get(key(cx + dx, cy + dy));
      if (b) for (const e of b) out.push(e);
    }
  return out;
}
// narrow-phase with squared distance: dx*dx + dy*dy < r*r  (no sqrt)
```

## Pre-rendered sprites (cache expensive drawing, incl. glows)

```ts
const spriteCache = new Map<string, HTMLCanvasElement>();
function getSprite(key: string, size: number, draw: (c: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const hit = spriteCache.get(key);
  if (hit) return hit;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const c = document.createElement('canvas');
  c.width = c.height = Math.ceil(size * dpr);
  const g = c.getContext('2d')!;
  g.scale(dpr, dpr);
  draw(g); // shadowBlur, gradients, paths — paid once
  spriteCache.set(key, c);
  return c;
}
// per frame: ctx.drawImage(getSprite('enemy-a', 32, drawEnemyA), Math.round(x - 16), Math.round(y - 16), 32, 32);
```

Egg Pop caches its egg sprites this way (`eggpop/useEggEngine.ts`).

## Batch draws by style

```ts
ctx.fillStyle = '#64748b';
ctx.beginPath();
for (const h of hazards) { ctx.moveTo(h.x + h.r, h.y); ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2); }
ctx.fill(); // one fill for all hazards instead of one per hazard
```

## DPR-aware canvas (crisp, bounded cost)

```ts
const dpr = Math.min(2, window.devicePixelRatio || 1); // cap: 3x phones would triple fill cost
canvas.width = Math.round(V_WIDTH * dpr);
canvas.height = Math.round(V_HEIGHT * dpr);
ctx.setTransform(dpr, 0, 0, dpr, 0, 0); // draw in logical units
// CSS size comes from the component (style width/height); never set width/height attributes in JSX
```

## Fixed timestep (deterministic physics / grid movement)

```ts
const STEP = 1 / 120;
let acc = 0;
function frame(ts: number) {
  rafId = requestAnimationFrame(frame);
  const dt = last ? Math.min((ts - last) / 1000, 0.1) : 0;
  last = ts;
  acc += dt;
  let steps = 0;
  while (acc >= STEP && steps < 8) { // bounded: no spiral of death
    simulate(STEP);
    acc -= STEP;
    steps++;
  }
  render(acc / STEP); // optional interpolation alpha
}
```

## FPS monitor + automatic eco mode

```ts
const lowFpsFramesRef = useRef(0);
// inside frame(), using the unclamped rawDt:
const fps = rawDt > 0 ? 1 / rawDt : 60;
if (!ecoRef.current && statusRef.current === 'PLAYING') {
  if (fps < 40) lowFpsFramesRef.current++;
  else lowFpsFramesRef.current = Math.max(0, lowFpsFramesRef.current - 1);
  if (lowFpsFramesRef.current > 50) {
    ecoRef.current = true; // fewer particles, no glow pass, fewer background stars
    try { localStorage.setItem('<id>-eco', 'true'); } catch { /* noop */ }
    syncHud();
  }
}
```

## Pause work when not visible

```ts
// tab hidden → pause the game (engine template does this)
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

// decorative canvases off-screen → stop the loop (usePausedSvg does the same for SVG previews)
const io = new IntersectionObserver(([entry]) => {
  if (entry.isIntersecting) start(); else stop();
}, { threshold: 0 });
io.observe(container);
// cleanup: io.disconnect(); cancelAnimationFrame(rafId);
```

## Memoised grid cells (DOM games)

```tsx
const Cell = memo(function Cell({ value, row, col, onPick }: CellProps) {
  return <button type="button" onClick={() => onPick(row, col)}>{value}</button>;
});
// parent: const onPick = useCallback((r: number, c: number) => dispatch({ type: 'pick', r, c }), []);
// only cells whose props change re-render (Caro renders 625 cells this way)
```

## Cleanup checklists

- **Three.js** (no scene ships today; apply this if one is added): cancel rAF, disconnect observers, remove listeners, `geometry.dispose()`, `material.dispose()`, `texture.dispose()`, `renderer.dispose()`, remove `renderer.domElement`.
- **Matter.js** (`billiards/usePhysicsEngine.ts`): cancel rAF, `Events.off(engine)`, `World.clear(engine.world, false)`, `Engine.clear(engine)`.
- **Web Audio**: one shared context; `osc.onended = () => { osc.disconnect(); gain.disconnect(); }`; never create a context per sound.
- **Sockets**: `.off()` handlers, `socket.disconnect()` on unmount.
