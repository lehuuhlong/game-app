import type { Rng } from "@/lib/seededRandom";

export type Difficulty = "easy" | "medium" | "hard";

export const BOARD_SIZE = 9;
export const EMPTY_CELL = 0;
export const MAX_ERRORS = 3;

export function createEmptyBoard(): number[][] {
  return Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(EMPTY_CELL));
}

export function cloneBoard(board: number[][]): number[][] {
  return board.map((row) => [...row]);
}

// Standard check for valid placement
export function isValid(board: number[][], row: number, col: number, num: number): boolean {
  // Check row
  for (let c = 0; c < BOARD_SIZE; c++) {
    if (board[row][c] === num) return false;
  }
  // Check column
  for (let r = 0; r < BOARD_SIZE; r++) {
    if (board[r][col] === num) return false;
  }
  // Check 3x3 block
  const startRow = Math.floor(row / 3) * 3;
  const startCol = Math.floor(col / 3) * 3;
  for (let r = startRow; r < startRow + 3; r++) {
    for (let c = startCol; c < startCol + 3; c++) {
      if (board[r][c] === num) return false;
    }
  }
  return true;
}

function shuffleNumbers(rng: Rng): number[] {
  const arr = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Backtracking solver (candidate order drawn from the run's Rng)
export function solveSudoku(board: number[][], rng: Rng): boolean {
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      if (board[row][col] === EMPTY_CELL) {
        const nums = shuffleNumbers(rng);
        for (const num of nums) {
          if (isValid(board, row, col, num)) {
            board[row][col] = num;
            if (solveSudoku(board, rng)) return true;
            board[row][col] = EMPTY_CELL; // Backtrack
          }
        }
        return false; // Triggers backtracking
      }
    }
  }
  return true; // Board is full and solved
}

export function generateSolvedBoard(rng: Rng): number[][] {
  const board = createEmptyBoard();
  solveSudoku(board, rng);
  return board;
}

export function generatePuzzle(solvedBoard: number[][], difficulty: Difficulty, rng: Rng): number[][] {
  const puzzle = cloneBoard(solvedBoard);
  
  // Define cells to remove based on difficulty
  let cellsToRemove = 0;
  switch (difficulty) {
    case "easy":
      cellsToRemove = 35; // ~30-35
      break;
    case "medium":
      cellsToRemove = 45; // ~40-45
      break;
    case "hard":
      cellsToRemove = 55; // ~50-55
      break;
  }

  let count = 0;
  while (count < cellsToRemove) {
    const row = Math.floor(rng() * BOARD_SIZE);
    const col = Math.floor(rng() * BOARD_SIZE);
    if (puzzle[row][col] !== EMPTY_CELL) {
      puzzle[row][col] = EMPTY_CELL;
      count++;
    }
  }
  
  return puzzle;
}

// Detect all conflicting cells on the current board
export function getConflicts(board: number[][]): { row: number; col: number }[] {
  const conflicts: { row: number; col: number }[] = [];

  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      const num = board[row][col];
      if (num === EMPTY_CELL) continue;

      let isConflict = false;

      // Check row
      for (let c = 0; c < BOARD_SIZE; c++) {
        if (c !== col && board[row][c] === num) isConflict = true;
      }
      // Check column
      for (let r = 0; r < BOARD_SIZE; r++) {
        if (r !== row && board[r][col] === num) isConflict = true;
      }
      // Check 3x3 block
      const startRow = Math.floor(row / 3) * 3;
      const startCol = Math.floor(col / 3) * 3;
      for (let r = startRow; r < startRow + 3; r++) {
        for (let c = startCol; c < startCol + 3; c++) {
          if ((r !== row || c !== col) && board[r][c] === num) isConflict = true;
        }
      }

      if (isConflict) {
        conflicts.push({ row, col });
      }
    }
  }

  return conflicts;
}

export function formatTime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) {
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
