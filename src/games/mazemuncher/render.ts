/**
 * Canvas drawing for Neon Maze Muncher. Pure functions of the state handed in — no game logic.
 *
 * Palette: neutral night floor, flat slate wall blocks with a faint accent-tinted edge, the single
 * blue accent for the drone (and the cores that power it), one neutral light hue for every
 * sentinel, red only for damage. The wall layer is rasterised once per stage at device pixel ratio.
 */

import { TILE_SIZE, V_HEIGHT, V_WIDTH } from './config';
import { COLORS, drawDrone, drawSentinel, drawShard } from './sprites';
import { DX, DY, TILE, type FloatingText, type Maze, type Particle, type Walker, type World } from './types';

export { COLORS };

const HALF = TILE_SIZE / 2;
const T = TILE_SIZE;
const toPx = (t: number) => t * TILE_SIZE + HALF;
const FIELD_ROWS = [-4, 0, 4] as const;

// ── Wall layer (once per stage) ────────────────────────────────────────────────

function isWall(maze: Maze, x: number, y: number): boolean {
  if (x < 0 || y < 0 || x >= maze.cols || y >= maze.rows) return true; // outside reads as wall
  return maze.tiles[y * maze.cols + x] === TILE.Wall;
}

/**
 * Adds one wall tile to the current path: sides facing floor are inset by `g`, sides facing wall
 * reach the tile edge (so neighbours merge into one block), outer corners are rounded and inner
 * corners get a clean square notch. All tiles are wound clockwise, so one fill gives the union.
 */
function addWallTile(ctx: CanvasRenderingContext2D, maze: Maze, x: number, y: number, g: number, r: number): void {
  const n = isWall(maze, x, y - 1);
  const e = isWall(maze, x + 1, y);
  const s = isWall(maze, x, y + 1);
  const w = isWall(maze, x - 1, y);
  const x0 = x * T;
  const y0 = y * T;
  const x1 = x0 + T;
  const y1 = y0 + T;
  const left = w ? x0 : x0 + g;
  const right = e ? x1 : x1 - g;
  const top = n ? y0 : y0 + g;
  const bottom = s ? y1 : y1 - g;

  ctx.moveTo((left + right) / 2, top);
  // Top-right
  if (!n && !e) ctx.arcTo(right, top, right, bottom, r);
  else if (n && e && !isWall(maze, x + 1, y - 1)) {
    ctx.lineTo(x1 - g, y0);
    ctx.lineTo(x1 - g, y0 + g);
    ctx.lineTo(x1, y0 + g);
  } else ctx.lineTo(right, top);
  // Bottom-right
  if (!e && !s) ctx.arcTo(right, bottom, left, bottom, r);
  else if (e && s && !isWall(maze, x + 1, y + 1)) {
    ctx.lineTo(x1, y1 - g);
    ctx.lineTo(x1 - g, y1 - g);
    ctx.lineTo(x1 - g, y1);
  } else ctx.lineTo(right, bottom);
  // Bottom-left
  if (!s && !w) ctx.arcTo(left, bottom, left, top, r);
  else if (s && w && !isWall(maze, x - 1, y + 1)) {
    ctx.lineTo(x0 + g, y1);
    ctx.lineTo(x0 + g, y1 - g);
    ctx.lineTo(x0, y1 - g);
  } else ctx.lineTo(left, bottom);
  // Top-left
  if (!w && !n) ctx.arcTo(left, top, right, top, r);
  else if (w && n && !isWall(maze, x - 1, y - 1)) {
    ctx.lineTo(x0, y0 + g);
    ctx.lineTo(x0 + g, y0 + g);
    ctx.lineTo(x0 + g, y0);
  } else ctx.lineTo(left, top);
  ctx.closePath();
}

function wallPath(ctx: CanvasRenderingContext2D, maze: Maze, g: number, r: number): void {
  ctx.beginPath();
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      if (isWall(maze, x, y)) addWallTile(ctx, maze, x, y, g, r);
    }
  }
}

/**
 * Rasterises the walls (flat filled blocks, 1 px tinted edge) and the charging-node marks into an
 * offscreen canvas at `dpr`. `lit` swaps the edge for the accent (stage-clear wave layer).
 */
export function buildWallLayer(maze: Maze, dpr: number, lit = false): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const layer = document.createElement('canvas');
  layer.width = Math.round(V_WIDTH * dpr);
  layer.height = Math.round(V_HEIGHT * dpr);
  const ctx = layer.getContext('2d');
  if (!ctx) return null;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const gap = 3;
  wallPath(ctx, maze, gap, 4);
  ctx.fillStyle = lit ? COLORS.wallLit : COLORS.wallEdge;
  ctx.fill();
  if (!lit) {
    wallPath(ctx, maze, gap + 1, 3);
    ctx.fillStyle = COLORS.wallFill;
    ctx.fill();
  }

  if (!lit) {
    // Charging nodes: a recessed pad with four corner ticks
    for (const node of maze.nodes) {
      const cx = toPx(node.x);
      const cy = toPx(node.y);
      ctx.fillStyle = COLORS.nodeInner;
      ctx.strokeStyle = COLORS.node;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(cx - 7.5, cy - 7.5, 15, 15, 3);
      ctx.fill();
      ctx.stroke();
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (const [sx, sy] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        ctx.moveTo(cx + sx * 4.5, cy + sy * 2);
        ctx.lineTo(cx + sx * 4.5, cy + sy * 4.5);
        ctx.lineTo(cx + sx * 2, cy + sy * 4.5);
      }
      ctx.stroke();
    }
  }
  return layer;
}

// ── Frame ───────────────────────────────────────────────────────────────────────

export interface RenderState {
  world: World;
  wallLayer: HTMLCanvasElement | null;
  litLayer: HTMLCanvasElement | null;
  particles: Particle[];
  texts: FloatingText[];
  time: number;
  munch: number;
  /** 0..1 progress of the hit animation, or -1 while alive. */
  dying: number;
  hideSentinels: boolean;
  shake: number;
  /** 0..1 progress of the stage-clear wave, or -1. */
  clearWave: number;
  reducedMotion: boolean;
}

function drawDroneWrapped(ctx: CanvasRenderingContext2D, maze: Maze, p: Walker, x: number, y: number, munch: number): void {
  drawDrone(ctx, toPx(x), toPx(y), p.dir, munch);
  if (x < 0.5) drawDrone(ctx, toPx(x + maze.cols), toPx(y), p.dir, munch);
  else if (x > maze.cols - 1.5) drawDrone(ctx, toPx(x - maze.cols), toPx(y), p.dir, munch);
}

export function renderFrame(ctx: CanvasRenderingContext2D, s: RenderState): void {
  const { world } = s;
  const { maze, pickups, player } = world;
  ctx.save();
  if (s.shake > 0) ctx.translate((Math.random() - 0.5) * s.shake, (Math.random() - 0.5) * s.shake);

  ctx.fillStyle = COLORS.background;
  ctx.fillRect(-12, -12, V_WIDTH + 24, V_HEIGHT + 24);
  if (s.wallLayer) ctx.drawImage(s.wallLayer, 0, 0, V_WIDTH, V_HEIGHT);

  const ppx = player.tx + (player.moving ? DX[player.dir] * player.progress : 0);
  const ppy = player.ty + (player.moving ? DY[player.dir] * player.progress : 0);

  // Stage clear: a calm accent wave rolls out from the drone across the wall edges
  if (s.clearWave >= 0 && s.litLayer && !s.reducedMotion) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(toPx(ppx), toPx(ppy), 40 + s.clearWave * 560, 0, Math.PI * 2);
    ctx.clip();
    ctx.globalAlpha = 0.55 * (1 - s.clearWave);
    ctx.drawImage(s.litLayer, 0, 0, V_WIDTH, V_HEIGHT);
    ctx.restore();
  }

  // Static fields (Weaver): a fading zigzag on the tile
  ctx.strokeStyle = COLORS.field;
  ctx.lineWidth = 1;
  for (let i = 0; i < world.fields.length; i++) {
    const life = world.fields[i];
    if (life <= 0) continue;
    const x = toPx(i % maze.cols);
    const y = toPx(Math.floor(i / maze.cols));
    ctx.globalAlpha = Math.min(1, life / 0.6) * 0.45;
    ctx.beginPath();
    for (const oy of FIELD_ROWS) {
      ctx.moveTo(x - 6, y + oy);
      ctx.lineTo(x - 3, y + oy - 2);
      ctx.lineTo(x, y + oy);
      ctx.lineTo(x + 3, y + oy - 2);
      ctx.lineTo(x + 6, y + oy);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Data bits + overcharge cores
  ctx.fillStyle = COLORS.bit;
  ctx.globalAlpha = 0.8;
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      if (pickups[y * maze.cols + x] !== 1) continue;
      ctx.fillRect(toPx(x) - 1.5, toPx(y) - 1.5, 3, 3);
    }
  }
  ctx.globalAlpha = 1;
  const corePulse = s.reducedMotion ? 0 : Math.sin(s.time * 4);
  for (const c of maze.cores) {
    if (pickups[c.y * maze.cols + c.x] !== 2) continue;
    const cx = toPx(c.x);
    const cy = toPx(c.y);
    ctx.fillStyle = COLORS.accent;
    ctx.beginPath();
    ctx.arc(cx, cy, 4 + corePulse * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = COLORS.accentSoft;
    ctx.globalAlpha = 0.35 + 0.2 * (corePulse + 1) * 0.5;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, 7 + corePulse * 0.8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Lingering tell: the node's ring fills before it triggers an alert surge
  if (world.lingerNode >= 0 && world.linger > 0) {
    const n = maze.nodes[world.lingerNode];
    ctx.strokeStyle = COLORS.sentinel;
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(toPx(n.x), toPx(n.y), 9.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, world.linger / 2));
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  if (world.shard) drawShard(ctx, world.shard, toPx(world.shard.x), toPx(world.shard.y), s.time, s.reducedMotion);

  if (!s.hideSentinels) {
    const alert = world.surge > 0;
    const overcharge = world.overchargeMax > 0 ? world.overcharge / world.overchargeMax : 0;
    world.sentinels.forEach((sen, i) => {
      if (sen.state === 'DOWN') return;
      const x = sen.tx + (sen.moving ? DX[sen.dir] * sen.progress : 0);
      const y = sen.ty + (sen.moving ? DY[sen.dir] * sen.progress : 0);
      const look = { bob: s.reducedMotion ? 0 : Math.sin(s.time * 6 + i * 1.7) * 0.8, alert, overcharge };
      drawSentinel(ctx, sen, toPx(x), toPx(y), look);
      // Wrap passage: draw the twin so the sprite slides across the edge
      if (x < 0.5) drawSentinel(ctx, sen, toPx(x + maze.cols), toPx(y), look);
      else if (x > maze.cols - 1.5) drawSentinel(ctx, sen, toPx(x - maze.cols), toPx(y), look);
    });
  }

  if (s.dying < 0) {
    drawDroneWrapped(ctx, maze, player, ppx, ppy, s.munch);
  } else if (s.dying < 0.75) {
    const k = s.dying / 0.75;
    drawDrone(ctx, toPx(ppx), toPx(ppy), player.dir, 1 - k, 1 - k * 0.85, s.reducedMotion ? 0 : k * Math.PI * 3);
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
    ctx.fillStyle = t.accent ? COLORS.accentSoft : COLORS.sentinel;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}
