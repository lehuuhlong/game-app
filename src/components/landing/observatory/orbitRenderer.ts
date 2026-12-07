/**
 * The landing hero's accretion ring: a black core, a glowing photon ring and a tilted
 * particle disk that passes behind and in front of the core.
 *
 * DOM-free so it runs in a Web Worker on an OffscreenCanvas (`orbit.worker.ts`), which keeps
 * every frame off the main thread, or on the main thread as a fallback (`OrbitCanvas.tsx`).
 */

export type OrbitCanvasTarget = HTMLCanvasElement | OffscreenCanvas;
type Ctx2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/** Layout measured by the page: CSS px relative to the canvas box. */
export interface OrbitGeometry {
  width: number;
  height: number;
  /** Core centre and radius. */
  cx: number;
  cy: number;
  R: number;
  pixelRatio: number;
}

export interface OrbitOptions {
  /** Phones draw half the particles. */
  small: boolean;
  /** prefers-reduced-motion: a single still frame. */
  reduced: boolean;
}

export interface OrbitRenderer {
  layout(geometry: OrbitGeometry): void;
  /** Animate while the canvas is on screen and the tab is visible. */
  setRunning(on: boolean): void;
  destroy(): void;
}

interface Particle {
  r: number; // radius in core units
  a: number; // angle
  w: number; // angular speed
  s: number; // size
  o: number; // base opacity
  halo: boolean; // lensed ring particle (near-circular) vs flat disk
}

const PALETTE_STEPS = 48;
const FRAME_MS = 1000 / 30;
const SLOW_FRAME_MS = 50;
const QUALITY_WINDOW_MS = 1500;
const DPR_STEPS = [2, 1.5, 1];
const COLD = [150, 190, 255];
const WHITE = [236, 242, 255];
const WARM = [255, 128, 52];
const TILT = -0.07; // radians, slight roll of the disk
const FLAT = 0.16; // vertical squash of the disk ellipse
const COS_T = Math.cos(TILT);
const SIN_T = Math.sin(TILT);

function mix(a: number[], b: number[], t: number) {
  return a.map((v, i) => Math.round(v + (b[i] - v) * t));
}

// Doppler palette: approaching side cold blue, receding side warm amber, white in between.
const PALETTE = Array.from({ length: PALETTE_STEPS }, (_, i) => {
  const t = i / (PALETTE_STEPS - 1);
  const c = t < 0.5 ? mix(COLD, WHITE, t * 2) : mix(WHITE, WARM, (t - 0.5) * 2);
  return `rgb(${c[0]},${c[1]},${c[2]})`;
});

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function createParticles(count: number): Particle[] {
  const rand = seeded(7);
  const list: Particle[] = [];
  for (let i = 0; i < count; i++) {
    const halo = i % 4 === 0;
    // Bias toward the inner edge for a dense, bright inner disk.
    const u = Math.pow(rand(), halo ? 1.6 : 1.9);
    const r = halo ? 1.02 + u * 0.6 : 1.1 + u * 3.9;
    list.push({
      r,
      a: rand() * Math.PI * 2,
      w: 0.22 * Math.pow(1 / r, 1.5) * (0.85 + rand() * 0.3),
      s: 0.6 + rand() * (halo ? 1.1 : 1.7),
      o: (halo ? 0.55 : 0.85) * (0.4 + rand() * 0.6) * Math.min(1, 2.8 / r),
      halo,
    });
  }
  return list;
}

/** An offscreen layer: OffscreenCanvas where available (always in a worker), else a canvas. */
function makeLayer(width: number, height: number): OrbitCanvasTarget | null {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(width, height);
  if (typeof document === 'undefined') return null;
  const layer = document.createElement('canvas');
  layer.width = width;
  layer.height = height;
  return layer;
}

function context2d(target: OrbitCanvasTarget): Ctx2D | null {
  return target.getContext('2d') as Ctx2D | null;
}

const nextFrame: (cb: (now: number) => void) => number =
  typeof requestAnimationFrame === 'function'
    ? (cb) => requestAnimationFrame(cb)
    : (cb) => setTimeout(() => cb(performance.now()), 16) as unknown as number;
const cancelFrame: (id: number) => void =
  typeof cancelAnimationFrame === 'function' ? (id) => cancelAnimationFrame(id) : (id) => clearTimeout(id);

export function createOrbitRenderer(canvas: OrbitCanvasTarget, options: OrbitOptions): OrbitRenderer | null {
  const maybeCtx = context2d(canvas);
  if (!maybeCtx) return null;
  const ctx: Ctx2D = maybeCtx;

  const particles = createParticles(options.small ? 1800 : 3600);
  // Per-frame scratch, reused: particles are drawn grouped by colour (48 fillStyle changes
  // instead of one per particle). Additive blending makes the order irrelevant.
  const count = particles.length;
  const px = new Float32Array(count);
  const py = new Float32Array(count);
  const pa = new Float32Array(count);
  const pc = new Uint8Array(count);
  const drawn = new Uint16Array(count);
  const order = new Uint16Array(count);
  const bucketStart = new Uint16Array(PALETTE_STEPS + 1);
  const bucketFill = new Uint16Array(PALETTE_STEPS);

  let geometry: OrbitGeometry | null = null;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let cx = 0;
  let cy = 0;
  let R = 0;
  // Static layers, rebuilt on resize: stars + disk glow, and the lit photon ring.
  let backdrop: OrbitCanvasTarget | null = null;
  let ringLayer: OrbitCanvasTarget | null = null;
  let ringHalf = 0;
  // The only region that changes between frames (disk + ring), in CSS px on device-pixel
  // boundaries; the star field outside it stays as last drawn.
  let bandX = 0;
  let bandY = 0;
  let bandW = 0;
  let bandH = 0;
  let raf = 0;
  let running = false;
  let last = 0;
  // Adaptive quality: backing-store resolution steps down while frames stay slow.
  let dprStep = 0;
  let prevTick = 0;
  let windowStart = 0;
  let ticks = 0;
  let slowTicks = 0;

  const drawGlowBand = (g: Ctx2D) => {
    // Soft luminous body of the disk, drawn as two flattened radial glows.
    g.save();
    g.translate(cx, cy);
    g.rotate(TILT);
    g.scale(1, FLAT * 1.6);
    const left = g.createRadialGradient(-R * 1.4, 0, 0, -R * 1.4, 0, R * 2.6);
    left.addColorStop(0, 'rgba(120,160,255,0.32)');
    left.addColorStop(1, 'rgba(120,160,255,0)');
    g.fillStyle = left;
    g.beginPath();
    g.arc(-R * 1.4, 0, R * 2.6, 0, Math.PI * 2);
    g.fill();
    const right = g.createRadialGradient(R * 1.4, 0, 0, R * 1.4, 0, R * 2.6);
    right.addColorStop(0, 'rgba(255,120,50,0.34)');
    right.addColorStop(1, 'rgba(255,120,50,0)');
    g.fillStyle = right;
    g.beginPath();
    g.arc(R * 1.4, 0, R * 2.6, 0, Math.PI * 2);
    g.fill();
    g.restore();
  };

  /** Star field with the disk's glow band added on top: both are static. */
  const buildBackdrop = () => {
    const layer = makeLayer(Math.max(1, Math.floor(width * dpr)), Math.max(1, Math.floor(height * dpr)));
    const sctx = layer && context2d(layer);
    if (!layer || !sctx) return null;
    sctx.scale(dpr, dpr);
    const rand = seeded(42);
    const stars = Math.round((width * height) / 3800);
    for (let i = 0; i < stars; i++) {
      const x = rand() * width;
      const y = rand() * height;
      const big = rand() > 0.97;
      sctx.globalAlpha = big ? 0.55 : 0.12 + rand() * 0.28;
      sctx.fillStyle = rand() > 0.85 ? '#ffd9b0' : '#cfe0ff';
      sctx.fillRect(x, y, big ? 1.4 : 0.8, big ? 1.4 : 0.8);
    }
    sctx.globalAlpha = 1;
    sctx.globalCompositeOperation = 'lighter';
    drawGlowBand(sctx);
    return layer;
  };

  /**
   * The ring's light bleeding inward and fading into the shadow: a smooth radial
   * falloff tinted with the ring's own cold-left / hot-right gradient. Built once
   * per resize and baked into the ring layer.
   */
  const buildInnerGlow = () => {
    const size = Math.ceil(R * 2 * dpr) + 2;
    const layer = makeLayer(size, size);
    const gctx = layer && context2d(layer);
    if (!layer || !gctx) return null;
    const c = size / 2;
    const r = R * dpr;
    const falloff = gctx.createRadialGradient(c, c, r * 0.62, c, c, r);
    falloff.addColorStop(0, 'rgba(0,0,0,0)');
    falloff.addColorStop(0.55, 'rgba(0,0,0,0.05)');
    falloff.addColorStop(0.82, 'rgba(0,0,0,0.2)');
    falloff.addColorStop(0.95, 'rgba(0,0,0,0.55)');
    falloff.addColorStop(1, 'rgba(0,0,0,0.85)');
    gctx.fillStyle = falloff;
    gctx.beginPath();
    gctx.arc(c, c, r, 0, Math.PI * 2);
    gctx.fill();
    gctx.globalCompositeOperation = 'source-in';
    const tint = gctx.createLinearGradient(c - r, c, c + r, c);
    tint.addColorStop(0, 'rgb(170,200,255)');
    tint.addColorStop(0.45, 'rgb(255,226,180)');
    tint.addColorStop(1, 'rgb(255,140,60)');
    gctx.fillStyle = tint;
    gctx.fillRect(0, 0, size, size);
    return layer;
  };

  /**
   * The photon ring with its inner glow and soft outer halo. Shadow blur is costly
   * (WebKit especially), so the ring is drawn once per resize and composited
   * additively every frame, exactly as the live strokes were.
   */
  const buildRing = (innerGlow: OrbitCanvasTarget | null) => {
    ringHalf = Math.ceil(R * 1.9 + 8);
    const size = Math.ceil(ringHalf * 2 * dpr);
    const layer = makeLayer(size, size);
    const g = layer && context2d(layer);
    if (!layer || !g) return null;
    g.scale(dpr, dpr);
    const c = ringHalf;
    g.globalCompositeOperation = 'lighter';

    // Inner glow: the ring's light fades smoothly into the shadow.
    g.globalAlpha = 0.6;
    if (innerGlow) g.drawImage(innerGlow, c - R, c - R, R * 2, R * 2);

    // Photon ring colour: cold on the left, hot on the right.
    const ring = g.createLinearGradient(c - R, c, c + R, c);
    ring.addColorStop(0, 'rgb(170,200,255)');
    ring.addColorStop(0.45, 'rgb(255,226,180)');
    ring.addColorStop(1, 'rgb(255,140,60)');
    g.strokeStyle = ring;

    // The ring itself, with a soft outer halo.
    g.globalAlpha = 1;
    g.shadowColor = 'rgba(255,160,80,0.8)';
    g.shadowBlur = R * 0.22;
    g.lineWidth = Math.max(1.5, R * 0.018);
    g.beginPath();
    g.arc(c, c, R, 0, Math.PI * 2);
    g.stroke();
    g.shadowBlur = R * 0.5;
    g.globalAlpha = 0.35;
    g.lineWidth = Math.max(4, R * 0.06);
    g.stroke();
    return layer;
  };

  const measure = () => {
    if (!geometry) return;
    width = geometry.width;
    height = geometry.height;
    cx = geometry.cx;
    cy = geometry.cy;
    R = geometry.R;
    dpr = Math.min(geometry.pixelRatio || 1, DPR_STEPS[dprStep]);
    canvas.width = Math.max(1, Math.floor(width * dpr));
    canvas.height = Math.max(1, Math.floor(height * dpr));
    backdrop = buildBackdrop();
    ringLayer = buildRing(buildInnerGlow());
    // Disk particles reach 5R across and ~1.95R vertically (tilt + halo); the ring layer
    // ringHalf. A margin covers particle size, then snap to whole device pixels.
    const halfW = R * 5.05 + 12;
    const halfH = Math.max(R * 1.95, ringHalf) + 12;
    const x0 = Math.max(0, Math.floor((cx - halfW) * dpr));
    const y0 = Math.max(0, Math.floor((cy - halfH) * dpr));
    const x1 = Math.min(canvas.width, Math.ceil((cx + halfW) * dpr));
    const y1 = Math.min(canvas.height, Math.ceil((cy + halfH) * dpr));
    bandX = x0 / dpr;
    bandY = y0 / dpr;
    bandW = Math.max(0, x1 - x0) / dpr;
    bandH = Math.max(0, y1 - y0) / dpr;
  };

  const drawParticles = (front: boolean) => {
    let n = 0;
    bucketFill.fill(0);
    for (let i = 0; i < count; i++) {
      const p = particles[i];
      const sa = Math.sin(p.a);
      // Back half: upper part of the ellipse (sin < 0). Halo particles wrap the core.
      if (p.halo) {
        const isFront = sa > 0.15;
        if (isFront !== front) continue;
      } else if (sa > 0 !== front) continue;

      const squash = p.halo ? 0.96 : FLAT;
      const lx = Math.cos(p.a) * p.r * R;
      const ly = sa * p.r * R * squash;
      const x = cx + lx * COS_T - ly * SIN_T;
      const y = cy + lx * SIN_T + ly * COS_T;
      if (x < -4 || x > width + 4 || y < -4 || y > height + 4) continue;

      const t = (Math.cos(p.a) + 1) / 2;
      const c = Math.min(PALETTE_STEPS - 1, Math.floor(t * PALETTE_STEPS));
      px[i] = x;
      py[i] = y;
      pa[i] = p.o * (p.halo ? 0.55 + 0.45 * Math.abs(Math.cos(p.a)) : 1);
      pc[i] = c;
      drawn[n++] = i;
      bucketFill[c]++;
    }
    // Counting sort by colour.
    bucketStart[0] = 0;
    for (let c = 0; c < PALETTE_STEPS; c++) {
      bucketStart[c + 1] = bucketStart[c] + bucketFill[c];
      bucketFill[c] = bucketStart[c];
    }
    for (let k = 0; k < n; k++) {
      const i = drawn[k];
      order[bucketFill[pc[i]]++] = i;
    }
    for (let c = 0; c < PALETTE_STEPS; c++) {
      const end = bucketStart[c + 1];
      if (bucketStart[c] === end) continue;
      ctx.fillStyle = PALETTE[c];
      for (let k = bucketStart[c]; k < end; k++) {
        const i = order[k];
        const p = particles[i];
        ctx.globalAlpha = pa[i];
        ctx.fillRect(px[i], py[i], p.s, p.s * (p.halo ? 1 : 0.8));
      }
    }
  };

  const drawCore = () => {
    // Event horizon: black right up to the ring, so there is no gap between them.
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'lighter';
    if (ringLayer) ctx.drawImage(ringLayer, cx - ringHalf, cy - ringHalf, ringHalf * 2, ringHalf * 2);
  };

  /** `full` repaints the whole canvas (after a resize); frames only repaint the band. */
  const render = (dt: number, full = false) => {
    if (!geometry) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    if (full) {
      ctx.clearRect(0, 0, width, height);
      if (backdrop) ctx.drawImage(backdrop, 0, 0, width, height);
    } else if (bandW > 0 && bandH > 0) {
      ctx.clearRect(bandX, bandY, bandW, bandH);
      if (backdrop) {
        ctx.drawImage(backdrop, bandX * dpr, bandY * dpr, bandW * dpr, bandH * dpr, bandX, bandY, bandW, bandH);
      }
    }

    for (const p of particles) p.a += p.w * dt;

    ctx.globalCompositeOperation = 'lighter';
    drawParticles(false);
    drawCore();
    ctx.globalCompositeOperation = 'lighter';
    drawParticles(true);
    ctx.globalCompositeOperation = 'source-over';
  };

  const loop = (now: number) => {
    raf = nextFrame(loop);

    // Sustained slow frames (over a third of a 1.5 s window under 20 fps) drop one
    // resolution step; redrawing a full-hero canvas is mostly pixel fill.
    const gap = now - prevTick;
    prevTick = now;
    if (dprStep < DPR_STEPS.length - 1) {
      ticks++;
      if (gap > SLOW_FRAME_MS) slowTicks++;
      if (now - windowStart >= QUALITY_WINDOW_MS) {
        if (slowTicks * 3 > ticks) {
          dprStep++;
          measure();
          render(0, true);
        }
        windowStart = now;
        ticks = 0;
        slowTicks = 0;
      }
    }

    // The disk drifts slowly, so 30 fps looks the same as the display rate at a
    // fraction of the cost.
    if (now - last < FRAME_MS - 2) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    render(dt);
  };

  const start = () => {
    if (options.reduced || raf || !running || !geometry) return;
    last = performance.now();
    prevTick = last;
    windowStart = last;
    ticks = 0;
    slowTicks = 0;
    raf = nextFrame(loop);
  };
  const stop = () => {
    if (raf) cancelFrame(raf);
    raf = 0;
  };

  return {
    layout(next) {
      geometry = next;
      measure();
      render(0, true);
      start();
    },
    setRunning(on) {
      running = on;
      if (on) start();
      else stop();
    },
    destroy() {
      stop();
      geometry = null;
    },
  };
}
