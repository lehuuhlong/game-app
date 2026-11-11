'use client';

import { useEffect, useState, useMemo, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/components/auth';
import { useGameSession } from '@/hooks/useGameSession';
import { Difficulty } from './types';
import { generateRandomPuzzle } from './puzzles';
import { useNonogramEngine } from './useNonogramEngine';
import * as Sounds from './sounds';

// ── Difficulty Configurations ──────────────────────────────────────────────────

interface DifficultyConfig {
  label: string;
  size: string;
  gridDim: number;
  description: string;
  estTime: string;
  gradient: string;
  activeBorder: string;
  badgeBg: string;
  accentText: string;
  accentColor: string;
}

const DIFFICULTY_CONFIG: Record<Difficulty, DifficultyConfig> = {
  EASY: {
    label: 'Easy',
    size: '5×5',
    gridDim: 5,
    description: 'Quick & breezy 5×5 matrix. Perfect for beginners and fast arcade solves.',
    estTime: '~1 min',
    gradient: 'from-emerald-500 to-teal-600',
    activeBorder: 'border-emerald-500 shadow-emerald-500/25',
    badgeBg: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
    accentText: 'text-emerald-400',
    accentColor: '#10b981',
  },
  MEDIUM: {
    label: 'Medium',
    size: '10×10',
    gridDim: 10,
    description: 'Balanced 10×10 grid. Satisfying tactical deduction with multi-cell lines.',
    estTime: '~3-5 min',
    gradient: 'from-sky-500 to-blue-600',
    activeBorder: 'border-sky-500 shadow-sky-500/25',
    badgeBg: 'bg-sky-500/20 text-sky-400 border-sky-500/30',
    accentText: 'text-sky-400',
    accentColor: '#38bdf8',
  },
  HARD: {
    label: 'Hard',
    size: '15×15',
    gridDim: 15,
    description: 'Advanced 15×15 matrix. Deep logical cross-referencing for puzzle veterans.',
    estTime: '~8-12 min',
    gradient: 'from-purple-500 to-rose-600',
    activeBorder: 'border-purple-500 shadow-purple-500/25',
    badgeBg: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
    accentText: 'text-purple-400',
    accentColor: '#a855f7',
  },
};

// ── Helper: Format MM:SS ───────────────────────────────────────────────────────

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

// ── Level Select Screen Component ──────────────────────────────────────────────

interface LevelSelectScreenProps {
  selectedDifficulty: Difficulty;
  onSelectDifficulty: (diff: Difficulty) => void;
  onStart: () => void;
  onShowRules: () => void;
  isMuted: boolean;
  onToggleSound: () => void;
  bestTimes: Record<Difficulty, number>;
}

function LevelSelectScreen({
  selectedDifficulty,
  onSelectDifficulty,
  onStart,
  onShowRules,
  isMuted,
  onToggleSound,
  bestTimes,
}: LevelSelectScreenProps) {
  const currentCfg = DIFFICULTY_CONFIG[selectedDifficulty];

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -16 }}
      transition={{ duration: 0.3 }}
      className="flex flex-col items-center w-full max-w-2xl mx-auto py-6 px-4"
    >
      {/* Title & Badge */}
      <div className="text-center mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent/15 border border-accent/30 text-accent text-xs font-bold mb-3 shadow-xs">
          <span>✨</span>
          <span>NEON LOGIC PUZZLE</span>
        </div>
        <h1 className="text-4xl sm:text-5xl font-black text-foreground tracking-tight">
          Neon <span className="text-accent">Nonogram</span>
        </h1>
        <p className="text-foreground-secondary mt-2 text-sm sm:text-base max-w-md mx-auto">
          Deduce numerical clues to illuminate the neon matrix & reveal hidden pixel art
        </p>
      </div>

      {/* Difficulty Selection Cards */}
      <div className="w-full space-y-3 mb-8">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-bold uppercase tracking-widest text-foreground-muted">
            Select Difficulty
          </span>
          <span className="text-xs text-foreground-muted">3 Lives Per Game</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          {(['EASY', 'MEDIUM', 'HARD'] as Difficulty[]).map((diff) => {
            const cfg = DIFFICULTY_CONFIG[diff];
            const isSelected = selectedDifficulty === diff;
            const bestTime = bestTimes[diff];

            return (
              <button
                key={diff}
                type="button"
                onClick={() => onSelectDifficulty(diff)}
                className={`relative flex flex-col text-left p-4 rounded-2xl border transition-all duration-200 cursor-pointer focus:outline-none ${
                  isSelected
                    ? `border-transparent bg-gradient-to-br ${cfg.gradient} text-white shadow-xl ${cfg.activeBorder} scale-[1.02]`
                    : 'border-border/80 bg-surface/90 text-foreground hover:bg-surface-hover hover:border-foreground-muted'
                }`}
              >
                {/* Header: Label + Size badge */}
                <div className="flex items-center justify-between w-full mb-2">
                  <span className="text-lg font-black tracking-tight">{cfg.label}</span>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-md font-mono font-bold border ${
                      isSelected
                        ? 'bg-white/20 border-white/30 text-white'
                        : `${cfg.badgeBg}`
                    }`}
                  >
                    {cfg.size}
                  </span>
                </div>

                {/* Description */}
                <p
                  className={`text-xs leading-relaxed mb-4 min-h-[36px] ${
                    isSelected ? 'text-white/85' : 'text-foreground-secondary'
                  }`}
                >
                  {cfg.description}
                </p>

                {/* Footer: Time Estimate + Best Time */}
                <div
                  className={`flex items-center justify-between text-[11px] pt-2.5 border-t ${
                    isSelected ? 'border-white/25 text-white/80' : 'border-border/60 text-foreground-muted'
                  }`}
                >
                  <span className="flex items-center gap-1 font-medium">
                    <span>⏱️</span>
                    <span>{cfg.estTime}</span>
                  </span>
                  <span className="flex items-center gap-1 font-mono font-bold">
                    <span>🏆</span>
                    <span>{bestTime > 0 ? formatTime(bestTime) : '--:--'}</span>
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Start Button */}
      <button
        type="button"
        onClick={onStart}
        className={`w-full max-w-sm h-14 rounded-2xl bg-gradient-to-r ${currentCfg.gradient} text-white font-extrabold text-lg shadow-xl shadow-accent/25 hover:brightness-110 hover:-translate-y-0.5 active:translate-y-0 active:scale-98 transition-all cursor-pointer flex items-center justify-center gap-2 mb-6`}
      >
        <span>Play {currentCfg.label} ({currentCfg.size})</span>
        <span className="text-xl">➔</span>
      </button>

      {/* Mouse Guide Pill */}
      <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-foreground-secondary bg-surface/70 border border-border/80 rounded-2xl py-2.5 px-4 shadow-sm mb-6">
        <div className="flex items-center gap-1.5 font-medium">
          <span className="text-accent">🖱️ Left Click:</span>
          <span className="text-foreground">Fill Cell</span>
        </div>
        <span className="text-border">•</span>
        <div className="flex items-center gap-1.5 font-medium">
          <span className="text-rose-400">🖱️ Right Click:</span>
          <span className="text-foreground">Mark ✕</span>
        </div>
        <span className="text-border">•</span>
        <div className="flex items-center gap-1.5 font-medium">
          <span className="text-amber-400">❤️ 3 Lives:</span>
          <span className="text-foreground">Mistakes Shake</span>
        </div>
      </div>

      {/* Secondary Controls: How to Play & Sound */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onShowRules}
          className="px-3.5 py-2 rounded-xl border border-border bg-surface text-foreground-secondary hover:text-foreground hover:bg-surface-hover text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
        >
          <span>📖</span>
          <span>How to Play</span>
        </button>

        <button
          type="button"
          onClick={onToggleSound}
          className="px-3.5 py-2 rounded-xl border border-border bg-surface text-foreground-secondary hover:text-foreground hover:bg-surface-hover text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
        >
          <span>{isMuted ? '🔇' : '🔊'}</span>
          <span>Sound: {isMuted ? 'Off' : 'On'}</span>
        </button>
      </div>
    </motion.div>
  );
}

// ── Main GameNonogram Component ────────────────────────────────────────────────

export function GameNonogram() {
  const { user } = useAuth();
  const { startSession, ensureSessionToken, getElapsedDuration } = useGameSession('nonogram');

  const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty>('EASY');
  const [isMuted, setIsMuted] = useState(Sounds.getMuted());
  const [showRules, setShowRules] = useState(false);
  const [isShaking, setIsShaking] = useState(false);
  const scoreSavedRef = useRef(false);

  // Touch long-press handling for mobile devices to trigger Right Click (CROSS)
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const didLongPressRef = useRef(false);

  // Engine hook
  const {
    currentPuzzle,
    clues,
    grid,
    status,
    mistakes,
    mistakeTrigger,
    timer,
    score,
    stars,
    completedRows,
    completedCols,
    startNewGame,
    selectPuzzle,
    goToMenu,
    handlePointerDown,
    handlePointerEnter,
    handlePointerUp,
    restart,
  } = useNonogramEngine();

  // Locally updated best time upon win in current session
  const [localBestTime, setLocalBestTime] = useState<number | null>(null);

  // Best time mapping
  const bestTimes = useMemo<Record<Difficulty, number>>(() => {
    return {
      EASY: selectedDifficulty === 'EASY' && localBestTime !== null ? localBestTime : user?.nonogramBestEasy || 0,
      MEDIUM: selectedDifficulty === 'MEDIUM' && localBestTime !== null ? localBestTime : user?.nonogramBestMedium || 0,
      HARD: selectedDifficulty === 'HARD' && localBestTime !== null ? localBestTime : user?.nonogramBestHard || 0,
    };
  }, [user, selectedDifficulty, localBestTime]);

  const currentBestTime = bestTimes[selectedDifficulty];

  // Mistake vibration and visual feedback
  useEffect(() => {
    if (mistakeTrigger > 0) {
      setIsShaking(true);
      const timeout = setTimeout(() => setIsShaking(false), 450);
      return () => clearTimeout(timeout);
    }
  }, [mistakeTrigger]);

  // Global pointerup and mouseup to safely terminate dragging
  useEffect(() => {
    const handleUp = () => handlePointerUp();
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('mouseup', handleUp);
    return () => {
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('mouseup', handleUp);
    };
  }, [handlePointerUp]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;

      if (e.key.toLowerCase() === 'r') {
        restart();
      } else if (e.key === 'Escape' || e.key.toLowerCase() === 'm') {
        goToMenu();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [restart, goToMenu]);

  // Save score and match history when puzzle is won
  useEffect(() => {
    if (status !== 'WON') return;
    if (scoreSavedRef.current) return;
    scoreSavedRef.current = true;

    const currentUserId = user?.id;
    const currentUsername = user?.username;

    (async () => {
      try {
        const sessionToken = await ensureSessionToken(currentUserId, currentUsername);
        const elapsed = getElapsedDuration();

        await fetch('/api/matches', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            gameType: 'nonogram',
            sessionToken,
            players: [
              {
                userId: currentUserId,
                username: currentUsername || 'Guest',
                score,
                result: 'win',
              },
            ],
            duration: elapsed || timer,
          }),
        });

        if (currentUserId) {
          const res = await fetch(`/api/users/${currentUserId}/score`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              game: 'nonogram',
              level: selectedDifficulty.toLowerCase(),
              time: timer,
              score,
              sessionToken,
            }),
          });
          if (res.ok) {
            const data = await res.json();
            const updated =
              selectedDifficulty === 'EASY'
                ? data.nonogramBestEasy
                : selectedDifficulty === 'MEDIUM'
                ? data.nonogramBestMedium
                : data.nonogramBestHard;
            if (typeof updated === 'number') {
              setLocalBestTime(updated);
            }
          }
        }
      } catch (err) {
        console.error('Failed to submit Nonogram score:', err);
      }
    })();
  }, [
    status,
    score,
    user?.id,
    user?.username,
    timer,
    selectedDifficulty,
    ensureSessionToken,
    getElapsedDuration,
  ]);

  // Start game flow: start session, generate puzzle, start timer
  const handleStartGame = useCallback(
    (diff = selectedDifficulty) => {
      scoreSavedRef.current = false;
      startSession(user?.id, user?.username, true);
      startNewGame(diff);
    },
    [selectedDifficulty, startSession, user?.id, user?.username, startNewGame]
  );

  // Toggle audio
  const toggleSound = () => {
    const next = !isMuted;
    setIsMuted(next);
    Sounds.setMuted(next);
  };

  // Next puzzle action
  const handleNextPuzzle = () => {
    scoreSavedRef.current = false;
    startSession(user?.id, user?.username, true);
    const nextPuzzle = generateRandomPuzzle(selectedDifficulty);
    selectPuzzle(nextPuzzle);
  };

  // Switch difficulty in menu
  const handleSelectDifficulty = (diff: Difficulty) => {
    setSelectedDifficulty(diff);
    setLocalBestTime(null);
  };

  // Touch long press handlers for mobile
  const handleTouchStart = (r: number, c: number) => {
    didLongPressRef.current = false;
    longPressTimerRef.current = setTimeout(() => {
      didLongPressRef.current = true;
      handlePointerDown(r, c, true); // Trigger CROSS on long-press
    }, 350);
  };

  const handleTouchEnd = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  // Dynamic cell dimension configuration based on puzzle width
  const cellSizeConfig = useMemo(() => {
    if (currentPuzzle.width === 5) {
      return {
        cellWidth: 'w-14 sm:w-16 md:w-20',
        cellHeight: 'h-14 sm:h-16 md:h-20',
        cell: 'w-14 h-14 sm:w-16 sm:h-16 md:w-20 md:h-20',
        crossSize: 'text-2xl sm:text-3xl',
        colHeaderHeight: 'h-20 sm:h-24 md:h-28',
        rowHeaderWidth: 'w-16 sm:w-20 md:w-24',
        fontSize: 'text-sm sm:text-base',
      };
    }
    if (currentPuzzle.width === 10) {
      return {
        cellWidth: 'w-8 sm:w-10 md:w-12',
        cellHeight: 'h-8 sm:h-10 md:h-12',
        cell: 'w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12',
        crossSize: 'text-base sm:text-xl',
        colHeaderHeight: 'h-24 sm:h-28 md:h-32',
        rowHeaderWidth: 'w-20 sm:w-24 md:w-28',
        fontSize: 'text-xs sm:text-sm',
      };
    }
    return {
      cellWidth: 'w-6 sm:w-7 md:w-8',
      cellHeight: 'h-6 sm:h-7 md:h-8',
      cell: 'w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8',
      crossSize: 'text-xs sm:text-sm',
      colHeaderHeight: 'h-28 sm:h-32 md:h-36',
      rowHeaderWidth: 'w-24 sm:w-28 md:w-32',
      fontSize: 'text-[10px] sm:text-xs',
    };
  }, [currentPuzzle.width]);

  // If in MENU status, render Level Select Screen
  if (status === 'MENU') {
    return (
      <div className="flex flex-col items-center select-none w-full max-w-4xl mx-auto px-2">
        <LevelSelectScreen
          selectedDifficulty={selectedDifficulty}
          onSelectDifficulty={handleSelectDifficulty}
          onStart={() => handleStartGame(selectedDifficulty)}
          onShowRules={() => setShowRules(true)}
          isMuted={isMuted}
          onToggleSound={toggleSound}
          bestTimes={bestTimes}
        />

        {/* Rules Modal */}
        <AnimatePresence>
          {showRules && (
            <div className="fixed inset-0 bg-background/80 backdrop-blur-md flex items-center justify-center p-4 z-50">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="w-full max-w-md rounded-3xl border border-border bg-surface/95 backdrop-blur-xl p-6 sm:p-7 shadow-2xl"
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-black text-foreground flex items-center gap-2">
                    <span>📖</span> How to Play Neon Nonogram
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowRules(false)}
                    className="p-1.5 rounded-xl hover:bg-surface-hover text-foreground-muted hover:text-foreground text-sm cursor-pointer"
                  >
                    ✕
                  </button>
                </div>

                <div className="text-xs text-foreground-secondary space-y-3 leading-relaxed">
                  <p>
                    <strong>1. Objective:</strong> Use the numbers on each row and column to deduce and illuminate the correct neon cells, revealing a hidden pixel picture.
                  </p>
                  <p>
                    <strong>2. Clue Numbers:</strong> Each number represents a consecutive run of filled cells in that row or column. For example, <code className="px-1 rounded bg-surface-hover text-accent font-mono">3 1</code> means a group of 3 filled cells, followed by at least one empty cell, then 1 filled cell.
                  </p>
                  <p>
                    <strong>3. Controls:</strong>
                    <br />• <strong>Left Click / Drag:</strong> Fill cell with neon color.
                    <br />• <strong>Right Click / Drag:</strong> Mark cell with an ✕ (cross out empty cells).
                  </p>
                  <p>
                    <strong>4. Mistakes & Hearts:</strong> You start with 3 lives (❤️ ❤️ ❤️). An incorrect fill or cross costs 1 heart, shakes the board, and auto-corrects the cell. Game is lost if all 3 lives are depleted!
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowRules(false)}
                  className="mt-6 w-full py-3 rounded-2xl bg-accent hover:bg-accent-hover text-white font-bold text-xs transition-colors cursor-pointer"
                >
                  Got It, Let&apos;s Play!
                </button>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  // Active In-Game View (PLAYING, WON, LOST)
  return (
    <div
      onContextMenu={(e) => e.preventDefault()}
      className="flex flex-col items-center select-none w-full max-w-4xl mx-auto px-2"
    >
      {/* ── Compact In-Game Control Bar ───────────────────────────────── */}
      <div className="w-full flex flex-col gap-2.5 mb-4 p-3 sm:p-4 rounded-2xl border border-border/80 bg-surface/85 backdrop-blur-md shadow-lg">
        {/* Row 1: Back to Menu, Title & Global Quick Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {/* Return to Level Select Menu */}
            <button
              type="button"
              onClick={goToMenu}
              className="px-2.5 py-1.5 rounded-xl border border-border bg-surface text-foreground-secondary hover:text-foreground hover:bg-surface-hover text-xs font-bold transition-all cursor-pointer flex items-center gap-1 active:scale-95"
              title="Return to Level Selection (Esc)"
            >
              <span>‹</span>
              <span>Levels</span>
            </button>

            <div>
              <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-foreground flex items-center gap-2">
                Neon Nonogram
                <span className="text-xs px-2 py-0.5 rounded-full bg-accent/15 text-accent border border-accent/30 font-bold">
                  {DIFFICULTY_CONFIG[selectedDifficulty].label} ({currentPuzzle.width}×{currentPuzzle.height})
                </span>
              </h1>
            </div>
          </div>

          {/* Header Actions */}
          <div className="flex items-center gap-2">
            {/* New Random Puzzle */}
            <button
              type="button"
              onClick={handleNextPuzzle}
              className="px-2.5 py-1.5 rounded-xl border border-accent/40 bg-accent/10 hover:bg-accent/20 text-accent text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 active:scale-95 shadow-xs"
              title="Generate a new randomized puzzle"
            >
              <span>🎲</span>
              <span className="hidden sm:inline">New Puzzle</span>
            </button>

            {/* Reset / Restart */}
            <button
              type="button"
              onClick={restart}
              title="Restart Puzzle (R)"
              className="p-1.5 sm:p-2 rounded-xl border border-border bg-surface text-foreground-secondary hover:text-foreground hover:border-border-hover transition-colors cursor-pointer"
            >
              🔄
            </button>

            {/* Sound Toggle */}
            <button
              type="button"
              onClick={toggleSound}
              aria-label="Toggle Sound"
              className="p-1.5 sm:p-2 rounded-xl border border-border bg-surface text-foreground-secondary hover:text-foreground hover:border-border-hover transition-colors cursor-pointer"
            >
              {isMuted ? '🔇' : '🔊'}
            </button>

            {/* Rules */}
            <button
              type="button"
              onClick={() => setShowRules(true)}
              title="How to Play"
              className="p-1.5 sm:p-2 rounded-xl border border-border bg-surface text-foreground-secondary hover:text-foreground hover:border-border-hover transition-colors cursor-pointer"
            >
              ❓
            </button>
          </div>
        </div>

        {/* Row 2: Live HUD (Timer, Best Time, Hearts with Shake Animation) */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2.5 border-t border-border/60">
          {/* Mouse Controls Indicator */}
          <div className="hidden sm:flex items-center gap-2 text-[11px] text-foreground-muted">
            <span className="text-accent font-semibold">🖱️ Left: Fill</span>
            <span>•</span>
            <span className="text-rose-400 font-semibold">🖱️ Right: Mark ✕</span>
          </div>

          {/* Right Stats & Hearts */}
          <div className="flex items-center gap-2.5 ml-auto">
            {/* Timer */}
            <div className="flex items-center gap-1.5 rounded-xl border border-border/80 bg-background/60 px-2.5 py-1 shadow-xs">
              <span className="text-[11px] text-foreground-muted font-bold">⏱️</span>
              <span className="font-mono font-black text-xs text-foreground tabular-nums">
                {formatTime(timer)}
              </span>
            </div>

            {/* Best Time */}
            {currentBestTime > 0 && (
              <div
                className="flex items-center gap-1 rounded-xl border border-border/80 bg-background/60 px-2.5 py-1 shadow-xs"
                title="Your best clear time for this grid size"
              >
                <span className="text-[11px] text-amber-400 font-bold">🏆</span>
                <span className="font-mono font-bold text-xs text-foreground-secondary tabular-nums">
                  {formatTime(currentBestTime)}
                </span>
              </div>
            )}

            {/* Hearts / Lives with Visual Shake & Buzz Animation */}
            <motion.div
              animate={
                isShaking
                  ? {
                      scale: [1, 1.25, 0.95, 1.1, 1],
                      x: [-5, 5, -4, 4, -2, 2, 0],
                      transition: { duration: 0.45, ease: 'easeOut' },
                    }
                  : { scale: 1, x: 0 }
              }
              className={`relative flex items-center gap-1.5 rounded-xl border px-3 py-1 shadow-xs transition-colors duration-200 ${
                isShaking
                  ? 'border-rose-500 bg-rose-500/20 shadow-[0_0_20px_rgba(244,63,94,0.35)]'
                  : 'border-border/80 bg-background/60'
              }`}
            >
              {[0, 1, 2].map((idx) => {
                const isLost = idx < mistakes;
                const isJustLost = isShaking && idx === mistakes - 1;

                return (
                  <motion.span
                    key={idx}
                    animate={
                      isJustLost
                        ? {
                            scale: [1, 1.7, 0.6, 1],
                            rotate: [0, -20, 20, 0],
                            transition: { duration: 0.45 },
                          }
                        : {}
                    }
                    className={`text-sm transition-all duration-300 ${
                      isLost
                        ? 'opacity-20 scale-75 grayscale'
                        : 'opacity-100 scale-100 drop-shadow-[0_0_6px_rgba(244,63,94,0.6)]'
                    }`}
                  >
                    {isLost ? '🖤' : '❤️'}
                  </motion.span>
                );
              })}

              {/* Floating -1 Life Indicator */}
              <AnimatePresence>
                {isShaking && (
                  <motion.div
                    initial={{ opacity: 0, y: 0, scale: 0.8 }}
                    animate={{ opacity: 1, y: -22, scale: 1 }}
                    exit={{ opacity: 0, y: -30 }}
                    transition={{ duration: 0.45 }}
                    className="absolute -top-1 left-1/2 -translate-x-1/2 pointer-events-none px-2 py-0.5 rounded-full bg-rose-500 text-white font-black text-[10px] tracking-wide whitespace-nowrap shadow-lg shadow-rose-500/50"
                  >
                    -1 LIFE!
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </div>
        </div>
      </div>

      {/* ── Main Expansive Nonogram Board Container with Shake Animation ── */}
      <div className="w-full flex justify-center items-center overflow-x-auto py-2">
        <motion.div
          animate={
            isShaking
              ? {
                  x: [-6, 6, -5, 5, -3, 3, 0],
                  transition: { duration: 0.45, ease: 'easeInOut' },
                }
              : { x: 0 }
          }
          className={`rounded-3xl border bg-surface/90 backdrop-blur-xl p-4 sm:p-7 shadow-2xl flex flex-col items-center min-w-fit transition-all duration-200 ${
            isShaking
              ? 'border-rose-500/80 shadow-[0_0_35px_rgba(244,63,94,0.35)]'
              : 'border-border/90'
          }`}
        >
          {/* Top Row: Column Clues aligned with Grid */}
          <div className="flex">
            {/* Top-Left Corner Box (Blank) */}
            <div
              className={`${cellSizeConfig.rowHeaderWidth} ${cellSizeConfig.colHeaderHeight} flex items-end justify-end pb-2 pr-2 border-r-2 border-b-2 border-border/80 shrink-0`}
            >
              <span className="text-[10px] sm:text-xs text-foreground-muted font-extrabold uppercase tracking-wider">
                R \ C
              </span>
            </div>

            {/* Column Clues Header */}
            <div className="flex border-b-2 border-border/80">
              {clues.colClues.map((colGroup, cIdx) => {
                const isColCompleted = completedCols.has(cIdx);
                const isGroupBorder = (cIdx + 1) % 5 === 0 && cIdx + 1 < currentPuzzle.width;

                return (
                  <div
                    key={cIdx}
                    className={`flex flex-col items-center justify-end pb-1.5 sm:pb-2 ${cellSizeConfig.cellWidth} ${
                      cellSizeConfig.colHeaderHeight
                    } shrink-0 ${
                      isGroupBorder
                        ? 'border-r-2 border-accent/40'
                        : 'border-r border-border/40'
                    } ${isColCompleted ? 'opacity-35' : 'opacity-100'} transition-opacity`}
                  >
                    {colGroup.map((val, numIdx) => (
                      <span
                        key={numIdx}
                        className={`${cellSizeConfig.fontSize} font-mono font-black leading-tight ${
                          isColCompleted ? 'line-through text-foreground-muted' : 'text-foreground'
                        }`}
                      >
                        {val}
                      </span>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Grid Rows: Row Clues + Cells */}
          {grid.map((rowArr, rIdx) => {
            const rowClueGroup = clues.rowClues[rIdx] || [0];
            const isRowCompleted = completedRows.has(rIdx);
            const isRowGroupBorder = (rIdx + 1) % 5 === 0 && rIdx + 1 < currentPuzzle.height;

            return (
              <div key={rIdx} className="flex">
                {/* Row Clue Header */}
                <div
                  className={`flex items-center justify-end gap-1 sm:gap-1.5 pr-2.5 border-r-2 border-border/80 shrink-0 ${
                    cellSizeConfig.rowHeaderWidth
                  } ${cellSizeConfig.cellHeight} ${
                    isRowGroupBorder
                      ? 'border-b-2 border-accent/40'
                      : 'border-b border-border/40'
                  } ${isRowCompleted ? 'opacity-35' : 'opacity-100'} transition-opacity`}
                >
                  {rowClueGroup.map((val, numIdx) => (
                    <span
                      key={numIdx}
                      className={`${cellSizeConfig.fontSize} font-mono font-black leading-none ${
                        isRowCompleted ? 'line-through text-foreground-muted' : 'text-foreground'
                      }`}
                    >
                      {val}
                    </span>
                  ))}
                </div>

                {/* Cells in Row */}
                <div className="flex">
                  {rowArr.map((cellState, cIdx) => {
                    const isColGroupBorder =
                      (cIdx + 1) % 5 === 0 && cIdx + 1 < currentPuzzle.width;
                    const isFilled = cellState === 1;
                    const isCrossed = cellState === 2;

                    return (
                      <div
                        key={cIdx}
                        onTouchStart={() => handleTouchStart(rIdx, cIdx)}
                        onTouchEnd={handleTouchEnd}
                        onTouchCancel={handleTouchEnd}
                        onPointerDown={(e) => {
                          if (didLongPressRef.current) {
                            didLongPressRef.current = false;
                            return;
                          }
                          e.preventDefault();
                          // Button 0 = Left click (FILL), Button 2 = Right click (CROSS)
                          if (e.button === 0 || e.button === 2) {
                            handlePointerDown(rIdx, cIdx, e.button === 2);
                          }
                        }}
                        onPointerEnter={() => handlePointerEnter(rIdx, cIdx)}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          return false;
                        }}
                        className={`relative flex items-center justify-center cursor-pointer transition-all duration-150 shrink-0 ${
                          cellSizeConfig.cell
                        } ${
                          isColGroupBorder
                            ? 'border-r-2 border-accent/40'
                            : 'border-r border-border/40'
                        } ${
                          isRowGroupBorder
                            ? 'border-b-2 border-accent/40'
                            : 'border-b border-border/40'
                        } ${
                          isFilled
                            ? 'rounded-lg z-10'
                            : 'bg-surface/20 hover:bg-surface-hover/80 active:bg-surface-hover'
                        }`}
                        style={{
                          backgroundColor: isFilled ? currentPuzzle.accentColor : undefined,
                          boxShadow: isFilled
                            ? `0 0 16px ${currentPuzzle.glowColor}, inset 0 0 8px rgba(255,255,255,0.25)`
                            : undefined,
                        }}
                      >
                        {isCrossed && (
                          <span
                            className={`${cellSizeConfig.crossSize} text-rose-400 font-black select-none pointer-events-none drop-shadow-sm`}
                          >
                            ✕
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </motion.div>
      </div>

      {/* ── Subtitle Hints ────────────────────────────────────────────── */}
      <div className="w-full flex items-center justify-between text-[11px] text-foreground-muted mt-3 px-3">
        <div className="flex items-center gap-2">
          <span>Left Click: <strong className="text-foreground-secondary">Fill Cell</strong></span>
          <span>•</span>
          <span>Right Click: <strong className="text-foreground-secondary">Mark ✕</strong></span>
          <span>•</span>
          <span>Drag: <strong className="text-foreground-secondary">Continuous Paint</strong></span>
        </div>
        <div className="flex items-center gap-2">
          <kbd className="px-1.5 py-0.5 rounded border border-border bg-surface font-mono text-[10px]">
            R
          </kbd>
          <span>Restart</span>
          <span className="mx-1">•</span>
          <kbd className="px-1.5 py-0.5 rounded border border-border bg-surface font-mono text-[10px]">
            Esc
          </kbd>
          <span>Levels</span>
        </div>
      </div>

      {/* ── Victory Modal ──────────────────────────────────────────────── */}
      <AnimatePresence>
        {status === 'WON' && (
          <div className="fixed inset-0 bg-background/80 backdrop-blur-md flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ opacity: 0, scale: 0.88, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.88, y: 15 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="w-full max-w-md rounded-3xl border border-border/90 bg-surface/95 backdrop-blur-2xl p-7 shadow-2xl flex flex-col items-center text-center"
            >
              {/* Glowing Pixel Art Avatar */}
              <div
                className="w-20 h-20 rounded-3xl flex items-center justify-center text-4xl mb-3 shadow-2xl animate-pulse"
                style={{
                  backgroundColor: currentPuzzle.accentColor,
                  boxShadow: `0 0 35px ${currentPuzzle.glowColor}`,
                }}
              >
                {currentPuzzle.icon}
              </div>

              <h2 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight mb-1">
                {currentPuzzle.title} Solved!
              </h2>
              <p className="text-xs text-foreground-secondary mb-3 max-w-xs">
                You have successfully revealed the hidden Neon Pixel art!
              </p>

              {/* New Record Banner */}
              {(currentBestTime === 0 || timer <= currentBestTime) && (
                <div className="mb-4 px-3.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-400 font-black text-xs flex items-center gap-1.5 animate-pulse shadow-xs">
                  <span>🏆</span>
                  <span>NEW FASTEST TIME!</span>
                </div>
              )}

              {/* Stars Animation */}
              <div className="flex items-center gap-2 text-3xl mb-5">
                {[1, 2, 3].map((starIdx) => (
                  <span
                    key={starIdx}
                    className={`transition-transform duration-300 ${
                      starIdx <= stars ? 'text-amber-400 scale-110 drop-shadow-md' : 'text-border/60'
                    }`}
                  >
                    ★
                  </span>
                ))}
              </div>

              {/* Stats Card */}
              <div className="w-full grid grid-cols-3 gap-2.5 mb-6">
                <div className="rounded-2xl border border-border/80 bg-surface-hover/70 p-3">
                  <span className="text-[10px] uppercase font-bold text-foreground-muted block mb-1">
                    Time
                  </span>
                  <span className="text-base font-black text-foreground font-mono">
                    {formatTime(timer)}
                  </span>
                </div>

                <div className="rounded-2xl border border-border/80 bg-surface-hover/70 p-3">
                  <span className="text-[10px] uppercase font-bold text-foreground-muted block mb-1">
                    Mistakes
                  </span>
                  <span className="text-base font-black text-foreground font-mono">
                    {mistakes} / 3
                  </span>
                </div>

                <div className="rounded-2xl border border-border/80 bg-surface-hover/70 p-3">
                  <span className="text-[10px] uppercase font-bold text-foreground-muted block mb-1">
                    Score
                  </span>
                  <span className="text-base font-black text-accent tabular-nums">
                    {score}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="w-full flex flex-col gap-2.5">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={restart}
                    className="flex-1 py-3 rounded-2xl border border-border bg-surface hover:bg-surface-hover text-foreground font-bold text-xs transition-all cursor-pointer"
                  >
                    Play Again
                  </button>
                  <button
                    type="button"
                    onClick={handleNextPuzzle}
                    className="flex-1 py-3 rounded-2xl bg-gradient-to-r from-sky-400 via-blue-500 to-indigo-600 text-white font-bold text-xs shadow-xl shadow-blue-500/25 hover:opacity-95 active:scale-95 transition-all cursor-pointer"
                  >
                    Next Puzzle ➔
                  </button>
                </div>
                <button
                  type="button"
                  onClick={goToMenu}
                  className="w-full py-2.5 rounded-2xl border border-border/80 bg-surface/60 hover:bg-surface text-foreground-secondary hover:text-foreground text-xs font-semibold transition-all cursor-pointer"
                >
                  Change Level
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {/* ── Game Over Modal (Lost 3 Lives) ─────────────────────────────── */}
        {status === 'LOST' && (
          <div className="fixed inset-0 bg-background/85 backdrop-blur-md flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="w-full max-w-sm rounded-3xl border border-border/90 bg-surface/95 backdrop-blur-2xl p-7 shadow-2xl flex flex-col items-center text-center"
            >
              <span className="text-5xl mb-3 animate-bounce">💥</span>
              <h3 className="text-2xl font-black text-foreground tracking-tight mb-1">
                Out of Lives!
              </h3>
              <p className="text-xs text-foreground-secondary mb-6 leading-relaxed">
                You made 3 mistakes in this puzzle. Review the board or start fresh with a new matrix!
              </p>

              <div className="w-full flex flex-col gap-2.5">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={restart}
                    className="flex-1 py-3 rounded-2xl border border-border bg-surface hover:bg-surface-hover text-foreground font-bold text-xs transition-all cursor-pointer"
                  >
                    Try Again
                  </button>
                  <button
                    type="button"
                    onClick={handleNextPuzzle}
                    className="flex-1 py-3 rounded-2xl bg-accent text-white font-bold text-xs hover:bg-accent-hover active:scale-95 transition-all cursor-pointer shadow-md"
                  >
                    New Puzzle ➔
                  </button>
                </div>
                <button
                  type="button"
                  onClick={goToMenu}
                  className="w-full py-2.5 rounded-2xl border border-border/80 bg-surface/60 hover:bg-surface text-foreground-secondary hover:text-foreground text-xs font-semibold transition-all cursor-pointer"
                >
                  Change Level
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {/* ── How to Play Modal ──────────────────────────────────────────── */}
        {showRules && (
          <div className="fixed inset-0 bg-background/80 backdrop-blur-md flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md rounded-3xl border border-border bg-surface/95 backdrop-blur-xl p-6 sm:p-7 shadow-2xl"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-black text-foreground flex items-center gap-2">
                  <span>📖</span> How to Play Neon Nonogram
                </h3>
                <button
                  type="button"
                  onClick={() => setShowRules(false)}
                  className="p-1.5 rounded-xl hover:bg-surface-hover text-foreground-muted hover:text-foreground text-sm cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="text-xs text-foreground-secondary space-y-3 leading-relaxed">
                <p>
                  <strong>1. Objective:</strong> Use the numbers on each row and column to deduce and illuminate the correct neon cells, revealing a hidden pixel picture.
                </p>
                <p>
                  <strong>2. Clue Numbers:</strong> Each number represents a consecutive run of filled cells in that row or column. For example, <code className="px-1 rounded bg-surface-hover text-accent font-mono">3 1</code> means a group of 3 filled cells, followed by at least one empty cell, then 1 filled cell.
                </p>
                <p>
                  <strong>3. Controls:</strong>
                  <br />• <strong>Left Click / Drag:</strong> Fill cell with neon color.
                  <br />• <strong>Right Click / Drag:</strong> Mark cell with an ✕ (cross out empty cells).
                </p>
                <p>
                  <strong>4. Mistakes & Hearts:</strong> You start with 3 lives (❤️ ❤️ ❤️). An incorrect fill or cross costs 1 heart, shakes the board, and auto-corrects the cell. Game is lost if all 3 lives are depleted!
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowRules(false)}
                className="mt-6 w-full py-3 rounded-2xl bg-accent hover:bg-accent-hover text-white font-bold text-xs transition-colors cursor-pointer"
              >
                Got It, Let&apos;s Play!
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
