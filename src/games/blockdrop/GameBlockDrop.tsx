"use client";

import { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BOARD_WIDTH,
  BOARD_HEIGHT,
  BLOCKS,
  type BlockType,
} from './constants';
import { useBlockEngine, getGhostY } from './useBlockEngine';
import { useBlockInput } from './useBlockInput';
import { LoginModal } from '@/components/auth/LoginModal';
import { useAuth } from '@/components/auth';
import { useGameSession } from '@/hooks/useGameSession';
import { localSeed } from '@/lib/seededRandom';
import { ContinueOffer, useContinue } from '@/components/progress';
import { Link } from '@/i18n/navigation';
import { useTranslations } from 'next-intl';

function RotateCcwIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
    </svg>
  );
}

function RotateCwIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12a9 9 0 1 1-9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
      <path d="M21 3v5h-5" />
    </svg>
  );
}

function PlayIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <polygon points="5 3 19 12 5 21 5 3" />
    </svg>
  );
}

function PauseIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <rect x="6" y="4" width="4" height="16" rx="1" />
      <rect x="14" y="4" width="4" height="16" rx="1" />
    </svg>
  );
}

function TrophyIcon({ size = 16, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
      <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
      <path d="M4 22h16" />
      <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
      <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
      <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
    </svg>
  );
}

function ZapIcon({ size = 16, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className}>
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </svg>
  );
}

function LayersIcon({ size = 16, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <polygon points="12 2 2 7 12 12 22 7 12 2" />
      <polyline points="2 17 12 22 22 17" />
      <polyline points="2 12 12 17 22 12" />
    </svg>
  );
}

function ChevronLeftIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="15 18 9 12 15 6" />
    </svg>
  );
}

function ChevronRightIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="9 18 15 12 9 6" />
    </svg>
  );
}

function ChevronDownIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

function ArrowDownToLineIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 17V3" />
      <path d="m6 11 6 6 6-6" />
      <path d="M19 21H5" />
    </svg>
  );
}

const STORAGE_KEY = 'retro-block-drop-high-score';

function loadLocalHighScore(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const val = localStorage.getItem(STORAGE_KEY);
    return val ? parseInt(val, 10) || 0 : 0;
  } catch {
    return 0;
  }
}

function saveLocalHighScore(score: number): void {
  try {
    localStorage.setItem(STORAGE_KEY, String(score));
  } catch {
    /* noop */
  }
}

/** Small line icons for the game-over save status (SVG, no emoji). */
function StatusGlyph({ kind }: { kind: 'bolt' | 'clock' | 'check' | 'alert' }) {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {kind === 'bolt' && <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" />}
      {kind === 'clock' && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </>
      )}
      {kind === 'check' && <path d="m5 12.5 4.5 4.5L19 7.5" />}
      {kind === 'alert' && (
        <>
          <path d="M12 3 2.5 20h19L12 3Z" />
          <path d="M12 10v4M12 17.2v.1" />
        </>
      )}
    </svg>
  );
}

export function GameBlockDrop() {
  const t = useTranslations('play.blockdrop');
  const tc = useTranslations('play.common');
  const { user, refreshUser } = useAuth();
  const { startSession, ensureSessionToken, getElapsedDuration, getSeed } =
    useGameSession('blockdrop');

  const {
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
  } = useBlockEngine();

  const [localHighScore, setLocalHighScore] = useState<number>(0);
  const [showLogin, setShowLogin] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const matchSavedRef = useRef(false);
  const userScoreSavedRef = useRef(false);
  const scoreInFlightRef = useRef(false);
  const startedRef = useRef(false);
  const userRef = useRef(user);
  useEffect(() => {
    userRef.current = user;
  }, [user]);

  // Coin continue: offer it on game over; scores and the match are saved only once the run really ends.
  const cont = useContinue('blockdrop', Boolean(user));
  const offerContinue = cont.offer;
  const resetContinue = cont.reset;
  useEffect(() => {
    if (!isGameOver) {
      resetContinue();
      return;
    }
    void offerContinue({
      stage: level,
      score,
      getToken: () => ensureSessionToken(user?.id, user?.username),
      onRevive: revive,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- offer once per game over
  }, [isGameOver]);
  const runEnded = isGameOver && cont.settled;

  /** A new run: a new run token, then pieces dealt from its seed. */
  const newRun = useCallback(async () => {
    const u = userRef.current;
    await startSession(u?.id, u?.username, true);
    matchSavedRef.current = false;
    userScoreSavedRef.current = false;
    setSaveStatus('idle');
    resetGame(getSeed() ?? localSeed());
  }, [getSeed, resetGame, startSession]);

  const handleRestart = useCallback(() => {
    void newRun();
  }, [newRun]);

  // Keyboard input controller
  useBlockInput({
    moveLeft,
    moveRight,
    rotatePiece,
    softDrop,
    hardDrop,
    togglePause,
    resetGame: handleRestart,
    isGameOver,
    isPaused,
  });

  // Load initial high score
  useEffect(() => {
    setLocalHighScore(loadLocalHighScore());
  }, []);

  // Update high score locally when score surpasses it
  useEffect(() => {
    if (score > localHighScore) {
      setLocalHighScore(score);
      saveLocalHighScore(score);
    }
  }, [score, localHighScore]);

  // First run on mount (a coin continue keeps the run; only a restart starts a new one)
  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    void newRun();
  }, [newRun]);

  // Signing in mid-run moves the run's token to the account (same run and seed).
  useEffect(() => {
    if (startedRef.current && user?.id) startSession(user.id, user.username);
  }, [startSession, user?.id, user?.username]);

  // Submit high score to user profile & leaderboard
  const submitUserScore = useCallback(
    async (
      targetUserId: string,
      targetScore: number,
      targetLines: number,
      targetLevel: number
    ) => {
      if (userScoreSavedRef.current || scoreInFlightRef.current || !targetUserId) return;
      // Set synchronously: two effects can call this in the same commit, before the PATCH resolves.
      scoreInFlightRef.current = true;
      setSaveStatus('saving');
      try {
        const sessionToken = await ensureSessionToken(targetUserId, user?.username);
        const elapsed = getElapsedDuration();

        const res = await fetch(`/api/users/${targetUserId}/score`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            game: 'blockdrop',
            score: targetScore,
            lines: targetLines,
            level: targetLevel,
            locks: getLocks(),
            sessionToken,
            duration: elapsed,
          }),
        });
        const data = await res.json();
        if (res.ok && data.bestScoreBlockDrop !== undefined) {
          userScoreSavedRef.current = true;
          setSaveStatus('saved');
          refreshUser({ bestScoreBlockDrop: data.bestScoreBlockDrop });
        } else {
          setSaveStatus('error');
          console.warn('Block Drop score update rejected:', data.error);
        }
      } catch (err) {
        setSaveStatus('error');
        console.error('Failed to update Block Drop score:', err);
      } finally {
        scoreInFlightRef.current = false;
      }
    },
    [ensureSessionToken, getElapsedDuration, getLocks, refreshUser, user?.username]
  );

  // Show login modal prompt on Game Over if guest
  useEffect(() => {
    if (isGameOver && !user) {
      const t = setTimeout(() => setShowLogin(true), 500);
      return () => clearTimeout(t);
    }
  }, [isGameOver, user]);

  // If a guest logs in during game over, immediately save their score to profile & leaderboard
  useEffect(() => {
    if (runEnded && user?.id && !userScoreSavedRef.current && score > 0) {
      submitUserScore(user.id, score, lines, level);
    }
  }, [runEnded, user?.id, score, lines, level, submitUserScore]);

  // Save score & match history on Game Over
  useEffect(() => {
    if (!isGameOver) {
      matchSavedRef.current = false;
      return;
    }
    if (!runEnded || matchSavedRef.current) return;
    matchSavedRef.current = true;

    (async () => {
      try {
        const sessionToken = await ensureSessionToken(user?.id, user?.username);
        const elapsed = getElapsedDuration();

        // 1. Save high score to user profile first (priority operation)
        if (user?.id) {
          await submitUserScore(user.id, score, lines, level);
        }

        // 2. Record Match History in MongoDB
        fetch('/api/matches', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            gameType: 'blockdrop',
            sessionToken,
            players: [
              {
                userId: user?.id,
                username: user ? user.username : 'Guest',
                score,
                result: score >= 1000 ? 'win' : 'loss',
              },
            ],
            duration: elapsed,
            gameData: {
              score,
              lines,
              level,
              locks: getLocks(),
            },
          }),
        }).catch((err) => console.error('Failed to save Block Drop match:', err));
      } catch (err) {
        console.error('Match session save error:', err);
      }
    })();
  }, [
    isGameOver,
    runEnded,
    score,
    lines,
    level,
    user?.id,
    user?.username,
    ensureSessionToken,
    getElapsedDuration,
    getLocks,
    submitUserScore,
  ]);

  const displayHighScore = user
    ? Math.max(user.bestScoreBlockDrop || 0, localHighScore)
    : localHighScore;

  // Calculate ghost landing position
  const ghostY = useMemo(() => {
    return currentPiece ? getGhostY(board, currentPiece) : 0;
  }, [board, currentPiece]);

  // Next piece preview matrix (normalized to 4x4 box for alignment)
  const nextPieceDef = BLOCKS[nextPiece];

  return (
    <>
      <ContinueOffer controller={cont} />
      {showLogin && (
        <LoginModal
          title={t('saveTitle')}
          subtitle={t('loginSubtitle', { score, lines })}
          onSuccess={() => setShowLogin(false)}
          onClose={() => setShowLogin(false)}
        />
      )}

      <div className="flex flex-col items-center gap-6 w-full max-w-4xl mx-auto select-none py-2 px-3 sm:px-4">
        {/* ── Title & Header ───────────────────────────────── */}
        <div className="w-full relative flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-0">
          <div className="text-center px-4">
            <h1 className="font-hand text-[clamp(2rem,4.4vw,2.75rem)] font-bold leading-tight tracking-[-0.005em] text-accent">
              Retro Block <span className="text-pen">Drop</span>
            </h1>
            <p className="text-foreground-secondary text-xs sm:text-sm mt-1">
              {t('subtitle')}
            </p>
          </div>

          <div className="flex sm:absolute sm:right-0 sm:top-1/2 sm:-translate-y-1/2 items-center gap-2">
            <button
              onClick={togglePause}
              disabled={isGameOver}
              aria-label={isPaused ? t('resume') : t('pause')}
              className="p-2 sm:p-2.5 rounded-xl border border-border bg-surface hover:bg-surface-hover text-foreground-secondary hover:text-foreground transition-all active:scale-95 disabled:opacity-40 cursor-pointer shadow-xs"
              title={isPaused ? t('resumeKey') : t('pauseKey')}
            >
              {isPaused ? <PlayIcon size={16} /> : <PauseIcon size={16} />}
            </button>
            <button
              onClick={handleRestart}
              aria-label={t('restart')}
              className="p-2 sm:p-2.5 rounded-xl border border-border bg-surface hover:bg-surface-hover text-foreground-secondary hover:text-foreground transition-all active:scale-95 cursor-pointer shadow-xs"
              title={t('restart')}
            >
              <RotateCcwIcon size={16} />
            </button>
          </div>
        </div>

        {/* ── Main Layout: Side Panel | Game Board | Side Panel ──────────────── */}
        <div className="w-full flex flex-col md:flex-row items-center md:items-start justify-center gap-5 sm:gap-8">
          {/* Left Panel: Score, Level, Lines */}
          <div className="w-full md:w-44 flex flex-row md:flex-col gap-3 justify-center">
            {/* Score Card */}
            <div className="flex-1 md:flex-none flex flex-col items-center md:items-start rounded-[6px] border-[1.5px] border-pen/55 bg-paper/60 p-3.5">
              <div className="flex items-center gap-1.5 font-hand text-[12px] font-bold uppercase leading-tight tracking-[0.1em] text-pen mb-1">
                <TrophyIcon size={13} />
                <span>{tc('score')}</span>
              </div>
              <span className="font-mono text-2xl sm:text-3xl font-bold text-foreground tabular-nums">
                {score.toLocaleString()}
              </span>
              <div className="font-hand text-[13px] text-foreground-muted mt-1">
                {t('bestLabel')}{' '}
                <span className="font-mono font-bold text-accent tabular-nums">
                  {displayHighScore.toLocaleString()}
                </span>
              </div>
            </div>

            {/* Level Card */}
            <div className="flex-1 md:flex-none flex flex-col items-center md:items-start rounded-[6px] border-[1.5px] border-pen/55 bg-paper/60 p-3.5">
              <div className="flex items-center gap-1.5 font-hand text-[12px] font-bold uppercase leading-tight tracking-[0.1em] text-pen mb-1">
                <ZapIcon size={13} />
                <span>{t('level')}</span>
              </div>
              <span className="font-mono text-2xl sm:text-3xl font-bold text-accent tabular-nums">
                {level}
              </span>
              <div className="font-hand text-[13px] text-foreground-muted mt-1">
                {t('speed', { n: Math.max(1, Math.min(15, level)) })}
              </div>
            </div>

            {/* Lines Card */}
            <div className="flex-1 md:flex-none flex flex-col items-center md:items-start rounded-[6px] border-[1.5px] border-pen/55 bg-paper/60 p-3.5">
              <div className="flex items-center gap-1.5 font-hand text-[12px] font-bold uppercase leading-tight tracking-[0.1em] text-pen mb-1">
                <LayersIcon size={13} />
                <span>{t('lines')}</span>
              </div>
              <span className="font-mono text-2xl sm:text-3xl font-bold text-foreground tabular-nums">
                {lines}
              </span>
              <div className="font-hand text-[13px] text-foreground-muted mt-1">
                {t('toNext', { n: 10 - (lines % 10) })}
              </div>
            </div>
          </div>

          {/* Center: The Retro Grid Board */}
          <div className="relative flex flex-col items-center">
            {/* Board Frame */}
            <div
              data-surface="arena"
              className="dark screen relative p-2 overflow-hidden"
            >
              {/* Line Clear Flash & Reward Toast Effect */}
              <AnimatePresence>
                {lastClearEffect && (
                  <>
                    <motion.div
                      key={`flash-${lastClearEffect.timestamp}`}
                      initial={{ opacity: 0.35 }}
                      animate={{ opacity: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.35, ease: 'easeOut' }}
                      className="absolute inset-0 rounded-xl bg-white/20 z-20 pointer-events-none"
                    />
                    <motion.div
                      key={`popup-${lastClearEffect.timestamp}`}
                      initial={{ opacity: 0, scale: 0.8, y: 15 }}
                      animate={{ opacity: 1, scale: 1.05, y: 0 }}
                      exit={{ opacity: 0, scale: 0.9, y: -15 }}
                      transition={{ duration: 0.35, ease: 'easeOut' }}
                      className="absolute top-1/3 left-1/2 -translate-x-1/2 z-25 pointer-events-none whitespace-nowrap"
                    >
                      <span className="px-3 py-1 rounded-full bg-surface border border-border text-accent font-mono font-bold text-xs sm:text-sm tracking-wider tabular-nums shadow-lg">
                        {lastClearEffect.lines === 4
                          ? t('clear.quad')
                          : lastClearEffect.lines === 3
                          ? t('clear.triple')
                          : lastClearEffect.lines === 2
                          ? t('clear.double')
                          : t('clear.single')}
                      </span>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>

              {/* 10x20 CSS Grid */}
              <div
                className="grid grid-cols-10 grid-rows-20 gap-[2px] sm:gap-[3px] bg-slate-900/90 p-1 rounded-xl"
                style={{
                  width: 'min(78vw, 290px)',
                  height: 'min(156vw, 580px)',
                }}
              >
                {board.map((row, r) =>
                  row.map((cell, c) => {
                    let cellType: BlockType | null = null;
                    let isActive = false;
                    let isGhost = false;

                    // 1. Locked board cell
                    if (cell !== 0) {
                      cellType = cell as BlockType;
                    } else if (currentPiece) {
                      // 2. Active falling piece cell
                      const pr = r - currentPiece.y;
                      const pc = c - currentPiece.x;
                      const size = currentPiece.matrix.length;
                      if (
                        pr >= 0 &&
                        pr < size &&
                        pc >= 0 &&
                        pc < size &&
                        currentPiece.matrix[pr][pc] !== 0
                      ) {
                        cellType = currentPiece.type;
                        isActive = true;
                      } else {
                        // 3. Ghost piece cell
                        const gr = r - ghostY;
                        const gc = c - currentPiece.x;
                        if (
                          gr >= 0 &&
                          gr < size &&
                          gc >= 0 &&
                          gc < size &&
                          currentPiece.matrix[gr][gc] !== 0
                        ) {
                          cellType = currentPiece.type;
                          isGhost = true;
                        }
                      }
                    }

                    if (cellType && !isGhost) {
                      const def = BLOCKS[cellType];
                      return (
                        <div
                          key={`${r}-${c}`}
                          className="relative rounded-sm sm:rounded-[3px] transition-transform duration-75 overflow-hidden"
                          style={{
                            background: def.gradient,
                            borderColor: def.borderColor,
                            borderWidth: '1px',
                            borderStyle: 'solid',
                            boxShadow: isActive
                              ? `0 0 8px ${def.glowColor}, inset 1px 1px 1px ${def.lightHighlight}, inset -1px -1px 2px rgba(0,0,0,0.5)`
                              : `inset 1px 1px 1px ${def.lightHighlight}, inset -1px -1px 2px rgba(0,0,0,0.6)`,
                          }}
                        >
                          {/* Inner Gem Highlight */}
                          <div
                            className="absolute top-0.5 left-0.5 w-1.5 h-1.5 rounded-full opacity-70"
                            style={{ backgroundColor: def.lightHighlight }}
                          />
                        </div>
                      );
                    }

                    if (isGhost && cellType) {
                      const def = BLOCKS[cellType];
                      return (
                        <div
                          key={`${r}-${c}`}
                          className="rounded-sm sm:rounded-[3px] border border-dashed opacity-40 transition-all"
                          style={{
                            borderColor: def.borderColor,
                            backgroundColor: `${def.color}25`,
                          }}
                        />
                      );
                    }

                    // Empty grid cell with faint retro grid wireframe
                    return (
                      <div
                        key={`${r}-${c}`}
                        className="rounded-sm sm:rounded-[3px] bg-slate-950/40 border border-slate-800/30 hover:border-slate-700/40 transition-colors"
                      />
                    );
                  })
                )}
              </div>

              {/* ── Overlay: Pause ─────────────────────────────────── */}
              {isPaused && !isGameOver && (
                <div className="absolute inset-0 bg-background/85 flex flex-col items-center justify-center p-6 text-center z-30">
                  <h2 className="font-hand text-2xl font-bold text-foreground mb-2">
                    {t('paused')}
                  </h2>
                  <p className="text-xs text-foreground-secondary mb-6">
                    {t('pausedHint')}
                  </p>
                  <button
                    onClick={togglePause}
                    className="px-6 py-2.5 rounded-xl bg-cta hover:bg-cta-hover text-cta-foreground font-bold text-sm shadow-lg transition-transform active:scale-95 cursor-pointer"
                  >
                    {t('resume')}
                  </button>
                </div>
              )}

              {/* ── Overlay: Game Over ──────────────────────────────── */}
              {isGameOver && (
                <div className="absolute inset-0 bg-background/90 flex flex-col items-center justify-center p-6 text-center z-30 animate-in fade-in zoom-in-95 duration-200">
                  <div className="w-12 h-12 rounded-2xl border border-border bg-surface flex items-center justify-center text-pen mb-3">
                    <TrophyIcon size={24} />
                  </div>
                  <h2 className="font-hand text-2xl sm:text-3xl font-bold text-foreground mb-1">
                    {tc('gameOver')}
                  </h2>
                  <p className="text-xs text-foreground-secondary max-w-[200px] mb-5">
                    {t('overBody')}
                  </p>

                  <div className="grid grid-cols-2 gap-2 w-full max-w-[220px] mb-6">
                    <div className="rounded-xl border border-border bg-surface p-2.5">
                      <div className="font-hand text-[12px] font-bold uppercase tracking-[0.1em] text-pen">
                        {tc('score')}
                      </div>
                      <div className="font-mono text-lg font-bold text-foreground tabular-nums">
                        {score}
                      </div>
                    </div>
                    <div className="rounded-xl border border-border bg-surface p-2.5">
                      <div className="font-hand text-[12px] font-bold uppercase tracking-[0.1em] text-pen">
                        {t('lines')}
                      </div>
                      <div className="font-mono text-lg font-bold text-accent tabular-nums">
                        {lines}
                      </div>
                    </div>
                  </div>

                  {!user ? (
                    <button
                      onClick={() => setShowLogin(true)}
                      className="mb-3 px-5 py-2 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-300 font-bold text-xs hover:bg-amber-500/30 transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      <StatusGlyph kind="bolt" /> {t('signIn')}
                    </button>
                  ) : saveStatus === 'saving' ? (
                    <div className="mb-3 px-3.5 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 font-medium text-[11px] flex items-center gap-1.5">
                      <StatusGlyph kind="clock" /> {t('saving')}
                    </div>
                  ) : saveStatus === 'saved' ? (
                    <div className="mb-3 px-3.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-medium text-[11px] flex items-center gap-1.5">
                      <StatusGlyph kind="check" /> {t('saved')}
                    </div>
                  ) : saveStatus === 'error' ? (
                    <div className="mb-3 px-3.5 py-1 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-400 font-medium text-[11px] flex items-center gap-1.5">
                      <StatusGlyph kind="alert" /> {t('saveError')}
                    </div>
                  ) : null}

                  <div className="flex items-center gap-2.5">
                    <button
                      onClick={handleRestart}
                      className="px-6 py-2.5 rounded-xl bg-cta hover:bg-cta-hover text-cta-foreground font-black text-xs uppercase tracking-wider shadow-lg transition-transform active:scale-95 cursor-pointer"
                    >
                      {tc('playAgain')}
                    </button>
                    <Link
                      href="/leaderboard?game=blockdrop"
                      className="px-4 py-2.5 rounded-xl border border-border bg-surface hover:bg-surface-hover text-foreground-secondary hover:text-foreground font-bold text-xs transition-colors"
                    >
                      {t('leaderboard')}
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Panel: Next Piece Preview & Hotkeys */}
          <div className="w-full md:w-44 flex flex-row md:flex-col gap-3 justify-center">
            {/* Next Piece Card */}
            <div className="flex-1 md:flex-none flex flex-col items-center rounded-[6px] border-[1.5px] border-pen/55 bg-paper/60 p-3.5">
              <span className="font-hand text-[12px] font-bold uppercase leading-tight tracking-[0.1em] text-pen mb-2">
                {t('next')}
              </span>

              {/* 4x4 Mini Preview Matrix */}
              <div className="dark w-24 h-24 rounded-[6px] border border-border bg-slate-950 p-2 flex items-center justify-center">
                <div
                  className="grid gap-[2px]"
                  style={{
                    gridTemplateColumns: `repeat(${nextPieceDef.matrix[0].length}, minmax(0, 1fr))`,
                  }}
                >
                  {nextPieceDef.matrix.map((row, r) =>
                    row.map((cell, c) => (
                      <div
                        key={`next-${r}-${c}`}
                        className="w-4 h-4 rounded-xs"
                        style={{
                          background:
                            cell !== 0 ? nextPieceDef.gradient : 'transparent',
                          borderColor:
                            cell !== 0
                              ? nextPieceDef.borderColor
                              : 'transparent',
                          borderWidth: cell !== 0 ? '1px' : '0px',
                          boxShadow:
                            cell !== 0
                              ? `inset 1px 1px 1px ${nextPieceDef.lightHighlight}`
                              : 'none',
                        }}
                      />
                    ))
                  )}
                </div>
              </div>
              <span className="font-hand text-[13px] font-bold text-foreground-secondary mt-2">
                {t(`pieces.${nextPiece}`)}
              </span>
            </div>

            {/* Quick Keyboard Reference Card */}
            <div className="hidden md:flex flex-col gap-2 rounded-[6px] border-[1.5px] border-pen/55 bg-paper/60 p-3.5 text-xs text-foreground-muted">
              <div className="font-hand text-[12px] font-bold uppercase leading-tight tracking-[0.1em] text-pen">
                {t('controls')}
              </div>
              <div className="flex items-center justify-between">
                <span>{t('keys.move')}</span>
                <span className="font-mono text-[10px] text-foreground">
                  ← → / A D
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>{t('keys.rotate')}</span>
                <span className="font-mono text-[10px] text-foreground">
                  ↑ / W
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>{t('keys.softDrop')}</span>
                <span className="font-mono text-[10px] text-foreground">
                  ↓ / S
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>{t('keys.hardDrop')}</span>
                <span className="font-mono text-[10px] text-foreground">
                  {tc('space')}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>{t('pause')}</span>
                <span className="font-mono text-[10px] text-foreground">P / Esc</span>
              </div>
            </div>
          </div>
        </div>

        {/* ── Mobile Touch Controls ─────────────────────────────────── */}
        <div className="flex md:hidden flex-col items-center gap-2 w-full max-w-sm mt-2">
          {/* Top row: Hard Drop & Rotate */}
          <div className="flex items-center justify-center gap-4 w-full">
            <button
              onClick={rotatePiece}
              aria-label={t('keys.rotate')}
              className="flex-1 py-3 rounded-xl border border-border bg-surface active:bg-surface-hover text-foreground flex items-center justify-center gap-2 font-bold text-xs shadow-xs"
            >
              <RotateCwIcon size={16} />
              <span>{t('keys.rotate')}</span>
            </button>
            <button
              onClick={hardDrop}
              aria-label={t('keys.hardDrop')}
              className="flex-1 py-3 rounded-xl bg-accent hover:bg-accent-hover text-white flex items-center justify-center gap-2 font-bold text-xs shadow-md active:scale-95"
            >
              <ArrowDownToLineIcon size={16} />
              <span>{t('keys.hardDrop')}</span>
            </button>
          </div>

          {/* Bottom row: Left, Down (Soft), Right */}
          <div className="flex items-center justify-center gap-3 w-full">
            <button
              onClick={moveLeft}
              aria-label={t('keys.left')}
              className="flex-1 py-3 rounded-xl border border-border bg-surface active:bg-surface-hover text-foreground flex items-center justify-center font-bold shadow-xs"
            >
              <ChevronLeftIcon size={20} />
            </button>
            <button
              onClick={softDrop}
              aria-label={t('keys.softDrop')}
              className="flex-1 py-3 rounded-xl border border-border bg-surface active:bg-surface-hover text-foreground flex items-center justify-center font-bold shadow-xs"
            >
              <ChevronDownIcon size={20} />
            </button>
            <button
              onClick={moveRight}
              aria-label={t('keys.right')}
              className="flex-1 py-3 rounded-xl border border-border bg-surface active:bg-surface-hover text-foreground flex items-center justify-center font-bold shadow-xs"
            >
              <ChevronRightIcon size={20} />
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
