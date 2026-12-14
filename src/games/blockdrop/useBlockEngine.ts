"use client";

/**
 * useBlockEngine — Block Drop state on top of the seeded rules in engine.ts.
 *
 * - `resetGame(seed)` starts a run whose pieces come from the run token's seed
 *   (src/hooks/useGameSession getSeed); nothing falls until it is called.
 * - Every lock is logged as [x, y, rotation, soft cells, hard cells] (a coin continue as
 *   ['v']); `getLocks()` hands the log to the score route, which replays it.
 * - Drop points are paid only for new depth: a floor kick that lifts the piece does not let
 *   the same cells be soft-dropped again.
 * - The authoritative state lives in a ref; every action reads and writes it, and React state
 *   only renders it. Two inputs in one frame (a gravity tick and a key, or fast repeats)
 *   therefore apply in order instead of both acting on the last render's stale piece.
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import { DROP_POINTS, getDropInterval, createEmptyBoard, type Board, type BlockType } from './constants';
import {
  PieceQueue,
  clearTopRows,
  createPiece,
  getGhostY,
  isValidMove,
  levelFor,
  lockPiece,
  rotateMatrix,
  type ActivePiece,
  type LockRecord,
} from './engine';
import { useInterval } from './useInterval';

export { createPiece, rotateMatrix, isValidMove, getGhostY };
export type { ActivePiece };

interface EngineState {
  board: Board;
  currentPiece: ActivePiece | null;
  nextPiece: BlockType;
  score: number;
  lines: number;
  level: number;
  isGameOver: boolean;
  isPaused: boolean;
}

const INITIAL_STATE: EngineState = {
  board: createEmptyBoard(),
  currentPiece: null,
  nextPiece: 'I',
  score: 0,
  lines: 0,
  level: 1,
  isGameOver: false,
  isPaused: false,
};

const KICK_OFFSETS = [
  [0, 0], // Basic rotation
  [-1, 0], // Kick left 1
  [1, 0], // Kick right 1
  [-2, 0], // Kick left 2 (for I-piece near wall)
  [2, 0], // Kick right 2 (for I-piece near wall)
  [0, -1], // Kick up 1 (floor kick)
];

export function useBlockEngine() {
  const queueRef = useRef<PieceQueue | null>(null);
  const pieceIdRef = useRef(0);
  /** Drop bookkeeping of the falling piece: deepest row reached and drop cells paid. */
  const dropRef = useRef({ id: -1, depth: 0, soft: 0, hard: 0 });
  const locksRef = useRef<LockRecord[]>([]);
  const stateRef = useRef<EngineState>(INITIAL_STATE);
  const [state, setState] = useState<EngineState>(INITIAL_STATE);
  const [lastClearEffect, setLastClearEffect] = useState<{ lines: number; timestamp: number } | null>(null);

  const commit = useCallback((patch: Partial<EngineState>) => {
    stateRef.current = { ...stateRef.current, ...patch };
    setState(stateRef.current);
  }, []);

  /** The falling piece when input applies to it (running, not paused). */
  const activePiece = useCallback((): ActivePiece | null => {
    const s = stateRef.current;
    return s.isGameOver || s.isPaused ? null : s.currentPiece;
  }, []);

  const spawn = useCallback((type: BlockType): ActivePiece => {
    const piece = createPiece(type, ++pieceIdRef.current);
    dropRef.current = { id: piece.id, depth: piece.y, soft: 0, hard: 0 };
    return piece;
  }, []);

  /** The piece reached row `y`; returns the cells below its previous deepest row. */
  const reachDepth = useCallback((piece: ActivePiece, y: number): number => {
    const drop = dropRef.current;
    if (drop.id !== piece.id) return 0;
    const gained = Math.max(0, y - drop.depth);
    drop.depth = Math.max(drop.depth, y);
    return gained;
  }, []);

  // Automatically reset line clear visual effect after brief duration
  useEffect(() => {
    if (!lastClearEffect) return;
    const timer = setTimeout(() => {
      setLastClearEffect(null);
    }, 500);
    return () => clearTimeout(timer);
  }, [lastClearEffect]);

  /**
   * Locks the piece onto the board, clears lines, scores them and spawns the next piece.
   */
  const lockPieceDirectly = useCallback(
    (pieceToLock: ActivePiece, dropScore = 0) => {
      const s = stateRef.current;
      const drop = dropRef.current.id === pieceToLock.id ? dropRef.current : { soft: 0, hard: 0 };
      locksRef.current.push([pieceToLock.x, pieceToLock.y, pieceToLock.rot, drop.soft, drop.hard]);

      const result = lockPiece(s.board, pieceToLock, s.level);
      if (result.toppedOut) {
        commit({ score: s.score + dropScore, currentPiece: null, isGameOver: true });
        return;
      }

      const lines = s.lines + result.cleared;
      if (result.cleared > 0) setLastClearEffect({ lines: result.cleared, timestamp: Date.now() });

      // Spawn the next piece, unless the stack blocks it
      const probe = createPiece(s.nextPiece);
      const blocked = !isValidMove(result.board, probe.matrix, probe.x, probe.y);
      commit({
        board: result.board,
        score: s.score + dropScore + result.points,
        lines,
        level: levelFor(lines),
        currentPiece: blocked ? null : spawn(s.nextPiece),
        nextPiece: blocked ? s.nextPiece : queueRef.current?.next() ?? s.nextPiece,
        isGameOver: blocked,
      });
    },
    [commit, spawn]
  );

  /** Shift the active piece sideways by `dx` cells if it fits. */
  const shift = useCallback(
    (dx: number) => {
      const piece = activePiece();
      if (!piece || !isValidMove(stateRef.current.board, piece.matrix, piece.x + dx, piece.y)) return false;
      commit({ currentPiece: { ...piece, x: piece.x + dx } });
      return true;
    },
    [activePiece, commit]
  );

  const moveLeft = useCallback(() => shift(-1), [shift]);
  const moveRight = useCallback(() => shift(1), [shift]);

  /**
   * One cell down (gravity, or a soft drop when `soft`); locks the piece when it cannot fall.
   */
  const stepDown = useCallback(
    (soft: boolean) => {
      const piece = activePiece();
      if (!piece) return false;
      const s = stateRef.current;
      if (!isValidMove(s.board, piece.matrix, piece.x, piece.y + 1)) {
        lockPieceDirectly(piece);
        return false;
      }
      const gained = reachDepth(piece, piece.y + 1);
      const points = soft ? gained * DROP_POINTS.SOFT_DROP_PER_CELL : 0;
      if (soft) dropRef.current.soft += gained;
      commit({ currentPiece: { ...piece, y: piece.y + 1 }, score: s.score + points });
      return true;
    },
    [activePiece, commit, lockPieceDirectly, reachDepth]
  );

  /** Moves the active piece down by 1 cell, locking it if blocked (no points). */
  const moveDown = useCallback(() => stepDown(false), [stepDown]);

  /** Soft drops the piece: 1 cell down, 1 point per cell of new depth. */
  const softDrop = useCallback(() => stepDown(true), [stepDown]);

  /**
   * Hard drops the piece: instantly teleports to the ghost position,
   * awards hard drop points, and immediately locks the piece.
   */
  const hardDrop = useCallback(() => {
    const piece = activePiece();
    if (!piece) return 0;

    const targetY = getGhostY(stateRef.current.board, piece);
    const gained = reachDepth(piece, targetY);
    dropRef.current.hard += gained;
    lockPieceDirectly({ ...piece, y: targetY }, gained * DROP_POINTS.HARD_DROP_PER_CELL);
    return targetY - piece.y;
  }, [activePiece, lockPieceDirectly, reachDepth]);

  /**
   * Rotates the piece 90 degrees clockwise with wall-kick offsets.
   */
  const rotatePiece = useCallback(() => {
    const piece = activePiece();
    if (!piece) return false;
    if (piece.type === 'O') return true; // Cube doesn't need rotation

    const rotated = rotateMatrix(piece.matrix);
    const board = stateRef.current.board;
    for (const [offsetX, offsetY] of KICK_OFFSETS) {
      const x = piece.x + offsetX;
      const y = piece.y + offsetY;
      if (isValidMove(board, rotated, x, y)) {
        commit({ currentPiece: { ...piece, matrix: rotated, rot: (piece.rot + 1) % 4, x, y } });
        return true;
      }
    }
    return false;
  }, [activePiece, commit]);

  /**
   * Core Game Loop Tick (Gravity)
   */
  const tick = useCallback(() => {
    stepDown(false);
  }, [stepDown]);

  useInterval(
    tick,
    !state.isGameOver && !state.isPaused && state.currentPiece ? getDropInterval(state.level) : null
  );

  /**
   * Starts a run whose pieces come from `seed`.
   */
  const resetGame = useCallback(
    (seed: string) => {
      const queue = new PieceQueue(seed);
      queueRef.current = queue;
      locksRef.current = [];
      const first = queue.next();
      const second = queue.next();
      commit({
        board: createEmptyBoard(),
        currentPiece: spawn(first),
        nextPiece: second,
        score: 0,
        lines: 0,
        level: 1,
        isGameOver: false,
        isPaused: false,
      });
      setLastClearEffect(null);
    },
    [commit, spawn]
  );

  /**
   * Coin continue: clears the top rows of the stack and spawns the next piece, keeping
   * score, lines and level.
   */
  const revive = useCallback(() => {
    const s = stateRef.current;
    if (!s.isGameOver) return;
    locksRef.current.push(['v']);
    commit({
      board: clearTopRows(s.board),
      currentPiece: spawn(s.nextPiece),
      nextPiece: queueRef.current?.next() ?? s.nextPiece,
      isPaused: false,
      isGameOver: false,
    });
  }, [commit, spawn]);

  /**
   * Toggle pause state.
   */
  const togglePause = useCallback(() => {
    const s = stateRef.current;
    if (s.isGameOver) return;
    commit({ isPaused: !s.isPaused });
  }, [commit]);

  // Pause (never resume) when the tab is hidden or the window loses focus.
  useEffect(() => {
    const pauseIfRunning = () => {
      const s = stateRef.current;
      if (!s.isGameOver && !s.isPaused) commit({ isPaused: true });
    };
    const onVisibility = () => {
      if (document.hidden) pauseIfRunning();
    };
    window.addEventListener('blur', pauseIfRunning);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('blur', pauseIfRunning);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [commit]);

  /** The run's lock log (see engine.ts LockRecord). */
  const getLocks = useCallback(() => locksRef.current, []);

  return {
    board: state.board,
    currentPiece: state.currentPiece,
    nextPiece: state.nextPiece,
    score: state.score,
    lines: state.lines,
    level: state.level,
    isGameOver: state.isGameOver,
    isPaused: state.isPaused,
    lastClearEffect,
    moveLeft,
    moveRight,
    moveDown,
    softDrop,
    hardDrop,
    rotatePiece,
    resetGame,
    revive,
    togglePause,
    getLocks,
  };
}
