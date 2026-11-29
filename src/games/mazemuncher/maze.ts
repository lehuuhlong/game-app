/**
 * Procedural maze generation + grid helpers for Neon Maze Muncher.
 *
 * Layout: a 21 × 23 tile grid. "Cells" sit on odd (x, y) tiles, the even tiles between two cells
 * are "slots" (opened = corridor, closed = wall) and even/even tiles are pillars (always wall).
 * Corridors are therefore one tile wide with one-tile walls.
 *
 * Generation (pure function of the seed, so every stage of a run is reproducible):
 *   1. Randomised depth-first spanning tree over the LEFT half of the cells (straight-ahead bias
 *      for longer corridors), then mirror it onto the right half (x ↔ cols - 1 - x).
 *   2. Link the halves through a few centre-column slots (the spawn row is always linked).
 *   3. Remove every dead end (open one more slot per dead-end cell, preferring slots that keep
 *      pillars attached), then braid a few extra loops. Open the wrap passage.
 *   4. Place one charging node per quadrant far from the spawn, one overcharge core per quadrant at
 *      mid distance, and a four-point patrol loop per quadrant — all chosen with the seeded RNG.
 *   5. Validate: every floor tile reachable from the spawn, no dead ends, nodes/cores distinct and
 *      reachable, nodes far enough away. Otherwise retry with a derived seed; if every attempt
 *      fails, fall back to an open lattice that is valid by construction.
 */

import { COLS, ROWS } from './config';
import { DIRS, DX, DY, TILE, type Dir, type Maze, type Point } from './types';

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

const MID = (COLS - 1) / 2; // 10 — centre column (slots only)
const MID_ROW = (ROWS - 1) / 2; // 11 — spawn row
const SPAWN: Point = { x: MID, y: MID_ROW };
const TUNNEL_ROWS = [5, 11, 17];
/** Nodes must be at least this many BFS tiles from the spawn. */
const NODE_MIN_DISTANCE = 10;
const CORE_DISTANCE = 7;

function idx(x: number, y: number): number {
  return y * COLS + x;
}

function isCell(x: number, y: number): boolean {
  return x % 2 === 1 && y % 2 === 1 && x > 0 && x < COLS - 1 && y > 0 && y < ROWS - 1;
}

function mirrorX(x: number): number {
  return COLS - 1 - x;
}

/** 0 top-left, 1 top-right, 2 bottom-left, 3 bottom-right (the centre column / row belong to none). */
export function quadrantOf(x: number, y: number): number {
  if (x === MID || y === MID_ROW) return -1;
  return (y > MID_ROW ? 2 : 0) + (x > MID ? 1 : 0);
}

// ── Grid queries ────────────────────────────────────────────────────────────────

/** Wraps x on the passage row; anything else outside the grid reads as wall. */
export function wrapX(maze: Maze, x: number, y: number): number | null {
  if (y < 0 || y >= maze.rows) return null;
  if (x >= 0 && x < maze.cols) return x;
  if (y !== maze.tunnelRow) return null;
  return ((x % maze.cols) + maze.cols) % maze.cols;
}

export function isOpen(maze: Maze, x: number, y: number): boolean {
  const wx = wrapX(maze, x, y);
  if (wx === null) return false;
  return maze.tiles[y * maze.cols + wx] === TILE.Floor;
}

/** Number of open neighbours (wrap-aware); ≥ 3 means a junction. */
export function exits(maze: Maze, x: number, y: number): number {
  let n = 0;
  for (const d of DIRS) if (isOpen(maze, x + DX[d], y + DY[d])) n++;
  return n;
}

/**
 * BFS distance field (in tiles) from (tx, ty) over open tiles, honouring the wrap passage.
 * Unreachable tiles stay -1. Writes into `out` (and uses `queue`) when given, so hot paths reuse buffers.
 */
export function distanceField(
  maze: Maze,
  tx: number,
  ty: number,
  out?: Int16Array,
  queue?: Int16Array,
): Int16Array {
  const { cols, rows } = maze;
  const dist = out ?? new Int16Array(cols * rows);
  dist.fill(-1);
  if (!isOpen(maze, tx, ty)) return dist;
  const q = queue ?? new Int16Array(cols * rows);
  let head = 0;
  let tail = 0;
  dist[ty * cols + tx] = 0;
  q[tail++] = ty * cols + tx;
  while (head < tail) {
    const cur = q[head++];
    const cx = cur % cols;
    const cy = (cur - cx) / cols;
    for (const d of DIRS) {
      const ny = cy + DY[d];
      const nx = wrapX(maze, cx + DX[d], ny);
      if (nx === null || maze.tiles[ny * cols + nx] !== TILE.Floor) continue;
      const ni = ny * cols + nx;
      if (dist[ni] !== -1) continue;
      dist[ni] = dist[cur] + 1;
      q[tail++] = ni;
    }
  }
  return dist;
}

/**
 * Distance fields keyed by target tile. The maze never changes during a stage, so a field stays
 * valid for the whole stage; buffers are pooled and recycled when the cache grows past `limit`.
 */
export class FieldCache {
  private fields = new Map<number, Int16Array>();
  private pool: Int16Array[] = [];
  private queue: Int16Array;
  constructor(
    private maze: Maze,
    private limit = 96,
  ) {
    this.queue = new Int16Array(maze.cols * maze.rows);
  }
  reset(maze: Maze) {
    this.maze = maze;
    this.recycle();
  }
  private recycle() {
    for (const f of this.fields.values()) this.pool.push(f);
    this.fields.clear();
  }
  get(x: number, y: number): Int16Array {
    const key = y * this.maze.cols + x;
    let f = this.fields.get(key);
    if (!f) {
      if (this.fields.size >= this.limit) this.recycle();
      f = distanceField(this.maze, x, y, this.pool.pop(), this.queue);
      this.fields.set(key, f);
    }
    return f;
  }
}

/** Closest open (floor) tile to an arbitrary, possibly out-of-bounds target. */
export function nearestFloor(maze: Maze, x: number, y: number): Point {
  const cx = Math.max(0, Math.min(maze.cols - 1, Math.round(x)));
  const cy = Math.max(0, Math.min(maze.rows - 1, Math.round(y)));
  if (maze.tiles[cy * maze.cols + cx] === TILE.Floor) return { x: cx, y: cy };
  let best = { x: cx, y: cy };
  let bestD = Infinity;
  for (let ty = 0; ty < maze.rows; ty++) {
    for (let tx = 1; tx < maze.cols - 1; tx++) {
      if (maze.tiles[ty * maze.cols + tx] !== TILE.Floor) continue;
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

  // Mirror the left half onto the right half
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < MID; x++) tiles[idx(mirrorX(x), y)] = tiles[idx(x, y)];
  }

  // 2. Centre-column links: the spawn row always, plus a few random rows
  tiles[idx(MID, MID_ROW)] = TILE.Floor;
  for (let y = 1; y < ROWS - 1; y += 2) {
    if (y !== MID_ROW && rng() < 0.3) tiles[idx(MID, y)] = TILE.Floor;
  }

  // 3. Dead-end removal (left half; every opening is mirrored, centre slots are self-mirrored)
  const leftCellList: [number, number][] = [];
  for (let y = 1; y < ROWS - 1; y += 2) {
    for (let x = 1; x <= MID - 1; x += 2) leftCellList.push([x, y]);
  }
  const slotCandidates = (x: number, y: number) =>
    DIRS.flatMap((d) => {
      const sx = x + DX[d];
      const sy = y + DY[d];
      const cx = x + DX[d] * 2;
      const cy = y + DY[d] * 2;
      if (sx <= 0 || sx >= COLS - 1 || sy <= 0 || sy >= ROWS - 1) return [];
      if (tiles[idx(sx, sy)] !== TILE.Wall) return [];
      if (cx > MID + 1) return []; // only reach the centre column, never past it
      return [{ sx, sy, cx, cy }];
    });

  for (const [x, y] of leftCellList) {
    if (openNeighbourCount(tiles, x, y) > 1) continue;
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
  for (const [x, y] of leftCellList) {
    if (rng() > 0.12) continue;
    const tidy = slotCandidates(x, y).filter((o) => keepsPillarsAttached(tiles, o.sx, o.sy));
    if (tidy.length === 0) continue;
    const pick = tidy[Math.floor(rng() * tidy.length)];
    setSym(tiles, pick.sx, pick.sy, TILE.Floor);
  }

  return tiles;
}

/** Fully open lattice (every slot open): connected and dead-end free by construction. */
function latticeTiles(): Uint8Array {
  const tiles = new Uint8Array(COLS * ROWS).fill(TILE.Wall);
  for (let y = 1; y < ROWS - 1; y++) {
    for (let x = 1; x < COLS - 1; x++) {
      if (x % 2 === 0 && y % 2 === 0) continue; // pillar
      tiles[idx(x, y)] = TILE.Floor;
    }
  }
  return tiles;
}

/** Inset rectangle per quadrant used to build the patrol loops (clockwise). */
function patrolCorners(q: number): Point[] {
  const left = q % 2 === 0;
  const top = q < 2;
  const x0 = left ? 2 : MID + 2;
  const x1 = left ? MID - 2 : COLS - 3;
  const y0 = top ? 2 : MID_ROW + 2;
  const y1 = top ? MID_ROW - 2 : ROWS - 3;
  return [
    { x: x0, y: y0 },
    { x: x1, y: y0 },
    { x: x1, y: y1 },
    { x: x0, y: y1 },
  ];
}

function pickRandom<T>(list: T[], rng: () => number): T | undefined {
  return list.length > 0 ? list[Math.floor(rng() * list.length)] : undefined;
}

/** Places nodes, cores and patrol loops on a carved grid. Returns null when a quadrant has no room. */
function furnish(tiles: Uint8Array, tunnelRow: number, rng: () => number): Maze | null {
  const maze: Maze = {
    cols: COLS,
    rows: ROWS,
    tiles,
    tunnelRow,
    playerSpawn: { ...SPAWN },
    nodes: [],
    cores: [],
    patrols: [],
  };
  const dist = distanceField(maze, SPAWN.x, SPAWN.y);
  for (let q = 0; q < 4; q++) {
    const cells: { x: number; y: number; d: number }[] = [];
    for (let y = 1; y < ROWS - 1; y += 2) {
      for (let x = 1; x < COLS - 1; x += 2) {
        if (quadrantOf(x, y) !== q || y === tunnelRow) continue;
        const d = dist[idx(x, y)];
        if (d > 0) cells.push({ x, y, d });
      }
    }
    if (cells.length === 0) return null;
    const far = cells.filter((c) => c.d >= NODE_MIN_DISTANCE);
    const node = pickRandom(far, rng);
    if (!node) return null;
    let near = cells.filter((c) => Math.abs(c.d - CORE_DISTANCE) <= 2 && Math.abs(c.x - node.x) + Math.abs(c.y - node.y) >= 4);
    if (near.length === 0) near = cells.filter((c) => c.x !== node.x || c.y !== node.y);
    const core = pickRandom(near, rng);
    if (!core) return null;
    maze.nodes.push({ x: node.x, y: node.y });
    maze.cores.push({ x: core.x, y: core.y });
    maze.patrols.push(patrolCorners(q).map((p) => nearestFloor(maze, p.x, p.y)));
  }
  return maze;
}

export function validateMaze(maze: Maze): boolean {
  const { tiles, cols, rows } = maze;
  if (tiles[idx(maze.playerSpawn.x, maze.playerSpawn.y)] !== TILE.Floor) return false;
  const dist = distanceField(maze, maze.playerSpawn.x, maze.playerSpawn.y);
  for (let i = 0; i < tiles.length; i++) {
    if (tiles[i] === TILE.Floor && dist[i] === -1) return false;
  }
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (tiles[idx(x, y)] !== TILE.Floor) continue;
      if (exits(maze, x, y) <= 1) return false;
    }
  }
  if (maze.nodes.length !== 4 || maze.cores.length !== 4 || maze.patrols.length !== 4) return false;
  const seen = new Set<number>();
  for (const p of [...maze.nodes, ...maze.cores]) {
    const i = idx(p.x, p.y);
    if (seen.has(i) || dist[i] <= 0) return false;
    seen.add(i);
  }
  if (maze.nodes.some((n) => dist[idx(n.x, n.y)] < NODE_MIN_DISTANCE)) return false;
  return maze.patrols.every((loop) => loop.every((p) => dist[idx(p.x, p.y)] >= 0));
}

/** Builds the maze for one stage. Pure: same seed → same maze. Always returns a valid maze. */
export function generateMaze(seed: number): Maze {
  for (let attempt = 0; attempt < 24; attempt++) {
    const rng = createRng(seed + attempt * 101);
    const tiles = carveAttempt(rng);
    const tunnelRow = TUNNEL_ROWS[Math.floor(rng() * TUNNEL_ROWS.length)];
    tiles[idx(0, tunnelRow)] = TILE.Floor;
    tiles[idx(COLS - 1, tunnelRow)] = TILE.Floor;
    const maze = furnish(tiles, tunnelRow, rng);
    if (maze && validateMaze(maze)) return maze;
  }
  return fallbackMaze(seed);
}

/** Known-valid fallback: the open lattice with the wrap passage on the spawn row. */
export function fallbackMaze(seed: number): Maze {
  const tiles = latticeTiles();
  tiles[idx(0, MID_ROW)] = TILE.Floor;
  tiles[idx(COLS - 1, MID_ROW)] = TILE.Floor;
  const maze = furnish(tiles, MID_ROW, createRng(seed ^ 0x2545f491));
  if (maze) return maze;
  // The lattice always has room, but keep a fully static layout as the last word
  const fixed: Maze = {
    cols: COLS,
    rows: ROWS,
    tiles,
    tunnelRow: MID_ROW,
    playerSpawn: { ...SPAWN },
    nodes: [
      { x: 1, y: 1 },
      { x: COLS - 2, y: 1 },
      { x: 1, y: ROWS - 2 },
      { x: COLS - 2, y: ROWS - 2 },
    ],
    cores: [
      { x: 5, y: 5 },
      { x: COLS - 6, y: 5 },
      { x: 5, y: ROWS - 6 },
      { x: COLS - 6, y: ROWS - 6 },
    ],
    patrols: [],
  };
  fixed.patrols = [0, 1, 2, 3].map((q) => patrolCorners(q).map((p) => nearestFloor(fixed, p.x, p.y)));
  return fixed;
}

/**
 * Pickup layer for a fresh stage: 1 = data bit, 2 = overcharge core, 0 = empty.
 * No bits on the spawn tile, the charging nodes or the wrap mouths.
 */
export function buildPickups(maze: Maze): { pickups: Uint8Array; count: number } {
  const pickups = new Uint8Array(maze.cols * maze.rows);
  let count = 0;
  const nodeSet = new Set(maze.nodes.map((n) => idx(n.x, n.y)));
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 1; x < maze.cols - 1; x++) {
      const i = idx(x, y);
      if (maze.tiles[i] !== TILE.Floor || nodeSet.has(i)) continue;
      if (x === maze.playerSpawn.x && y === maze.playerSpawn.y) continue;
      pickups[i] = 1;
      count++;
    }
  }
  for (const c of maze.cores) {
    if (pickups[idx(c.x, c.y)] === 1) pickups[idx(c.x, c.y)] = 2;
  }
  return { pickups, count };
}
