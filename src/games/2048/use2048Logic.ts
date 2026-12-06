/**
 * use2048Logic — 2048 game state on top of the seeded rules in engine.ts.
 *
 * - `start(seed)` deals a new board from the run's seed (src/hooks/useGameSession getSeed).
 * - Every move that changes the board is appended to a move log (`getMoveLog()`); the score
 *   route replays the log from the seed to check the score.
 * - The authoritative state lives in a ref and is computed outside React state updaters, so
 *   StrictMode's double-invoked updaters never draw from the Rng twice.
 */

"use client";

import { useState, useCallback, useRef } from "react";
import type { Direction, GameState } from "./types";
import { createRng, type Rng } from "@/lib/seededRandom";
import {
  GRID_SIZE,
  WIN_VALUE,
  MOVE_CODES,
  canMove,
  collectTiles,
  createEmptyGrid,
  getMaxTile,
  initialGrid,
  slideGrid,
  spawnTile,
} from "./engine";

const STORAGE_KEY = "game-2048-best";

function loadBestScore(): number {
  if (typeof window === "undefined") return 0;
  try {
    return parseInt(localStorage.getItem(STORAGE_KEY) || "0", 10);
  } catch {
    return 0;
  }
}

function saveBestScore(score: number) {
  try {
    localStorage.setItem(STORAGE_KEY, String(score));
  } catch {
    // Ignore storage errors
  }
}

function createEmptyState(): GameState {
  return {
    grid: createEmptyGrid(),
    tiles: [],
    score: 0,
    bestScore: 0,
    gameStatus: "playing",
    keepPlaying: false,
    moveCount: 0,
    winTile: 0,
    nextMilestone: WIN_VALUE,
  };
}

export function use2048Logic() {
  // Empty until start(seed): the board depends on the run's seed.
  const [state, setState] = useState<GameState>(createEmptyState);
  const stateRef = useRef<GameState>(state);
  const rngRef = useRef<Rng | null>(null);
  const moveLogRef = useRef("");
  const isAnimating = useRef(false);
  const pendingMove = useRef<Direction | null>(null);

  const commit = useCallback((next: GameState) => {
    stateRef.current = next;
    setState(next);
  }, []);

  /** Deal a new board from a run seed. */
  const start = useCallback(
    (seed: string) => {
      const rng = createRng(seed, "2048");
      rngRef.current = rng;
      moveLogRef.current = "";
      isAnimating.current = false;
      pendingMove.current = null;
      const grid = initialGrid(rng);
      commit({
        grid,
        tiles: collectTiles(grid),
        score: 0,
        bestScore: loadBestScore(),
        gameStatus: "playing",
        keepPlaying: false,
        moveCount: 0,
        winTile: getMaxTile(grid),
        nextMilestone: WIN_VALUE,
      });
    },
    [commit]
  );

  const applyMove = useCallback(
    (direction: Direction) => {
      const prev = stateRef.current;
      const rng = rngRef.current;
      if (!rng) return;
      if (prev.gameStatus === "lost") return;
      if (prev.gameStatus === "won" && !prev.keepPlaying) return;

      const { newGrid, scoreGained, moved } = slideGrid(prev.grid, direction);
      if (!moved) return;

      spawnTile(newGrid, rng);
      moveLogRef.current += MOVE_CODES[direction];

      const newScore = prev.score + scoreGained;
      const newBest = Math.max(newScore, prev.bestScore);
      if (newBest > prev.bestScore) saveBestScore(newBest);

      const maxTile = getMaxTile(newGrid);
      let gameStatus: GameState["gameStatus"] = prev.gameStatus;
      let nextMilestone = prev.nextMilestone;

      if (!canMove(newGrid)) {
        gameStatus = "lost";
      } else if (maxTile >= nextMilestone) {
        // A new milestone (2048, then 4096, 8192…)
        gameStatus = "won";
        nextMilestone = nextMilestone * 2;
      }

      commit({
        grid: newGrid,
        tiles: collectTiles(newGrid),
        score: newScore,
        bestScore: newBest,
        gameStatus,
        keepPlaying: prev.keepPlaying,
        moveCount: prev.moveCount + 1,
        winTile: maxTile,
        nextMilestone,
      });
    },
    [commit]
  );

  const move = useCallback(
    (direction: Direction) => {
      if (isAnimating.current) {
        // Buffer the latest move — flushed when the animation completes
        pendingMove.current = direction;
        return;
      }
      isAnimating.current = true;
      pendingMove.current = null;
      applyMove(direction);

      // Unlock after the tile slide animation (matches the 0.12s CSS transition in Tile.tsx)
      setTimeout(() => {
        const queued = pendingMove.current;
        pendingMove.current = null;
        isAnimating.current = false;
        if (queued) move(queued);
      }, 120);
    },
    [applyMove]
  );

  const continuePlaying = useCallback(() => {
    commit({ ...stateRef.current, gameStatus: "playing", keepPlaying: true });
  }, [commit]);

  /** Moves of the current run, one character each (see engine.ts MOVE_CODES). */
  const getMoveLog = useCallback(() => moveLogRef.current, []);

  return {
    ...state,
    move,
    start,
    continuePlaying,
    getMoveLog,
    gridSize: GRID_SIZE,
  };
}
