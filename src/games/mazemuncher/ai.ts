/**
 * Sentinel AI for Neon Maze Muncher — decisions happen only on tile centres.
 *
 * Personalities (all route with a BFS distance field, never through walls):
 * - hunter       chases the muncher's tile directly; speeds up when few pellets remain.
 * - interceptor  aims 4 tiles ahead of the muncher's heading to cut it off.
 * - flanker      aims 2 tiles ahead and 3 tiles to one side, swapping sides every few seconds,
 *                so it closes in on the corridor parallel to the muncher's.
 * - drifter      chases while far away, but retreats to its home corner once it gets close,
 *                and takes a random turn now and then — hard to read, rarely committed.
 *
 * Global modes: SCATTER (each heads to its own corner) and CHASE alternate on a schedule;
 * vulnerable sentinels pick random turns; eaten ones race back to the pen through the gate.
 * Sentinels never reverse on their own — only on mode switches and power cores.
 */

import { CONFIG } from './config';
import { distanceField, isOpen, nearestFloor, wrapX } from './maze';
import { DIRS, DX, DY, opposite, type Dir, type Maze, type Sentinel, type SentinelKind, type Walker } from './types';

export const SENTINEL_ORDER: readonly SentinelKind[] = ['hunter', 'interceptor', 'flanker', 'drifter'];

export function homeCorner(maze: Maze, kind: SentinelKind): { x: number; y: number } {
  const right = maze.cols - 2;
  const bottom = maze.rows - 2;
  switch (kind) {
    case 'hunter':
      return { x: right, y: 1 };
    case 'interceptor':
      return { x: 1, y: 1 };
    case 'flanker':
      return { x: right, y: bottom };
    default:
      return { x: 1, y: bottom };
  }
}

export function sentinelUsesPen(s: Sentinel): boolean {
  return s.state !== 'ACTIVE';
}

/** Per-frame cache so several sentinels aiming at the same tile share one BFS. */
export class FieldCache {
  private fields = new Map<string, Int16Array>();
  constructor(private maze: Maze) {}
  reset(maze: Maze) {
    this.maze = maze;
    this.fields.clear();
  }
  clear() {
    this.fields.clear();
  }
  get(x: number, y: number, allowPen: boolean): Int16Array {
    const key = `${x},${y},${allowPen ? 1 : 0}`;
    let f = this.fields.get(key);
    if (!f) {
      f = distanceField(this.maze, x, y, allowPen);
      this.fields.set(key, f);
    }
    return f;
  }
}

export interface AiContext {
  maze: Maze;
  fields: FieldCache;
  player: Walker;
  scatter: boolean;
  random: () => number;
}

function chaseTarget(s: Sentinel, ctx: AiContext): { x: number; y: number } {
  const { player, maze } = ctx;
  const px = player.tx;
  const py = player.ty;
  const hx = DX[player.dir];
  const hy = DY[player.dir];
  switch (s.kind) {
    case 'hunter':
      return { x: px, y: py };
    case 'interceptor':
      return nearestFloor(maze, px + hx * 4, py + hy * 4);
    case 'flanker': {
      // Perpendicular to the heading: (-hy, hx)
      return nearestFloor(maze, px + hx * 2 - hy * 3 * s.side, py + hy * 2 + hx * 3 * s.side);
    }
    default: {
      const toPlayer = ctx.fields.get(px, py, false)[s.ty * maze.cols + s.tx];
      if (toPlayer >= 0 && toPlayer < CONFIG.drifterShyDistance) return homeCorner(maze, s.kind);
      return { x: px, y: py };
    }
  }
}

/** Open directions from the sentinel's tile, never the reverse unless it is the only way out. */
function options(s: Sentinel, maze: Maze): Dir[] {
  const allowPen = sentinelUsesPen(s);
  const open = DIRS.filter((d) => {
    const ny = s.ty + DY[d];
    const nx = wrapX(maze, s.tx + DX[d], ny);
    return nx !== null && isOpen(maze, nx, ny, allowPen);
  });
  const forward = open.filter((d) => d !== opposite(s.dir));
  return forward.length > 0 ? forward : open;
}

/**
 * Picks the direction a sentinel takes from its current tile centre.
 * Returns null when it has nowhere to go (should not happen in a validated maze).
 */
export function chooseDirection(s: Sentinel, ctx: AiContext): Dir | null {
  const { maze } = ctx;
  const opts = options(s, maze);
  if (opts.length === 0) return null;
  if (opts.length === 1) return opts[0];

  if (s.state === 'ACTIVE' && s.frightened) {
    return opts[Math.floor(ctx.random() * opts.length)];
  }
  if (s.state === 'ACTIVE' && s.kind === 'drifter' && !ctx.scatter && ctx.random() < 0.18) {
    return opts[Math.floor(ctx.random() * opts.length)];
  }

  let target: { x: number; y: number };
  if (s.state === 'EATEN') target = maze.penCenter;
  else if (s.state === 'EXIT' || s.state === 'PEN') target = maze.penExit;
  else if (ctx.scatter) target = homeCorner(maze, s.kind);
  else target = chaseTarget(s, ctx);

  const field = ctx.fields.get(target.x, target.y, sentinelUsesPen(s));
  let best: Dir = opts[0];
  let bestD = Infinity;
  for (const d of opts) {
    const ny = s.ty + DY[d];
    const nx = wrapX(maze, s.tx + DX[d], ny);
    if (nx === null) continue;
    const dist = field[ny * maze.cols + nx];
    const score = dist < 0 ? 9999 : dist;
    if (score < bestD) {
      bestD = score;
      best = d;
    }
  }
  return best;
}
