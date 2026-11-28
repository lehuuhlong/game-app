/**
 * Canvas drawing for Neon Maze Muncher. Pure functions of the state handed in — no game logic.
 *
 * Palette: neutral night surface, calm blue wall tubes, the portal's single blue accent for the
 * muncher and power cores, and muted semantic hues inside the playfield to tell sentinels apart.
 * The wall layer is rasterised once per stage into an offscreen canvas at device pixel ratio.
 */

import { TILE_SIZE, V_HEIGHT, V_WIDTH } from './config';
import { walkerPos } from './walker';
import {
  DX,
  DY,
  TILE,
  type BonusItem,
  type Dir,
  type FloatingText,
  type Maze,
  type Particle,
  type Sentinel,
  type SentinelKind,
  type Walker,
} from './types';

export const COLORS = {
  background: '#050a18',
  wallOuter: '#2c4a85',
  wallInner: '#070e1f',
  wallFlash: '#cbd5e1',
  gate: '#64748b',
  pellet: '#cbd5e1',
  accent: '#60a5fa',
  accentSoft: '#93c5fd',
  accentDeep: '#2563eb',
  ink: '#0b1222',
  white: '#f8fafc',
  frightBody: '#1e293b',
  frightEdge: '#94a3b8',
  frightFlash: '#e2e8f0',
  bonus: '#fcd34d',
  bonusDeep: '#b45309',
  danger: '#f87171',
  plate: 'rgba(17, 24, 39, 0.92)', // --surface
  plateBorder: '#1e293b',
  muted: '#94a3b8',
} as const;

export const SENTINEL_COLORS: Record<SentinelKind, string> = {
  hunter: '#f87171',
  interceptor: '#fbbf24',
  flanker: '#34d399',
  drifter: '#c4b5fd',
};

const HALF = TILE_SIZE / 2;
const DIR_ANGLE: Record<Dir, number> = { 0: -Math.PI / 2, 1: Math.PI, 2: Math.PI / 2, 3: 0 };

const toPx = (t: number) => t * TILE_SIZE + HALF;

// ── Wall layer (once per stage) ────────────────────────────────────────────────

function wallPath(ctx: CanvasRenderingContext2D, maze: Maze): void {
  const isWall = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < maze.cols && y < maze.rows && maze.tiles[y * maze.cols + x] === TILE.Wall;
  ctx.beginPath();
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      if (!isWall(x, y)) continue;
      const cx = toPx(x);
      const cy = toPx(y);
      let linked = false;
      if (isWall(x + 1, y)) {
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + TILE_SIZE, cy);
        linked = true;
      }
      if (isWall(x, y + 1)) {
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx, cy + TILE_SIZE);
        linked = true;
      }
      if (!linked && !isWall(x - 1, y) && !isWall(x, y - 1)) {
        // Lone pillar: a short stub so it still reads as a tube end
        ctx.moveTo(cx - 0.01, cy);
        ctx.lineTo(cx + 0.01, cy);
      }
    }
  }
}

/** Rasterises the maze walls (double-line tubes) into an offscreen canvas at `dpr`. */
export function buildWallLayer(maze: Maze, dpr: number, flash = false): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const layer = document.createElement('canvas');
  layer.width = Math.round(V_WIDTH * dpr);
  layer.height = Math.round(V_HEIGHT * dpr);
  const ctx = layer.getContext('2d');
  if (!ctx) return null;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  wallPath(ctx, maze);
  ctx.strokeStyle = flash ? COLORS.wallFlash : COLORS.wallOuter;
  ctx.lineWidth = 11;
  ctx.stroke();
  ctx.strokeStyle = COLORS.wallInner;
  ctx.lineWidth = 7;
  ctx.stroke();

  // Pen gate: a thin bar across the top gate tile
  const gx = toPx(maze.penExit.x);
  const gy = toPx(maze.penExit.y + 1) + 1;
  ctx.strokeStyle = COLORS.gate;
  ctx.lineWidth = 2;
  ctx.lineCap = 'butt';
  ctx.beginPath();
  ctx.moveTo(gx - HALF, gy);
  ctx.lineTo(gx + HALF, gy);
  ctx.stroke();
  return layer;
}

// ── Sprites ─────────────────────────────────────────────────────────────────────

function roundedPolygon(ctx: CanvasRenderingContext2D, points: [number, number][]): void {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
}

const HEX: [number, number][] = Array.from({ length: 6 }, (_, i) => {
  const a = (Math.PI / 3) * i + Math.PI / 6;
  return [Math.cos(a) * 7, Math.sin(a) * 7] as [number, number];
});

/** The muncher: a hex drone with two front mandibles that clamp while it moves. */
export function drawMuncher(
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

  // Mandibles (behind the body so they look mounted)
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

  // Body
  roundedPolygon(ctx, HEX);
  ctx.fillStyle = COLORS.accent;
  ctx.strokeStyle = COLORS.accent;
  ctx.lineWidth = 2.4;
  ctx.fill();
  ctx.stroke();

  // Rear thrusters
  ctx.fillStyle = COLORS.accentDeep;
  ctx.beginPath();
  ctx.arc(-5.2, -3, 1.3, 0, Math.PI * 2);
  ctx.arc(-5.2, 3, 1.3, 0, Math.PI * 2);
  ctx.fill();

  // Sensor eye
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

const DIAMOND: [number, number][] = [
  [0, -8],
  [8, 0],
  [0, 8],
  [-8, 0],
];
const VISOR: [number, number][] = [
  [0, -4],
  [4.4, 0],
  [0, 4],
  [-4.4, 0],
];

export function drawSentinel(
  ctx: CanvasRenderingContext2D,
  s: Sentinel,
  x: number,
  y: number,
  time: number,
  frightFlash: boolean,
  index: number,
): void {
  const color = SENTINEL_COLORS[s.kind];
  const bob = Math.sin(time * 6 + index * 1.7) * 0.8;
  const lookX = DX[s.dir] * 1.6;
  const lookY = DY[s.dir] * 1.6;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.lineJoin = 'round';

  if (s.state === 'EATEN') {
    // Only the core travels home
    roundedPolygon(ctx, VISOR);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.fillStyle = COLORS.ink;
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = COLORS.white;
    ctx.beginPath();
    ctx.arc(lookX, lookY, 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  const vulnerable = s.frightened;
  const body = vulnerable ? (frightFlash ? '#475569' : COLORS.frightBody) : color;
  const edge = vulnerable ? (frightFlash ? COLORS.frightFlash : COLORS.frightEdge) : color;

  // Side fins
  ctx.strokeStyle = edge;
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-8.5, 3.5);
  ctx.lineTo(-6, 6.5);
  ctx.moveTo(8.5, 3.5);
  ctx.lineTo(6, 6.5);
  ctx.stroke();

  roundedPolygon(ctx, DIAMOND);
  ctx.fillStyle = body;
  ctx.strokeStyle = edge;
  ctx.lineWidth = 2.2;
  ctx.fill();
  ctx.stroke();

  roundedPolygon(ctx, VISOR);
  ctx.fillStyle = COLORS.ink;
  ctx.fill();

  if (vulnerable) {
    // Unsure "flicker" line instead of a focused eye
    ctx.strokeStyle = frightFlash ? COLORS.frightFlash : COLORS.frightEdge;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-2.4, 0.6);
    ctx.lineTo(-0.8, -0.6);
    ctx.lineTo(0.8, 0.6);
    ctx.lineTo(2.4, -0.6);
    ctx.stroke();
  } else {
    ctx.fillStyle = COLORS.white;
    ctx.beginPath();
    ctx.arc(lookX, lookY, 1.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBonus(ctx: CanvasRenderingContext2D, b: BonusItem, time: number): void {
  const x = toPx(b.x);
  const y = toPx(b.y);
  const pulse = 1 + Math.sin(time * 5) * 0.06;
  const fade = b.life < 2 ? 0.45 + 0.55 * Math.abs(Math.sin(time * 9)) : 1;
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.translate(x, y);
  ctx.scale(pulse, pulse);
  ctx.lineJoin = 'round';
  roundedPolygon(ctx, [
    [0, -7],
    [5.5, -2.5],
    [3.5, 6],
    [-3.5, 6],
    [-5.5, -2.5],
  ]);
  ctx.fillStyle = COLORS.bonus;
  ctx.strokeStyle = COLORS.bonus;
  ctx.lineWidth = 1.5;
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = COLORS.bonusDeep;
  ctx.globalAlpha = fade * 0.55;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, -7);
  ctx.lineTo(0, 6);
  ctx.moveTo(-5.5, -2.5);
  ctx.lineTo(5.5, -2.5);
  ctx.stroke();
  ctx.restore();
}

// ── Frame ───────────────────────────────────────────────────────────────────────

export interface RenderState {
  maze: Maze;
  wallLayer: HTMLCanvasElement | null;
  flashLayer: HTMLCanvasElement | null;
  pellets: Uint8Array;
  player: Walker;
  sentinels: Sentinel[];
  bonus: BonusItem | null;
  particles: Particle[];
  texts: FloatingText[];
  time: number;
  munch: number;
  /** 0..1 progress of the death animation, or -1 while alive. */
  dying: number;
  hideSentinels: boolean;
  frightFlash: boolean;
  /** Stage-clear wall blink: true while the flash layer should show. */
  wallFlash: boolean;
  shake: number;
  ready: { stage: number } | null;
  reducedMotion: boolean;
}

export function renderFrame(ctx: CanvasRenderingContext2D, s: RenderState): void {
  ctx.save();
  if (s.shake > 0) ctx.translate((Math.random() - 0.5) * s.shake, (Math.random() - 0.5) * s.shake);

  ctx.fillStyle = COLORS.background;
  ctx.fillRect(-12, -12, V_WIDTH + 24, V_HEIGHT + 24);

  const layer = s.wallFlash && s.flashLayer ? s.flashLayer : s.wallLayer;
  if (layer) ctx.drawImage(layer, 0, 0, V_WIDTH, V_HEIGHT);

  // Pellets + power cores
  const { maze, pellets } = s;
  ctx.fillStyle = COLORS.pellet;
  ctx.globalAlpha = 0.82;
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      if (pellets[y * maze.cols + x] !== 1) continue;
      ctx.fillRect(toPx(x) - 1.5, toPx(y) - 1.5, 3, 3);
    }
  }
  ctx.globalAlpha = 1;
  const corePulse = s.reducedMotion ? 0 : Math.sin(s.time * 4);
  for (const c of maze.powerCores) {
    if (pellets[c.y * maze.cols + c.x] !== 2) continue;
    const cx = toPx(c.x);
    const cy = toPx(c.y);
    ctx.fillStyle = COLORS.accent;
    ctx.beginPath();
    ctx.arc(cx, cy, 4.2 + corePulse * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = COLORS.accentSoft;
    ctx.globalAlpha = 0.35 + 0.25 * (corePulse + 1) * 0.5;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, 7.2 + corePulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  if (s.bonus) drawBonus(ctx, s.bonus, s.time);

  if (!s.hideSentinels) {
    s.sentinels.forEach((sen, i) => {
      const p = walkerPos(sen);
      drawSentinel(ctx, sen, toPx(p.x), toPx(p.y), s.time, s.frightFlash, i);
      // Tunnel: draw the wrapped twin so the sprite slides across the edge
      if (p.x < 0.5) drawSentinel(ctx, sen, toPx(p.x + maze.cols), toPx(p.y), s.time, s.frightFlash, i);
      else if (p.x > maze.cols - 1.5) drawSentinel(ctx, sen, toPx(p.x - maze.cols), toPx(p.y), s.time, s.frightFlash, i);
    });
  }

  const pp = walkerPos(s.player);
  if (s.dying < 0) {
    drawMuncher(ctx, toPx(pp.x), toPx(pp.y), s.player.dir, s.munch);
    if (pp.x < 0.5) drawMuncher(ctx, toPx(pp.x + maze.cols), toPx(pp.y), s.player.dir, s.munch);
    else if (pp.x > maze.cols - 1.5) drawMuncher(ctx, toPx(pp.x - maze.cols), toPx(pp.y), s.player.dir, s.munch);
  } else if (s.dying < 0.75) {
    const k = s.dying / 0.75;
    drawMuncher(ctx, toPx(pp.x), toPx(pp.y), s.player.dir, 1 - k, 1 - k * 0.85, s.reducedMotion ? 0 : k * Math.PI * 3);
  }

  for (const pt of s.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 12px ui-monospace, SFMono-Regular, Menlo, monospace';
  for (const t of s.texts) {
    ctx.globalAlpha = Math.max(0, Math.min(1, (t.life / t.maxLife) * 1.6));
    ctx.fillStyle = COLORS.ink;
    ctx.fillText(t.text, t.x, t.y + 1);
    ctx.fillStyle = t.text.startsWith('+') ? COLORS.bonus : COLORS.accentSoft;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.globalAlpha = 1;

  if (s.ready) drawReadyPlate(ctx, s.ready.stage, maze);
  ctx.restore();
}

function drawReadyPlate(ctx: CanvasRenderingContext2D, stage: number, maze: Maze): void {
  const w = 132;
  const h = 46;
  const x = V_WIDTH / 2 - w / 2;
  const y = toPx(maze.playerSpawn.y + 2) - h / 2;
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = COLORS.plate;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = COLORS.plateBorder;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.white;
  ctx.font = '700 16px ui-sans-serif, system-ui, -apple-system, sans-serif';
  ctx.fillText('Ready', V_WIDTH / 2, y + 17);
  ctx.fillStyle = COLORS.muted;
  ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(`STAGE ${stage}`, V_WIDTH / 2, y + 33);
  ctx.restore();
}
