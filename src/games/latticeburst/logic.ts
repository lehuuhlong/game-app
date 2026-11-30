/**
 * Lattice Burst — pure game rules (no React). Everything here is deterministic given its inputs,
 * except piece generation which uses Math.random.
 */

import { CONFIG, GRID, PALETTE, SHAPES, TOTAL_WEIGHT, TRAY_SIZE } from './config';
import type { Board, ClearResult, Piece, RunState, Tray } from './types';

export const idx = (r: number, c: number) => r * GRID + c;

export function emptyBoard(): Board {
  return new Array<number>(GRID * GRID).fill(0);
}

export function canPlace(board: Board, piece: Piece, row: number, col: number): boolean {
  if (row < 0 || col < 0 || row + piece.rows > GRID || col + piece.cols > GRID) return false;
  for (const [dr, dc] of piece.cells) {
    if (board[idx(row + dr, col + dc)] !== 0) return false;
  }
  return true;
}

export function fitsAnywhere(board: Board, piece: Piece): boolean {
  for (let r = 0; r <= GRID - piece.rows; r++) {
    for (let c = 0; c <= GRID - piece.cols; c++) {
      if (canPlace(board, piece, r, c)) return true;
    }
  }
  return false;
}

/** True when some tray piece fits somewhere as dealt (pieces never rotate). */
export function hasAnyMove(board: Board, tray: Tray): boolean {
  return tray.some((piece) => piece !== null && fitsAnywhere(board, piece));
}

function randomPiece(uid: number): Piece {
  let roll = Math.random() * TOTAL_WEIGHT;
  let shape = SHAPES[SHAPES.length - 1];
  for (const s of SHAPES) {
    roll -= s.weight;
    if (roll <= 0) {
      shape = s;
      break;
    }
  }
  return {
    uid,
    shapeId: shape.id,
    cells: shape.cells.map(([r, c]) => [r, c] as const),
    rows: shape.rows,
    cols: shape.cols,
    color: 1 + Math.floor(Math.random() * PALETTE.length),
  };
}

/**
 * Deal a fresh tray. Rerolls a few times when nothing fits so a run doesn't end on pure bad luck,
 * but never guarantees a fit — a cramped board still ends the run.
 */
export function dealTray(board: Board, nextUid: number): { tray: Tray; nextUid: number } {
  let uid = nextUid;
  let tray: Tray = [];
  for (let attempt = 0; attempt <= CONFIG.fairRerolls; attempt++) {
    tray = Array.from({ length: TRAY_SIZE }, () => randomPiece(uid++));
    if (tray.some((p) => p && fitsAnywhere(board, p))) break;
  }
  return { tray, nextUid: uid };
}

export function multiplierFor(heat: number): number {
  return 1 + CONFIG.heatStep * Math.max(0, Math.min(CONFIG.maxHeat, heat));
}

export function linePoints(lines: number): number {
  return (CONFIG.lineBase * lines * (lines + 1)) / 2;
}

/** Deterministic placeholder (empty tray) — safe to render on the server. */
export function blankRun(): RunState {
  return newRunWith([null, null, null], 1);
}

export function newRun(): RunState {
  const { tray, nextUid } = dealTray(emptyBoard(), 1);
  return newRunWith(tray, nextUid);
}

function newRunWith(tray: Tray, nextUid: number): RunState {
  return {
    board: emptyBoard(),
    tray,
    score: 0,
    moves: 0,
    lines: 0,
    heat: 0,
    bestHeat: 0,
    playSeconds: 0,
    nextUid,
  };
}

export interface PlaceOutcome {
  state: RunState;
  placedCells: number[];
  clear: ClearResult | null;
  gained: number;
  gameOver: boolean;
  newTray: boolean;
}

/** Board indices of the lines a placement would complete (for the hover preview). */
export function previewClears(board: Board, piece: Piece, row: number, col: number): number[] {
  if (!canPlace(board, piece, row, col)) return [];
  const filled = new Set<number>();
  for (const [dr, dc] of piece.cells) filled.add(idx(row + dr, col + dc));
  const isFull = (i: number) => board[i] !== 0 || filled.has(i);
  const out: number[] = [];
  for (let r = 0; r < GRID; r++) {
    let full = true;
    for (let c = 0; c < GRID && full; c++) full = isFull(idx(r, c));
    if (full) for (let c = 0; c < GRID; c++) out.push(idx(r, c));
  }
  for (let c = 0; c < GRID; c++) {
    let full = true;
    for (let r = 0; r < GRID && full; r++) full = isFull(idx(r, c));
    if (full) for (let r = 0; r < GRID; r++) out.push(idx(r, c));
  }
  return out;
}

/** Apply a placement. Returns null if the move is illegal. */
export function placePiece(state: RunState, slot: number, row: number, col: number): PlaceOutcome | null {
  const piece = state.tray[slot];
  if (!piece || !canPlace(state.board, piece, row, col)) return null;

  const board = state.board.slice();
  const placedCells: number[] = [];
  for (const [dr, dc] of piece.cells) {
    const i = idx(row + dr, col + dc);
    board[i] = piece.color;
    placedCells.push(i);
  }

  let gained = piece.cells.length * CONFIG.pointsPerCell;

  // Find full rows and columns (evaluated together, before clearing)
  const rows: number[] = [];
  const cols: number[] = [];
  for (let r = 0; r < GRID; r++) {
    let full = true;
    for (let c = 0; c < GRID; c++) if (board[idx(r, c)] === 0) { full = false; break; }
    if (full) rows.push(r);
  }
  for (let c = 0; c < GRID; c++) {
    let full = true;
    for (let r = 0; r < GRID; r++) if (board[idx(r, c)] === 0) { full = false; break; }
    if (full) cols.push(c);
  }

  const lineCount = rows.length + cols.length;
  let heat = state.heat;
  let clear: ClearResult | null = null;

  if (lineCount > 0) {
    const cleared = new Set<number>();
    for (const r of rows) for (let c = 0; c < GRID; c++) cleared.add(idx(r, c));
    for (const c of cols) for (let r = 0; r < GRID; r++) cleared.add(idx(r, c));
    const cells = [...cleared];
    const colors = cells.map((i) => board[i]);
    cells.forEach((i) => { board[i] = 0; });

    // Pay at the current heat, then heat up by the lines just cleared
    const multiplier = multiplierFor(heat);
    heat = Math.min(CONFIG.maxHeat, heat + lineCount);
    const wiped = board.every((v) => v === 0);
    const points = Math.round(linePoints(lineCount) * multiplier) + (wiped ? CONFIG.wipeBonus : 0);
    gained += points;
    clear = { rows, cols, cells, colors, points, multiplier, wiped };
  } else {
    heat = Math.max(0, heat - 1);
  }

  let tray: Tray = state.tray.map((p, i) => (i === slot ? null : p));
  let nextUid = state.nextUid;
  let newTray = false;
  if (tray.every((p) => p === null)) {
    const dealt = dealTray(board, nextUid);
    tray = dealt.tray;
    nextUid = dealt.nextUid;
    newTray = true;
  }

  const next: RunState = {
    ...state,
    board,
    tray,
    nextUid,
    score: state.score + gained,
    moves: state.moves + 1,
    lines: state.lines + lineCount,
    heat,
    bestHeat: Math.max(state.bestHeat, heat),
  };

  return {
    state: next,
    placedCells,
    clear,
    gained,
    newTray,
    gameOver: !hasAnyMove(board, tray),
  };
}

/** True when this piece fits somewhere on the board. */
export function isPlayable(board: Board, piece: Piece): boolean {
  return fitsAnywhere(board, piece);
}
