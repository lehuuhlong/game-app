/**
 * Minesweeper rules as pure state transitions, shared by the game (useMinesweeper) and the
 * server replay (src/lib/replay).
 *
 * Mines are placed on the first reveal from a seed (a fresh seeded Rng each time, so
 * StrictMode's double-invoked updaters place the same mines). A game is fully determined by
 * the seed, the difficulty and the list of actions (reveal, flag, chord, coin continue).
 *
 * For a saved (seeded) run that seed is the run's mine seed, `minesweeperMineSeed(runSeed)` in
 * src/lib/minesweeperServer.ts, which only the server knows: the act route, the verifier and the
 * replay viewer pass it here, and the browser only plays a board view (useMinesweeper). The
 * browser runs these rules itself only for unsaved play, with a local seed.
 */

import { createRng } from "@/lib/seededRandom";
import type { Board, Cell, Difficulty, GameStatus, MinesweeperState } from "./types";
import { DIFFICULTY_PRESETS } from "./types";

/** One logged action: reveal, flag, chord ([kind, row, col]) or coin continue (["v", 0, 0]). */
export type MinesweeperAction = ["r" | "f" | "c" | "v", number, number];

export const DIFFICULTIES: Difficulty[] = ["beginner", "intermediate", "expert"];

// ── Board Helpers ─────────────────────────────────────────────────

/** Create an empty board (no mines placed yet) */
function createEmptyBoard(rows: number, cols: number): Board {
  return Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c): Cell => ({
      row: r,
      col: c,
      isMine: false,
      adjacentMines: 0,
      isRevealed: false,
      isFlagged: false,
    }))
  );
}

/** Deep-clone a board so React detects state changes */
function cloneBoard(board: Board): Board {
  return board.map((row) => row.map((cell) => ({ ...cell })));
}

/** Get all 8 neighbours of a cell (within bounds) */
function getNeighbours(board: Board, row: number, col: number): Cell[] {
  const neighbours: Cell[] = [];
  const rows = board.length;
  const cols = board[0].length;
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = row + dr;
      const nc = col + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) neighbours.push(board[nr][nc]);
    }
  }
  return neighbours;
}

/**
 * Place mines from the run seed, excluding the first click and its neighbours (a safe 3×3
 * opening zone).
 */
function placeMines(board: Board, mineCount: number, safeRow: number, safeCol: number, seed: string, difficulty: Difficulty): void {
  const rng = createRng(seed, `minesweeper:${difficulty}`);
  const rows = board.length;
  const cols = board[0].length;

  const excluded = new Set<string>();
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      const nr = safeRow + dr;
      const nc = safeCol + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) excluded.add(`${nr},${nc}`);
    }
  }

  const maxAvailable = rows * cols - excluded.size;
  const targetMines = Math.min(mineCount, Math.max(0, maxAvailable));
  let placed = 0;
  let attempts = 0;
  const maxAttempts = rows * cols * 5;
  while (placed < targetMines && attempts < maxAttempts) {
    attempts++;
    const r = Math.floor(rng() * rows);
    const c = Math.floor(rng() * cols);
    if (excluded.has(`${r},${c}`) || board[r][c].isMine) continue;
    board[r][c].isMine = true;
    placed++;
  }
}

/** Compute adjacentMines count for every cell */
function computeAdjacency(board: Board): void {
  for (let r = 0; r < board.length; r++) {
    for (let c = 0; c < board[0].length; c++) {
      if (board[r][c].isMine) continue;
      board[r][c].adjacentMines = getNeighbours(board, r, c).filter((n) => n.isMine).length;
    }
  }
}

/**
 * Flood-fill reveal starting from (row, col): reveals the cell and, if it has no adjacent
 * mines, its neighbours. Returns the number of newly revealed cells.
 */
function floodFill(board: Board, row: number, col: number): number {
  const cell = board[row][col];
  if (cell.isRevealed || cell.isFlagged || cell.isMine) return 0;
  cell.isRevealed = true;
  let count = 1;
  if (cell.adjacentMines === 0) {
    for (const neighbour of getNeighbours(board, row, col)) count += floodFill(board, neighbour.row, neighbour.col);
  }
  return count;
}

function countSafeCells(difficulty: Difficulty): number {
  const config = DIFFICULTY_PRESETS[difficulty];
  return config.rows * config.cols - config.mines;
}

function revealAllMines(board: Board) {
  for (const boardRow of board) for (const c of boardRow) if (c.isMine) c.isRevealed = true;
}

function flagAllMines(board: Board) {
  for (const boardRow of board) for (const c of boardRow) if (c.isMine && !c.isFlagged) c.isFlagged = true;
}

// ── Transitions ───────────────────────────────────────────────────

/** A fresh game for a difficulty; mines come from `seed` on the first reveal. */
export function createInitialState(diff: Difficulty, seed: string | null = null): MinesweeperState {
  const config = DIFFICULTY_PRESETS[diff];
  return {
    board: createEmptyBoard(config.rows, config.cols),
    gameStatus: "idle",
    difficulty: diff,
    mineCount: config.mines,
    flagCount: 0,
    revealedCount: 0,
    elapsedTime: 0,
    seed,
  };
}

/** Reveal a cell (placing the mines on the first reveal). `fallbackSeed` covers a game without a run seed. */
export function revealCell(prev: MinesweeperState, row: number, col: number, fallbackSeed = ""): MinesweeperState {
  if (prev.gameStatus === "won" || prev.gameStatus === "lost") return prev;
  if (row < 0 || col < 0 || row >= prev.board.length || col >= prev.board[0].length) return prev;

  const newBoard = cloneBoard(prev.board);
  const cell = newBoard[row][col];
  if (cell.isFlagged || cell.isRevealed) return prev;

  let newStatus: GameStatus = prev.gameStatus;
  let seed = prev.seed;
  if (prev.gameStatus === "idle") {
    seed = seed ?? fallbackSeed;
    placeMines(newBoard, prev.mineCount, row, col, seed, prev.difficulty);
    computeAdjacency(newBoard);
    newStatus = "playing";
  }

  if (newBoard[row][col].isMine) {
    revealAllMines(newBoard);
    return { ...prev, seed, board: newBoard, gameStatus: "lost", lastHit: { row, col } };
  }

  const newRevealedCount = prev.revealedCount + floodFill(newBoard, row, col);
  if (newRevealedCount >= countSafeCells(prev.difficulty)) {
    flagAllMines(newBoard);
    newStatus = "won";
  }
  return {
    ...prev,
    seed,
    board: newBoard,
    gameStatus: newStatus,
    revealedCount: newRevealedCount,
    flagCount: newStatus === "won" ? prev.mineCount : prev.flagCount,
  };
}

export function toggleFlag(prev: MinesweeperState, row: number, col: number): MinesweeperState {
  if (prev.gameStatus !== "playing" && prev.gameStatus !== "idle") return prev;
  if (row < 0 || col < 0 || row >= prev.board.length || col >= prev.board[0].length) return prev;
  const newBoard = cloneBoard(prev.board);
  const cell = newBoard[row][col];
  if (cell.isRevealed) return prev;
  cell.isFlagged = !cell.isFlagged;
  return { ...prev, board: newBoard, flagCount: prev.flagCount + (cell.isFlagged ? 1 : -1) };
}

/** Reveal the neighbours of a number whose mines are all flagged. */
export function chordReveal(prev: MinesweeperState, row: number, col: number): MinesweeperState {
  if (prev.gameStatus !== "playing") return prev;
  if (row < 0 || col < 0 || row >= prev.board.length || col >= prev.board[0].length) return prev;

  const cell = prev.board[row][col];
  if (!cell.isRevealed || cell.isMine || cell.adjacentMines === 0) return prev;
  const neighbours = getNeighbours(prev.board, row, col);
  if (neighbours.filter((n) => n.isFlagged).length !== cell.adjacentMines) return prev;

  const newBoard = cloneBoard(prev.board);
  let newReveals = 0;
  let hitMine: { row: number; col: number } | null = null;
  for (const n of neighbours) {
    if (n.isFlagged || n.isRevealed) continue;
    if (newBoard[n.row][n.col].isMine) {
      hitMine = { row: n.row, col: n.col };
      revealAllMines(newBoard);
      break;
    }
    newReveals += floodFill(newBoard, n.row, n.col);
  }
  if (hitMine) return { ...prev, board: newBoard, gameStatus: "lost", lastHit: hitMine };

  const newRevealedCount = prev.revealedCount + newReveals;
  let newStatus: GameStatus = prev.gameStatus;
  if (newRevealedCount >= countSafeCells(prev.difficulty)) {
    flagAllMines(newBoard);
    newStatus = "won";
  }
  return {
    ...prev,
    board: newBoard,
    gameStatus: newStatus,
    revealedCount: newRevealedCount,
    flagCount: newStatus === "won" ? prev.mineCount : prev.flagCount,
  };
}

/** Coin continue: hide the mines again, flag the one that went off and keep playing. */
export function revive(prev: MinesweeperState): MinesweeperState {
  if (prev.gameStatus !== "lost") return prev;
  const newBoard = cloneBoard(prev.board);
  // Recount revealed safe cells: a chord that hit a mine may already have flood-filled
  // some cells that the "lost" state never added to revealedCount.
  let revealedCount = 0;
  for (const boardRow of newBoard) {
    for (const c of boardRow) {
      if (c.isMine) c.isRevealed = false;
      else if (c.isRevealed) revealedCount += 1;
    }
  }
  let flagCount = prev.flagCount;
  const hit = prev.lastHit;
  if (hit && newBoard[hit.row]?.[hit.col] && !newBoard[hit.row][hit.col].isFlagged) {
    newBoard[hit.row][hit.col].isFlagged = true;
    flagCount += 1;
  }
  // Edge case: the chord had already uncovered the last safe cells.
  const won = revealedCount >= countSafeCells(prev.difficulty);
  return { ...prev, board: newBoard, flagCount, revealedCount, gameStatus: won ? "won" : "playing", lastHit: null };
}

/** Apply one logged action. */
export function applyAction(state: MinesweeperState, action: MinesweeperAction): MinesweeperState {
  const [kind, r, c] = action;
  if (kind === "r") return revealCell(state, r, c);
  if (kind === "f") return toggleFlag(state, r, c);
  if (kind === "c") return chordReveal(state, r, c);
  return revive(state);
}

/** Replay a game from its seed and actions. */
/** `onStep` (replay viewer) sees the state before the first action and after every action. */
export function replayMinesweeper(
  seed: string,
  difficulty: Difficulty,
  actions: unknown[],
  maxRevives: number,
  onStep?: (state: MinesweeperState, action: MinesweeperAction | null) => void
): { ok: boolean; reason?: string; status: GameStatus; revives: number } {
  let state = createInitialState(difficulty, seed);
  let revives = 0;
  onStep?.(state, null);
  for (const raw of actions) {
    if (
      !Array.isArray(raw) ||
      raw.length !== 3 ||
      !["r", "f", "c", "v"].includes(raw[0]) ||
      !Number.isInteger(raw[1]) ||
      !Number.isInteger(raw[2])
    ) {
      return { ok: false, reason: "Malformed action", status: state.gameStatus, revives };
    }
    if (raw[0] === "v") {
      if (state.gameStatus !== "lost") return { ok: false, reason: "Continue without a loss", status: state.gameStatus, revives };
      if (++revives > maxRevives) return { ok: false, reason: "Too many continues", status: state.gameStatus, revives };
    }
    state = applyAction(state, raw as MinesweeperAction);
    onStep?.(state, raw as MinesweeperAction);
  }
  return { ok: true, status: state.gameStatus, revives };
}
