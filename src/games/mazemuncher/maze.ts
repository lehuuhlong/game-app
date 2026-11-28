/**
 * Procedural maze generation + grid helpers for Neon Maze Muncher.
 *
 * Layout: a 21 × 23 tile grid. "Cells" sit on odd (x, y) tiles, the even tiles between two cells
 * are "slots" (opened = corridor, closed = wall) and even/even tiles are pillars (always wall).
 * Corridors are therefore one tile wide with one-tile walls.
 *
 * Generation (pure function of the seed, so every stage of a run is reproducible):
 *   1. Randomised depth-first spanning tree over the LEFT half of the cells (straight-ahead bias
 *      for longer corridors), skipping the central pen block.
 *   2. Force the ring corridor around the pen and mirror the left half onto the right half
 *      (x ↔ cols - 1 - x). Centre-column slots connect the halves and are self-mirrored.
 *   3. Remove every dead end (open one more slot per dead-end cell, preferring slots that keep
 *      pillars attached), then braid a few extra loops.
 *   4. Stamp the pen (walls, 3×3 interior, two gate tiles) and the wrap tunnel.
 *   5. Validate: every floor tile reachable from the muncher spawn, no dead ends. Otherwise retry
 *      with a derived seed (in practice the first attempt always passes).
 */

import { COLS, ROWS } from './config';
import { DIRS, DX, DY, TILE, type Dir, type Maze } from './types';

// ── Seeded RNG ──────────────────────────────────────────────────────────────────

/** mulberry32: tiny, fast, good enough for level generation. Returns floats in [0, 1). */
export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deterministic per-stage seed derived from the run seed. */
export function stageSeed(runSeed: number, stage: number): number {
  return (Math.imul(runSeed ^ 0x9e3779b9, 2654435761) + stage * 7919) >>> 0;
}

// ── Fixed geometry ──────────────────────────────────────────────────────────────

const MID = (COLS - 1) / 2; // 10 — centre column
const PEN_BLOCK = { x0: MID - 2, x1: MID + 2, y0: 8, y1: 14 }; // walls + interior + gate
const PEN_INTERIOR = { x0: MID - 1, x1: MID + 1, y0: 10, y1: 12 };
const RING = { x0: MID - 3, x1: MID + 3, y0: 7, y1: 15 }; // corridor around the pen (odd-aligned)
const TUNNEL_ROWS = [5, 11, 17];

function idx(x: number, y: number): number {
  return y * COLS + x;
}

function inPenBlock(x: number, y: number): boolean {
  return x >= PEN_BLOCK.x0 && x <= PEN_BLOCK.x1 && y >= PEN_BLOCK.y0 && y <= PEN_BLOCK.y1;
}

function isCell(x: number, y: number): boolean {
  return x % 2 === 1 && y % 2 === 1 && x > 0 && x < COLS - 1 && y > 0 && y < ROWS - 1 && !inPenBlock(x, y);
}

function mirrorX(x: number): number {
  return COLS - 1 - x;
}

// ── Grid queries ────────────────────────────────────────────────────────────────

/** Wraps x on the tunnel row; anything else outside the grid reads as wall. */
export function wrapX(maze: Maze, x: number, y: number): number | null {
  if (y < 0 || y >= maze.rows) return null;
  if (x >= 0 && x < maze.cols) return x;
  if (y !== maze.tunnelRow) return null;
  return ((x % maze.cols) + maze.cols) % maze.cols;
}

export function tileAt(maze: Maze, x: number, y: number): number {
  const wx = wrapX(maze, x, y);
  if (wx === null) return TILE.Wall;
  return maze.tiles[y * maze.cols + wx];
}

/** Floor is open to everyone; pen + gate only to sentinels that are leaving or returning. */
export function isOpen(maze: Maze, x: number, y: number, allowPen: boolean): boolean {
  const t = tileAt(maze, x, y);
  if (t === TILE.Floor) return true;
  return allowPen && (t === TILE.Pen || t === TILE.Gate);
}

export function isTunnel(maze: Maze, x: number, y: number): boolean {
  return y === maze.tunnelRow && (x <= 2 || x >= maze.cols - 3);
}

/**
 * BFS distance field (in tiles) from (tx, ty) over open tiles, honouring the wrap tunnel.
 * Unreachable tiles stay -1. ~480 tiles, so this is cheap enough to run per decision.
 */
export function distanceField(maze: Maze, tx: number, ty: number, allowPen: boolean): Int16Array {
  const { cols, rows } = maze;
  const dist = new Int16Array(cols * rows).fill(-1);
  if (!isOpen(maze, tx, ty, allowPen)) return dist;
  const queue = new Int16Array(cols * rows);
  let head = 0;
  let tail = 0;
  dist[idx(tx, ty)] = 0;
  queue[tail++] = idx(tx, ty);
  while (head < tail) {
    const cur = queue[head++];
    const cx = cur % cols;
    const cy = (cur - cx) / cols;
    for (const d of DIRS) {
      const ny = cy + DY[d];
      const nx = wrapX(maze, cx + DX[d], ny);
      if (nx === null || !isOpen(maze, nx, ny, allowPen)) continue;
      const ni = idx(nx, ny);
      if (dist[ni] !== -1) continue;
      dist[ni] = dist[cur] + 1;
      queue[tail++] = ni;
    }
  }
  return dist;
}

/** Closest open (floor) tile to an arbitrary, possibly out-of-bounds target. */
export function nearestFloor(maze: Maze, x: number, y: number): { x: number; y: number } {
  const cx = Math.max(0, Math.min(maze.cols - 1, Math.round(x)));
  const cy = Math.max(0, Math.min(maze.rows - 1, Math.round(y)));
  if (maze.tiles[idx(cx, cy)] === TILE.Floor) return { x: cx, y: cy };
  let best = { x: cx, y: cy };
  let bestD = Infinity;
  for (let ty = 0; ty < maze.rows; ty++) {
    for (let tx = 0; tx < maze.cols; tx++) {
      if (maze.tiles[idx(tx, ty)] !== TILE.Floor) continue;
      const d = (tx - x) * (tx - x) + (ty - y) * (ty - y);
      if (d < bestD) {
        bestD = d;
        best = { x: tx, y: ty };
      }
    }
  }
  return best;
}

// ── Generation ──────────────────────────────────────────────────────────────────

function openNeighbourCount(tiles: Uint8Array, x: number, y: number): number {
  let n = 0;
  for (const d of DIRS) {
    const nx = x + DX[d];
    const ny = y + DY[d];
    if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) continue;
    if (tiles[idx(nx, ny)] !== TILE.Wall) n++;
  }
  return n;
}

/** Opening slot (sx, sy) must not leave one of its two end pillars with no wall attached. */
function keepsPillarsAttached(tiles: Uint8Array, sx: number, sy: number): boolean {
  const ends: [number, number][] =
    sx % 2 === 0
      ? [
          [sx, sy - 1],
          [sx, sy + 1],
        ]
      : [
          [sx - 1, sy],
          [sx + 1, sy],
        ];
  for (const [px, py] of ends) {
    if (px <= 0 || px >= COLS - 1 || py <= 0 || py >= ROWS - 1) continue; // border pillars are always attached
    let walls = 0;
    for (const d of DIRS) {
      const nx = px + DX[d];
      const ny = py + DY[d];
      if (nx === sx && ny === sy) continue;
      if (tiles[idx(nx, ny)] === TILE.Wall) walls++;
    }
    if (walls === 0) return false;
  }
  return true;
}

function setSym(tiles: Uint8Array, x: number, y: number, value: number): void {
  tiles[idx(x, y)] = value;
  tiles[idx(mirrorX(x), y)] = value;
}

function carveAttempt(rng: () => number): Uint8Array {
  const tiles = new Uint8Array(COLS * ROWS).fill(TILE.Wall);

  // 1. Spanning tree over the left half (x ≤ MID - 1), straight-ahead bias
  const leftCells: [number, number][] = [];
  for (let y = 1; y < ROWS - 1; y += 2) {
    for (let x = 1; x < MID; x += 2) {
      if (isCell(x, y)) leftCells.push([x, y]);
    }
  }
  for (const [x, y] of leftCells) tiles[idx(x, y)] = TILE.Floor;

  const visited = new Set<number>();
  const start = leftCells[Math.floor(rng() * leftCells.length)];
  const stack: { x: number; y: number; dir: Dir | -1 }[] = [{ x: start[0], y: start[1], dir: -1 }];
  visited.add(idx(start[0], start[1]));
  while (stack.length > 0) {
    const top = stack[stack.length - 1];
    const options = DIRS.filter((d) => {
      const nx = top.x + DX[d] * 2;
      const ny = top.y + DY[d] * 2;
      return nx < MID && isCell(nx, ny) && !visited.has(idx(nx, ny));
    });
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    let d: Dir;
    if (top.dir !== -1 && options.includes(top.dir) && rng() < 0.55) d = top.dir;
    else d = options[Math.floor(rng() * options.length)];
    const nx = top.x + DX[d] * 2;
    const ny = top.y + DY[d] * 2;
    tiles[idx(top.x + DX[d], top.y + DY[d])] = TILE.Floor;
    visited.add(idx(nx, ny));
    stack.push({ x: nx, y: ny, dir: d });
  }

  // 2. Ring around the pen (forced corridor), then mirror the left half
  for (let x = RING.x0; x <= MID; x++) {
    tiles[idx(x, RING.y0)] = TILE.Floor;
    tiles[idx(x, RING.y1)] = TILE.Floor;
  }
  for (let y = RING.y0; y <= RING.y1; y++) tiles[idx(RING.x0, y)] = TILE.Floor;
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < MID; x++) tiles[idx(mirrorX(x), y)] = tiles[idx(x, y)];
  }
  // A couple of extra centre-column links outside the ring keep the halves well connected
  for (let y = 1; y < ROWS - 1; y += 2) {
    if (y >= RING.y0 && y <= RING.y1) continue;
    if (rng() < 0.3) tiles[idx(MID, y)] = TILE.Floor;
  }

  // 3. Dead-end removal (left half + centre column; every opening is mirrored)
  const cellsForBraid: [number, number][] = [];
  for (let y = 1; y < ROWS - 1; y += 2) {
    for (let x = 1; x <= MID - 1; x += 2) {
      if (isCell(x, y) || (x === RING.x0 && y >= RING.y0 && y <= RING.y1)) cellsForBraid.push([x, y]);
    }
  }
  const slotCandidates = (x: number, y: number) =>
    DIRS.flatMap((d) => {
      const sx = x + DX[d];
      const sy = y + DY[d];
      const cx = x + DX[d] * 2;
      const cy = y + DY[d] * 2;
      if (sx <= 0 || sx >= COLS - 1 || sy <= 0 || sy >= ROWS - 1) return [];
      if (tiles[idx(sx, sy)] !== TILE.Wall) return [];
      if (inPenBlock(sx, sy) || inPenBlock(cx, cy)) return [];
      if (cx > MID + 1) return []; // only reach the centre column, never past it
      return [{ sx, sy, cx, cy }];
    });

  for (const [x, y] of cellsForBraid) {
    if (tiles[idx(x, y)] === TILE.Wall || openNeighbourCount(tiles, x, y) > 1) continue;
    const options = slotCandidates(x, y);
    if (options.length === 0) continue;
    const tidy = options.filter((o) => keepsPillarsAttached(tiles, o.sx, o.sy));
    const pool = tidy.length > 0 ? tidy : options;
    const deadPartner = pool.filter((o) => openNeighbourCount(tiles, o.cx, o.cy) <= 1);
    const pickFrom = deadPartner.length > 0 ? deadPartner : pool;
    const pick = pickFrom[Math.floor(rng() * pickFrom.length)];
    setSym(tiles, pick.sx, pick.sy, TILE.Floor);
  }

  // Braid a few extra loops for more escape routes
  for (const [x, y] of cellsForBraid) {
    if (rng() > 0.12) continue;
    const tidy = slotCandidates(x, y).filter((o) => keepsPillarsAttached(tiles, o.sx, o.sy));
    if (tidy.length === 0) continue;
    const pick = tidy[Math.floor(rng() * tidy.length)];
    setSym(tiles, pick.sx, pick.sy, TILE.Floor);
  }

  // 4. Pen: walls, interior, gate (column MID, rows 8–9)
  for (let y = PEN_BLOCK.y0; y <= PEN_BLOCK.y1; y++) {
    for (let x = PEN_BLOCK.x0; x <= PEN_BLOCK.x1; x++) tiles[idx(x, y)] = TILE.Wall;
  }
  for (let y = PEN_INTERIOR.y0; y <= PEN_INTERIOR.y1; y++) {
    for (let x = PEN_INTERIOR.x0; x <= PEN_INTERIOR.x1; x++) tiles[idx(x, y)] = TILE.Pen;
  }
  tiles[idx(MID, PEN_BLOCK.y0)] = TILE.Gate;
  tiles[idx(MID, PEN_BLOCK.y0 + 1)] = TILE.Gate;

  return tiles;
}

function validate(maze: Maze): boolean {
  const { tiles, cols, rows } = maze;
  const dist = distanceField(maze, maze.playerSpawn.x, maze.playerSpawn.y, false);
  for (let i = 0; i < tiles.length; i++) {
    if (tiles[i] === TILE.Floor && dist[i] === -1) return false;
  }
  for (let y = 1; y < rows - 1; y++) {
    for (let x = 1; x < cols - 1; x++) {
      if (tiles[idx(x, y)] !== TILE.Floor) continue;
      let open = 0;
      for (const d of DIRS) if (isOpen(maze, x + DX[d], y + DY[d], false)) open++;
      if (open <= 1) return false;
    }
  }
  // Pen must be reachable from the exit for sentinels
  const penDist = distanceField(maze, maze.penExit.x, maze.penExit.y, true);
  return penDist[idx(maze.penCenter.x, maze.penCenter.y)] > 0;
}

/** Builds the maze for one stage. Pure: same seed → same maze. */
export function generateMaze(seed: number): Maze {
  let fallback: Maze | null = null;
  for (let attempt = 0; attempt < 24; attempt++) {
    const rng = createRng(seed + attempt * 101);
    const tiles = carveAttempt(rng);
    const tunnelRow = TUNNEL_ROWS[Math.floor(rng() * TUNNEL_ROWS.length)];
    tiles[idx(0, tunnelRow)] = TILE.Floor;
    tiles[idx(COLS - 1, tunnelRow)] = TILE.Floor;

    // Power cores: one per quadrant, on outer cells (mirrored left/right)
    const topY = rng() < 0.5 ? 1 : 3;
    const bottomY = rng() < 0.5 ? ROWS - 2 : ROWS - 4;
    const maze: Maze = {
      cols: COLS,
      rows: ROWS,
      tiles,
      tunnelRow,
      playerSpawn: { x: MID, y: RING.y1 },
      penExit: { x: MID, y: RING.y0 },
      penCenter: { x: MID, y: (PEN_INTERIOR.y0 + PEN_INTERIOR.y1) / 2 },
      powerCores: [
        { x: 1, y: topY },
        { x: COLS - 2, y: topY },
        { x: 1, y: bottomY },
        { x: COLS - 2, y: bottomY },
      ],
    };
    if (validate(maze)) return maze;
    fallback ??= maze;
  }
  return fallback as Maze;
}

/**
 * Pellet layer for a fresh stage: 1 = pellet, 2 = power core, 0 = empty.
 * No pellets on the spawn tile, the tile above the gate or the tunnel mouths.
 */
export function buildPellets(maze: Maze): { pellets: Uint8Array; count: number } {
  const pellets = new Uint8Array(maze.cols * maze.rows);
  let count = 0;
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      if (maze.tiles[idx(x, y)] !== TILE.Floor) continue;
      if (x === 0 || x === maze.cols - 1) continue;
      if (x === maze.playerSpawn.x && y === maze.playerSpawn.y) continue;
      if (x === maze.penExit.x && y === maze.penExit.y) continue;
      pellets[idx(x, y)] = 1;
      count++;
    }
  }
  for (const c of maze.powerCores) {
    if (pellets[idx(c.x, c.y)] === 1) pellets[idx(c.x, c.y)] = 2;
  }
  return { pellets, count };
}
