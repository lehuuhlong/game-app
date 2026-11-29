/**
 * Sentinel AI for Neon Maze Muncher — decisions happen only on tile centres.
 *
 * Two calm/alert modes, no timed schedule:
 * - PATROL  each sentinel walks the patrol loop of the quadrant it charged in.
 * - SURGE   (alert surges start at 25 / 50 / 75 % of the pickups, or when the player lingers near a
 *           charging node) each personality switches to its own target:
 *   hunter  pursues the player's tile. In a patrol it also locks on after a close pass.
 *   warden  holds a post — the nearest remaining overcharge core, else the densest cluster of bits —
 *           and only intercepts once the player comes near that post.
 *   pincer  heads for the next junction the player is running toward along its corridor.
 *   weaver  trails the junction the player last passed; it drops static fields all the time.
 * Vulnerable sentinels (overcharge) flee: they take the exit that leads farthest from the player.
 *
 * All routing uses BFS distance fields, never through walls. Sentinels never turn back on their
 * own (the reverse is only taken when it is the sole way out) and nothing forces a reversal on a
 * mode change. Ties between equally good exits are broken with the stage's seeded RNG.
 */

import { CONFIG } from './config';
import { exits, isOpen, wrapX } from './maze';
import { DIRS, DX, DY, opposite, TILE, type Dir, type Point, type Sentinel, type SentinelKind, type World } from './types';

export const SENTINEL_ORDER: readonly SentinelKind[] = ['hunter', 'warden', 'pincer', 'weaver'];

/** BFS steps from (x, y) to the target tile (-1 when unreachable). */
function stepsTo(w: World, x: number, y: number, target: Point): number {
  return w.fieldCache.get(target.x, target.y)[y * w.maze.cols + x];
}

/** The next junction (≥ 3 exits) along the player's corridor, following single bends. */
export function aheadJunction(w: World): Point {
  const { maze, player } = w;
  let x = player.tx;
  let y = player.ty;
  let dir = player.dir;
  if (!player.moving) return { x, y };
  for (let i = 0; i < CONFIG.pincerLookahead; i++) {
    if (!isOpen(maze, x + DX[dir], y + DY[dir])) {
      // Follow a bend: the single open exit that is not the way back
      let next: Dir | null = null;
      for (const d of DIRS) {
        if (d === dir || d === opposite(dir)) continue;
        if (isOpen(maze, x + DX[d], y + DY[d])) next = next === null ? d : null;
      }
      if (next === null) break;
      dir = next;
    }
    const ny = y + DY[dir];
    const nx = wrapX(maze, x + DX[dir], ny);
    if (nx === null) break;
    x = nx;
    y = ny;
    if (exits(maze, x, y) >= 3) break;
  }
  return { x, y };
}

/** Warden post: the remaining core nearest to it, else the centre of the densest bit cluster. */
export function computeGuard(w: World, warden: Sentinel | undefined): Point {
  const { maze, pickups } = w;
  const fromX = warden?.tx ?? maze.playerSpawn.x;
  const fromY = warden?.ty ?? maze.playerSpawn.y;
  let best: Point | null = null;
  let bestD = Infinity;
  for (const c of maze.cores) {
    if (pickups[c.y * maze.cols + c.x] !== 2) continue;
    const d = Math.abs(c.x - fromX) + Math.abs(c.y - fromY);
    if (d < bestD) {
      bestD = d;
      best = c;
    }
  }
  if (best) return best;
  let bestCount = 0;
  let cluster: Point = { x: maze.playerSpawn.x, y: maze.playerSpawn.y };
  for (let y = 1; y < maze.rows - 1; y++) {
    for (let x = 1; x < maze.cols - 1; x++) {
      if (maze.tiles[y * maze.cols + x] !== TILE.Floor) continue;
      let count = 0;
      for (let yy = Math.max(0, y - 2); yy <= Math.min(maze.rows - 1, y + 2); yy++) {
        for (let xx = Math.max(0, x - 2); xx <= Math.min(maze.cols - 1, x + 2); xx++) {
          if (pickups[yy * maze.cols + xx] !== 0) count++;
        }
      }
      if (count > bestCount) {
        bestCount = count;
        cluster = { x, y };
      }
    }
  }
  return cluster;
}

function patrolTarget(s: Sentinel, w: World): Point {
  const loop = w.maze.patrols[s.node] ?? w.maze.patrols[0];
  let p = loop[s.waypoint % loop.length];
  if (Math.abs(p.x - s.tx) + Math.abs(p.y - s.ty) <= 1) {
    s.waypoint = (s.waypoint + 1) % loop.length;
    p = loop[s.waypoint];
  }
  return p;
}

function surgeTarget(s: Sentinel, w: World): Point {
  const player = { x: w.player.tx, y: w.player.ty };
  switch (s.kind) {
    case 'hunter':
      return player;
    case 'warden': {
      const d = stepsTo(w, player.x, player.y, w.guard);
      return d >= 0 && d <= CONFIG.wardenIntercept ? player : w.guard;
    }
    case 'pincer':
      return aheadJunction(w);
    default: {
      const j = w.lastJunction;
      return j.x === s.tx && j.y === s.ty ? player : j;
    }
  }
}

function target(s: Sentinel, w: World): Point {
  if (w.surge > 0) return surgeTarget(s, w);
  if (s.kind === 'hunter') {
    const d = stepsTo(w, s.tx, s.ty, { x: w.player.tx, y: w.player.ty });
    if (d >= 0 && d <= CONFIG.huntNotice) s.locked = true;
    else if (d < 0 || d > CONFIG.huntRelease) s.locked = false;
    if (s.locked) return { x: w.player.tx, y: w.player.ty };
  }
  return patrolTarget(s, w);
}

/**
 * Picks the direction a sentinel takes from its current tile centre.
 * Returns null when it has nowhere to go (cannot happen in a validated maze).
 */
export function chooseDirection(s: Sentinel, w: World): Dir | null {
  const { maze } = w;
  const back = opposite(s.dir);
  let forwardCount = 0;
  let backOpen = false;
  for (const d of DIRS) {
    if (!isOpen(maze, s.tx + DX[d], s.ty + DY[d])) continue;
    if (d === back) backOpen = true;
    else forwardCount++;
  }
  if (forwardCount === 0) return backOpen ? back : null;

  // Vulnerable: maximise the distance from the player. Otherwise: minimise the distance to the target.
  const flee = s.vulnerable;
  let field: Int16Array;
  if (flee) {
    field = w.fieldCache.get(w.player.tx, w.player.ty);
  } else {
    const t = target(s, w);
    field = w.fieldCache.get(t.x, t.y);
  }

  let best: Dir | null = null;
  let bestScore = Infinity;
  let ties = 0;
  for (const d of DIRS) {
    if (d === back) continue;
    const ny = s.ty + DY[d];
    const nx = wrapX(maze, s.tx + DX[d], ny);
    if (nx === null || maze.tiles[ny * maze.cols + nx] !== TILE.Floor) continue;
    const dist = field[ny * maze.cols + nx];
    const score = dist < 0 ? 9999 : flee ? -dist : dist;
    if (score < bestScore) {
      bestScore = score;
      best = d;
      ties = 1;
    } else if (score === bestScore) {
      ties++;
      if (w.random() * ties < 1) best = d; // uniform choice among equally good exits
    }
  }
  return best;
}
