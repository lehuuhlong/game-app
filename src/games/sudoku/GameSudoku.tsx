'use client';

import { useEffect, useCallback, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSudoku } from './useSudoku';
import { SudokuBoard } from './SudokuBoard';
import { Numpad } from './Numpad';
import { Difficulty, MAX_ERRORS, BOARD_SIZE, EMPTY_CELL, formatTime } from './utils';
import { useAuth } from '@/components/auth';
import { LoginModal } from '@/components/auth/LoginModal';
import { useGameSession } from '@/hooks/useGameSession';
import { localSeed } from '@/lib/seededRandom';
import { useDailyMode } from '@/components/daily/DailyContext';
import { SegmentPill } from '@/components/wall/Segment';
import { FOCUS, LABEL } from '@/components/wall/ui';
import { isTypingTarget } from '@/lib/keyTargets';
import { useTranslations } from 'next-intl';

// ── Icons ─────────────────────────────────────────────────────────────────────

const ClockIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <circle cx="12" cy="12" r="10" />
    <polyline points="12 6 12 12 16 14" />
  </svg>
);

const HeartIcon = ({ filled }: { filled: boolean }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill={filled ? 'currentColor' : 'none'}
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
  </svg>
);

const TrophyIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
    <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
    <path d="M4 22h16" />
    <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
    <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
    <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
  </svg>
);

// ── Difficulty config ─────────────────────────────────────────────────────────

const DIFFICULTY_CONFIG: Record<Difficulty, { textColor: string; filled: number; minutes: number }> = {
  easy: { textColor: 'text-accent', filled: 35, minutes: 10 },
  medium: { textColor: 'text-foreground', filled: 45, minutes: 20 },
  hard: { textColor: 'text-pen', filled: 55, minutes: 40 },
};

// ── Level Select Screen ───────────────────────────────────────────────────────

function LevelSelectScreen({ onStart }: { onStart: (diff: Difficulty) => void | Promise<void> }) {
  const t = useTranslations('play.sudoku');
  const tc = useTranslations('play.common');
  const [selected, setSelected] = useState<Difficulty>('easy');

  return (
    <div className="flex flex-col items-center gap-8 max-w-2xl mx-auto py-4">
      {/* Title */}
      <div className="text-center">
        <h1 className="font-hand text-[clamp(2.4rem,5vw,3.25rem)] font-bold leading-tight tracking-[-0.005em] text-accent">
          Sud<span className="text-pen">oku</span>
        </h1>
        <p className="text-foreground-secondary mt-2 text-sm">{t('subtitle')}</p>
      </div>

      {/* Difficulty selection */}
      <div className="w-full space-y-3">
        <p className={`${LABEL} text-center text-pen`}>{t('chooseLevel')}</p>
        <div className="grid grid-cols-3 gap-3">
          {(['easy', 'medium', 'hard'] as Difficulty[]).map((diff) => {
            const c = DIFFICULTY_CONFIG[diff];
            const isActive = selected === diff;
            return (
              <button
                key={diff}
                onClick={() => setSelected(diff)}
                aria-pressed={isActive}
                className={`relative flex flex-col items-center gap-2 rounded-[6px] border bg-surface p-4 shadow-surface-sm transition-[border-color,translate,rotate] duration-200 ${FOCUS} ${
                  isActive
                    ? 'border-border-hover text-foreground -translate-y-0.5 -rotate-1'
                    : 'border-border text-foreground-secondary hover:border-border-hover'
                }`}
              >
                {/* The highlighter swipe slides to the chosen level (DESIGN.md "Sliding indicators") */}
                {isActive && <SegmentPill id="sudoku-level" className="rounded-[6px] opacity-60" />}
                <span className={`relative font-hand text-[22px] font-bold leading-none ${c.textColor}`}>{t(`levels.${diff}`)}</span>
                <span className="relative text-center text-[11px] leading-tight opacity-80">{t(`levelHints.${diff}`, { filled: c.filled })}</span>
                <span className="relative font-hand text-[13px] font-bold opacity-80">{t('levelTime', { minutes: c.minutes })}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Start button */}
      <button
        onClick={() => onStart(selected)}
        className={`btn-ink h-12 w-full max-w-xs text-[17px] ${FOCUS}`}
      >
        {tc('startGame')}
      </button>
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────

export function GameSudoku() {
  const {
    gameState,
    difficulty,
    initialBoard,
    currentBoard,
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
  } = useSudoku();

  const [savedTime, setSavedTime] = useState<number | null>(null);
  const { user, refreshUser } = useAuth();
  const { startSession, ensureSessionToken, getSeed, getSessionToken } = useGameSession('sudoku');
  const [showLogin, setShowLogin] = useState(false);
  const scoreSavedRef = useRef(false);
  // The match is posted once; a guest win waits (scoreSavedRef unset) until the player signs in.
  const matchRecordedRef = useRef(false);
  const userRef = useRef(user);
  useEffect(() => {
    userRef.current = user;
  }, [user]);

  /** A new game is a new run: a run token first, then a puzzle dealt from its seed. */
  const beginGame = useCallback(
    async (diff?: Difficulty) => {
      const u = userRef.current;
      await startSession(u?.id, u?.username, true);
      startNewGame(diff, getSeed() ?? localSeed());
    },
    [startSession, startNewGame, getSeed]
  );

  // Daily Challenge: deal the day's puzzle at its fixed difficulty, skipping the level select.
  const t = useTranslations('play.sudoku');
  const tc = useTranslations('play.common');
  const daily = useDailyMode();
  const dailyStartedRef = useRef(false);
  const [menuOpened, setMenuOpened] = useState(false);
  useEffect(() => {
    if (!daily || dailyStartedRef.current) return;
    dailyStartedRef.current = true;
    void beginGame((daily.difficulty ?? 'medium') as Difficulty);
  }, [daily, beginGame]);
  const openMenu = useCallback(() => {
    setMenuOpened(true);
    goToMenu();
  }, [goToMenu]);

  // Reset flags when a game starts
  useEffect(() => {
    if (gameState === 'playing') {
      scoreSavedRef.current = false;
      matchRecordedRef.current = false;
      setShowLogin(false);
    }
  }, [gameState]);

  // Signing in mid-game moves the run's token to the account (same run and seed).
  useEffect(() => {
    if (user?.id && getSessionToken()) startSession(user.id, user.username);
  }, [startSession, getSessionToken, user?.id, user?.username]);

  // Show login if won and not logged in
  useEffect(() => {
    if (gameState === 'won' && !user) {
      const t = setTimeout(() => setShowLogin(true), 600);
      return () => clearTimeout(t);
    }
  }, [gameState, user]);

  // Save result and match history when won
  useEffect(() => {
    if (gameState === 'won') {
      setSavedTime(elapsedSeconds);
      if (scoreSavedRef.current) return;
      if (user) scoreSavedRef.current = true;
      else if (matchRecordedRef.current) return;
      const recordNow = !matchRecordedRef.current;
      matchRecordedRef.current = true;

      (async () => {
        // Save match to global history
        const sessionToken = await ensureSessionToken(user?.id, user?.username);
        if (recordNow) fetch('/api/matches', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            gameType: 'sudoku',
            sessionToken,
            players: [
              {
                userId: user?.id,
                username: user ? user.username : 'Guest',
                score: elapsedSeconds,
                result: 'win',
              },
            ],
            duration: elapsedSeconds,
            gameData: { difficulty, time: elapsedSeconds, entries: getEntries() },
          }),
        }).catch((err) => console.error('Failed to save sudoku match:', err));

        if (!user) return;

        fetch(`/api/users/${user.id}/score`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            game: 'sudoku',
            difficulty,
            time: elapsedSeconds,
            entries: getEntries(),
            sessionToken,
          }),
        })
          .then((r) => r.json())
          .then((d) => {
            try {
              const stored = localStorage.getItem('game-portal-user');
              if (stored) {
                const u = JSON.parse(stored);
                if (d.sudokuBestEasy !== undefined) u.sudokuBestEasy = d.sudokuBestEasy;
                if (d.sudokuBestMedium !== undefined) u.sudokuBestMedium = d.sudokuBestMedium;
                if (d.sudokuBestHard !== undefined) u.sudokuBestHard = d.sudokuBestHard;
                localStorage.setItem('game-portal-user', JSON.stringify(u));
              }
              refreshUser({
                sudokuBestEasy: d.sudokuBestEasy,
                sudokuBestMedium: d.sudokuBestMedium,
                sudokuBestHard: d.sudokuBestHard,
              });
              if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('userProfileUpdated'));
              }
            } catch {
              /* ignore */
            }
          })
          .catch(console.error);
      })();
    } else if (gameState === 'gameover') {
      if (scoreSavedRef.current) return;
      scoreSavedRef.current = true;

      (async () => {
        const sessionToken = await ensureSessionToken(user?.id, user?.username);
        // Save loss to match history
        fetch('/api/matches', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            gameType: 'sudoku',
            sessionToken,
            players: [
              {
                userId: user?.id,
                username: user ? user.username : 'Guest',
                score: 0,
                result: 'loss',
              },
            ],
            duration: elapsedSeconds,
            gameData: { difficulty, time: elapsedSeconds, entries: getEntries() },
          }),
        }).catch((err) => console.error('Failed to save sudoku match:', err));
      })();
    }
  }, [gameState, user, difficulty, elapsedSeconds, ensureSessionToken, refreshUser, getEntries]);

  // Compute remaining counts for each digit
  const remainingCounts = useCallback(() => {
    const counts = Array(10).fill(9); // indices 1-9
    if (!currentBoard.length) return counts;
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        const v = currentBoard[r][c];
        if (v !== EMPTY_CELL && v >= 1 && v <= 9) {
          counts[v]--;
        }
      }
    }
    return counts;
  }, [currentBoard])();

  // Keyboard support
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return; // never hijack the sign-in dialog or other text fields
      if (gameState !== 'playing') return;
      if (!selectedCell) return;

      const key = e.key;
      if (/^[1-9]$/.test(key)) {
        setCellValue(selectedCell.row, selectedCell.col, parseInt(key, 10));
      } else if (key === 'Backspace' || key === 'Delete') {
        eraseCell(selectedCell.row, selectedCell.col);
      } else if (key === 'n' || key === 'N') {
        toggleNoteMode();
      } else if (key === 'ArrowUp') {
        e.preventDefault();
        setSelectedCell({ row: Math.max(0, selectedCell.row - 1), col: selectedCell.col });
      } else if (key === 'ArrowDown') {
        e.preventDefault();
        setSelectedCell({ row: Math.min(8, selectedCell.row + 1), col: selectedCell.col });
      } else if (key === 'ArrowLeft') {
        e.preventDefault();
        setSelectedCell({ row: selectedCell.row, col: Math.max(0, selectedCell.col - 1) });
      } else if (key === 'ArrowRight') {
        e.preventDefault();
        setSelectedCell({ row: selectedCell.row, col: Math.min(8, selectedCell.col + 1) });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedCell, setCellValue, eraseCell, setSelectedCell, toggleNoteMode, gameState]);

  const handleCellClick = useCallback(
    (row: number, col: number) => {
      if (gameState === 'playing') {
        setSelectedCell({ row, col });
      }
    },
    [setSelectedCell, gameState],
  );

  const cfg = DIFFICULTY_CONFIG[difficulty];

  // ── Menu screen ────────────────────────────────────────────────────
  if (gameState === 'menu') {
    if (daily && !menuOpened) {
      return <p className="py-24 text-center text-sm text-foreground-secondary">{t('dealing')}</p>;
    }
    return (
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
        <LevelSelectScreen onStart={beginGame} />
      </motion.div>
    );
  }

  // ── Error hearts ─────────────────────────────────────────────────
  const hearts = Array.from({ length: MAX_ERRORS }, (_, i) => i < MAX_ERRORS - errorCount);

  return (
    <div className="flex flex-col items-center gap-4 max-w-xl mx-auto">
      {/* Header bar */}
      <div className="w-full flex items-center justify-between gap-4">
        {/* Back button */}
        <button onClick={openMenu} className="flex items-center gap-1.5 text-sm text-foreground-secondary hover:text-foreground transition-colors">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
          <span>{t('menu')}</span>
        </button>

        {/* Difficulty badge */}
        <span className={`stamp h-auto w-auto rounded-[6px] border-2 px-2.5 py-0.5 text-[14px] [--stamp-rot:-3deg] ${cfg.textColor}`}>
          {t(`levels.${difficulty}`)}
        </span>

        {/* New game */}
        <button
          onClick={() => void beginGame()}
          className="flex items-center gap-1.5 text-sm text-foreground-secondary hover:text-foreground transition-colors"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
            <path d="M21 3v5h-5" />
          </svg>
          <span>{t('new')}</span>
        </button>
      </div>

      {/* Stats row: timer + errors */}
      <div className="w-full flex items-center justify-between px-1">
        {/* Timer */}
        <div className="flex items-center gap-2 rounded-[4px] border-[1.5px] border-pen/55 bg-paper/60 px-3 py-1.5">
          <span className="text-foreground-muted">
            <ClockIcon />
          </span>
          <span className="font-mono font-bold text-foreground text-sm tabular-nums">{formatTime(elapsedSeconds)}</span>
        </div>

        {/* Hearts / errors */}
        <div className="flex items-center gap-1.5">
          {hearts.map((alive, i) => (
            <span key={i} className={`transition-all duration-300 ${alive ? 'text-rose-500' : 'text-foreground-muted/30'}`}>
              <HeartIcon filled={alive} />
            </span>
          ))}
        </div>
      </div>

      {/* Keyboard hint */}
      <p className="text-xs text-foreground-muted/50 mt-1 hidden sm:block">{t('keysHint')}</p>

      {/* Board */}
      <div className="w-full relative flex flex-col items-center">
        <SudokuBoard
          initialBoard={initialBoard}
          currentBoard={currentBoard}
          selectedCell={selectedCell}
          conflicts={conflicts}
          notes={notes}
          onCellClick={handleCellClick}
        />

        {/* Won overlay */}
        <AnimatePresence>
          {gameState === 'won' && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="absolute inset-0 z-10 flex flex-col items-center justify-center rounded-lg bg-[rgb(255_219_51/0.32)] p-4 backdrop-blur-[1px]"
            >
              {/* The result, on a sticky note slapped onto the grid */}
              <motion.div
                initial={{ scale: 0.8, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                transition={{ delay: 0.1, type: 'spring', stiffness: 300, damping: 25 }}
                role="status"
                className="sticky-note taped relative flex flex-col items-center px-8 pb-6 pt-8 text-center [--note-color:var(--sticky-green)] [--note-rot:-1.5deg]"
              >
                <span
                  aria-hidden="true"
                  className="stamp stamp-in absolute -right-3 -top-4 h-14 w-14 bg-paper/85 text-[13px] [--stamp-delay:0.25s] [--stamp-rot:12deg]"
                >
                  {t('stamp')}
                </span>
                <h2 className="font-hand text-[1.9rem] font-bold leading-none mb-2">{t('solved')}</h2>
                <p className="text-sm text-[#5b5230] mb-1">
                  {t.rich('difficultyLine', { level: () => <span className="font-bold text-[#2b2614]">{t(`levels.${difficulty}`)}</span> })}
                </p>
                {savedTime !== null && (
                  <p className="mb-4 flex items-center gap-1.5 font-mono text-lg font-bold tabular-nums text-[#2b2614]">
                    <span className="text-[#5b5230]">
                      <ClockIcon />
                    </span>
                    {formatTime(savedTime)}
                  </p>
                )}
                <div className="flex gap-3">
                  <button onClick={openMenu} className={`btn-pencil h-11 px-5 text-[14px] ${FOCUS}`}>
                    {t('menu')}
                  </button>
                  <button onClick={() => void beginGame()} className={`btn-ink h-11 px-5 text-[14px] ${FOCUS}`}>
                    {tc('playAgain')}
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Game over overlay */}
        <AnimatePresence>
          {gameState === 'gameover' && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="absolute inset-0 z-10 flex flex-col items-center justify-center rounded-lg bg-[rgb(30_26_20/0.38)] p-4 backdrop-blur-[1px]"
            >
              <motion.div
                initial={{ scale: 0.8, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                transition={{ delay: 0.1, type: 'spring', stiffness: 300, damping: 25 }}
                role="status"
                className="sticky-note taped relative flex flex-col items-center px-8 pb-6 pt-8 text-center [--note-color:var(--sticky-pink)] [--note-rot:1.5deg]"
              >
                <span
                  aria-hidden="true"
                  className="stamp stamp-in absolute -right-3 -top-4 h-14 w-14 bg-paper/85 text-[14px] tabular-nums [--stamp-delay:0.25s] [--stamp-rot:12deg]"
                >
                  {MAX_ERRORS}/{MAX_ERRORS}
                </span>
                <h2 className="font-hand text-[1.9rem] font-bold leading-none mb-2">{tc('gameOver')}</h2>
                <p className="text-sm text-[#5b5230] mb-4">{t('lostLine', { count: MAX_ERRORS })}</p>
                <div className="flex gap-3">
                  <button onClick={openMenu} className={`btn-pencil h-11 px-5 text-[14px] ${FOCUS}`}>
                    {t('menu')}
                  </button>
                  <button onClick={() => void beginGame()} className={`btn-ink h-11 px-5 text-[14px] ${FOCUS}`}>
                    {tc('tryAgain')}
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Numpad */}
      <Numpad onInput={handleNumpadInput} onErase={handleErase} onToggleNote={toggleNoteMode} noteMode={noteMode} remainingCounts={remainingCounts} />

      {/* Login Modal */}
      {showLogin && (
        <LoginModal
          onClose={() => setShowLogin(false)}
          onSuccess={() => setShowLogin(false)}
          subtitle={t('loginSubtitle')}
        />
      )}
    </div>
  );
}
