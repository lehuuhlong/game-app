/**
 * 2048 rules, pure and seeded: shared by the game (use2048Logic) and the server replay
 * (src/lib/replay). Tile spawns draw from the run's seeded Rng, so a run is fully determined
 * by its seed and the sequence of moves that changed the board.
 */

import type { Rng } from "@/lib/seededRandom";
import type { Tile, Grid, Direction } from "./types";

export const GRID_SIZE = 4;
export const WIN_VALUE = 2048;

/** Move log alphabet: one character per move that changed the board. */
export const MOVE_CODES: Record<Direction, string> = { left: "L", right: "R", up: "U", down: "D" };
const CODE_TO_DIRECTION: Record<string, Direction> = { L: "left", R: "right", U: "up", D: "down" };

let tileIdCounter = 0;
function nextTileId(): string {
  return `tile-${++tileIdCounter}`;
}

export function createEmptyGrid(): Grid {
  return Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(null));
}

function cloneGrid(grid: Grid): Grid {
  return grid.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

function getEmptyCells(grid: Grid): { row: number; col: number }[] {
  const cells: { row: number; col: number }[] = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (!grid[r][c]) cells.push({ row: r, col: c });
    }
  }
  return cells;
}

/** Spawn a 2 (90 %) or 4 (10 %) in a random empty cell. Always draws two numbers. */
export function spawnTile(grid: Grid, rng: Rng): Tile | null {
  const empty = getEmptyCells(grid);
  const pick = rng();
  const roll = rng();
  if (empty.length === 0) return null;
  const { row, col } = empty[Math.floor(pick * empty.length)];
  const tile: Tile = { id: nextTileId(), value: roll < 0.9 ? 2 : 4, row, col, mergedFrom: false, isNew: true };
  grid[row][col] = tile;
  return tile;
}

export function collectTiles(grid: Grid): Tile[] {
  const tiles: Tile[] = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (grid[r][c]) tiles.push(grid[r][c]!);
    }
  }
  return tiles;
}

/** The starting board: two spawned tiles. */
export function initialGrid(rng: Rng): Grid {
  const grid = createEmptyGrid();
  spawnTile(grid, rng);
  spawnTile(grid, rng);
  return grid;
}

/** Slide one row to the left (the canonical direction): [newRow, scoreGained, didChange]. */
function slideRowLeft(row: (Tile | null)[]): [(Tile | null)[], number, boolean] {
  const compacted = row.filter(Boolean) as Tile[];
  const result: (Tile | null)[] = [];
  let scoreGained = 0;
  let didChange = false;
  let i = 0;

  while (i < compacted.length) {
    if (i + 1 < compacted.length && compacted[i].value === compacted[i + 1].value) {
      const merged: Tile = {
        id: nextTileId(),
        value: compacted[i].value * 2,
        row: 0,
        col: 0,
        mergedFrom: true,
        isNew: false,
      };
      scoreGained += merged.value;
      result.push(merged);
      didChange = true;
      i += 2;
    } else {
      result.push({ ...compacted[i], mergedFrom: false, isNew: false });
      i += 1;
    }
  }

  while (result.length < GRID_SIZE) result.push(null);

  if (!didChange) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if ((row[c]?.value ?? null) !== (result[c]?.value ?? null)) {
        didChange = true;
        break;
      }
    }
  }

  return [result, scoreGained, didChange];
}

function rotateClockwise(grid: Grid): Grid {
  const n = GRID_SIZE;
  const result = createEmptyGrid();
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      result[c][n - 1 - r] = grid[r][c] ? { ...grid[r][c]! } : null;
    }
  }
  return result;
}

export function slideGrid(grid: Grid, direction: Direction): { newGrid: Grid; scoreGained: number; moved: boolean } {
  let rotated = cloneGrid(grid);
  const rotations = { left: 0, up: 3, right: 2, down: 1 }[direction];
  for (let r = 0; r < rotations; r++) rotated = rotateClockwise(rotated);

  let totalScore = 0;
  let moved = false;
  for (let r = 0; r < GRID_SIZE; r++) {
    const [newRow, score, didChange] = slideRowLeft(rotated[r]);
    for (let c = 0; c < GRID_SIZE; c++) {
      if (newRow[c]) {
        newRow[c]!.row = r;
        newRow[c]!.col = c;
      }
    }
    rotated[r] = newRow;
    totalScore += score;
    if (didChange) moved = true;
  }

  for (let r = 0; r < (4 - rotations) % 4; r++) rotated = rotateClockwise(rotated);
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (rotated[r][c]) {
        rotated[r][c]!.row = r;
        rotated[r][c]!.col = c;
      }
    }
  }

  return { newGrid: rotated, scoreGained: totalScore, moved };
}

export function canMove(grid: Grid): boolean {
  if (getEmptyCells(grid).length > 0) return true;
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const val = grid[r][c]?.value;
      if (c + 1 < GRID_SIZE && grid[r][c + 1]?.value === val) return true;
      if (r + 1 < GRID_SIZE && grid[r + 1][c]?.value === val) return true;
    }
  }
  return false;
}

export function getMaxTile(grid: Grid): number {
  let max = 0;
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (grid[r][c] && grid[r][c]!.value > max) max = grid[r][c]!.value;
    }
  }
  return max;
}

export interface Replay2048 {
  ok: boolean;
  reason?: string;
  score: number;
  maxTile: number;
  moveCount: number;
  over: boolean;
}

/** Replay a run from its seed and move log. */
/** `onStep` (replay viewer) sees the board after the deal and after every move. */
export function replay2048(rng: Rng, moves: string, onStep?: (grid: Grid, score: number) => void): Replay2048 {
  let grid = initialGrid(rng);
  let score = 0;
  let moveCount = 0;
  onStep?.(grid, score);
  for (const code of moves) {
    const direction = CODE_TO_DIRECTION[code];
    if (!direction) return { ok: false, reason: "Unknown move in log", score, maxTile: getMaxTile(grid), moveCount, over: false };
    if (!canMove(grid)) return { ok: false, reason: "Moves logged after game over", score, maxTile: getMaxTile(grid), moveCount, over: true };
    const { newGrid, scoreGained, moved } = slideGrid(grid, direction);
    if (!moved) return { ok: false, reason: "Logged move changes nothing", score, maxTile: getMaxTile(grid), moveCount, over: false };
    spawnTile(newGrid, rng);
    grid = newGrid;
    score += scoreGained;
    moveCount++;
    onStep?.(grid, score);
  }
  return { ok: true, score, maxTile: getMaxTile(grid), moveCount, over: !canMove(grid) };
}
