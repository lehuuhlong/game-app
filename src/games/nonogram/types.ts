import type { GlyphName } from '@/components/notebook/Glyph';

export type CellState = 0 | 1 | 2; // 0: Empty, 1: Filled, 2: Crossed/Marked (X)

export type Difficulty = 'EASY' | 'MEDIUM' | 'HARD';

export type GameStatus = 'MENU' | 'PLAYING' | 'WON' | 'LOST';

export interface Puzzle {
  id: string;
  title: string;
  /** The revealed picture, drawn with the shared line-icon set. */
  icon: GlyphName;
  difficulty: Difficulty;
  width: number;
  height: number;
  solution: number[][]; // 1 for filled, 0 for empty
  accentColor: string; // Tailwind color or hex
  glowColor: string;
}

export interface Clues {
  rowClues: number[][];
  colClues: number[][];
}

export interface MoveAction {
  row: number;
  col: number;
  prevValue: CellState;
  newValue: CellState;
}

export interface GameStats {
  score: number;
  timeTaken: number;
  mistakes: number;
  hintsUsed?: number;
  stars: number;
  isNewRecord: boolean;
}

export interface UseNonogramEngineReturn {
  currentPuzzle: Puzzle;
  clues: Clues;
  grid: CellState[][];
  status: GameStatus;
  mistakes: number;
  mistakeTrigger: number;
  hintsUsed?: number;
  timer: number;
  score: number;
  stars: number;
  completedRows: Set<number>;
  completedCols: Set<number>;
  canUndo: boolean;
  canRedo: boolean;
  startNewGame: (difficulty: Difficulty, seed?: string) => void;
  selectPuzzle: (puzzle: Puzzle) => void;
  goToMenu: () => void;
  handlePointerDown: (r: number, c: number, isSecondaryClick?: boolean) => void;
  handlePointerEnter: (r: number, c: number) => void;
  handlePointerUp: () => void;
  useHint?: () => void;
  undo: () => void;
  redo: () => void;
  restart: () => void;
}
