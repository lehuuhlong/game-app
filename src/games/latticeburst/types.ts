/** Lattice Burst — shared types. */

export type GameStatus = 'IDLE' | 'PLAYING' | 'GAME_OVER';

/** [row, col] offset inside a piece's bounding box. */
export type CellOffset = readonly [number, number];

export interface Piece {
  /** Unique per generated piece (React key + drag identity). */
  uid: number;
  /** Base shape id from config (used for rotation + validation). */
  shapeId: string;
  cells: CellOffset[];
  /** Bounding box size. */
  rows: number;
  cols: number;
  /** Palette index 1..PALETTE.length. */
  color: number;
}

/** Row-major 8×8 board; 0 = empty, otherwise a palette index. */
export type Board = number[];

/** Three tray slots; null once the piece has been placed. */
export type Tray = (Piece | null)[];

export interface RunState {
  /** Run seed every tray is dealt from (the run token's seed; '' for the blank placeholder). */
  seed: string;
  /** Placement log: three digits (slot, row, col) per piece placed; replayed by the server. */
  log: string;
  /** The run token the run started with (lets the server verify a resumed run's seed). */
  origin: string | null;
  board: Board;
  tray: Tray;
  score: number;
  /** Pieces placed this run. */
  moves: number;
  /** Lines cleared this run. */
  lines: number;
  /** Heat level 0..maxHeat: +1 per cleared line, −1 per placement that clears nothing. */
  heat: number;
  /** Highest heat level reached this run. */
  bestHeat: number;
  /** Active play time in seconds, accumulated across save/resume. */
  playSeconds: number;
  /** Next piece uid. */
  nextUid: number;
}

export interface ClearResult {
  rows: number[];
  cols: number[];
  /** Board indices that were cleared (for the burst animation). */
  cells: number[];
  /** Palette index of each cleared cell, aligned with `cells`. */
  colors: number[];
  points: number;
  multiplier: number;
  wiped: boolean;
}
