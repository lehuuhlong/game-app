'use client';

import { useCallback, useState, useEffect, useRef, type CSSProperties } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useMinesweeper } from './useMinesweeper';
import { MinesweeperCell } from './MinesweeperCell';
import { DIFFICULTY_PRESETS, type Difficulty } from './types';
import { LoginModal } from '@/components/auth/LoginModal';
import { useAuth } from '@/components/auth';
import { useGameSession } from '@/hooks/useGameSession';
import { ContinueOffer, useContinue } from '@/components/progress';
import { useDailyMode } from '@/components/daily/DailyContext';
import { SegmentPill } from '@/components/wall/Segment';
import { FOCUS, HEADING } from '@/components/wall/ui';
import { useTranslations } from 'next-intl';

// ── Helpers ───────────────────────────────────────────────────────

/** Format seconds into MM:SS */
/** Pen-drawn status icons for the bar above the board (no emoji). */
const ICON = {
  width: 20,
  height: 20,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const;

function MineIcon() {
  return (
    <svg {...ICON}>
      <circle cx="12" cy="12" r="5.5" fill="currentColor" />
      <circle cx="10.2" cy="10.2" r="1.3" fill="#fff" stroke="none" />
      <path d="M12 3.5v3M12 17.5v3M3.5 12h3M17.5 12h3M6 6l2.1 2.1M15.9 15.9 18 18M18 6l-2.1 2.1M8.1 15.9 6 18" />
    </svg>
  );
}

function StopwatchIcon() {
  return (
    <svg {...ICON}>
      <circle cx="12" cy="13.5" r="7.5" />
      <path d="M10 3h4M12 3v3M12 13.5V10M18.5 7l1.2-1.2" />
    </svg>
  );
}

/** The restart button's face: smiling while playing, shades on a win, crossed eyes on a loss. */
function FaceIcon({ status }: { status: string }) {
  return (
    <svg {...ICON} width={24} height={24}>
      <circle cx="12" cy="12" r="9" />
      {status === 'won' ? (
        <>
          <path d="M6.5 9.5h11" />
          <path d="M7.2 9.5c0 1.5.8 2.4 2.1 2.4s2.1-.9 2.1-2.4M12.6 9.5c0 1.5.8 2.4 2.1 2.4s2.1-.9 2.1-2.4" fill="currentColor" />
          <path d="M8.5 15.2c2 1.8 5 1.8 7 0" />
        </>
      ) : status === 'lost' ? (
        <>
          <path d="m7.6 8.6 2.8 2.8m0-2.8-2.8 2.8M13.6 8.6l2.8 2.8m0-2.8-2.8 2.8" />
          <path d="M9 16.5c1.8-1.4 4.2-1.4 6 0" />
        </>
      ) : (
        <>
          <path d="M9 9.2v1.2M15 9.2v1.2" />
          <path d="M8.5 14.3c2 2 5 2 7 0" />
        </>
      )}
    </svg>
  );
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

// ── Difficulty selector tab data (derived from DIFFICULTY_PRESETS) ─

const DIFFICULTY_KEYS: Difficulty[] = ['beginner', 'intermediate', 'expert'];

const DIFFICULTIES = DIFFICULTY_KEYS.map((id) => {
  const cfg = DIFFICULTY_PRESETS[id];
  return { id, rows: cfg.rows, cols: cfg.cols, mines: cfg.mines };
});

// ── Responsive cell sizing ────────────────────────────────────────

function useCellSize(cols: number): number {
  if (cols <= 9) return 36;
  if (cols <= 16) return 30;
  return 26;
}

// ── Component ─────────────────────────────────────────────────────

export function GameMinesweeper() {
  // Daily Challenge: the day's board has a fixed difficulty (the other tabs are hidden).
  const t = useTranslations('play.minesweeper');
  const tc = useTranslations('play.common');
  const daily = useDailyMode();
  const { user, refreshUser } = useAuth();
  const { startSession, getSessionToken, ensureSessionToken, getSeed } = useGameSession('minesweeper');
  const userRef = useRef(user);
  useEffect(() => {
    userRef.current = user;
  }, [user]);
  /**
   * The run's token for the act route (server mode). Never starts a new run: a board with a
   * seed always has the token it came with, so none means the run is gone.
   */
  const getRunToken = useCallback(async () => {
    if (!getSessionToken()) return null;
    return ensureSessionToken(userRef.current?.id, userRef.current?.username);
  }, [getSessionToken, ensureSessionToken]);
  const {
    board,
    gameStatus,
    difficulty,
    remainingMines,
    elapsedTime,
    revealCell,
    toggleFlag,
    chordReveal,
    restart: restartGame,
    revive,
    endRun,
    changeDifficulty,
    setRunSeed,
    getActions,
    isGameInProgress,
    unverified,
    minesShown,
  } = useMinesweeper((daily?.difficulty as Difficulty | null) ?? 'beginner', { getToken: getRunToken });
  const [showLogin, setShowLogin] = useState(false);
  const scoreSavedRef = useRef(false);
  // The match is posted once; a guest win waits (scoreSavedRef unset) until the player signs in.
  const matchRecordedRef = useRef(false);

  /**
   * Every board is a new run: a new run token. Its seed puts the board in server mode (the
   * mines stay on the server); a board without a token (offline, or practice after the Daily
   * attempt) is played locally and saves nothing.
   */
  const newRun = useCallback(async () => {
    const u = userRef.current;
    const token = await startSession(u?.id, u?.username, true);
    const seed = token ? getSeed() : null;
    if (seed) setRunSeed(seed);
  }, [startSession, getSeed, setRunSeed]);

  const startedRef = useRef(false);
  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    void newRun();
  }, [newRun]);

  // Signing in mid-game moves the run's token to the account (same run and seed).
  useEffect(() => {
    if (user?.id && getSessionToken()) startSession(user.id, user.username);
  }, [startSession, getSessionToken, user?.id, user?.username]);

  const config = DIFFICULTY_PRESETS[difficulty];
  const cellSize = useCellSize(config.cols);

  // Coin continue after hitting a mine; the price grows with the difficulty.
  const cont = useContinue('minesweeper', Boolean(user));
  const offerContinue = cont.offer;
  const resetContinue = cont.reset;
  const lost = gameStatus === 'lost';
  useEffect(() => {
    if (!lost) {
      resetContinue();
      return;
    }
    // A run that could not be verified has nothing to continue.
    if (unverified) return;
    void offerContinue({
      stage: difficulty === 'expert' ? 3 : difficulty === 'intermediate' ? 2 : 1,
      getToken: () => ensureSessionToken(user?.id, user?.username),
      onRevive: () => {
        revive();
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- offer once per loss
  }, [lost]);
  // A loss only ends the run once the continue offer is settled (or the run could not be verified).
  const gameOver = gameStatus === 'won' || (lost && (cont.settled || unverified));
  // The run is over for good: the server now shows the whole layout.
  const runSettled = lost && cont.settled;
  useEffect(() => {
    if (runSettled) endRun();
  }, [runSettled, endRun]);

  // ── Login prompt on game end (if not logged in) ─────────────────
  useEffect(() => {
    if (gameOver && !user) {
      const t = setTimeout(() => setShowLogin(true), 600);
      return () => clearTimeout(t);
    }
  }, [gameOver, user]);

  // ── Save score and match history on game end ───────────────────
  useEffect(() => {
    if (gameStatus === 'playing') {
      scoreSavedRef.current = false;
      matchRecordedRef.current = false;
    }

    if (!gameOver) return;
    if (scoreSavedRef.current) return;
    if (user) scoreSavedRef.current = true;
    else if (matchRecordedRef.current) return;
    const recordNow = !matchRecordedRef.current;
    matchRecordedRef.current = true;

    (async () => {
      // Record match history
      const sessionToken = await ensureSessionToken(user?.id, user?.username);
      if (recordNow) fetch('/api/matches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gameType: 'minesweeper',
          sessionToken,
          players: [
            {
              userId: user?.id,
              username: user ? user.username : 'Guest',
              score: elapsedTime,
              result: gameStatus === 'won' ? 'win' : 'loss',
            },
          ],
          duration: elapsedTime,
          gameData: { difficulty, time: elapsedTime, actions: getActions() },
        }),
      }).catch((err) => console.error('Failed to save minesweeper match:', err));

      if (!user || gameStatus !== 'won') return;

      const payload = {
        game: 'minesweeper',
        difficulty,
        time: elapsedTime,
        duration: elapsedTime,
        actions: getActions(),
        sessionToken,
      };

      fetch(`/api/users/${user.id}/score`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
        .then(async (r) => {
          if (r.status === 403 || r.status === 400) {
            const errData = await r.json().catch(() => ({}));
            if (
              typeof errData.error === 'string' &&
              (errData.error.toLowerCase().includes('expired') || errData.error.toLowerCase().includes('session'))
            ) {
              const freshToken = await startSession(user.id, user.username, true, true);
              if (freshToken) {
                return fetch(`/api/users/${user.id}/score`, {
                  method: 'PATCH',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ ...payload, sessionToken: freshToken }),
                }).then((res) => res.json());
              }
            }
            return errData;
          }
          return r.json();
        })
        .then((d) => {
          try {
            const stored = localStorage.getItem('game-portal-user');
            if (stored) {
              const u = JSON.parse(stored);
              if (d.msBestBeginner !== undefined) u.msBestBeginner = d.msBestBeginner;
              if (d.msBestIntermediate !== undefined) u.msBestIntermediate = d.msBestIntermediate;
              if (d.msBestExpert !== undefined) u.msBestExpert = d.msBestExpert;
              localStorage.setItem('game-portal-user', JSON.stringify(u));
            }
            refreshUser({
              msBestBeginner: d.msBestBeginner,
              msBestIntermediate: d.msBestIntermediate,
              msBestExpert: d.msBestExpert,
            });
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new CustomEvent('userProfileUpdated'));
            }
          } catch {
            /* ignore */
          }
        })
        .catch((err) => console.error('Failed to save minesweeper score:', err));
    })();
  }, [gameOver, gameStatus, user, difficulty, elapsedTime, ensureSessionToken, startSession, refreshUser, getActions]);

  // ── Confirmation dialog state ───────────────────────────────────
  const [pendingDifficulty, setPendingDifficulty] = useState<Difficulty | null>(null);

  const handleDifficultyClick = useCallback(
    (d: Difficulty) => {
      if (d === difficulty) return;
      if (isGameInProgress) {
        setPendingDifficulty(d);
      } else {
        changeDifficulty(d);
        void newRun();
      }
    },
    [difficulty, isGameInProgress, changeDifficulty, newRun],
  );

  const confirmSwitch = useCallback(() => {
    if (pendingDifficulty) {
      changeDifficulty(pendingDifficulty);
      void newRun();
      setPendingDifficulty(null);
    }
  }, [pendingDifficulty, changeDifficulty, newRun]);

  const cancelSwitch = useCallback(() => {
    setPendingDifficulty(null);
  }, []);

  const handleRestart = useCallback(() => {
    scoreSavedRef.current = false;
    matchRecordedRef.current = false;
    setShowLogin(false);
    restartGame();
    void newRun();
  }, [restartGame, newRun]);

  return (
    <div className="flex flex-col items-center gap-6">
      <ContinueOffer controller={cont} />
      {/* ── Title ─────────────────────────────────────────────── */}
      <div className="text-center">
        <h1 className="font-hand text-[clamp(2rem,4.4vw,2.75rem)] font-bold leading-tight tracking-[-0.005em] text-accent">
          Mine<span className="text-pen">sweeper</span>
        </h1>
        <p className="text-foreground-secondary text-sm mt-1">{t('subtitle')}</p>
      </div>

      {/* ── Unified game card ──────────────────────────────────── */}
      <div className="sheet flex flex-col items-center overflow-hidden rounded-[6px]">
        {/* Difficulty tabs (card header) */}
        <div className="flex items-center self-stretch border-b border-border px-1.5 py-1.5">
          {(daily ? DIFFICULTIES.filter((d) => d.id === difficulty) : DIFFICULTIES).map((d) => (
            <button
              key={d.id}
              onClick={() => handleDifficultyClick(d.id)}
              aria-pressed={difficulty === d.id}
              className={`relative flex-1 rounded-[7px] px-3 py-2 text-sm font-semibold transition-colors ${FOCUS} ${
                difficulty === d.id ? 'text-foreground' : 'text-foreground-muted hover:text-foreground'
              }`}
            >
              {/* The highlighter swipe slides between levels (DESIGN.md "Sliding indicators") */}
              {difficulty === d.id && <SegmentPill id="ms-tab" />}
              <span className="relative z-10 flex flex-col items-center gap-0.5">
                <span>{t(`levels.${d.id}`)}</span>
                <span className="hidden whitespace-nowrap text-[10px] opacity-70 sm:block">{t('levelSub', { rows: d.rows, cols: d.cols, mines: d.mines })}</span>
              </span>
            </button>
          ))}
        </div>

        {/* Status bar */}
        <div className="flex items-center justify-center gap-6 sm:gap-8 self-stretch px-4 py-3 border-b border-border/50">
          {/* Mine counter */}
          <div className="flex items-center gap-2">
            <span className="text-pen">
              <MineIcon />
            </span>
            <span className="font-mono text-xl font-bold text-foreground tabular-nums min-w-[2ch] text-right">
              {remainingMines}
              <span className="sr-only"> {t('minesLeft')}</span>
            </span>
          </div>

          {/* Smiley restart button */}
          <button
            onClick={handleRestart}
            className={`flex h-10 w-10 items-center justify-center rounded-full border-2 border-tape-gold/70 bg-[rgb(255_219_51/0.4)] transition-transform hover:scale-110 active:scale-95 ${gameStatus === 'lost' ? 'text-pen' : 'text-accent'} ${FOCUS}`}
            aria-label={t('restart')}
          >
            <FaceIcon status={gameStatus} />
          </button>

          {/* Timer */}
          <div className="flex items-center gap-2">
            <span className="text-accent">
              <StopwatchIcon />
            </span>
            <span className="font-mono text-xl font-bold text-foreground tabular-nums min-w-[5ch]">
              <span className="sr-only">{t('time')} </span>
              {formatTime(elapsedTime)}
            </span>
          </div>
        </div>

        {/* Game Board */}
        <div className="relative p-3 sm:p-4">
          <div
            className="inline-grid gap-[2px] rounded-lg bg-border/40 p-[2px]"
            style={{
              gridTemplateColumns: `repeat(${config.cols}, ${cellSize}px)`,
              gridTemplateRows: `repeat(${config.rows}, ${cellSize}px)`,
            }}
            onContextMenu={(e) => e.preventDefault()}
          >
            {board.map((row) =>
              row.map((cell) => (
                <MinesweeperCell
                  key={`${difficulty}-${cell.row}-${cell.col}`}
                  cell={cell}
                  gameOver={gameOver}
                  minesShown={minesShown}
                  onReveal={revealCell}
                  onFlag={toggleFlag}
                  onChord={chordReveal}
                  cellSize={cellSize}
                />
              )),
            )}
          </div>

          {/* ── Win / Lose Overlay ───────────────────────────────── */}
          <AnimatePresence>
            {gameOver && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3, delay: 0.4 }}
                className={`absolute inset-0 z-10 flex flex-col items-center justify-center rounded-xl backdrop-blur-[1px] ${
                  gameStatus === 'won' ? 'bg-[rgb(255_219_51/0.35)]' : 'bg-[rgb(30_26_20/0.4)]'
                }`}
              >
                <motion.div
                  initial={{ scale: 0.8, y: 10 }}
                  animate={{ scale: 1, y: 0 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 20, delay: 0.5 }}
                  role="status"
                  className="sticky-note taped relative mx-4 flex max-w-xs flex-col items-center gap-4 px-6 pb-6 pt-8 [--note-rot:-1.2deg]"
                  style={{ '--note-color': gameStatus === 'won' ? 'var(--sticky-green)' : 'var(--sticky-pink)' } as CSSProperties}
                >
                  <span aria-hidden="true" className="stamp stamp-in absolute -right-3 -top-4 h-14 w-14 bg-paper/85 text-[14px] [--stamp-delay:0.2s] [--stamp-rot:12deg]">
                    {gameStatus === 'won' ? t('stampWon') : t('stampLost')}
                  </span>
                  <div className="text-center">
                    <h2 className="font-hand text-[1.8rem] font-bold leading-none">{gameStatus === 'won' ? t('won') : t('lost')}</h2>
                    <p className="mt-1.5 text-sm text-[#5b5230]">
                      {gameStatus === 'won' ? t('clearedIn', { time: formatTime(elapsedTime) }) : unverified ? t('unverified') : t('hitMine')}
                    </p>
                    {gameStatus === 'won' && user && <p className="mt-1 font-hand text-[14px] font-bold text-accent">{t('saved')}</p>}
                  </div>
                  <button
                    onClick={handleRestart}
                    className="btn-ink h-10 min-h-10 gap-2 px-6 text-[14px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                      <polyline points="23 4 23 10 17 10" />
                      <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
                    </svg>
                    {tc('playAgain')}
                  </button>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* ── Confirmation Dialog (switch difficulty mid-game) ──── */}
      <AnimatePresence>
        {pendingDifficulty && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[rgb(30_26_20/0.45)] backdrop-blur-[2px]"
            onClick={cancelSwitch}
          >
            <motion.div
              initial={{ scale: 0.9, y: 10 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 10 }}
              transition={{ type: 'spring', stiffness: 400, damping: 25 }}
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="ms-switch-title"
              className="sheet taped relative mx-4 flex max-w-sm flex-col items-center gap-4 rounded-[6px] p-6 pt-8"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="text-center">
                <h3 id="ms-switch-title" className={`${HEADING} text-[1.6rem] leading-none`}>{t('switchTitle')}</h3>
                <p className="mt-2 text-sm text-foreground-secondary">
                  {t.rich('switchBody', {
                    level: () => <span className="font-semibold text-foreground">{t(`levels.${pendingDifficulty}`)}</span>,
                  })}
                </p>
              </div>
              <div className="flex gap-3 w-full">
                <button
                  onClick={cancelSwitch}
                  className={`btn-pencil h-10 min-h-10 flex-1 px-3 text-[14px] ${FOCUS}`}
                >
                  {t('keepPlaying')}
                </button>
                <button
                  onClick={confirmSwitch}
                  className={`btn-ink h-10 min-h-10 flex-1 px-3 text-[14px] ${FOCUS}`}
                >
                  {t('switch')}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Login Modal ────────────────────────────────────────── */}
      {showLogin && (
        <LoginModal
          onClose={() => setShowLogin(false)}
          onSuccess={() => setShowLogin(false)}
          subtitle={t('loginSubtitle')}
        />
      )}

      {/* ── Mobile Hint ──────────────────────────────────────── */}
      <p className="text-xs text-foreground-muted text-center sm:hidden">{t('mobileHint')}</p>
    </div>
  );
}
