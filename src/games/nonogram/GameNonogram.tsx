'use client';

import { useEffect, useState, useMemo, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/components/auth';
import { useGameSession } from '@/hooks/useGameSession';
import { Difficulty } from './types';
import { encodeFilled } from './scoring';
import { localSeed } from '@/lib/seededRandom';
import { useDailyMode } from '@/components/daily/DailyContext';
import { useNonogramEngine } from './useNonogramEngine';
import * as Sounds from './sounds';
import { SegmentPill } from '@/components/wall/Segment';
import { FOCUS, LABEL } from '@/components/wall/ui';
import { PenArrow } from '@/components/notebook/doodles';
import { Glyph } from '@/components/notebook/Glyph';

// ── Difficulty Configurations (Unified Gentle Solid Palette, No Gradients) ───

interface DifficultyConfig {
  label: string;
  size: string;
  gridDim: number;
  description: string;
  estTime: string;
}

const DIFFICULTY_CONFIG: Record<Difficulty, DifficultyConfig> = {
  EASY: {
    label: 'Easy',
    size: '5×5',
    gridDim: 5,
    description: 'Quick & breezy 5×5 matrix. Perfect for beginners and fast arcade solves.',
    estTime: '~1 min',
  },
  MEDIUM: {
    label: 'Medium',
    size: '10×10',
    gridDim: 10,
    description: 'Balanced 10×10 grid. Satisfying tactical deduction with multi-cell lines.',
    estTime: '~3-5 min',
  },
  HARD: {
    label: 'Hard',
    size: '15×15',
    gridDim: 15,
    description: 'Advanced 15×15 matrix. Deep logical cross-referencing for puzzle veterans.',
    estTime: '~8-12 min',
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

/** Pen-drawn HUD icons (no emoji in controls). */
const SVG = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const;

function SoundIcon({ muted }: { muted: boolean }) {
  return (
    <svg {...SVG} width={16} height={16}>
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
      {muted ? <path d="m16 9.5 5 5m0-5-5 5" /> : <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />}
    </svg>
  );
}

function HelpIcon() {
  return (
    <svg {...SVG} width={16} height={16}>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.6 9.3a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.1-2.4 3.6M12 17h.01" />
    </svg>
  );
}

function ClockGlyph() {
  return (
    <svg {...SVG} width={13} height={13}>
      <circle cx="12" cy="13.5" r="7.5" />
      <path d="M10 3h4M12 3v3M12 13.5V10" />
    </svg>
  );
}

function TrophyGlyph() {
  return (
    <svg {...SVG} width={13} height={13}>
      <path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7" />
    </svg>
  );
}

function HeartGlyph({ lost }: { lost: boolean }) {
  return (
    <svg {...SVG} width={15} height={15} strokeWidth={1.8}>
      <path
        d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"
        fill={lost ? 'none' : 'currentColor'}
      />
    </svg>
  );
}

function CloseGlyph() {
  return (
    <svg {...SVG} width={16} height={16} strokeWidth={2.2} aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

function StarGlyph() {
  return (
    <svg {...SVG} width={30} height={30} strokeWidth={1.4} aria-hidden="true">
      <path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8L12 3.2Z" fill="currentColor" />
    </svg>
  );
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
      className="flex flex-col items-center w-full max-w-2xl mx-auto py-8 px-4"
    >
      {/* Title (Badge removed as requested) */}
      <div className="text-center mb-8">
        <h1 className="font-hand text-[clamp(2.4rem,5vw,3.25rem)] font-bold leading-tight tracking-[-0.005em] text-accent">
          Neon <span className="text-pen">Nonogram</span>
        </h1>
        <p className="text-foreground-secondary mt-2 text-sm sm:text-base max-w-md mx-auto">
          Deduce numerical clues to illuminate the matrix & reveal lively pixel art
        </p>
      </div>

      {/* Difficulty Selection Cards (Unified Gentle Theme, No Gradients) */}
      <div className="w-full space-y-3 mb-8">
        <div className="flex items-center justify-between px-1">
          <span className={`${LABEL} text-pen`}>
            Select difficulty
          </span>
          <span className="font-hand text-[14px] font-bold text-foreground-muted">3 lives per game</span>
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
                aria-pressed={isSelected}
                className={`relative flex flex-col rounded-[6px] border bg-surface p-4 text-left shadow-surface-sm transition-[border-color,translate,rotate] duration-200 ${FOCUS} ${
                  isSelected
                    ? 'border-border-hover text-foreground -translate-y-0.5 -rotate-1'
                    : 'border-border text-foreground-secondary hover:border-border-hover hover:text-foreground'
                }`}
              >
                {/* The highlighter swipe slides to the chosen level (DESIGN.md "Sliding indicators") */}
                {isSelected && <SegmentPill id="nonogram-level" className="rounded-[6px] opacity-60" />}
                {/* Header: Label + Size badge */}
                <div className="relative mb-2 flex w-full items-center justify-between">
                  <span className="font-hand text-[22px] font-bold leading-none text-accent">{cfg.label}</span>
                  <span
                    className={`rounded-md border px-2 py-0.5 font-mono text-xs font-bold transition-colors ${
                      isSelected
                        ? 'border-accent bg-accent text-white'
                        : 'border-border bg-surface text-foreground-secondary'
                    }`}
                  >
                    {cfg.size}
                  </span>
                </div>

                {/* Description */}
                <p className="relative mb-4 min-h-[36px] text-xs leading-relaxed text-foreground-secondary">
                  {cfg.description}
                </p>

                {/* Footer: Time Estimate + Best Time */}
                <div className="relative flex items-center justify-between border-t border-dashed border-border pt-2.5 text-[11px] text-foreground-muted">
                  <span className="font-hand text-[13px] font-bold">
                    {cfg.estTime}
                  </span>
                  <span className="flex items-center gap-1 font-mono font-bold text-foreground-secondary">
                    <span className="font-hand text-[13px] font-bold text-pen">Best</span>
                    <span>{bestTime > 0 ? formatTime(bestTime) : '--:--'}</span>
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Start Button (Clean Solid Color, No Gradient) */}
      <button
        type="button"
        onClick={onStart}
        className={`btn-ink mb-6 h-14 w-full max-w-sm gap-2 text-[16px] ${FOCUS}`}
      >
        <span>Play {currentCfg.label} ({currentCfg.size})</span>
        <svg width="18" height="16" viewBox="0 0 26 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M1.5 8.5C8 7.2 15 7 23 8M18.5 3.3l5 4.7-5 4.7" />
        </svg>
      </button>

      {/* Mouse Guide Pill */}
      <div className="mb-6 flex flex-wrap items-center justify-center gap-3 rounded-[4px] bg-[rgb(255_219_51/0.3)] px-4 py-2.5 text-xs text-foreground-secondary">
        <div className="flex items-center gap-1.5 font-medium">
          <span className="font-semibold text-accent">Left click:</span>
          <span className="text-foreground">Fill Icon</span>
        </div>
        <span className="text-border">•</span>
        <div className="flex items-center gap-1.5 font-medium">
          <span className="font-semibold text-pen">Right click:</span>
          <span className="text-foreground">Cross out</span>
        </div>
        <span className="text-border">•</span>
        <div className="flex items-center gap-1.5 font-medium">
          <span className="font-semibold text-foreground">3 lives:</span>
          <span className="text-foreground">Mistakes Shake</span>
        </div>
      </div>

      {/* Secondary Controls: How to Play & Sound */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onShowRules}
          className={`btn-pencil h-9 min-h-9 gap-1.5 border-[1.5px] px-3.5 text-[13px] ${FOCUS}`}
        >
          <span>How to Play</span>
        </button>

        <button
          type="button"
          onClick={onToggleSound}
          className={`btn-pencil h-9 min-h-9 gap-1.5 border-[1.5px] px-3.5 text-[13px] ${FOCUS}`}
        >
          <span>Sound: {isMuted ? 'Off' : 'On'}</span>
        </button>
      </div>
    </motion.div>
  );
}

// ── Main GameNonogram Component ────────────────────────────────────────────────

export function GameNonogram() {
  const { user } = useAuth();
  const { startSession, ensureSessionToken, getElapsedDuration, getSeed, getSessionToken } = useGameSession('nonogram');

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
    hintsUsed,
    timer,
    score,
    stars,
    completedRows,
    completedCols,
    startNewGame,
    goToMenu,
    handlePointerDown,
    handlePointerEnter,
    handlePointerUp,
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

  // Daily Challenge (see the start effect below): the menu shows only once the player opens it.
  const daily = useDailyMode();
  const dailyStartedRef = useRef(false);
  const [menuOpened, setMenuOpened] = useState(false);
  const openMenu = useCallback(() => {
    setMenuOpened(true);
    goToMenu();
  }, [goToMenu]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;

      if (e.key === 'Escape' || e.key.toLowerCase() === 'm') {
        openMenu();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [openMenu]);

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
            gameData: {
              level: selectedDifficulty.toLowerCase(),
              time: timer,
              mistakes,
              hints: hintsUsed,
              filled: encodeFilled(grid),
            },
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
              mistakes,
              hints: hintsUsed,
              filled: encodeFilled(grid),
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
    mistakes,
    hintsUsed,
    grid,
  ]);

  const userRef = useRef(user);
  useEffect(() => {
    userRef.current = user;
  }, [user]);

  // Start game flow: a new run token, then a puzzle dealt from its seed (starts the timer)
  const handleStartGame = useCallback(
    async (diff = selectedDifficulty) => {
      scoreSavedRef.current = false;
      const u = userRef.current;
      await startSession(u?.id, u?.username, true);
      startNewGame(diff, getSeed() ?? localSeed());
    },
    [selectedDifficulty, startSession, startNewGame, getSeed]
  );

  // Daily Challenge: deal the day's picture at its fixed difficulty, skipping the level select.
  useEffect(() => {
    if (!daily || dailyStartedRef.current) return;
    dailyStartedRef.current = true;
    void handleStartGame(((daily.difficulty ?? 'medium').toUpperCase()) as Difficulty);
  }, [daily, handleStartGame]);

  // Signing in mid-game moves the run's token to the account (same run and seed).
  useEffect(() => {
    if (user?.id && getSessionToken()) startSession(user.id, user.username);
  }, [startSession, getSessionToken, user?.id, user?.username]);

  // Toggle audio
  const toggleSound = () => {
    const next = !isMuted;
    setIsMuted(next);
    Sounds.setMuted(next);
  };

  // Next puzzle action
  const handleNextPuzzle = () => {
    void handleStartGame(selectedDifficulty);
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
        iconSize: 'text-2xl sm:text-3xl md:text-4xl',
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
        iconSize: 'text-base sm:text-xl md:text-2xl',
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
      iconSize: 'text-xs sm:text-sm md:text-base',
      crossSize: 'text-xs sm:text-sm',
      colHeaderHeight: 'h-28 sm:h-32 md:h-36',
      rowHeaderWidth: 'w-24 sm:w-28 md:w-32',
      fontSize: 'text-[10px] sm:text-xs',
    };
  }, [currentPuzzle.width]);

  // If in MENU status, render Level Select Screen
  if (status === 'MENU') {
    if (daily && !menuOpened) {
      return <p className="py-24 text-center text-sm text-foreground-secondary">Dealing today’s picture…</p>;
    }
    return (
      <div className="flex flex-col items-center select-none w-full max-w-4xl mx-auto px-2">
        <LevelSelectScreen
          selectedDifficulty={selectedDifficulty}
          onSelectDifficulty={handleSelectDifficulty}
          onStart={() => void handleStartGame(selectedDifficulty)}
          onShowRules={() => setShowRules(true)}
          isMuted={isMuted}
          onToggleSound={toggleSound}
          bestTimes={bestTimes}
        />

        {/* Rules Modal */}
        <AnimatePresence>
          {showRules && (
            <div className="fixed inset-0 bg-[rgb(30_26_20/0.45)] backdrop-blur-[2px] flex items-center justify-center p-4 z-50">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                role="dialog"
                aria-modal="true"
                aria-label="How to play"
                className="sheet taped relative w-full max-w-md rounded-[6px] p-6 pt-7 sm:p-7 sm:pt-8 [--tape-rot:2deg]"
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-hand text-[1.5rem] font-bold leading-tight text-accent">
                    How to play
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowRules(false)}
                    aria-label="Close"
                    className={`flex h-9 w-9 items-center justify-center rounded-full text-foreground-muted transition-colors hover:bg-pen-light hover:text-pen ${FOCUS}`}
                  >
                    <CloseGlyph />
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
                    <br />• <strong>Left Click / Drag:</strong> Fill cell with lively icon.
                    <br />• <strong>Right Click / Drag:</strong> Mark a cell with a cross (rule out empty cells).
                  </p>
                  <p>
                    <strong>4. Mistakes & Hearts:</strong> You start with 3 hearts. An incorrect fill or cross costs 1 heart, shakes the board, and auto-corrects the cell. Game is lost if all 3 lives are depleted!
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
              onClick={openMenu}
              className="px-2.5 py-1.5 rounded-xl border border-border bg-surface text-foreground-secondary hover:text-foreground hover:bg-surface-hover text-xs font-bold transition-all cursor-pointer flex items-center gap-1 active:scale-95"
              title="Return to Level Selection (Esc)"
            >
              <span>‹</span>
              <span>Levels</span>
            </button>

            <div>
              <h1 className="flex items-center gap-2 font-hand text-lg font-bold text-accent sm:text-xl">
                Neon Nonogram
                <span className="text-xs px-2 py-0.5 rounded-full bg-accent/15 text-accent border border-accent/30 font-bold">
                  {DIFFICULTY_CONFIG[selectedDifficulty].label} ({currentPuzzle.width}×{currentPuzzle.height})
                </span>
              </h1>
            </div>
          </div>

          {/* Header Actions */}
          <div className="flex items-center gap-2">
            {/* Sound Toggle */}
            <button
              type="button"
              onClick={toggleSound}
              aria-label={isMuted ? 'Unmute sound' : 'Mute sound'}
              aria-pressed={isMuted}
              className={`flex h-9 w-9 items-center justify-center rounded-[8px] border border-border bg-surface text-foreground-secondary transition-colors hover:border-border-hover hover:text-foreground ${isMuted ? 'bg-pen-light text-pen' : ''} ${FOCUS}`}
            >
              <SoundIcon muted={isMuted} />
            </button>

            {/* Rules */}
            <button
              type="button"
              onClick={() => setShowRules(true)}
              title="How to Play"
              aria-label="How to play"
              className={`flex h-9 w-9 items-center justify-center rounded-[8px] border border-border bg-surface text-foreground-secondary transition-colors hover:border-border-hover hover:text-foreground ${FOCUS}`}
            >
              <HelpIcon />
            </button>
          </div>
        </div>

        {/* Row 2: Live HUD (Timer, Best Time, Hearts with Shake Animation) */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2.5 border-t border-border/60">
          {/* Mouse Controls Indicator */}
          <div className="hidden sm:flex items-center gap-2 text-[11px] text-foreground-muted">
            <span className="text-accent font-semibold">Left click: fill</span>
            <span aria-hidden="true">·</span>
            <span className="text-pen font-semibold">Right click: cross out</span>
          </div>

          {/* Right Stats & Hearts */}
          <div className="flex items-center gap-2.5 ml-auto">
            {/* Timer */}
            <div className="flex items-center gap-1.5 rounded-[6px] border-[1.5px] border-pen/55 bg-paper/60 px-2.5 py-1">
              <span className="text-accent">
                <ClockGlyph />
              </span>
              <span className="sr-only">Time </span>
              <span className="font-mono font-bold text-xs text-foreground tabular-nums">
                {formatTime(timer)}
              </span>
            </div>

            {/* Best Time */}
            {currentBestTime > 0 && (
              <div
                className="flex items-center gap-1 rounded-[6px] border-[1.5px] border-pen/55 bg-paper/60 px-2.5 py-1"
                title="Your best clear time for this grid size"
              >
                <span className="text-[#c48a0c]">
                  <TrophyGlyph />
                </span>
                <span className="sr-only">Best </span>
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
              role="img"
              aria-label={`${3 - mistakes} of 3 lives left`}
              className={`relative flex items-center gap-1.5 rounded-[6px] border px-3 py-1 shadow-surface-sm transition-colors duration-200 ${
                isShaking ? 'border-pen bg-pen-light' : 'border-border bg-surface'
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
                    className={`flex text-pen transition-all duration-300 ${
                      isLost ? 'opacity-30 scale-90' : 'opacity-100 scale-100'
                    }`}
                  >
                    <HeartGlyph lost={isLost} />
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
                    className="absolute -top-1 left-1/2 -translate-x-1/2 pointer-events-none rounded-[4px] bg-pen px-2 py-0.5 font-hand text-[12px] font-bold whitespace-nowrap text-white"
                  >
                    −1 life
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
                            ? 'rounded-lg z-10 bg-accent/20 border border-accent/50 shadow-sm'
                            : 'bg-surface/20 hover:bg-surface-hover/80 active:bg-surface-hover'
                        }`}
                      >
                        {/* Lively Fun Pixel Art Icon inside filled cell */}
                        {isFilled && (
                          <motion.span
                            initial={{ scale: 0, rotate: -15 }}
                            animate={{ scale: 1, rotate: 0 }}
                            transition={{ type: 'spring', damping: 14, stiffness: 350 }}
                            className={`${cellSizeConfig.iconSize} flex select-none pointer-events-none text-accent`}
                          >
                            <Glyph name={currentPuzzle.icon} className="h-[0.9em] w-[0.9em]" />
                          </motion.span>
                        )}

                        {/* Crossed X mark */}
                        {isCrossed && (
                          <motion.span
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            transition={{ duration: 0.12 }}
                            className={`${cellSizeConfig.crossSize} text-rose-400 font-black select-none pointer-events-none drop-shadow-sm`}
                          >
                            <Glyph name="close" strokeWidth={3} className="h-[0.8em] w-[0.8em]" />
                          </motion.span>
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
          <span>Left Click: <strong className="text-foreground-secondary">Fill Icon</strong></span>
          <span>•</span>
          <span>Right Click: <strong className="text-foreground-secondary">Cross Out</strong></span>
          <span>•</span>
          <span>Drag: <strong className="text-foreground-secondary">Continuous Paint</strong></span>
        </div>
        <div className="flex items-center gap-2">
          <kbd className="px-1.5 py-0.5 rounded border border-border bg-surface font-mono text-[10px]">
            Esc
          </kbd>
          <span>Levels</span>
        </div>
      </div>

      {/* ── Victory Modal ──────────────────────────────────────────────── */}
      <AnimatePresence>
        {status === 'WON' && (
          <div className="fixed inset-0 bg-[rgb(30_26_20/0.45)] backdrop-blur-[2px] flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ opacity: 0, scale: 0.88, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.88, y: 15 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              role="dialog"
              aria-modal="true"
              aria-label={`${currentPuzzle.title} solved`}
              className="sticky-note taped relative flex w-full max-w-md flex-col items-center px-6 pb-6 pt-8 text-center sm:px-7 [--note-color:var(--sticky-green)] [--note-rot:-1deg]"
            >
              <span
                aria-hidden="true"
                className="stamp stamp-in absolute -right-2 -top-4 h-14 w-14 bg-paper/85 text-[13px] [--stamp-delay:0.2s] [--stamp-rot:12deg]"
              >
                Solved
              </span>
              {/* The revealed picture's icon */}
              <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-paper/80 text-accent">
                <Glyph name={currentPuzzle.icon} size={34} />
              </div>

              <h2 className="font-hand text-[1.9rem] font-bold leading-none mb-2">
                {currentPuzzle.title} solved!
              </h2>
              <p className="text-sm text-[#5b5230] mb-3 max-w-xs">
                You have successfully revealed the hidden pixel art!
              </p>

              {/* New Record Banner */}
              {(currentBestTime === 0 || timer <= currentBestTime) && (
                <p className="mb-3 flex items-center gap-1.5 font-hand text-[16px] font-bold text-[#2b2614]">
                  <span className="text-[#c48a0c]">
                    <TrophyGlyph />
                  </span>
                  <span className="hl">New fastest time!</span>
                </p>
              )}

              {/* Stars */}
              <div className="flex items-center gap-2 text-3xl mb-4" role="img" aria-label={`${stars} of 3 stars`}>
                {[1, 2, 3].map((starIdx) => (
                  <span
                    key={starIdx}
                    aria-hidden="true"
                    className={`transition-transform duration-300 ${
                      starIdx <= stars ? 'text-[#c48a0c] scale-110' : 'text-[#5b5230]/25'
                    }`}
                  >
                    <StarGlyph />
                  </span>
                ))}
              </div>

              {/* Stats Card */}
              <div className="w-full grid grid-cols-3 gap-2.5 mb-5">
                <div className="rounded-[6px] bg-paper/80 p-3">
                  <span className="block font-hand text-[12px] font-bold uppercase tracking-[0.1em] text-pen mb-0.5">
                    Time
                  </span>
                  <span className="font-mono text-base font-bold tabular-nums text-[#2b2614]">
                    {formatTime(timer)}
                  </span>
                </div>

                <div className="rounded-[6px] bg-paper/80 p-3">
                  <span className="block font-hand text-[12px] font-bold uppercase tracking-[0.1em] text-pen mb-0.5">
                    Mistakes
                  </span>
                  <span className="font-mono text-base font-bold tabular-nums text-[#2b2614]">
                    {mistakes} / 3
                  </span>
                </div>

                <div className="rounded-[6px] bg-paper/80 p-3">
                  <span className="block font-hand text-[12px] font-bold uppercase tracking-[0.1em] text-pen mb-0.5">
                    Score
                  </span>
                  <span className="font-mono text-base font-bold tabular-nums text-accent">
                    {score}
                  </span>
                </div>
              </div>

              {/* Action Buttons (Solid gentle colors, no gradients) */}
              <div className="w-full flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={handleNextPuzzle}
                  className={`btn-ink h-11 w-full text-[14px] ${FOCUS}`}
                >
                  <span>Play Next Puzzle</span>
                  <PenArrow className="h-3 w-6" draw={false} />
                </button>
                <button
                  type="button"
                  onClick={openMenu}
                  className={`btn-pencil h-11 w-full text-[14px] ${FOCUS}`}
                >
                  Change Level
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {/* ── Game Over Modal (Lost 3 Lives) ─────────────────────────────── */}
        {status === 'LOST' && (
          <div className="fixed inset-0 bg-[rgb(30_26_20/0.45)] backdrop-blur-[2px] flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              role="dialog"
              aria-modal="true"
              aria-label="Out of lives"
              className="sticky-note taped relative flex w-full max-w-sm flex-col items-center px-6 pb-6 pt-8 text-center sm:px-7 [--note-color:var(--sticky-pink)] [--note-rot:1deg]"
            >
              <span
                aria-hidden="true"
                className="stamp stamp-in absolute -right-2 -top-4 h-14 w-14 bg-paper/85 text-[14px] tabular-nums [--stamp-delay:0.2s] [--stamp-rot:12deg]"
              >
                3/3
              </span>
              <h3 className="font-hand text-[1.9rem] font-bold leading-none mb-2">
                Out of lives!
              </h3>
              <p className="text-sm text-[#5b5230] mb-5 leading-relaxed">
                You made 3 mistakes in this puzzle. Review the board or start fresh with a new matrix!
              </p>

              <div className="w-full flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={handleNextPuzzle}
                  className={`btn-ink h-11 w-full text-[14px] ${FOCUS}`}
                >
                  <span>Play Again</span>
                  <PenArrow className="h-3 w-6" draw={false} />
                </button>
                <button
                  type="button"
                  onClick={openMenu}
                  className={`btn-pencil h-11 w-full text-[14px] ${FOCUS}`}
                >
                  Change Level
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {/* ── How to Play Modal ──────────────────────────────────────────── */}
        {showRules && (
          <div className="fixed inset-0 bg-[rgb(30_26_20/0.45)] backdrop-blur-[2px] flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              role="dialog"
              aria-modal="true"
              aria-label="How to play"
              className="sheet taped relative w-full max-w-md rounded-[6px] p-6 pt-7 sm:p-7 sm:pt-8 [--tape-rot:2deg]"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-hand text-[1.5rem] font-bold leading-tight text-accent">
                  How to play
                </h3>
                <button
                  type="button"
                  onClick={() => setShowRules(false)}
                  aria-label="Close"
                  className={`flex h-9 w-9 items-center justify-center rounded-full text-foreground-muted transition-colors hover:bg-pen-light hover:text-pen ${FOCUS}`}
                >
                  <CloseGlyph />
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
                  <br />• <strong>Left Click / Drag:</strong> Fill cell with lively icon.
                  <br />• <strong>Right Click / Drag:</strong> Mark a cell with a cross (rule out empty cells).
                </p>
                <p>
                  <strong>4. Mistakes & Hearts:</strong> You start with 3 hearts. An incorrect fill or cross costs 1 heart, shakes the board, and auto-corrects the cell. Game is lost if all 3 lives are depleted!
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
