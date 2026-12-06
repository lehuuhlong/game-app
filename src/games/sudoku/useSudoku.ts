"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { dealSudoku, type SudokuEntry } from "./engine";
import { 
  Difficulty, 
  getConflicts, 
  cloneBoard, 
  BOARD_SIZE, 
  EMPTY_CELL,
  MAX_ERRORS,
} from "./utils";

export interface SelectedCell {
  row: number;
  col: number;
}

// Notes: a 9x9 grid of Set<number>
export type NotesBoard = Set<number>[][];

function createEmptyNotes(): NotesBoard {
  return Array.from({ length: BOARD_SIZE }, () =>
    Array.from({ length: BOARD_SIZE }, () => new Set<number>())
  );
}

function cloneNotes(notes: NotesBoard): NotesBoard {
  return notes.map((row) => row.map((cell) => new Set(cell)));
}

type SudokuStatus = "menu" | "playing" | "won" | "gameover";

/**
 * Sudoku game state. The board, the mistake count and the status are also kept in refs and
 * computed outside React state updaters: StrictMode runs updaters twice, so side effects in
 * them (counting a mistake, ending the game) used to happen twice, and two inputs in one frame
 * read a stale status. The refs make each input count once, in the order the replay sees it.
 */
export function useSudoku() {
  const [gameState, setGameState] = useState<SudokuStatus>("menu");
  const [difficulty, setDifficulty] = useState<Difficulty>("easy");
  const [solvedBoard, setSolvedBoard] = useState<number[][]>([]);
  const [initialBoard, setInitialBoard] = useState<number[][]>([]);
  const [currentBoard, setCurrentBoard] = useState<number[][]>([]);
  const [notes, setNotes] = useState<NotesBoard>(createEmptyNotes());
  const [noteMode, setNoteMode] = useState(false);

  const [selectedCell, setSelectedCell] = useState<SelectedCell | null>(null);
  const [conflicts, setConflicts] = useState<{ row: number; col: number }[]>([]);
  const [errorCount, setErrorCount] = useState(0);

  // Timer
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number>(0);
  /** Digits placed and cells erased this game, replayed by the server (see engine.ts). */
  const entriesRef = useRef<SudokuEntry[]>([]);
  const boardRef = useRef<number[][]>([]);
  const errorsRef = useRef(0);
  const statusRef = useRef<SudokuStatus>("menu");

  const commitStatus = useCallback((status: SudokuStatus) => {
    statusRef.current = status;
    setGameState(status);
  }, []);

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const startTimer = useCallback(() => {
    stopTimer();
    startTimeRef.current = Date.now() - elapsedSeconds * 1000;
    timerRef.current = setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - startTimeRef.current) / 1000));
    }, 500);
  }, [stopTimer, elapsedSeconds]);

  // Clean up timer on unmount
  useEffect(() => () => stopTimer(), [stopTimer]);

  /** Deal a new puzzle from a run seed (src/hooks/useGameSession getSeed). */
  const startNewGame = useCallback((newDifficulty: Difficulty | undefined, seed: string) => {
    const diff = newDifficulty || difficulty;
    setDifficulty(diff);

    const { solved, puzzle } = dealSudoku(seed, diff);
    entriesRef.current = [];
    boardRef.current = cloneBoard(puzzle);
    errorsRef.current = 0;

    setSolvedBoard(solved);
    setInitialBoard(cloneBoard(puzzle));
    setCurrentBoard(boardRef.current);
    setNotes(createEmptyNotes());
    setNoteMode(false);

    setSelectedCell(null);
    setConflicts([]);
    setErrorCount(0);
    setElapsedSeconds(0);
    commitStatus("playing");

    // Start fresh timer
    stopTimer();
    startTimeRef.current = Date.now();
    timerRef.current = setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - startTimeRef.current) / 1000));
    }, 500);
  }, [difficulty, stopTimer, commitStatus]);

  // Check if the board is completely filled
  const isBoardFull = useCallback((board: number[][]) => {
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        if (board[r][c] === EMPTY_CELL) return false;
      }
    }
    return true;
  }, []);

  const setCellValue = useCallback((row: number, col: number, value: number) => {
    if (statusRef.current !== "playing") return;

    // Cannot edit the given puzzle cells
    if (initialBoard[row][col] !== EMPTY_CELL) return;

    if (noteMode) {
      // Toggle note
      setNotes(prev => {
        const next = cloneNotes(prev);
        if (next[row][col].has(value)) {
          next[row][col].delete(value);
        } else {
          next[row][col].add(value);
        }
        return next;
      });
      return;
    }

    entriesRef.current.push([row, col, value]);

    // Place the digit (a wrong one stays, highlighted as a conflict)
    const newBoard = cloneBoard(boardRef.current);
    newBoard[row][col] = value;
    boardRef.current = newBoard;
    setCurrentBoard(newBoard);

    // Check against solution
    if (solvedBoard[row][col] !== value) {
      errorsRef.current += 1;
      setErrorCount(errorsRef.current);
    }

    // Clear notes for this cell and related cells that have this value
    setNotes(prevNotes => {
      const next = cloneNotes(prevNotes);
      next[row][col] = new Set();
      // Remove this number from notes in same row, col, box
      for (let c = 0; c < BOARD_SIZE; c++) next[row][c].delete(value);
      for (let r = 0; r < BOARD_SIZE; r++) next[r][col].delete(value);
      const sr = Math.floor(row / 3) * 3;
      const sc = Math.floor(col / 3) * 3;
      for (let r = sr; r < sr + 3; r++)
        for (let c = sc; c < sc + 3; c++)
          next[r][c].delete(value);
      return next;
    });

    const newConflicts = getConflicts(newBoard);
    setConflicts(newConflicts);

    if (errorsRef.current >= MAX_ERRORS) {
      stopTimer();
      commitStatus("gameover");
    } else if (newConflicts.length === 0 && isBoardFull(newBoard)) {
      // No conflicts and the board is full: the user wins!
      stopTimer();
      commitStatus("won");
    }
  }, [initialBoard, noteMode, solvedBoard, isBoardFull, stopTimer, commitStatus]);

  const eraseCell = useCallback((row: number, col: number) => {
    if (statusRef.current !== "playing") return;
    if (initialBoard[row][col] !== EMPTY_CELL) return;
    entriesRef.current.push([row, col, EMPTY_CELL]);

    const newBoard = cloneBoard(boardRef.current);
    newBoard[row][col] = EMPTY_CELL;
    boardRef.current = newBoard;
    setCurrentBoard(newBoard);
    setConflicts(getConflicts(newBoard));
    setNotes(prev => {
      const next = cloneNotes(prev);
      next[row][col] = new Set();
      return next;
    });
  }, [initialBoard]);

  const handleNumpadInput = useCallback((value: number) => {
    if (selectedCell) {
      setCellValue(selectedCell.row, selectedCell.col, value);
    }
  }, [selectedCell, setCellValue]);

  const handleErase = useCallback(() => {
    if (selectedCell) {
      eraseCell(selectedCell.row, selectedCell.col);
    }
  }, [selectedCell, eraseCell]);

  const toggleNoteMode = useCallback(() => {
    setNoteMode(prev => !prev);
  }, []);

  const getEntries = useCallback(() => entriesRef.current, []);

  const goToMenu = useCallback(() => {
    stopTimer();
    commitStatus("menu");
  }, [stopTimer, commitStatus]);

  return {
    gameState,
    difficulty,
    initialBoard,
    currentBoard,
    solvedBoard,
    notes,
    noteMode,
    selectedCell,
    conflicts,
    errorCount,
    elapsedSeconds,
    startNewGame,
    setSelectedCell,
    setCellValue,
    eraseCell,
    handleNumpadInput,
    handleErase,
    toggleNoteMode,
    goToMenu,
    getEntries,
  };
}
