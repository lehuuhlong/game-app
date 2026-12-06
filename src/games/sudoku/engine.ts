/**
 * Sudoku deals and replay, seeded: shared by the game (useSudoku) and the server replay
 * (src/lib/replay). A puzzle is determined by the run seed and the difficulty; a game by the
 * puzzle and the list of entries (digits placed and cells erased).
 */

import { createRng } from "@/lib/seededRandom";
import {
  BOARD_SIZE,
  EMPTY_CELL,
  MAX_ERRORS,
  cloneBoard,
  generatePuzzle,
  generateSolvedBoard,
  getConflicts,
  type Difficulty,
} from "./utils";

export const DIFFICULTIES: Difficulty[] = ["easy", "medium", "hard"];

/** One logged entry: [row, col, digit] (digit 0 = erase). Notes are not logged. */
export type SudokuEntry = [number, number, number];

export function dealSudoku(seed: string, difficulty: Difficulty): { solved: number[][]; puzzle: number[][] } {
  const rng = createRng(seed, `sudoku:${difficulty}`);
  const solved = generateSolvedBoard(rng);
  return { solved, puzzle: generatePuzzle(solved, difficulty, rng) };
}

function isFull(board: number[][]): boolean {
  return board.every((row) => row.every((v) => v !== EMPTY_CELL));
}

/**
 * Replay a game's entries with the game's rules: a digit that differs from the solution is a
 * mistake (MAX_ERRORS ends the game); the game is won when the board is full without conflicts.
 */
/** `onStep` (replay viewer) sees the board after every entry (the board is reused: copy it). */
export function replaySudoku(
  seed: string,
  difficulty: Difficulty,
  entries: unknown[],
  onStep?: (board: number[][], errors: number, entry: SudokuEntry) => void
): { ok: boolean; reason?: string; won: boolean; errors: number } {
  const { solved, puzzle } = dealSudoku(seed, difficulty);
  const board = cloneBoard(puzzle);
  let errors = 0;
  let won = false;
  for (const raw of entries) {
    if (!Array.isArray(raw) || raw.length !== 3 || !raw.every((n) => Number.isInteger(n))) {
      return { ok: false, reason: "Malformed entry", won, errors };
    }
    const [r, c, v] = raw as SudokuEntry;
    if (r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE || v < 0 || v > 9) {
      return { ok: false, reason: "Entry out of range", won, errors };
    }
    if (won || errors >= MAX_ERRORS) return { ok: false, reason: "Entries logged after the game ended", won, errors };
    if (puzzle[r][c] !== EMPTY_CELL) return { ok: false, reason: "Entry on a given cell", won, errors };
    board[r][c] = v;
    if (v !== EMPTY_CELL) {
      if (solved[r][c] !== v) errors++;
      if (errors < MAX_ERRORS && getConflicts(board).length === 0 && isFull(board)) won = true;
    }
    onStep?.(board, errors, [r, c, v]);
  }
  return { ok: true, won, errors };
}
