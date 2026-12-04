'use client';

import { useEffect, useRef, type RefObject } from 'react';

interface OrbitCanvasProps {
  /** Element whose box defines the core position and scale. */
  anchorRef: RefObject<HTMLElement | null>;
  className?: string;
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

/**
 * Canvas accretion ring: a black core, a glowing photon ring and a tilted particle
 * disk that passes behind and in front of the core. Pauses offscreen and renders a
 * single still frame under prefers-reduced-motion.
 */
export function OrbitCanvas({ anchorRef, className = '' }: OrbitCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const anchor = anchorRef.current;
    if (!canvas || !anchor) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isSmall = window.matchMedia('(max-width: 640px)').matches;
    const particles = createParticles(isSmall ? 1800 : 3600);

    let width = 0;
    let height = 0;
    let dpr = 1;
    let cx = 0;
    let cy = 0;
    let R = 0;
    // Static layers, rebuilt on resize: stars + disk glow, and the lit photon ring.
    let backdrop: HTMLCanvasElement | null = null;
    let ringLayer: HTMLCanvasElement | null = null;
    let ringHalf = 0;
    let raf = 0;
    let visible = true;
    let last = performance.now();
    // Adaptive quality: backing-store resolution steps down while frames stay slow.
    let dprStep = 0;
    let prevTick = 0;
    let windowStart = 0;
    let ticks = 0;
    let slowTicks = 0;

    const TILT = -0.07; // radians, slight roll of the disk
    const FLAT = 0.16; // vertical squash of the disk ellipse
    const cosT = Math.cos(TILT);
    const sinT = Math.sin(TILT);

    const drawGlowBand = (g: CanvasRenderingContext2D) => {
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
      const layer = document.createElement('canvas');
      layer.width = Math.max(1, Math.floor(width * dpr));
      layer.height = Math.max(1, Math.floor(height * dpr));
      const sctx = layer.getContext('2d');
      if (!sctx) return null;
      sctx.scale(dpr, dpr);
      const rand = seeded(42);
      const count = Math.round((width * height) / 3800);
      for (let i = 0; i < count; i++) {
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
      const layer = document.createElement('canvas');
      layer.width = size;
      layer.height = size;
      const gctx = layer.getContext('2d');
      if (!gctx) return null;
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

    const measure = () => {
      const box = canvas.getBoundingClientRect();
      const a = anchor.getBoundingClientRect();
      width = box.width;
      height = box.height;
      dpr = Math.min(window.devicePixelRatio || 1, DPR_STEPS[dprStep]);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      cx = a.left - box.left + a.width / 2;
      cy = a.top - box.top + a.height / 2;
      R = Math.min(a.width, a.height) * 0.25;
      backdrop = buildBackdrop();
      ringLayer = buildRing(buildInnerGlow());
    };

    const drawParticles = (front: boolean) => {
      for (const p of particles) {
        const sa = Math.sin(p.a);
        // Back half: upper part of the ellipse (sin < 0). Halo particles wrap the core.
        if (p.halo) {
          const isFront = sa > 0.15;
          if (isFront !== front) continue;
        } else if (sa > 0 !== front) continue;

        const squash = p.halo ? 0.96 : FLAT;
        const lx = Math.cos(p.a) * p.r * R;
        const ly = sa * p.r * R * squash;
        const x = cx + lx * cosT - ly * sinT;
        const y = cy + lx * sinT + ly * cosT;
        if (x < -4 || x > width + 4 || y < -4 || y > height + 4) continue;

        const t = (Math.cos(p.a) + 1) / 2;
        ctx.fillStyle = PALETTE[Math.min(PALETTE_STEPS - 1, Math.floor(t * PALETTE_STEPS))];
        ctx.globalAlpha = p.o * (p.halo ? 0.55 + 0.45 * Math.abs(Math.cos(p.a)) : 1);
        ctx.fillRect(x, y, p.s, p.s * (p.halo ? 1 : 0.8));
      }
    };

    /**
     * The photon ring with its inner glow and soft outer halo. Shadow blur is costly
     * (WebKit especially), so the ring is drawn once per resize and composited
     * additively every frame, exactly as the live strokes were.
     */
    const buildRing = (innerGlow: HTMLCanvasElement | null) => {
      ringHalf = Math.ceil(R * 1.9 + 8);
      const size = Math.ceil(ringHalf * 2 * dpr);
      const layer = document.createElement('canvas');
      layer.width = size;
      layer.height = size;
      const g = layer.getContext('2d');
      if (!g) return null;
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

    const render = (dt: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, width, height);
      if (backdrop) ctx.drawImage(backdrop, 0, 0, width, height);

      for (const p of particles) p.a += p.w * dt;

      ctx.globalCompositeOperation = 'lighter';
      drawParticles(false);
      drawCore();
      ctx.globalCompositeOperation = 'lighter';
      drawParticles(true);
      ctx.globalCompositeOperation = 'source-over';
    };

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);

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
      if (reduced || raf || !visible || document.hidden) return;
      last = performance.now();
      prevTick = last;
      windowStart = last;
      ticks = 0;
      slowTicks = 0;
      raf = requestAnimationFrame(loop);
    };
    const stop = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    };

    measure();
    render(0);
    start();

    const resize = new ResizeObserver(() => {
      measure();
      render(0);
    });
    resize.observe(canvas);
    resize.observe(anchor);

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
      else stop();
    });
    io.observe(canvas);

    const onVisibility = () => (document.hidden ? stop() : start());
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      stop();
      resize.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [anchorRef]);

  return <canvas ref={canvasRef} aria-hidden="true" className={`pointer-events-none ${className}`} />;
}
