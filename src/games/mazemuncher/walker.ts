/**
 * Tile-centre movement for the muncher and the sentinels.
 * A walker sits on tile (tx, ty) and is `progress` (0..1) of the way to the next tile along `dir`;
 * all turning decisions happen when it lands exactly on a tile centre.
 */

import { isOpen, wrapX } from './maze';
import { DX, DY, opposite, type Dir, type Maze, type Walker } from './types';

/** Interpolated centre position in tile units (x may be slightly outside the grid in the tunnel). */
export function walkerPos(w: Walker): { x: number; y: number } {
  const p = w.moving ? w.progress : 0;
  return { x: w.tx + DX[w.dir] * p, y: w.ty + DY[w.dir] * p };
}

export function canMove(maze: Maze, x: number, y: number, dir: Dir, allowPen: boolean): boolean {
  const ny = y + DY[dir];
  const nx = wrapX(maze, x + DX[dir], ny);
  return nx !== null && isOpen(maze, nx, ny, allowPen);
}

/** Turn around on the spot, even mid-tile (the walker then heads back to the tile it left). */
export function reverseWalker(w: Walker, maze: Maze): void {
  if (w.moving && w.progress > 0) {
    const ny = w.ty + DY[w.dir];
    const nx = wrapX(maze, w.tx + DX[w.dir], ny);
    if (nx !== null) {
      w.tx = nx;
      w.ty = ny;
      w.progress = 1 - w.progress;
    }
  }
  w.dir = opposite(w.dir);
}

/**
 * Moves `dist` tiles along the walker's heading. `onCenter` runs on every tile centre it reaches
 * and may change `dir` or stop the walker; if the way ahead is then blocked, the walker stops.
 */
export function advanceWalker(
  w: Walker,
  dist: number,
  maze: Maze,
  allowPen: () => boolean,
  onCenter: (w: Walker) => void,
): void {
  let left = dist;
  let guard = 0;
  // Leaving a centre (e.g. right after a reversal) is only legal into an open tile
  if (w.moving && w.progress === 0 && !canMove(maze, w.tx, w.ty, w.dir, allowPen())) {
    w.moving = false;
    return;
  }
  while (left > 0 && w.moving && guard++ < 8) {
    const remaining = 1 - w.progress;
    if (left < remaining) {
      w.progress += left;
      return;
    }
    left -= remaining;
    const ny = w.ty + DY[w.dir];
    const nx = wrapX(maze, w.tx + DX[w.dir], ny);
    if (nx === null) {
      w.progress = 0;
      w.moving = false;
      return;
    }
    w.tx = nx;
    w.ty = ny;
    w.progress = 0;
    onCenter(w);
    if (!w.moving) return;
    if (!canMove(maze, w.tx, w.ty, w.dir, allowPen())) {
      w.moving = false;
      return;
    }
  }
}
