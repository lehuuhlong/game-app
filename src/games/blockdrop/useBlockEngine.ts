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

export function useBlockEngine() {
  const queueRef = useRef<PieceQueue | null>(null);
  const pieceIdRef = useRef(0);
  /** Id of the last piece that locked: a second lock of the same piece is ignored. */
  const lockedIdRef = useRef(-1);
  /** Drop bookkeeping of the falling piece: deepest row reached and drop cells paid. */
  const dropRef = useRef({ id: -1, depth: 0, soft: 0, hard: 0 });
  const locksRef = useRef<LockRecord[]>([]);

  const [currentPiece, setCurrentPiece] = useState<ActivePiece | null>(null);
  const [nextPiece, setNextPiece] = useState<BlockType>('I');

  const getNextPieceFromBag = useCallback((): BlockType => queueRef.current?.next() ?? 'I', []);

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

  const [board, setBoard] = useState<Board>(() => createEmptyBoard());
  const [score, setScore] = useState<number>(0);
  const [lines, setLines] = useState<number>(0);
  const [level, setLevel] = useState<number>(1);
  const [isGameOver, setIsGameOver] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [lastClearEffect, setLastClearEffect] = useState<{ lines: number; timestamp: number } | null>(null);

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
    (pieceToLock: ActivePiece) => {
      if (pieceToLock.id === lockedIdRef.current) return;
      lockedIdRef.current = pieceToLock.id;

      const drop = dropRef.current.id === pieceToLock.id ? dropRef.current : { soft: 0, hard: 0 };
      locksRef.current.push([pieceToLock.x, pieceToLock.y, pieceToLock.rot, drop.soft, drop.hard]);

      const result = lockPiece(board, pieceToLock, level);
      if (result.toppedOut) {
        setIsGameOver(true);
        setCurrentPiece(null);
        return;
      }

      if (result.cleared > 0) {
        const newLines = lines + result.cleared;
        setScore((prev) => prev + result.points);
        setLines(newLines);
        setLevel(levelFor(newLines));
        setLastClearEffect({ lines: result.cleared, timestamp: Date.now() });
      }

      setBoard(result.board);

      // Spawn the next piece, unless the stack blocks it
      const probe = createPiece(nextPiece);
      if (!isValidMove(result.board, probe.matrix, probe.x, probe.y)) {
        setIsGameOver(true);
        setCurrentPiece(null);
      } else {
        setCurrentPiece(spawn(nextPiece));
        setNextPiece(getNextPieceFromBag());
      }
    },
    [board, getNextPieceFromBag, level, lines, nextPiece, spawn]
  );

  /**
   * Moves the active piece left by 1 cell if valid.
   */
  const moveLeft = useCallback(() => {
    if (isGameOver || isPaused || !currentPiece) return false;

    if (isValidMove(board, currentPiece.matrix, currentPiece.x - 1, currentPiece.y)) {
      setCurrentPiece((prev) => (prev ? { ...prev, x: prev.x - 1 } : null));
      return true;
    }
    return false;
  }, [board, currentPiece, isGameOver, isPaused]);

  /**
   * Moves the active piece right by 1 cell if valid.
   */
  const moveRight = useCallback(() => {
    if (isGameOver || isPaused || !currentPiece) return false;

    if (isValidMove(board, currentPiece.matrix, currentPiece.x + 1, currentPiece.y)) {
      setCurrentPiece((prev) => (prev ? { ...prev, x: prev.x + 1 } : null));
      return true;
    }
    return false;
  }, [board, currentPiece, isGameOver, isPaused]);

  /**
   * Moves the active piece down by 1 cell if valid.
   * If blocked by floor or locked blocks, locks the piece into place.
   */
  const moveDown = useCallback(() => {
    if (isGameOver || isPaused || !currentPiece) return false;

    if (isValidMove(board, currentPiece.matrix, currentPiece.x, currentPiece.y + 1)) {
      reachDepth(currentPiece, currentPiece.y + 1);
      setCurrentPiece((prev) => (prev ? { ...prev, y: prev.y + 1 } : null));
      return true;
    } else {
      lockPieceDirectly(currentPiece);
      return false;
    }
  }, [board, currentPiece, isGameOver, isPaused, lockPieceDirectly, reachDepth]);

  /**
   * Soft drops the piece: 1 cell down, 1 point per cell of new depth.
   */
  const softDrop = useCallback(() => {
    if (isGameOver || isPaused || !currentPiece) return false;

    if (isValidMove(board, currentPiece.matrix, currentPiece.x, currentPiece.y + 1)) {
      const gained = reachDepth(currentPiece, currentPiece.y + 1);
      setCurrentPiece((prev) => (prev ? { ...prev, y: prev.y + 1 } : null));
      if (gained > 0) {
        dropRef.current.soft += gained;
        setScore((prev) => prev + gained * DROP_POINTS.SOFT_DROP_PER_CELL);
      }
      return true;
    } else {
      lockPieceDirectly(currentPiece);
      return false;
    }
  }, [board, currentPiece, isGameOver, isPaused, lockPieceDirectly, reachDepth]);

  /**
   * Hard drops the piece: instantly teleports to the ghost position,
   * awards hard drop points, and immediately locks the piece.
   */
  const hardDrop = useCallback(() => {
    if (isGameOver || isPaused || !currentPiece) return 0;
    if (currentPiece.id === lockedIdRef.current) return 0;

    const targetY = getGhostY(board, currentPiece);
    const droppedCells = targetY - currentPiece.y;
    const gained = reachDepth(currentPiece, targetY);

    if (gained > 0) {
      dropRef.current.hard += gained;
      setScore((prev) => prev + gained * DROP_POINTS.HARD_DROP_PER_CELL);
    }

    lockPieceDirectly({ ...currentPiece, y: targetY });
    return droppedCells;
  }, [board, currentPiece, isGameOver, isPaused, lockPieceDirectly, reachDepth]);

  /**
   * Rotates the piece 90 degrees clockwise with wall-kick offsets.
   */
  const rotatePiece = useCallback(() => {
    if (isGameOver || isPaused || !currentPiece) return false;
    if (currentPiece.type === 'O') return true; // Cube doesn't need rotation

    const rotated = rotateMatrix(currentPiece.matrix);
    const rot = (currentPiece.rot + 1) % 4;

    // Wall kicks: [dx, dy] offsets to test
    const kickOffsets = [
      [0, 0],   // Basic rotation
      [-1, 0],  // Kick left 1
      [1, 0],   // Kick right 1
      [-2, 0],  // Kick left 2 (for I-piece near wall)
      [2, 0],   // Kick right 2 (for I-piece near wall)
      [0, -1],  // Kick up 1 (floor kick)
    ];

    for (const [offsetX, offsetY] of kickOffsets) {
      const testX = currentPiece.x + offsetX;
      const testY = currentPiece.y + offsetY;
      if (isValidMove(board, rotated, testX, testY)) {
        setCurrentPiece((prev) =>
          prev && prev.id === currentPiece.id
            ? {
                ...prev,
                matrix: rotated,
                rot,
                x: testX,
                y: testY,
              }
            : prev
        );
        return true;
      }
    }

    return false;
  }, [board, currentPiece, isGameOver, isPaused]);

  /**
   * Core Game Loop Tick (Gravity)
   */
  const tick = useCallback(() => {
    if (isGameOver || isPaused || !currentPiece) return;

    if (isValidMove(board, currentPiece.matrix, currentPiece.x, currentPiece.y + 1)) {
      reachDepth(currentPiece, currentPiece.y + 1);
      setCurrentPiece((prev) => (prev ? { ...prev, y: prev.y + 1 } : null));
    } else {
      lockPieceDirectly(currentPiece);
    }
  }, [board, currentPiece, isGameOver, isPaused, lockPieceDirectly, reachDepth]);

  useInterval(
    tick,
    !isGameOver && !isPaused && currentPiece ? getDropInterval(level) : null
  );

  /**
   * Starts a run whose pieces come from `seed`.
   */
  const resetGame = useCallback(
    (seed: string) => {
      const queue = new PieceQueue(seed);
      queueRef.current = queue;
      locksRef.current = [];
      lockedIdRef.current = -1;
      const firstType = queue.next();
      const secondType = queue.next();

      setBoard(createEmptyBoard());
      setCurrentPiece(spawn(firstType));
      setNextPiece(secondType);
      setScore(0);
      setLines(0);
      setLevel(1);
      setIsGameOver(false);
      setIsPaused(false);
      setLastClearEffect(null);
    },
    [spawn]
  );

  /**
   * Coin continue: clears the top rows of the stack and spawns the next piece, keeping
   * score, lines and level.
   */
  const revive = useCallback(() => {
    locksRef.current.push(['v']);
    setBoard((prev) => clearTopRows(prev));
    setCurrentPiece(spawn(nextPiece));
    setNextPiece(getNextPieceFromBag());
    setIsPaused(false);
    setIsGameOver(false);
  }, [getNextPieceFromBag, nextPiece, spawn]);

  /**
   * Toggle pause state.
   */
  const togglePause = useCallback(() => {
    if (isGameOver) return;
    setIsPaused((prev) => !prev);
  }, [isGameOver]);

  /** The run's lock log (see engine.ts LockRecord). */
  const getLocks = useCallback(() => locksRef.current, []);

  return {
    board,
    currentPiece,
    nextPiece,
    score,
    lines,
    level,
    isGameOver,
    isPaused,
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
