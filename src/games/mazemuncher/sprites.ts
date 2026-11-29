/**
 * Sprite drawing for Neon Maze Muncher: the drone (the one blue accent), the four sentinels (one
 * neutral light hue, told apart by silhouette) and the bonus shard. Pure canvas helpers.
 */

import type { BonusShard, Dir, Sentinel, SentinelKind } from './types';

export const COLORS = {
  background: '#080c15',
  wallFill: '#161e2c',
  wallEdge: '#2a3a56', // slate with a faint accent tint
  wallLit: '#60a5fa',
  node: '#334155',
  nodeInner: '#0d1320',
  bit: '#cbd5e1',
  accent: '#60a5fa',
  accentSoft: '#93c5fd',
  accentDeep: '#2563eb',
  ink: '#0b1222',
  white: '#f8fafc',
  sentinel: '#e2e8f0', // alert
  sentinelCalm: '#94a3b8', // patrol
  field: '#cbd5e1',
  shard: '#e2e8f0',
  shardFacet: '#64748b',
  danger: '#f87171', // damage only
} as const;

const DIR_ANGLE: Record<Dir, number> = { 0: -Math.PI / 2, 1: Math.PI, 2: Math.PI / 2, 3: 0 };

function polygon(ctx: CanvasRenderingContext2D, points: readonly (readonly [number, number])[]): void {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
}

const HEX: [number, number][] = Array.from({ length: 6 }, (_, i) => {
  const a = (Math.PI / 3) * i + Math.PI / 6;
  return [Math.cos(a) * 7, Math.sin(a) * 7] as [number, number];
});

/** The drone: a hex body with two front mandibles that clamp while it moves. */
export function drawDrone(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dir: Dir,
  munch: number,
  scale = 1,
  spin = 0,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(DIR_ANGLE[dir] + spin);
  ctx.scale(scale, scale);
  ctx.lineJoin = 'round';

  const open = 1.4 + munch * 3.2;
  ctx.fillStyle = COLORS.accentSoft;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(4.5, side * open);
    ctx.rotate(side * munch * 0.45);
    ctx.beginPath();
    ctx.roundRect(0, -1.3, 5.5, 2.6, 1.3);
    ctx.fill();
    ctx.restore();
  }

  polygon(ctx, HEX);
  ctx.fillStyle = COLORS.accent;
  ctx.strokeStyle = COLORS.accent;
  ctx.lineWidth = 2.4;
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = COLORS.accentDeep;
  ctx.beginPath();
  ctx.arc(-5.2, -3, 1.3, 0, Math.PI * 2);
  ctx.arc(-5.2, 3, 1.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = COLORS.ink;
  ctx.beginPath();
  ctx.arc(1.6, 0, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.white;
  ctx.beginPath();
  ctx.arc(2.4, -0.7, 0.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ── Sentinels: one hue, four silhouettes ───────────────────────────────────────

const OCTAGON: [number, number][] = Array.from({ length: 8 }, (_, i) => {
  const a = (Math.PI / 4) * i + Math.PI / 8;
  return [Math.cos(a) * 8, Math.sin(a) * 8] as [number, number];
});
const DIAMOND: [number, number][] = [
  [0, -8.5],
  [8.5, 0],
  [0, 8.5],
  [-8.5, 0],
];
/** Pointing right; rotated to the heading. */
const TRIANGLE: [number, number][] = [
  [8.5, 0],
  [-6, -7.5],
  [-6, 7.5],
];
const TRIANGLES: Record<Dir, [number, number][]> = {
  0: rotated(TRIANGLE, DIR_ANGLE[0]),
  1: rotated(TRIANGLE, DIR_ANGLE[1]),
  2: rotated(TRIANGLE, DIR_ANGLE[2]),
  3: rotated(TRIANGLE, DIR_ANGLE[3]),
};

function rotated(points: [number, number][], a: number): [number, number][] {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return points.map(([x, y]) => [x * c - y * s, x * s + y * c]);
}

/** Traces the silhouette of `kind` centred on the origin (heading `dir` for the pincer). */
export function sentinelPath(ctx: CanvasRenderingContext2D, kind: SentinelKind, dir: Dir): void {
  switch (kind) {
    case 'hunter':
      polygon(ctx, DIAMOND);
      return;
    case 'warden':
      ctx.beginPath();
      ctx.roundRect(-7, -7, 14, 14, 2.5);
      return;
    case 'pincer':
      polygon(ctx, TRIANGLES[dir]);
      return;
    default:
      polygon(ctx, OCTAGON);
  }
}

export interface SentinelLook {
  bob: number;
  alert: boolean;
  /** 0..1 share of overcharge left (vulnerable sentinels only). */
  overcharge: number;
}

export function drawSentinel(ctx: CanvasRenderingContext2D, s: Sentinel, x: number, y: number, look: SentinelLook): void {
  ctx.save();
  ctx.translate(x, y + look.bob);
  ctx.lineJoin = 'round';

  if (s.state === 'CHARGING') {
    // Forming on its node: faint outline + a ring that fills as it charges
    const k = s.timerMax > 0 ? 1 - s.timer / s.timerMax : 1;
    sentinelPath(ctx, s.kind, s.dir);
    ctx.globalAlpha = 0.25 + 0.35 * k;
    ctx.strokeStyle = COLORS.sentinel;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.globalAlpha = 0.8;
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, 11, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k);
    ctx.stroke();
    ctx.restore();
    return;
  }

  const lookX = (s.dir === 1 ? -1 : s.dir === 3 ? 1 : 0) * 1.6;
  const lookY = (s.dir === 0 ? -1 : s.dir === 2 ? 1 : 0) * 1.6;

  if (s.vulnerable) {
    // Hollow outline + shrinking ring timer: safe to take down until the ring closes
    sentinelPath(ctx, s.kind, s.dir);
    ctx.strokeStyle = COLORS.sentinel;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = COLORS.sentinel;
    ctx.beginPath();
    ctx.arc(0, 0, 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineCap = 'round';
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.arc(0, 0, 11.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, look.overcharge));
    ctx.stroke();
    ctx.restore();
    return;
  }

  const body = look.alert ? COLORS.sentinel : COLORS.sentinelCalm;
  sentinelPath(ctx, s.kind, s.dir);
  ctx.fillStyle = body;
  ctx.strokeStyle = body;
  ctx.lineWidth = 1.2;
  ctx.fill();
  ctx.stroke();

  // Visor + eye looking along the heading
  ctx.fillStyle = COLORS.ink;
  ctx.beginPath();
  ctx.roundRect(-3.6, -2.2, 7.2, 4.4, 2.2);
  ctx.fill();
  ctx.fillStyle = look.alert ? COLORS.white : COLORS.sentinel;
  ctx.beginPath();
  ctx.arc(lookX, lookY * 0.6, look.alert ? 1.6 : 1.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawShard(ctx: CanvasRenderingContext2D, b: BonusShard, x: number, y: number, time: number, reduced: boolean): void {
  const pulse = reduced ? 1 : 1 + Math.sin(time * 5) * 0.06;
  const fade = b.life < 2 ? (reduced ? 0.6 : 0.45 + 0.55 * Math.abs(Math.sin(time * 6))) : 1;
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.translate(x, y);
  ctx.scale(pulse, pulse);
  ctx.lineJoin = 'round';
  polygon(ctx, [
    [0, -7.5],
    [5.5, -1.5],
    [0, 7.5],
    [-5.5, -1.5],
  ]);
  ctx.fillStyle = COLORS.shard;
  ctx.strokeStyle = COLORS.accent;
  ctx.lineWidth = 1.4;
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = COLORS.shardFacet;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-5.5, -1.5);
  ctx.lineTo(5.5, -1.5);
  ctx.moveTo(0, -7.5);
  ctx.lineTo(0, 7.5);
  ctx.stroke();
  ctx.restore();
}
