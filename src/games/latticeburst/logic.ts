/**
 * Lattice Burst — pure game rules (no React). Everything here is deterministic given its inputs,
 * except piece generation which uses Math.random.
 */

import { CONFIG, GRID, PALETTE, SHAPES, TOTAL_WEIGHT, TRAY_SIZE, cellsKey, rotateCells } from './config';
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

export function rotatePiece(piece: Piece): Piece {
  const rotated = rotateCells(piece.cells);
  return { ...piece, ...rotated };
}

/** True when some tray piece fits (also trying rotations when the player still has twist charges). */
export function hasAnyMove(board: Board, tray: Tray, twists: number): boolean {
  for (const piece of tray) {
    if (!piece) continue;
    if (fitsAnywhere(board, piece)) return true;
    if (twists > 0) {
      // Each 90° turn costs one charge, so only as many turns as charges left are reachable
      let p = piece;
      for (let i = 0; i < Math.min(3, twists); i++) {
        p = rotatePiece(p);
        if (fitsAnywhere(board, p)) return true;
      }
    }
  }
  return false;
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
    twists: CONFIG.startTwists,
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
  let twists = state.twists;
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
    const twistEarned = lineCount >= CONFIG.twistLines && twists < CONFIG.maxTwists;
    if (twistEarned) twists += 1;
    const points = Math.round(linePoints(lineCount) * multiplier) + (wiped ? CONFIG.wipeBonus : 0);
    gained += points;
    clear = { rows, cols, cells, colors, points, multiplier, wiped, twistEarned };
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
    twists,
    bestHeat: Math.max(state.bestHeat, heat),
  };

  return {
    state: next,
    placedCells,
    clear,
    gained,
    newTray,
    gameOver: !hasAnyMove(board, tray, twists),
  };
}

/** True when rotating the piece changes its footprint (a square or dot can't be twisted). */
export function canTwist(piece: Piece | null): boolean {
  if (!piece) return false;
  return cellsKey(rotatePiece(piece).cells) !== cellsKey(piece.cells);
}

/**
 * Spend a twist charge to rotate a tray piece. Returns null if not allowed — including a twist that
 * would leave no legal move (the last charge spent into an orientation that fits nowhere).
 */
export function twistPiece(state: RunState, slot: number): RunState | null {
  const piece = state.tray[slot];
  if (!piece || state.twists <= 0 || !canTwist(piece)) return null;
  const rotated = rotatePiece(piece);
  const next: RunState = {
    ...state,
    twists: state.twists - 1,
    tray: state.tray.map((p, i) => (i === slot ? rotated : p)),
  };
  return hasAnyMove(next.board, next.tray, next.twists) ? next : null;
}

/** True when this piece can still be played: directly, or after the turns the charges allow. */
export function isPlayable(board: Board, piece: Piece, twists: number): boolean {
  return hasAnyMove(board, [piece], twists);
}
