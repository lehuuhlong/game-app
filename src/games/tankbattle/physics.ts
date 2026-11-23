/**
 * Cyber Tank — tile collision, shell stepping with ricochet, line of sight and BFS pathfinding.
 * Pure functions over the tile grid; no React, no audio.
 */

import { COLS, ROWS, TILE_SIZE } from './config';
import { TILE, type Shell, type Vec2 } from './types';

export function tileAt(tiles: Uint8Array, tx: number, ty: number): number {
  if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return TILE.STEEL; // arena edge = steel
  return tiles[ty * COLS + tx];
}

export function isSolid(tile: number): boolean {
  return tile === TILE.BLOCK || tile === TILE.STEEL || tile === TILE.GATE || tile === TILE.CAPACITOR;
}

/** Tiles a shell damages instead of bouncing off (data-blocks and capacitors). */
export function isBreakable(tile: number): boolean {
  return tile === TILE.BLOCK || tile === TILE.CAPACITOR;
}

export function tileAtPoint(tiles: Uint8Array, x: number, y: number): number {
  return tileAt(tiles, Math.floor(x / TILE_SIZE), Math.floor(y / TILE_SIZE));
}

export function tileIndexAt(x: number, y: number): number {
  const tx = Math.max(0, Math.min(COLS - 1, Math.floor(x / TILE_SIZE)));
  const ty = Math.max(0, Math.min(ROWS - 1, Math.floor(y / TILE_SIZE)));
  return ty * COLS + tx;
}

/** Push a circle out of every solid tile it overlaps. Returns true if it touched one. */
function resolveCircle(tiles: Uint8Array, e: Vec2 & { radius: number }): boolean {
  const r = e.radius;
  const minTx = Math.floor((e.x - r) / TILE_SIZE);
  const maxTx = Math.floor((e.x + r) / TILE_SIZE);
  const minTy = Math.floor((e.y - r) / TILE_SIZE);
  const maxTy = Math.floor((e.y + r) / TILE_SIZE);
  let hit = false;
  for (let ty = minTy; ty <= maxTy; ty++) {
    for (let tx = minTx; tx <= maxTx; tx++) {
      if (!isSolid(tileAt(tiles, tx, ty))) continue;
      const rx = tx * TILE_SIZE;
      const ry = ty * TILE_SIZE;
      const cx = Math.max(rx, Math.min(e.x, rx + TILE_SIZE));
      const cy = Math.max(ry, Math.min(e.y, ry + TILE_SIZE));
      const dx = e.x - cx;
      const dy = e.y - cy;
      const d2 = dx * dx + dy * dy;
      if (d2 >= r * r) continue;
      hit = true;
      if (d2 > 1e-6) {
        const d = Math.sqrt(d2);
        const push = r - d;
        e.x += (dx / d) * push;
        e.y += (dy / d) * push;
      } else {
        // Center inside the tile (should not happen at clamped dt): exit through the nearest side
        const left = e.x - rx;
        const right = rx + TILE_SIZE - e.x;
        const top = e.y - ry;
        const bottom = ry + TILE_SIZE - e.y;
        const m = Math.min(left, right, top, bottom);
        if (m === left) e.x = rx - r;
        else if (m === right) e.x = rx + TILE_SIZE + r;
        else if (m === top) e.y = ry - r;
        else e.y = ry + TILE_SIZE + r;
      }
    }
  }
  return hit;
}

/** Axis-separated move with wall sliding. Returns true if a wall was touched. */
export function moveCircle(tiles: Uint8Array, e: Vec2 & { radius: number }, dx: number, dy: number): boolean {
  let blocked = false;
  e.x += dx;
  if (resolveCircle(tiles, e)) blocked = true;
  e.y += dy;
  if (resolveCircle(tiles, e)) blocked = true;
  return blocked;
}

export type ShellStepResult =
  | { type: 'none' }
  | { type: 'ricochet' }
  | { type: 'expire' }
  | { type: 'block'; index: number };

/**
 * Advance a shell in small sub-steps so it can never tunnel through a tile.
 * Steel, closed gates and the arena edge reflect it while it has bounces left; data-blocks and
 * capacitors absorb it (the caller damages / fuses the tile).
 */
export function stepShell(tiles: Uint8Array, s: Shell, dt: number): ShellStepResult {
  const dist = Math.hypot(s.vx, s.vy) * dt;
  const steps = Math.max(1, Math.ceil(dist / 6));
  const sdt = dt / steps;
  for (let i = 0; i < steps; i++) {
    const px = s.x;
    const py = s.y;
    const nx = px + s.vx * sdt;
    const ny = py + s.vy * sdt;
    const tx = Math.floor(nx / TILE_SIZE);
    const ty = Math.floor(ny / TILE_SIZE);
    const tile = tileAt(tiles, tx, ty);
    if (!isSolid(tile)) {
      s.x = nx;
      s.y = ny;
      continue;
    }
    if (isBreakable(tile) && tx >= 0 && ty >= 0 && tx < COLS && ty < ROWS) {
      s.x = nx;
      s.y = ny;
      return { type: 'block', index: ty * COLS + tx };
    }
    if (s.bounces <= 0) return { type: 'expire' };
    const hitX = isSolid(tileAt(tiles, Math.floor(nx / TILE_SIZE), Math.floor(py / TILE_SIZE)));
    const hitY = isSolid(tileAt(tiles, Math.floor(px / TILE_SIZE), Math.floor(ny / TILE_SIZE)));
    if (hitX) s.vx = -s.vx;
    if (hitY) s.vy = -s.vy;
    if (!hitX && !hitY) {
      // Exact corner hit
      s.vx = -s.vx;
      s.vy = -s.vy;
    }
    s.bounces -= 1;
    return { type: 'ricochet' };
  }
  return { type: 'none' };
}

/** True when no solid tile lies on the segment a→b (sampled every 6 px). */
export function hasLineOfSight(tiles: Uint8Array, ax: number, ay: number, bx: number, by: number): boolean {
  const dx = bx - ax;
  const dy = by - ay;
  const dist = Math.hypot(dx, dy);
  const steps = Math.ceil(dist / 6);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    if (isSolid(tileAtPoint(tiles, ax + dx * t, ay + dy * t))) return false;
  }
  return true;
}

const NEIGHBORS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

// Reused BFS scratch buffers (no per-search allocation besides the returned path).
const bfsPrev = new Int16Array(COLS * ROWS);
const bfsQueue = new Int16Array(COLS * ROWS);

/**
 * 4-directional BFS over walkable tiles (floor, slow-field, open gates). Returns tile indices from the
 * first step to `to` (excluding `from`), [] when already there, or null when unreachable.
 * Callers should respect World.pathBudget so many units never search in the same frame.
 */
export function findPath(tiles: Uint8Array, from: number, to: number): number[] | null {
  if (from === to) return [];
  const prev = bfsPrev;
  const queue = bfsQueue;
  prev.fill(-1);
  let head = 0;
  let tail = 0;
  queue[tail++] = from;
  prev[from] = from;
  while (head < tail) {
    const cur = queue[head++];
    if (cur === to) break;
    const cx = cur % COLS;
    const cy = (cur - cx) / COLS;
    for (const [ox, oy] of NEIGHBORS) {
      const nx = cx + ox;
      const ny = cy + oy;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
      const ni = ny * COLS + nx;
      if (prev[ni] !== -1 || isSolid(tiles[ni])) continue;
      prev[ni] = cur;
      queue[tail++] = ni;
    }
  }
  if (prev[to] === -1) return null;
  const path: number[] = [];
  let node = to;
  while (node !== from) {
    path.push(node);
    node = prev[node];
  }
  return path.reverse();
}

/** First solid point along a ray (telegraph lines, boss beams). Writes into `out` to avoid allocation. */
export function rayEnd(tiles: Uint8Array, x: number, y: number, angle: number, maxLen: number, out: Vec2): Vec2 {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  for (let d = 8; d < maxLen; d += 8) {
    const px = x + cos * d;
    const py = y + sin * d;
    if (isSolid(tileAtPoint(tiles, px, py))) {
      out.x = px;
      out.y = py;
      return out;
    }
  }
  out.x = x + cos * maxLen;
  out.y = y + sin * maxLen;
  return out;
}

/** Squared distance from point p to segment a→b. */
export function distToSegment2(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  const t = len2 > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2)) : 0;
  const cx = ax + dx * t - px;
  const cy = ay + dy * t - py;
  return cx * cx + cy * cy;
}

/** True when a circle overlaps the given tile's square. */
export function circleOverlapsTile(e: Vec2 & { radius: number }, index: number): boolean {
  const tx = index % COLS;
  const ty = (index - tx) / COLS;
  const rx = tx * TILE_SIZE;
  const ry = ty * TILE_SIZE;
  const cx = Math.max(rx, Math.min(e.x, rx + TILE_SIZE));
  const cy = Math.max(ry, Math.min(e.y, ry + TILE_SIZE));
  const dx = e.x - cx;
  const dy = e.y - cy;
  return dx * dx + dy * dy < e.radius * e.radius;
}

export function angleDiff(a: number, b: number): number {
  const d = b - a;
  if (!Number.isFinite(d)) return 0;
  return Math.atan2(Math.sin(d), Math.cos(d)); // loop-free wrap to (-PI, PI]
}

export function rotateToward(current: number, target: number, maxStep: number): number {
  const d = angleDiff(current, target);
  if (Math.abs(d) <= maxStep) return target;
  return current + Math.sign(d) * maxStep;
}

export function dist2(a: Vec2, b: Vec2): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}
