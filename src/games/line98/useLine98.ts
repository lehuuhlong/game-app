"use client";

/**
 * useLine98 — Game State Hook for Classic Line 98 (Color Lines)
 *
 * Manages:
 * - 9×9 board state (immutable updates)
 * - Ball selection & movement (with BFS path validation)
 * - Preview balls (tiny ghost balls showing next spawn positions — International rule)
 * - Score tracking with combo/length bonuses
 * - Spawn logic: preview balls grow into full balls; displaced previews are skipped
 * - Game over detection (board full after spawn)
 * - Path animation coordinates for UI rendering
 * - Matched cells for removal animation
 * - Turn-by-turn state machine
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { BallColor, Cell, Coord } from "./types";
import { createEmptyBoard, cloneBoard, findPath, parseCoordKey } from "./utils";
import { initialSetup, resolveTurn, type PreviewBall } from "./engine";
import { createRng, type Rng } from "@/lib/seededRandom";

// ─── Game Phase ──────────────────────────────────────────────────────

export type GamePhase =
  | "idle"            // Waiting for player input
  | "selected"        // A ball is selected, waiting for destination
  | "animating"       // Ball is sliding along a path (UI should animate)
  | "removing"        // Matched balls are being removed (UI should animate)
  | "spawning"        // New balls are appearing (UI should animate)
  | "game-over";      // Board is full, game ended

// ─── Preview Ball (ghost/tiny ball on the grid) ──────────────────────

export type { PreviewBall };

// ─── Score Event (for floating "+X" animation) ──────────────────────

export interface ScoreEvent {
  id: number;
  score: number;
  isCombo: boolean;
  /** The cell where the score popup should appear. */
  position: Coord;
  timestamp: number;
}

// ─── Hook Return Type ────────────────────────────────────────────────

export interface Line98State {
  /** The 9×9 board. */
  board: Cell[][];
  /** Current game phase. */
  phase: GamePhase;
  /** Currently selected cell (if any). */
  selectedCell: Coord | null;
  /** Current score. */
  score: number;
  /** High score (persisted in localStorage). */
  highScore: number;
  /** Preview of the next 3 ball colors to be spawned (for the info panel). */
  nextColors: BallColor[];
  /**
   * Preview balls on the grid — tiny ghost balls showing where the next
   * 3 balls will appear. International Line 98 rule.
   */
  previewBalls: PreviewBall[];
  /** Path being animated (ball sliding from A to B). */
  animatingPath: Coord[] | null;
  /** Cells currently being removed (matched). */
  removingCells: Set<string> | null;
  /** Cells where new balls just spawned (for entrance animation). */
  spawningCells: Coord[] | null;
  /** Recent score events for floating score popups. */
  scoreEvents: ScoreEvent[];
  /** Total number of moves made. */
  moveCount: number;
  /** Whether the game is over. */
  isGameOver: boolean;

  // ── Actions ──
  /** Handle a cell click (select ball or move to empty cell). */
  handleCellClick: (row: number, col: number) => void;
  /** Deal a new game from a run seed (src/hooks/useGameSession getSeed). */
  startRun: (seed: string) => void;
  /** Called by UI after path animation completes. */
  onAnimationComplete: () => void;
  /** Called by UI after removal animation completes. */
  onRemovalComplete: () => void;
  /** Called by UI after spawn animation completes. */
  onSpawnComplete: () => void;
  /** Dismiss a score event popup. */
  dismissScoreEvent: (id: number) => void;
  /** Get full move action log for anti-cheat verification */
  getActionLog: () => Array<{ t: number; from: { r: number; c: number }; to: { r: number; c: number } }>;
}

// ─── Constants ───────────────────────────────────────────────────────

const LOCAL_STORAGE_KEY = "line98-high-score";

// ─── Hook ────────────────────────────────────────────────────────────

export function useLine98(): Line98State {
  // ── Core State ─────────────────────────────────────────────────────
  const [board, setBoard] = useState<Cell[][]>(() => createEmptyBoard());
  const [phase, setPhase] = useState<GamePhase>("idle");
  const [selectedCell, setSelectedCell] = useState<Coord | null>(null);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [nextColors, setNextColors] = useState<BallColor[]>([]);
  const [previewBalls, setPreviewBalls] = useState<PreviewBall[]>([]);
  const [moveCount, setMoveCount] = useState(0);
  const [isGameOver, setIsGameOver] = useState(false);

  // ── Animation State ────────────────────────────────────────────────
  const [animatingPath, setAnimatingPath] = useState<Coord[] | null>(null);
  const [removingCells, setRemovingCells] = useState<Set<string> | null>(null);
  const [spawningCells, setSpawningCells] = useState<Coord[] | null>(null);
  const [scoreEvents, setScoreEvents] = useState<ScoreEvent[]>([]);

  // ── Refs for pending operations (survive across re-renders) ────────
  const pendingMoveRef = useRef<{
    from: Coord;
    to: Coord;
    path: Coord[];
  } | null>(null);

  const scoreEventIdRef = useRef(0);
  /** The run's seeded Rng: every colour and spawn cell draws from it (see engine.ts). */
  const rngRef = useRef<Rng | null>(null);
  const actionLogRef = useRef<
    Array<{ t: number; from: { r: number; c: number }; to: { r: number; c: number } }>
  >([]);

  // ── Load high score from localStorage ──────────────────────────────
  useEffect(() => {
    try {
      const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (stored) setHighScore(parseInt(stored, 10) || 0);
    } catch {
      // localStorage unavailable (SSR or private mode)
    }
  }, []);

  // ── Persist high score ─────────────────────────────────────────────
  useEffect(() => {
    if (score > highScore) {
      setHighScore(score);
      try {
        localStorage.setItem(LOCAL_STORAGE_KEY, String(score));
      } catch {
        // ignore
      }
    }
  }, [score, highScore]);

  // ── Create a score event (for floating "+X" popup) ─────────────────
  const emitScoreEvent = useCallback(
    (points: number, isCombo: boolean, position: Coord) => {
      const id = ++scoreEventIdRef.current;
      const event: ScoreEvent = {
        id,
        score: points,
        isCombo,
        position,
        timestamp: Date.now(),
      };
      setScoreEvents((prev) => [...prev, event]);
    },
    []
  );

  // ── Dismiss a score event ──────────────────────────────────────────
  const dismissScoreEvent = useCallback((id: number) => {
    setScoreEvents((prev) => prev.filter((e) => e.id !== id));
  }, []);

  // ── New game from a run seed (5 balls + 3 previews) ───────────────
  const startRun = useCallback((seed: string) => {
    actionLogRef.current = [];
    const rng = createRng(seed, "line98");
    rngRef.current = rng;
    const setup = initialSetup(rng);

    setBoard(setup.board);
    setPhase("idle");
    setSelectedCell(null);
    setScore(0);
    setNextColors(setup.nextColors);
    setPreviewBalls(setup.previews);
    setMoveCount(0);
    setIsGameOver(false);
    setAnimatingPath(null);
    setRemovingCells(null);
    setSpawningCells(null);
    setScoreEvents([]);
    pendingMoveRef.current = null;
  }, []);

  // ── Handle Cell Click ──────────────────────────────────────────────
  const handleCellClick = useCallback(
    (row: number, col: number) => {
      // Block input during animations or game over
      if (
        phase === "animating" ||
        phase === "removing" ||
        phase === "spawning" ||
        phase === "game-over"
      ) {
        return;
      }

      const cellValue = board[row][col];

      // ── Clicking on a ball ──
      if (cellValue !== null) {
        // Select (or re-select) a ball
        setSelectedCell({ row, col });
        setPhase("selected");
        return;
      }

      // ── Clicking on an empty cell ──
      if (phase !== "selected" || selectedCell === null) {
        // No ball selected — ignore empty cell clicks
        return;
      }

      // Attempt to find a BFS path from selected ball to clicked cell
      const path = findPath(board, selectedCell, { row, col });

      if (path === null) {
        // No valid path — do nothing (keep selection)
        return;
      }

      // Valid path found! Start the move animation.
      pendingMoveRef.current = {
        from: selectedCell,
        to: { row, col },
        path,
      };
      setAnimatingPath(path);
      setPhase("animating");
      setSelectedCell(null);
    },
    [board, phase, selectedCell]
  );

  // ── Animation Complete: Execute the Move ───────────────────────────
  const onAnimationComplete = useCallback(() => {
    const pending = pendingMoveRef.current;
    if (!pending) {
      setPhase("idle");
      return;
    }

    const { from, to } = pending;
    pendingMoveRef.current = null;
    setAnimatingPath(null);
    const rng = rngRef.current;
    if (!rng) {
      setPhase("idle");
      return;
    }

    // Record action log entry with timestamp: the server replays it (and checks the timing)
    actionLogRef.current.push({
      t: Date.now(),
      from: { r: from.row, c: from.col },
      to: { r: to.row, c: to.col },
    });
    setMoveCount((c) => c + 1);

    const turn = resolveTurn(rng, board, previewBalls, from, to);

    if (turn.kind === "match") {
      // Line completed: pop the matched balls, no spawn this turn.
      setBoard(turn.movedBoard);
      setRemovingCells(turn.match.matched);
      setPhase("removing");
      emitScoreEvent(turn.points, turn.match.lineCount >= 2, to);
      setScore((s) => s + turn.points);
      return;
    }

    if (turn.spawnPoints > 0) {
      emitScoreEvent(turn.spawnPoints, false, turn.placed[0]);
      setScore((s) => s + turn.spawnPoints);
    }

    setBoard(turn.board);
    if (turn.gameOver) {
      setPreviewBalls([]);
      setPhase("game-over");
      setIsGameOver(true);
      return;
    }

    setNextColors(turn.nextColors);
    setPreviewBalls(turn.previews);
    // Cells removed by a spawn-completed line do not animate in
    const survivingSpawns = turn.placed.filter((c) => turn.board[c.row][c.col] !== null);
    if (survivingSpawns.length > 0) {
      setSpawningCells(survivingSpawns);
      setPhase("spawning");
    } else {
      setPhase("idle");
    }
  }, [board, previewBalls, emitScoreEvent]);

  // ── Removal Complete: Clear matched cells ──────────────────────────
  const onRemovalComplete = useCallback(() => {
    if (!removingCells) {
      setPhase("idle");
      return;
    }

    // Remove the matched balls from the board
    const newBoard = cloneBoard(board);
    Array.from(removingCells).forEach((key) => {
      const { row, col } = parseCoordKey(key);
      newBoard[row][col] = null;
    });

    setBoard(newBoard);
    setRemovingCells(null);

    // After a successful match, do NOT spawn new balls this turn.
    setPhase("idle");
  }, [board, removingCells]);

  // ── Spawn Complete ─────────────────────────────────────────────────
  const onSpawnComplete = useCallback(() => {
    setSpawningCells(null);
    setPhase("idle");
  }, []);

  return {
    board,
    phase,
    selectedCell,
    score,
    highScore,
    nextColors,
    previewBalls,
    animatingPath,
    removingCells,
    spawningCells,
    scoreEvents,
    moveCount,
    isGameOver,
    handleCellClick,
    startRun,
    onAnimationComplete,
    onRemovalComplete,
    onSpawnComplete,
    dismissScoreEvent,
    getActionLog: useCallback(() => actionLogRef.current, []),
  };
}
