'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Cell, Point, LevelConfig, PikachuSaveData } from './types';
import { loadPikachuProgress } from './storage';
import {
  LEVELS,
  getLevelConfig,
  BASE_MATCH_SCORE,
  TIME_BONUS_PER_MATCH,
  COMBO_WINDOW_MS,
  INITIAL_HINTS,
  INITIAL_SHUFFLES,
} from './constants';
import { findOnetPath, findAvailableMove } from './pathfinding';
import { generateBoard, shuffleBoard, applyGravity, copyBoard } from './boardGenerator';
import {
  playSelectSound,
  playMatchSound,
  playErrorSound,
  playShuffleSound,
  playHintSound,
  playLevelUpSound,
  playGameOverSound,
} from './sounds';

export type PikachuGameStatus = 'ready' | 'playing' | 'paused' | 'level_cleared' | 'game_over' | 'victory';

/** Toast notices, translated by the screen. */
export type PikachuNotice =
  | { key: 'levelStart' | 'resumed' | 'saved'; level: number }
  | { key: 'autoShuffle' | 'noMoves' | 'reshuffled' };

export function usePikachuLogic(userId?: string | null) {
  const [levelIdx, setLevelIdx] = useState(0);
  const currentConfig: LevelConfig = getLevelConfig(levelIdx);

  const [board, setBoard] = useState<Cell[][]>([]);
  const [selectedCell, setSelectedCell] = useState<Cell | null>(null);
  const [activePath, setActivePath] = useState<Point[] | null>(null);

  const [score, setScore] = useState(0);
  const [pairsLeft, setPairsLeft] = useState(0);
  const [timeLeft, setTimeLeft] = useState(currentConfig.timeLimit);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [hintsLeft, setHintsLeft] = useState(INITIAL_HINTS);
  const [shufflesLeft, setShufflesLeft] = useState(INITIAL_SHUFFLES);
  const [isMuted, setIsMuted] = useState(false);
  const [status, setStatus] = useState<PikachuGameStatus>('ready');
  const [message, setMessage] = useState<PikachuNotice | null>(null);
  const [savedProgress, setSavedProgress] = useState<PikachuSaveData | null>(null);

  const comboTimerRef = useRef<NodeJS.Timeout | null>(null);
  const hintTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const messageTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  /** Pending removal of a matched pair (the ~300 ms burst); null when none is in flight. */
  const removalTimerRef = useRef<NodeJS.Timeout | null>(null);
  // Latest values for timers, so side effects run outside state updaters (StrictMode runs updaters twice).
  /** Who is signed in when the hook mounts; later sign-ins are handled by the game's ready-state effect. */
  const initialUserIdRef = useRef(userId);
  const boardRef = useRef<Cell[][]>([]);
  const statusRef = useRef<PikachuGameStatus>('ready');
  const timeLeftRef = useRef(currentConfig.timeLimit);
  useEffect(() => {
    boardRef.current = board;
    statusRef.current = status;
    timeLeftRef.current = timeLeft;
  }, [board, status, timeLeft]);

  const cancelPendingRemoval = useCallback(() => {
    if (removalTimerRef.current) clearTimeout(removalTimerRef.current);
    removalTimerRef.current = null;
  }, []);

  const showNotification = useCallback((msg: PikachuNotice, duration = 2000) => {
    setMessage(msg);
    if (messageTimeoutRef.current) clearTimeout(messageTimeoutRef.current);
    messageTimeoutRef.current = setTimeout(() => setMessage(null), duration);
  }, []);

  // ── 1. Prepare Level in Standby (Ready) State ────────────────────────
  const prepareLevel = useCallback(
    (targetLevelIdx: number, carryOverScore = 0, initialHints?: number) => {
      const idx = Math.max(0, targetLevelIdx);
      const config = getLevelConfig(idx);
      setLevelIdx(idx);

      cancelPendingRemoval();
      const newBoard = generateBoard(config);
      setBoard(newBoard);
      setSelectedCell(null);
      setActivePath(null);
      setPairsLeft((config.rows * config.cols) / 2);
      setTimeLeft(config.timeLimit);
      if (typeof initialHints === 'number') {
        setHintsLeft(initialHints);
      } else if (idx === 0) {
        setHintsLeft(INITIAL_HINTS);
      }
      setShufflesLeft(INITIAL_SHUFFLES);
      setCombo(0);
      setScore(carryOverScore);
      setStatus('ready');
    },
    [cancelPendingRemoval]
  );

  // ── 2. Start / Reset Level ──────────────────────────────────────────
  const startLevel = useCallback(
    (targetLevelIdx: number, carryOverScore = 0, initialHints?: number) => {
      const idx = Math.max(0, targetLevelIdx);
      const config = getLevelConfig(idx);
      setLevelIdx(idx);

      // A pair still bursting on the old board must not be removed from the new one.
      cancelPendingRemoval();
      const newBoard = generateBoard(config);
      setBoard(newBoard);
      setSelectedCell(null);
      setActivePath(null);
      setPairsLeft((config.rows * config.cols) / 2);
      setTimeLeft(config.timeLimit);
      if (typeof initialHints === 'number') {
        setHintsLeft(initialHints);
      } else if (idx === 0) {
        setHintsLeft(INITIAL_HINTS);
      }
      setShufflesLeft(INITIAL_SHUFFLES);
      setCombo(0);
      setScore(carryOverScore);
      setStatus('playing');
      showNotification({ key: 'levelStart', level: config.level }, 2500);
    },
    [showNotification, cancelPendingRemoval]
  );

  // Initialize: if saved progress exists, prepare standby state; else start Level 1
  useEffect(() => {
    const saved = loadPikachuProgress(initialUserIdRef.current);
    if (saved) {
      setSavedProgress(saved);
      prepareLevel(saved.nextLevelIdx, saved.score, saved.hintsLeft);
    } else {
      startLevel(0, 0);
    }

    return () => {
      if (comboTimerRef.current) clearTimeout(comboTimerRef.current);
      if (hintTimeoutRef.current) clearTimeout(hintTimeoutRef.current);
      if (messageTimeoutRef.current) clearTimeout(messageTimeoutRef.current);
      cancelPendingRemoval();
    };
  }, [startLevel, prepareLevel, cancelPendingRemoval]);

  // ── 2. Countdown Timer ──────────────────────────────────────────────
  useEffect(() => {
    if (status !== 'playing') return;

    const timer = setInterval(() => {
      const next = timeLeftRef.current - 1;
      if (next <= 0) {
        clearInterval(timer);
        // A level clear that already landed wins over a late tick.
        if (statusRef.current !== 'playing') return;
        timeLeftRef.current = 0;
        setTimeLeft(0);
        setStatus('game_over');
        playGameOverSound(isMuted);
        return;
      }
      timeLeftRef.current = next;
      setTimeLeft(next);
    }, 1000);

    return () => clearInterval(timer);
  }, [status, isMuted]);

  // ── 3. Reset Combo Timer on inactivity ──────────────────────────────
  const resetComboTimer = useCallback(() => {
    if (comboTimerRef.current) clearTimeout(comboTimerRef.current);
    comboTimerRef.current = setTimeout(() => {
      setCombo(0);
    }, COMBO_WINDOW_MS);
  }, []);

  // ── 4. Cell Click / Selection Logic ─────────────────────────────────
  const selectCell = useCallback(
    (cell: Cell) => {
      if (status !== 'playing' || activePath !== null) return;
      if (!cell.tile) return; // Cannot select empty cell

      // Clear previous hints
      setBoard((prev) =>
        prev.map((r) => r.map((c) => (c.isHinted ? { ...c, isHinted: false } : c)))
      );

      // If nothing was previously selected:
      if (!selectedCell) {
        setSelectedCell(cell);
        setBoard((prev) =>
          prev.map((r) =>
            r.map((c) => ({
              ...c,
              isSelected: c.r === cell.r && c.c === cell.c,
            }))
          )
        );
        playSelectSound(isMuted);
        return;
      }

      // If clicking the exact same cell -> deselect
      if (selectedCell.r === cell.r && selectedCell.c === cell.c) {
        setSelectedCell(null);
        setBoard((prev) =>
          prev.map((r) => r.map((c) => ({ ...c, isSelected: false })))
        );
        playSelectSound(isMuted);
        return;
      }

      // If types do NOT match:
      if (selectedCell.tile?.type !== cell.tile.type) {
        // Change selection to the newly clicked cell
        setSelectedCell(cell);
        setBoard((prev) =>
          prev.map((r) =>
            r.map((c) => ({
              ...c,
              isSelected: c.r === cell.r && c.c === cell.c,
            }))
          )
        );
        playSelectSound(isMuted);
        return;
      }

      // ── Both cells match in type! Check path: ───────────────────────
      const pathResult = findOnetPath(board, selectedCell, cell);

      if (!pathResult.valid) {
        playErrorSound(isMuted);
        // Switch selection to new cell
        setSelectedCell(cell);
        setBoard((prev) =>
          prev.map((r) =>
            r.map((c) => ({
              ...c,
              isSelected: c.r === cell.r && c.c === cell.c,
            }))
          )
        );
        return;
      }

      // ── Valid Match! ────────────────────────────────────────────────
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      setMaxCombo((prev) => Math.max(prev, nextCombo));
      resetComboTimer();
      playMatchSound(nextCombo, isMuted);

      // Calculate score with combo multiplier
      const comboMultiplier = 1 + (nextCombo - 1) * 0.25;
      const points = Math.round(BASE_MATCH_SCORE * comboMultiplier);
      setScore((s) => s + points);

      // Display path animation
      setActivePath(pathResult.path);

      // Mark the matched pair as removing. Tiles are found by id, not by position: the board
      // may change under the burst, and a position can then hold another tile.
      const removedIds = new Set<string>([cell.tile.id]);
      if (selectedCell.tile) removedIds.add(selectedCell.tile.id);
      setBoard((prev) =>
        prev.map((r) =>
          r.map((c) =>
            c.tile && removedIds.has(c.tile.id) ? { ...c, isRemoving: true, isSelected: false } : c
          )
        )
      );

      setSelectedCell(null);

      // After electrical burst (~300ms), remove tiles and apply gravity
      cancelPendingRemoval();
      removalTimerRef.current = setTimeout(() => {
        removalTimerRef.current = null;
        setActivePath(null);

        // The clock ran out during the burst: the run is over, keep game_over.
        if (statusRef.current === 'game_over') return;

        let updated = copyBoard(boardRef.current);
        for (const row of updated) {
          for (const c of row) {
            if (c.tile && removedIds.has(c.tile.id)) c.tile = null;
            c.isRemoving = false;
          }
        }

        // Apply level-specific gravity
        if (currentConfig.gravity !== 'none') {
          updated = applyGravity(updated, currentConfig.gravity);
        }

        const remainingPairs = pairsLeft - 1;
        setPairsLeft(remainingPairs);

        if (remainingPairs <= 0) {
          // Level Cleared!
          playLevelUpSound(isMuted);
          // Award time bonus: 10 points per remaining second
          const timeBonus = timeLeftRef.current * 10;
          setScore((s) => s + timeBonus + 500);
          if (levelIdx === LEVELS.length - 1) {
            setStatus('victory');
          } else {
            setStatus('level_cleared');
          }
        } else {
          // Check if moves are still possible
          const available = findAvailableMove(updated);
          if (!available) {
            // Auto-shuffle if locked
            showNotification({ key: 'autoShuffle' }, 2000);
            playShuffleSound(isMuted);
            updated = shuffleBoard(updated);
          }
        }

        setBoard(updated);
      }, 300);
    },
    [
      status,
      activePath,
      selectedCell,
      board,
      combo,
      resetComboTimer,
      isMuted,
      currentConfig,
      pairsLeft,
      levelIdx,
      showNotification,
      cancelPendingRemoval,
    ]
  );

  // ── 5. Use Hint ─────────────────────────────────────────────────────
  const useHint = useCallback(() => {
    if (status !== 'playing' || hintsLeft <= 0 || removalTimerRef.current) return;

    const available = findAvailableMove(board);
    if (!available) {
      // If no moves, force shuffle
      showNotification({ key: 'noMoves' }, 1500);
      playShuffleSound(isMuted);
      setBoard((prev) => shuffleBoard(prev));
      return;
    }

    setHintsLeft((h) => h - 1);
    playHintSound(isMuted);

    const { p1, p2 } = available;
    setBoard((prev) =>
      prev.map((r) =>
        r.map((c) => ({
          ...c,
          isHinted: (c.r === p1.r && c.c === p1.c) || (c.r === p2.r && c.c === p2.c),
        }))
      )
    );

    // Auto clear hint after 3.5s
    if (hintTimeoutRef.current) clearTimeout(hintTimeoutRef.current);
    hintTimeoutRef.current = setTimeout(() => {
      setBoard((prev) =>
        prev.map((r) => r.map((c) => (c.isHinted ? { ...c, isHinted: false } : c)))
      );
    }, 3500);
  }, [status, hintsLeft, board, showNotification, isMuted]);

  // ── 6. Use Shuffle ──────────────────────────────────────────────────
  const useShuffle = useCallback(() => {
    if (status !== 'playing' || shufflesLeft <= 0 || removalTimerRef.current) return;

    setShufflesLeft((s) => s - 1);
    playShuffleSound(isMuted);
    setSelectedCell(null);
    setBoard((prev) => shuffleBoard(prev));
    showNotification({ key: 'reshuffled' }, 1500);
  }, [status, shufflesLeft, isMuted, showNotification]);

  // ── 7. Pause / Resume / Mute Controls ───────────────────────────────
  const togglePause = useCallback(() => {
    setStatus((prev) => (prev === 'playing' ? 'paused' : prev === 'paused' ? 'playing' : prev));
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => !prev);
  }, []);

  const nextLevel = useCallback(() => {
    startLevel(levelIdx + 1, score);
  }, [levelIdx, score, startLevel]);

  const restartGame = useCallback(() => {
    startLevel(0, 0);
  }, [startLevel]);

  const resumeSavedGame = useCallback(
    (customSave?: PikachuSaveData) => {
      const target = customSave || savedProgress;
      if (!target) {
        startLevel(0, 0);
        return;
      }
      startLevel(target.nextLevelIdx, target.score, target.hintsLeft);
      showNotification({ key: 'resumed', level: target.nextLevelIdx + 1 }, 2500);
    },
    [savedProgress, startLevel, showNotification]
  );

  const startNewGame = useCallback(() => {
    setSavedProgress(null);
    startLevel(0, 0, INITIAL_HINTS);
  }, [startLevel]);

  return {
    levelConfig: currentConfig,
    levelIdx,
    board,
    selectedCell,
    activePath,
    score,
    pairsLeft,
    timeLeft,
    combo,
    maxCombo,
    hintsLeft,
    shufflesLeft,
    isMuted,
    status,
    message,
    savedProgress,
    setSavedProgress,
    selectCell,
    useHint,
    useShuffle,
    togglePause,
    toggleMute,
    nextLevel,
    restartGame,
    startLevel,
    prepareLevel,
    resumeSavedGame,
    startNewGame,
    setStatus,
    showNotification,
  };
}
