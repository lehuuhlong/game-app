"use client";

/**
 * useMinesweeper — Minesweeper game state on top of the pure rules in engine.ts.
 *
 * Features:
 * - Configurable difficulty (Beginner 9×9/10, Intermediate 16×16/40, Expert 16×30/99)
 * - First-click safety: mines are placed AFTER the first reveal, from the run's seed
 * - Flood-fill reveal, right-click / long-press flagging, chords, coin continues
 * - Timer: counts seconds from first click
 * - Every action is logged (`getActions()`); the server replays the log from the seed.
 */

import { useState, useCallback, useRef, useEffect } from "react";
import type { Difficulty, MinesweeperState } from "./types";
import {
  chordReveal as chordTransition,
  createInitialState,
  revealCell as revealTransition,
  revive as reviveTransition,
  toggleFlag as flagTransition,
  type MinesweeperAction,
} from "./engine";
import { localSeed } from "@/lib/seededRandom";

export function useMinesweeper(initialDifficulty: Difficulty = "beginner") {
  const [state, setState] = useState<MinesweeperState>(() => createInitialState(initialDifficulty));
  const actionsRef = useRef<MinesweeperAction[]>([]);
  /** Used only when the first reveal comes before the run seed (offline): unverifiable. */
  const fallbackSeedRef = useRef<string>("");

  // Timer
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const startTimer = useCallback(() => {
    if (timerRef.current) return;
    timerRef.current = setInterval(() => {
      setState((prev) => ({ ...prev, elapsedTime: prev.elapsedTime + 1 }));
    }, 1000);
  }, []);

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => stopTimer();
  }, [stopTimer]);

  // The transitions are pure (a fresh seeded Rng places the mines), so StrictMode's
  // double-invoked updaters agree; actions are logged outside the updaters.

  const revealCell = useCallback((row: number, col: number) => {
    if (!fallbackSeedRef.current) fallbackSeedRef.current = localSeed();
    actionsRef.current.push(["r", row, col]);
    const fallback = fallbackSeedRef.current;
    setState((prev) => revealTransition(prev, row, col, fallback));
  }, []);

  // Start/stop timer based on game status
  useEffect(() => {
    if (state.gameStatus === "playing") {
      startTimer();
    } else if (state.gameStatus === "won" || state.gameStatus === "lost") {
      stopTimer();
    }
  }, [state.gameStatus, startTimer, stopTimer]);

  const toggleFlag = useCallback((row: number, col: number) => {
    actionsRef.current.push(["f", row, col]);
    setState((prev) => flagTransition(prev, row, col));
  }, []);

  const chordReveal = useCallback((row: number, col: number) => {
    actionsRef.current.push(["c", row, col]);
    setState((prev) => chordTransition(prev, row, col));
  }, []);

  /** A new board; `seed` is the new run's seed (or set later with setRunSeed). */
  const restart = useCallback(
    (difficulty?: Difficulty, seed: string | null = null) => {
      stopTimer();
      actionsRef.current = [];
      fallbackSeedRef.current = "";
      setState((prev) => createInitialState(difficulty || prev.difficulty, seed));
    },
    [stopTimer]
  );

  /** Give the current board its run seed, if no mine has been placed yet. */
  const setRunSeed = useCallback((seed: string) => {
    setState((prev) => (prev.gameStatus === "idle" && !prev.seed ? { ...prev, seed } : prev));
  }, []);

  /** Coin continue: hide the mines again, flag the one that went off and keep playing. */
  const revive = useCallback(() => {
    actionsRef.current.push(["v", 0, 0]);
    setState((prev) => reviveTransition(prev));
  }, []);

  const changeDifficulty = useCallback(
    (difficulty: Difficulty, seed: string | null = null) => {
      restart(difficulty, seed);
    },
    [restart]
  );

  /** Actions of the current board, replayed by the server (see engine.ts). */
  const getActions = useCallback(() => actionsRef.current, []);

  const isGameInProgress = state.gameStatus === "playing";

  return {
    ...state,
    revealCell,
    toggleFlag,
    chordReveal,
    restart,
    revive,
    changeDifficulty,
    setRunSeed,
    getActions,
    remainingMines: state.mineCount - state.flagCount,
    isGameInProgress,
  };
}
