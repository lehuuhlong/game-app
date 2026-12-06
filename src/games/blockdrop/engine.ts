/**
 * Block Drop rules, pure and seeded: shared by the game (useBlockEngine) and the server replay
 * (src/lib/replay).
 *
 * Pieces come from 7-bags shuffled by the run's seeded Rng. The score only changes when a
 * piece locks (line clears × level) and through soft/hard drops, so a run is checked from its
 * lock log: where each piece came to rest, its rotation, and how many cells it was dropped.
 */

import { createRng, type Rng } from '@/lib/seededRandom';
import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  BLOCKS,
  BLOCK_KEYS,
  DROP_POINTS,
  LINE_POINTS,
  createEmptyBoard,
  type Board,
  type BlockType,
} from './constants';

export interface ActivePiece {
  type: BlockType;
  matrix: number[][];
  x: number;
  y: number;
  /** Quarter turns clockwise from the spawn orientation (0–3). */
  rot: number;
  /** Spawn sequence number in the run (guards against locking one piece twice). */
  id: number;
}

/**
 * One logged lock: [x, y, rotation, soft-dropped cells, hard-dropped cells]; a coin continue
 * is ['v']. Drop cells are paid once per row of new depth, so a piece earns at most
 * BOARD_HEIGHT of them.
 */
export type LockRecord = [number, number, number, number, number] | ['v'];

/** Rows cleared from the top of the stack by a coin continue. */
export const REVIVE_CLEAR_ROWS = 8;

/** The run's piece sequence: 7-bags shuffled by the seeded Rng, drawn from the end. */
export class PieceQueue {
  private rng: Rng;
  private bag: BlockType[] = [];

  constructor(seed: string) {
    this.rng = createRng(seed, 'blockdrop:bag');
  }

  next(): BlockType {
    if (this.bag.length === 0) {
      const bag = [...BLOCK_KEYS];
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(this.rng() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
      this.bag = bag;
    }
    return this.bag.pop()!;
  }
}

/** A piece centred at the top of the board. */
export function createPiece(type: BlockType, id = 0): ActivePiece {
  const size = BLOCKS[type].matrix.length;
  return {
    type,
    matrix: BLOCKS[type].matrix.map((row) => [...row]),
    x: Math.floor((BOARD_WIDTH - size) / 2),
    y: 0,
    rot: 0,
    id,
  };
}

/** Rotate an N × N matrix 90° clockwise: (row, col) → (col, N − 1 − row). */
export function rotateMatrix(matrix: number[][]): number[][] {
  const N = matrix.length;
  const rotated = Array.from({ length: N }, () => Array(N).fill(0));
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) rotated[c][N - 1 - r] = matrix[r][c];
  }
  return rotated;
}

/** Whether a piece matrix fits at (posX, posY): inside the walls and floor, on empty cells. */
export function isValidMove(board: Board, pieceMatrix: number[][], posX: number, posY: number): boolean {
  const size = pieceMatrix.length;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (pieceMatrix[r][c] === 0) continue;
      const boardRow = posY + r;
      const boardCol = posX + c;
      if (boardCol < 0 || boardCol >= BOARD_WIDTH) return false;
      if (boardRow >= BOARD_HEIGHT) return false;
      if (boardRow >= 0 && board[boardRow][boardCol] !== 0) return false;
    }
  }
  return true;
}

/** Lowest row the piece can drop to (the ghost piece). */
export function getGhostY(board: Board, piece: { matrix: number[][]; x: number; y: number }): number {
  let targetY = piece.y;
  while (isValidMove(board, piece.matrix, piece.x, targetY + 1)) targetY++;
  return targetY;
}

export interface LockResult {
  board: Board;
  /** A cell landed above the top: the run is over. */
  toppedOut: boolean;
  cleared: number;
  /** Line-clear points at the level the piece locked on. */
  points: number;
}

/** Stamp a piece onto the board and clear full lines. */
export function lockPiece(board: Board, piece: ActivePiece, level: number): LockResult {
  const newBoard: Board = board.map((row) => [...row]);
  const size = piece.matrix.length;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (piece.matrix[r][c] === 0) continue;
      const boardRow = piece.y + r;
      const boardCol = piece.x + c;
      if (boardRow < 0) return { board, toppedOut: true, cleared: 0, points: 0 };
      if (boardRow < BOARD_HEIGHT && boardCol >= 0 && boardCol < BOARD_WIDTH) newBoard[boardRow][boardCol] = piece.type;
    }
  }
  const kept = newBoard.filter((row) => !row.every((cell) => cell !== 0));
  const cleared = BOARD_HEIGHT - kept.length;
  while (kept.length < BOARD_HEIGHT) kept.unshift(Array(BOARD_WIDTH).fill(0));
  const points = cleared > 0 ? (LINE_POINTS[cleared] || cleared * 200) * level : 0;
  return { board: kept, toppedOut: false, cleared, points };
}

export const levelFor = (lines: number) => Math.floor(lines / 10) + 1;

/** Clear the top rows of the stack (coin continue). */
export function clearTopRows(board: Board): Board {
  return board.map((row, r) => (r < REVIVE_CLEAR_ROWS ? row.map(() => 0) : [...row])) as Board;
}

/** Replay a run from its seed and lock log. */
/** `onStep` (replay viewer) sees the board after every lock and continue. */
export function replayBlockDrop(
  seed: string,
  locks: unknown[],
  maxRevives: number,
  onStep?: (board: Board, score: number, lines: number, next: BlockType | null) => void
): { ok: boolean; reason?: string; score: number; lines: number; level: number; over: boolean } {
  const queue = new PieceQueue(seed);
  let board = createEmptyBoard();
  let current: BlockType | null = queue.next();
  let next = queue.next();
  let score = 0;
  let lines = 0;
  let revives = 0;
  const result = (ok: boolean, reason?: string) => ({ ok, reason, score, lines, level: levelFor(lines), over: current === null });

  for (const raw of locks) {
    if (Array.isArray(raw) && raw.length === 1 && raw[0] === 'v') {
      if (current !== null) return result(false, 'Continue without a game over');
      if (++revives > maxRevives) return result(false, 'Too many continues');
      board = clearTopRows(board);
      current = next;
      next = queue.next();
      onStep?.(board, score, lines, current);
      continue;
    }
    if (!Array.isArray(raw) || raw.length !== 5 || !raw.every((n) => Number.isInteger(n))) {
      return result(false, 'Malformed lock record');
    }
    if (current === null) return result(false, 'Pieces locked after game over');
    const [x, y, rot, soft, hard] = raw as number[];
    if (rot < 0 || rot > 3 || soft < 0 || hard < 0 || soft + hard > BOARD_HEIGHT) {
      return result(false, 'Invalid lock record');
    }
    let matrix = createPiece(current).matrix;
    for (let i = 0; i < rot; i++) matrix = rotateMatrix(matrix);
    if (!isValidMove(board, matrix, x, y)) return result(false, 'Piece locked where it does not fit');
    if (isValidMove(board, matrix, x, y + 1)) return result(false, 'Piece locked in mid-air');

    score += soft * DROP_POINTS.SOFT_DROP_PER_CELL + hard * DROP_POINTS.HARD_DROP_PER_CELL;
    const lock = lockPiece(board, { type: current, matrix, x, y, rot, id: 0 }, levelFor(lines));
    if (lock.toppedOut) {
      current = null;
      onStep?.(board, score, lines, null);
      continue;
    }
    board = lock.board;
    score += lock.points;
    lines += lock.cleared;
    const spawn = createPiece(next);
    if (!isValidMove(board, spawn.matrix, spawn.x, spawn.y)) {
      current = null;
      onStep?.(board, score, lines, null);
      continue;
    }
    current = next;
    next = queue.next();
    onStep?.(board, score, lines, current);
  }
  return result(true);
}
