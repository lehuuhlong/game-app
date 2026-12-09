'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Link } from '@/i18n/navigation';
import { PenArrow } from '@/components/notebook/doodles';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth, LoginModal } from '@/components/auth';
import { usePikachuLogic, type PikachuNotice } from './usePikachuLogic';
import { useLocale, useTranslations } from 'next-intl';
import { PikachuTile } from './PikachuTile';
import { ElectricPathOverlay } from './ElectricPathOverlay';
import { useGameSession } from '@/hooks/useGameSession';
import {
  loadPikachuProgress,
  getPikachuSaveKey,
  savePikachuProgress,
  clearPikachuProgress,
  fetchPikachuDbProgress,
  formatSavedTime,
} from './storage';
import { PikachuSaveData, type GravityType } from './types';
import { getLevelConfig } from './constants';
import { FOCUS } from '@/components/wall/ui';
import { playSelectSound } from './sounds';

/** Endless-mode gravity → its message key. */
const ENDLESS_KEY: Record<GravityType, 'down' | 'left' | 'right' | 'centerV' | 'centerH' | 'up'> = {
  none: 'down',
  down: 'down',
  left: 'left',
  right: 'right',
  'center-vertical': 'centerV',
  'center-horizontal': 'centerH',
  up: 'up',
};
const CAMPAIGN_LEVELS = 6;

export function GamePikachu() {
  const t = useTranslations('play.pikachu');
  const tc = useTranslations('play.common');
  const locale = useLocale();
  const { user, refreshUser } = useAuth();
  const levelText = (level: number) => {
    if (level <= CAMPAIGN_LEVELS) {
      const k = `l${level}` as 'l1';
      return { name: t(`levels.${k}.name`), description: t(`levels.${k}.desc`) };
    }
    const g = ENDLESS_KEY[getLevelConfig(level - 1).gravity];
    const loop = Math.floor((level - 1) / CAMPAIGN_LEVELS) + 1;
    return {
      name: t('endlessName', { name: t(`endless.${g}.name`), loop }),
      description: t('endlessDesc', { desc: t(`endless.${g}.desc`), loop }),
    };
  };
  const noticeText = (n: PikachuNotice) => {
    switch (n.key) {
      case 'levelStart':
        return t('notice.levelStart', { level: n.level, name: levelText(n.level).name });
      case 'resumed':
      case 'saved':
        return t(`notice.${n.key}`, { level: n.level });
      default:
        return t(`notice.${n.key}`);
    }
  };
  const boardRef = useRef<HTMLDivElement>(null);

  const {
    levelConfig,
    levelIdx,
    board,
    activePath,
    score,
    pairsLeft,
    timeLeft,
    combo,
    hintsLeft,
    isMuted,
    status,
    message,
    savedProgress,
    setSavedProgress,
    selectCell,
    useHint,
    togglePause,
    toggleMute,
    nextLevel,
    restartGame,
    startLevel,
    prepareLevel,
    resumeSavedGame,
    startNewGame,
    showNotification,
  } = usePikachuLogic(user?.id);

  // ── Sync High Score & Persistence ──────────────────────────────────
  const { startSession, ensureSessionToken, getElapsedDuration } = useGameSession('pikachu');
  const [localBestScore, setLocalBestScore] = useState(() => {
    if (typeof window === 'undefined') return 0;
    try {
      const saved = Number(localStorage.getItem('pikachu_best_score') || '0');
      return saved > 0 ? saved : 0;
    } catch {
      return 0;
    }
  });
  const [showLogin, setShowLogin] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const matchSavedRef = useRef(false);
  const userScoreSavedRef = useRef(false);
  const wasGameOverRef = useRef(false);
  const saveClearedRef = useRef(false);
  const accumulatedDurationRef = useRef(0);
  /** Set while handleNextLevel moves from the level 6 victory into endless mode. */
  const continuingRunRef = useRef(false);
  /** The level 6 victory score save (it writes the endless-mode checkpoint); settles, never rejects. */
  const victorySaveRef = useRef<Promise<void> | null>(null);
  const advancingRef = useRef(false);

  // Sync accumulated duration whenever a saved game is loaded
  useEffect(() => {
    if (savedProgress) {
      const minPriorDuration = (savedProgress.nextLevelIdx || 0) * 25;
      accumulatedDurationRef.current = Math.max(
        savedProgress.accumulatedDuration || 0,
        minPriorDuration
      );
    }
  }, [savedProgress]);

  // Check cloud saved progress from MongoDB when user logs in during ready state
  useEffect(() => {
    if (status !== 'ready') return;

    if (user?.id) {
      if (user.pikachuSavedGame) {
        const cloudSave: PikachuSaveData = {
          nextLevelIdx: user.pikachuSavedGame.nextLevelIdx,
          currentLevel: user.pikachuSavedGame.currentLevel,
          score: user.pikachuSavedGame.score,
          hintsLeft: user.pikachuSavedGame.hintsLeft,
          accumulatedDuration: user.pikachuSavedGame.accumulatedDuration,
          savedAt: user.pikachuSavedGame.savedAt,
          userId: user.id,
        };
        setSavedProgress(cloudSave);
        prepareLevel(cloudSave.nextLevelIdx, cloudSave.score, cloudSave.hintsLeft);
      } else {
        // Fetch real-time from DB to handle saves made on other devices
        fetchPikachuDbProgress(user.id).then((cloudSave) => {
          if (cloudSave) {
            setSavedProgress(cloudSave);
            prepareLevel(cloudSave.nextLevelIdx, cloudSave.score, cloudSave.hintsLeft);
          } else if (cloudSave === null) {
            // The cloud has no save. A guest save made before signing in is adopted instead of
            // wiped (the next checkpoint save uploads it); a stale user-slot save was consumed on
            // another device and is cleared. A failed request (undefined) changes nothing.
            const guest = loadPikachuProgress(null);
            if (guest) {
              const adopted: PikachuSaveData = { ...guest, userId: user.id };
              savePikachuProgress(adopted);
              try {
                localStorage.removeItem(getPikachuSaveKey(null));
              } catch {
                /* ignore */
              }
              setSavedProgress(adopted);
              prepareLevel(adopted.nextLevelIdx, adopted.score, adopted.hintsLeft);
            } else {
              try {
                localStorage.removeItem(getPikachuSaveKey(user.id));
              } catch {
                /* ignore */
              }
              setSavedProgress(null);
            }
          }
        });
      }
    } else {
      const local = loadPikachuProgress(null);
      if (local) {
        setSavedProgress(local);
        prepareLevel(local.nextLevelIdx, local.score, local.hintsLeft);
      }
    }
  }, [user?.id, user?.pikachuSavedGame, status, setSavedProgress, prepareLevel]);

  const getTotalElapsedDuration = useCallback(() => {
    return accumulatedDurationRef.current + getElapsedDuration();
  }, [getElapsedDuration]);

  useEffect(() => {
    startSession(user?.id, user?.username);
  }, [startSession, user?.id, user?.username]);

  // ── Auto-renew session ONLY when game restarts after game over ─────
  useEffect(() => {
    const isGameOver = status === 'game_over' || status === 'victory';
    if (!isGameOver && wasGameOverRef.current) {
      if (continuingRunRef.current) {
        // Entering endless mode: handleNextLevel already started the new run with the play
        // time carried over.
        continuingRunRef.current = false;
      } else {
        // Starting a fresh run after previous game over: force new session token & reset start time
        startSession(user?.id, user?.username, true);
        accumulatedDurationRef.current = 0;
        matchSavedRef.current = false;
        userScoreSavedRef.current = false;
        setIsSaved(false);
      }
    }
    wasGameOverRef.current = isGameOver;
  }, [status, startSession, user?.id, user?.username]);

  // Persist local best score when current score exceeds it
  useEffect(() => {
    if (score > localBestScore) {
      try {
        localStorage.setItem('pikachu_best_score', String(score));
        setLocalBestScore(score);
      } catch {}
    }
  }, [score, localBestScore]);

  // Show login modal when unauthenticated player completes a level or gets game over
  useEffect(() => {
    const isFinished = status === 'level_cleared' || status === 'game_over' || status === 'victory';
    if (isFinished && !user) {
      const t = setTimeout(() => setShowLogin(true), 600);
      return () => clearTimeout(t);
    }
  }, [status, user]);

  // Clear save on game over so lost runs cannot be resumed. (Victory writes a checkpoint for
  // endless mode instead: see the score save below and handleNextLevel.)
  // Runs once per finished run: refreshUser() replaces the user object and triggers a
  // profile re-sync, so depending on `user` without a guard re-fires this effect forever.
  const userId = user?.id;
  useEffect(() => {
    const isFinished = status === 'game_over';
    if (!isFinished) {
      saveClearedRef.current = false;
      return;
    }
    if (saveClearedRef.current) return;
    saveClearedRef.current = true;
    clearPikachuProgress(userId);
    setSavedProgress(null);
    if (userId) {
      refreshUser({ pikachuSavedGame: null });
    }
  }, [status, userId, refreshUser, setSavedProgress]);

  // Reset saved status when a new level begins
  useEffect(() => {
    if (status === 'playing') {
      setIsSaved(false);
    }
  }, [status]);

  // Sync to database when a level is cleared or the game ends (victory / game_over)
  useEffect(() => {
    if (status === 'playing') {
      matchSavedRef.current = false;
      userScoreSavedRef.current = false;
      return;
    }

    const isLevelCleared = status === 'level_cleared';
    const isGameOver = status === 'game_over' || status === 'victory';
    if ((!isLevelCleared && !isGameOver) || score <= 0) return;

    // The run that sends the victory save (the effect re-runs whenever `user` changes).
    const sendsVictorySave = status === 'victory' && !!user?.id && !userScoreSavedRef.current;
    const job = (async () => {
      const sessionToken = await ensureSessionToken(user?.id, user?.username);
      const elapsed = getTotalElapsedDuration();

      // Level 6 victory ends this run, but the player may go on into endless mode: keep a
      // checkpoint for the next level so that run (a new one) can carry this play time.
      const victorySave: PikachuSaveData | undefined =
        status === 'victory'
          ? {
              nextLevelIdx: levelIdx + 1,
              currentLevel: levelIdx + 1,
              score,
              hintsLeft,
              accumulatedDuration: elapsed,
              savedAt: Date.now(),
              userId: user?.id || null,
            }
          : undefined;
      if (victorySave) savePikachuProgress(victorySave);

      // Save match session to /api/matches on game completion
      if (isGameOver && !matchSavedRef.current) {
        matchSavedRef.current = true;
        fetch('/api/matches', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            gameType: 'pikachu',
            sessionToken,
            players: [
              {
                userId: user?.id,
                username: user ? user.username : 'Guest',
                score,
                result: status === 'victory' ? 'win' : 'loss',
              },
            ],
            duration: elapsed,
            gameData: { level: levelIdx + 1, score },
          }),
        }).catch((e) => console.error('Failed to post match:', e));
      }

      // Save user record ONLY if user is logged in AND score or level exceeds previous best
      if (user && user.id && !userScoreSavedRef.current) {
        const shouldUpdateScore = score > (user.pikachuBestScore || 0);
        const shouldUpdateLevel = (levelIdx + 1) > (user.pikachuHighestLevel || 0);

        if (shouldUpdateScore || shouldUpdateLevel || victorySave) {
          userScoreSavedRef.current = true;

          const payload = {
            game: 'pikachu',
            score,
            level: levelIdx + 1,
            sessionToken,
            duration: elapsed,
            isFinal: isGameOver,
            ...(victorySave ? { savedGame: victorySave } : {}),
          };

          const scoreSave = fetch(`/api/users/${user.id}/score`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          })
            .then(async (r) => {
              if (r.status === 403 || r.status === 400) {
                const errData = await r.json().catch(() => ({}));
                // Auto-recover if session expired (e.g. computer left idle overnight)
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
              if (d && d.pikachuBestScore !== undefined) {
                refreshUser({
                  pikachuBestScore: d.pikachuBestScore,
                  pikachuHighestLevel: d.pikachuHighestLevel,
                });
                if (typeof window !== 'undefined') {
                  window.dispatchEvent(new CustomEvent('userProfileUpdated'));
                }
              }
            })
            .catch((e) => console.error('Failed to save pikachu score:', e));
          if (victorySave) await scoreSave;
        } else {
          // Score has not beaten best score, mark handled so we don't repeatedly check
          userScoreSavedRef.current = true;
        }
      }
    })();
    if (sendsVictorySave) {
      victorySaveRef.current = job.catch((e) => console.error('Failed to save pikachu victory:', e));
    }
  }, [
    status,
    score,
    user,
    levelIdx,
    hintsLeft,
    refreshUser,
    ensureSessionToken,
    startSession,
    getTotalElapsedDuration,
  ]);

  // Explicit Save Progress action on Level Cleared screen
  const handleSaveProgress = useCallback(async () => {
    const totalDuration = getTotalElapsedDuration();
    const nextIdx = levelIdx + 1;
    const nextConfig = getLevelConfig(nextIdx);

    const saveData: PikachuSaveData = {
      nextLevelIdx: nextIdx,
      currentLevel: levelConfig.level,
      score,
      hintsLeft,
      accumulatedDuration: totalDuration,
      savedAt: Date.now(),
      userId: user?.id || null,
    };

    const ok = savePikachuProgress(saveData);
    if (ok) {
      setSavedProgress(saveData);
      setIsSaved(true);
      playSelectSound(isMuted);
      showNotification({ key: 'saved', level: nextConfig.level }, 3000);
    }

    // Explicitly guarantee user score update to backend for leaderboard
    if (user && user.id) {
      try {
        const sessionToken = await ensureSessionToken(user.id, user.username);
        const payload = {
          game: 'pikachu',
          score,
          level: levelConfig.level,
          sessionToken,
          duration: totalDuration,
          savedGame: saveData,
          isFinal: false,
        };

        const res = await fetch(`/api/users/${user.id}/score`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const d = await res.json();
        if (d && d.pikachuBestScore !== undefined) {
          refreshUser({
            pikachuBestScore: d.pikachuBestScore,
            pikachuHighestLevel: d.pikachuHighestLevel,
            pikachuSavedGame: saveData,
          });
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('userProfileUpdated'));
          }
        }
      } catch (e) {
        console.error('Failed to sync score to leaderboard on save:', e);
      }
    }
  }, [
    getTotalElapsedDuration,
    levelIdx,
    levelConfig,
    score,
    hintsLeft,
    user,
    setSavedProgress,
    isMuted,
    showNotification,
    ensureSessionToken,
    refreshUser,
  ]);

  const handleResumeSavedGame = useCallback(async () => {
    if (!savedProgress) return;
    const minPriorDuration = (savedProgress.nextLevelIdx || 0) * 25;
    accumulatedDurationRef.current = Math.max(
      savedProgress.accumulatedDuration || 0,
      minPriorDuration
    );
    const runToken = await startSession(user?.id, user?.username, true);
    matchSavedRef.current = false;
    userScoreSavedRef.current = false;
    setIsSaved(false);

    // Consume the checkpoint immediately upon starting to play
    // If player quits mid-level, closes browser, or completes the game, they cannot replay from this checkpoint.
    // The new run's token lets the server carry the checkpoint's play time over to this run.
    clearPikachuProgress(user?.id, runToken);
    const targetSave = savedProgress;
    setSavedProgress(null);
    if (user) {
      refreshUser({ pikachuSavedGame: null });
    }

    resumeSavedGame(targetSave);
  }, [savedProgress, startSession, user, refreshUser, resumeSavedGame, setSavedProgress]);

  const handleStartNewGame = useCallback(() => {
    clearPikachuProgress(user?.id);
    accumulatedDurationRef.current = 0;
    setSavedProgress(null);
    if (user) {
      refreshUser({ pikachuSavedGame: null });
    }
    matchSavedRef.current = false;
    userScoreSavedRef.current = false;
    setIsSaved(false);
    setShowLogin(false);
    startSession(user?.id, user?.username, true);
    startNewGame();
  }, [user, refreshUser, setSavedProgress, startSession, startNewGame]);

  const handleNextLevel = async () => {
    if (advancingRef.current) return;
    advancingRef.current = true;
    try {
      const enteringEndless = status === 'victory';
      setSavedProgress(null);
      if (user) {
        refreshUser({ pikachuSavedGame: null });
      }
      setIsSaved(false);
      matchSavedRef.current = false;
      userScoreSavedRef.current = false;
      setShowLogin(false);
      if (enteringEndless) {
        // The level 6 victory recorded this run (final score + match). Endless mode is a new run
        // that resumes the victory checkpoint, so the play time so far carries over.
        const playedSeconds = getTotalElapsedDuration();
        await victorySaveRef.current;
        victorySaveRef.current = null;
        continuingRunRef.current = true;
        const runToken = await startSession(user?.id, user?.username, true);
        accumulatedDurationRef.current = playedSeconds;
        clearPikachuProgress(user?.id, runToken);
      } else {
        // When advancing to next level, consume any existing checkpoint
        clearPikachuProgress(user?.id);
        // Renew session token (but preserve original start time) when advancing to next level.
        startSession(user?.id, user?.username, true, true);
      }
      nextLevel();
    } finally {
      advancingRef.current = false;
    }
  };

  const handleRestart = () => {
    handleStartNewGame();
  };

  const bestScore = Math.max(user?.pikachuBestScore || 0, localBestScore, score);
  const timePercent = Math.max(0, Math.min(100, (timeLeft / levelConfig.timeLimit) * 100));

  return (
    <div className="flex flex-col items-center gap-3.5 sm:gap-4.5 w-full max-w-[800px] mx-auto select-none">
      {/* ── 1. Header Matching Portal Style ───────────────────────────── */}
      <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-hand text-[clamp(2rem,4.4vw,2.75rem)] font-bold leading-tight tracking-[-0.005em] text-accent">
              Pikachu
            </h1>
            <span className="stamp h-auto w-auto rounded-[6px] border-2 px-2 py-0.5 text-[14px] tabular-nums [--stamp-rot:-4deg]">
              {t('level', { level: levelConfig.level })}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-foreground-secondary mt-0.5">
            {levelText(levelConfig.level).name} • {levelText(levelConfig.level).description}
          </p>
        </div>

        {/* Scoreboard & Audio */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Score */}
          <div className="flex flex-col items-center rounded-[6px] border-[1.5px] border-pen/55 bg-paper/60 px-3.5 py-1.5 min-w-[70px]">
            <span className="font-hand text-[12px] font-bold uppercase leading-tight tracking-[0.1em] text-pen">
              {tc('score')}
            </span>
            <span className="font-mono text-sm sm:text-base font-bold text-foreground tabular-nums">
              {score.toLocaleString()}
            </span>
          </div>

          {/* Best Score */}
          <div className="flex flex-col items-center rounded-[6px] border-[1.5px] border-pen/55 bg-paper/60 px-3.5 py-1.5 min-w-[70px]">
            <span className="font-hand text-[12px] font-bold uppercase leading-tight tracking-[0.1em] text-pen">
              {tc('best')}
            </span>
            <span className="font-mono text-sm sm:text-base font-bold text-accent tabular-nums" suppressHydrationWarning>
              {bestScore.toLocaleString()}
            </span>
          </div>

          {/* Audio Toggle */}
          <button
            type="button"
            onClick={toggleMute}
            className={`p-2 rounded-xl border transition-colors shadow-xs ${
              isMuted
                ? 'bg-pen-light text-pen border-pen/30'
                : 'bg-surface text-foreground-secondary border-border hover:text-foreground hover:bg-surface-hover'
            }`}
            title={isMuted ? t('unmute') : t('mute')}
          >
            {isMuted ? (
              <svg className="w-4.5 h-4.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
              </svg>
            ) : (
              <svg className="w-4.5 h-4.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* ── 2. Timer Bar & Combo Streak ──────────────────────────────── */}
      <div className="w-full flex items-center gap-3 h-7">
        {/* Time bar */}
        <div className="relative flex-1 h-2 sm:h-2.5 bg-surface-hover/80 rounded-full overflow-hidden border border-border shadow-xs">
          <motion.div
            className={`h-full rounded-full transition-all duration-300 ${
              timePercent > 40
                ? 'bg-accent'
                : timePercent > 15
                  ? 'bg-tape-gold'
                  : 'bg-pen animate-pulse'
            }`}
            style={{ width: `${timePercent}%` }}
          />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="inline-flex min-w-[55px] items-center justify-end gap-1 text-xs sm:text-sm font-mono font-bold text-foreground-secondary tabular-nums">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
              <circle cx="12" cy="13.5" r="7.5" />
              <path d="M10 3h4M12 3v3M12 13.5V10" />
            </svg>
            <span className="sr-only">{t('timeLeft')} </span>
            {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
          </span>

          {/* Reserved slot for Combo Multiplier - zero layout shift */}
          <div className="w-[62px] h-6 flex items-center justify-center shrink-0">
            <span
              className={`inline-flex items-center justify-center gap-1 rounded-full bg-highlighter px-2 py-0.5 font-mono text-xs font-bold text-foreground transition-all duration-150 ${
                combo > 1 ? 'opacity-100 scale-100' : 'opacity-0 scale-95 pointer-events-none'
              }`}
            >
              x{combo > 1 ? combo : 2}
            </span>
          </div>
        </div>
      </div>

      {/* ── 3. Main Playing Board ────────────────────────────────────── */}
      <div className="relative w-full flex items-center justify-center p-1.5 sm:p-2.5 rounded-xl sm:rounded-2xl bg-[#1a2744] border border-[#2a3f6e] shadow-lg overflow-hidden">
        {/* Board container */}
        <div
          ref={boardRef}
          className="relative w-full grid gap-[1px] sm:gap-[2px] md:gap-1 z-10"
          style={{
            gridTemplateColumns: `repeat(${levelConfig.cols}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${levelConfig.rows}, minmax(0, 1fr))`,
          }}
        >
          {/* Subtle background empty slot placeholders */}
          {board.map((row) =>
            row.map((cell) => (
              <div
                key={`slot_${cell.r}_${cell.c}`}
                className="aspect-[4/5] w-full rounded-none bg-[#0f1b33]/40 border border-[#1e2f52]/30 pointer-events-none"
                style={{
                  gridRowStart: cell.r + 1,
                  gridColumnStart: cell.c + 1,
                }}
              />
            )),
          )}

          {/* Active tiles with smooth layout sliding */}
          {board.flatMap((row) =>
            row.filter((cell) => cell.tile !== null).map((cell) => <PikachuTile key={cell.tile!.id} cell={cell} onSelect={selectCell} />),
          )}

          {/* Electric Path Overlay */}
          <ElectricPathOverlay path={activePath} rows={levelConfig.rows} cols={levelConfig.cols} boardRef={boardRef} />
        </div>

        {/* Resume Saved Game Overlay */}
        <AnimatePresence>
          {status === 'ready' && savedProgress && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-40 bg-paper/80 backdrop-blur-[2px] flex flex-col items-center justify-center p-3.5 sm:p-6 text-center"
            >
              <motion.div
                initial={{ scale: 0.95, y: 15 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="sheet taped relative w-full max-w-md rounded-[6px] p-5 pt-7 text-center text-foreground sm:p-7 sm:pt-8 [--tape-rot:2deg]"
              >
                <span
                  aria-hidden="true"
                  className="stamp stamp-in absolute -right-2 -top-4 h-14 w-14 bg-paper/85 text-[13px] [--stamp-delay:0.15s] [--stamp-rot:12deg]"
                >
                  {t('resume.stamp')}
                </span>
                <h2 className="font-hand text-[1.75rem] font-bold leading-none text-accent mb-2">
                  {t('resume.title')}
                </h2>
                <p className="text-xs sm:text-sm text-foreground-secondary mb-4">
                  {t('resume.body', { level: savedProgress.currentLevel })}
                </p>

                {/* Bento Stats */}
                <div className="grid grid-cols-2 gap-2.5 mb-5 text-left">
                  <div className="rounded-[6px] border-[1.5px] border-pen/55 bg-paper/60 p-3">
                    <span className="block font-hand text-[12px] font-bold uppercase leading-tight tracking-[0.1em] text-pen mb-0.5">
                      {t('resume.next')}
                    </span>
                    <span className="text-xs sm:text-sm font-bold text-accent truncate block">
                      {t('levelNamed', { level: savedProgress.nextLevelIdx + 1, name: levelText(savedProgress.nextLevelIdx + 1).name })}
                    </span>
                  </div>
                  <div className="rounded-[6px] border-[1.5px] border-pen/55 bg-paper/60 p-3">
                    <span className="block font-hand text-[12px] font-bold uppercase leading-tight tracking-[0.1em] text-pen mb-0.5">
                      {t('resume.carried')}
                    </span>
                    <span className="text-xs sm:text-sm font-mono font-bold text-foreground block">
                      {t('pts', { n: savedProgress.score })}
                    </span>
                  </div>
                  <div className="rounded-[6px] border-[1.5px] border-pen/55 bg-paper/60 p-3">
                    <span className="block font-hand text-[12px] font-bold uppercase leading-tight tracking-[0.1em] text-pen mb-0.5">
                      {t('resume.hints')}
                    </span>
                    <span className="block font-mono text-xs font-bold tabular-nums text-accent sm:text-sm">
                      {savedProgress.hintsLeft} / 3
                    </span>
                  </div>
                  <div className="rounded-[6px] border-[1.5px] border-pen/55 bg-paper/60 p-3">
                    <span className="block font-hand text-[12px] font-bold uppercase leading-tight tracking-[0.1em] text-pen mb-0.5">
                      {t('resume.savedAt')}
                    </span>
                    <span className="text-xs sm:text-sm font-medium text-foreground-secondary block">
                      {formatSavedTime(savedProgress.savedAt, locale, t('justNow'))}
                    </span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={handleResumeSavedGame}
                    className={`btn-ink h-11 w-full text-[14px] ${FOCUS}`}
                  >
                    <span>{t('resume.continue', { level: savedProgress.nextLevelIdx + 1 })}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleStartNewGame}
                    className={`btn-pencil h-11 w-full text-[14px] ${FOCUS}`}
                  >
                    <span>{t('resume.newGame')}</span>
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Pause Overlay */}
        <AnimatePresence>
          {status === 'paused' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-40 bg-paper/80 backdrop-blur-[2px] flex flex-col items-center justify-center p-6 text-center"
            >
              <h2 className="font-hand text-[2rem] font-bold leading-none text-accent mb-4">
                <span className="hl">{t('paused')}</span>
              </h2>
              <button
                type="button"
                onClick={togglePause}
                className={`btn-ink h-11 px-6 text-[14px] ${FOCUS}`}
              >
                {t('resumeGame')}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ── 4. Control Action Bar ────────────────────────────────────── */}
      <div className="w-full flex items-center justify-between gap-3 flex-wrap">
        {/* Status: Pairs left */}
        <div className="flex items-center gap-2 text-xs sm:text-sm text-foreground-secondary">
          <span>{t('pairsLeft')}</span>
          <span className="font-mono font-bold text-foreground">{t('pairs', { count: pairsLeft })}</span>
          <span className="mx-1 text-border hidden sm:inline">|</span>
          <span className="hidden sm:inline text-xs text-foreground-muted">
            {t('howTo')}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Hint Button */}
          <button
            type="button"
            onClick={useHint}
            disabled={hintsLeft <= 0 || status !== 'playing'}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-surface text-xs sm:text-sm font-medium text-foreground-secondary hover:bg-surface-hover hover:text-foreground transition-colors disabled:opacity-40 disabled:pointer-events-none shadow-xs"
            title={t('hintTitle')}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.3 1.1 2.2h5c0-.9.4-1.7 1.1-2.2A6 6 0 0 0 12 3Z" />
            </svg>
            <span>{t('hint')}</span>
            <span className="px-1.5 py-0.2 rounded-full bg-accent/10 text-accent font-mono text-[11px] font-bold">
              {hintsLeft} / 3
            </span>
          </button>

          {/* Restart Button */}
          <button
            type="button"
            onClick={restartGame}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-surface text-xs sm:text-sm font-medium text-foreground-secondary hover:bg-surface-hover hover:text-foreground transition-colors shadow-xs"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <polyline points="1 4 1 10 7 10" />
              <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
            </svg>
            <span>{tc('restart')}</span>
          </button>
        </div>
      </div>

      {/* ── 5. Toast Notification ────────────────────────────────────── */}
      <AnimatePresence>
        {message && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="sticky-note fixed bottom-6 z-50 px-5 py-2.5 font-hand text-[16px] font-bold [--note-rot:-1deg]"
          >
            {noticeText(message)}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── 6. Level Cleared Modal ───────────────────────────────────── */}
      <AnimatePresence>
        {status === 'level_cleared' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[rgb(30_26_20/0.45)] backdrop-blur-[2px] flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              role="dialog"
              aria-modal="true"
              aria-label={t('cleared.title', { level: levelConfig.level })}
              className="sticky-note taped relative w-full max-w-md px-6 pb-6 pt-8 text-center sm:px-8 [--note-color:var(--sticky-green)] [--note-rot:-1deg]"
            >
              <span
                aria-hidden="true"
                className="stamp stamp-in absolute -right-2 -top-4 h-14 w-14 bg-paper/85 text-[13px] [--stamp-delay:0.2s] [--stamp-rot:12deg]"
              >
                {t('cleared.stamp')}
              </span>
              <h2 className="font-hand text-[1.9rem] font-bold leading-none mb-2">{t('cleared.title', { level: levelConfig.level })}</h2>
              <p className="text-sm text-[#5b5230] mb-5">
                {levelConfig.level === CAMPAIGN_LEVELS
                  ? t('cleared.campaign')
                  : levelConfig.level > CAMPAIGN_LEVELS
                    ? t('cleared.endless', { name: levelText(levelConfig.level).name })
                    : t('cleared.normal', { name: levelText(levelConfig.level).name })}
              </p>

              <div className="grid grid-cols-2 gap-3 mb-6">
                <div className="rounded-[6px] bg-paper/80 p-3">
                  <span className="block font-hand text-[12px] font-bold uppercase tracking-[0.1em] text-pen mb-0.5">{t('cleared.timeBonus')}</span>
                  <span className="font-mono text-lg font-bold tabular-nums text-accent">+{t('pts', { n: timeLeft * 10 })}</span>
                </div>
                <div className="rounded-[6px] bg-paper/80 p-3">
                  <span className="block font-hand text-[12px] font-bold uppercase tracking-[0.1em] text-pen mb-0.5">{t('cleared.total')}</span>
                  <span className="font-mono text-lg font-bold tabular-nums text-[#2b2614]">{score.toLocaleString()}</span>
                </div>
              </div>

              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => void handleNextLevel()}
                  className={`btn-ink h-11 w-full text-[14px] ${FOCUS}`}
                >
                  <span>
                    {levelConfig.level === CAMPAIGN_LEVELS
                      ? t('endlessCta')
                      : t('cleared.next', { level: levelConfig.level + 1 })}
                  </span>
                  <PenArrow className="h-3 w-6" draw={false} />
                </button>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleSaveProgress}
                    disabled={isSaved}
                    className={`btn-pencil h-11 px-3 text-[13px] ${FOCUS} ${isSaved ? 'cursor-default text-accent' : ''}`}
                  >
                    <span>{isSaved ? t('cleared.saved') : t('cleared.save')}</span>
                  </button>

                  <Link
                    href="/games"
                    onClick={() => {
                      if (!isSaved) handleSaveProgress();
                    }}
                    className={`btn-pencil h-11 px-3 text-[13px] ${FOCUS}`}
                  >
                    <span>{t('cleared.saveExit')}</span>
                  </Link>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── 7. Game Over Modal ───────────────────────────────────────── */}
      <AnimatePresence>
        {status === 'game_over' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[rgb(30_26_20/0.45)] backdrop-blur-[2px] flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              role="dialog"
              aria-modal="true"
              aria-label={t('over.aria')}
              className="sticky-note taped relative w-full max-w-md px-6 pb-6 pt-8 text-center sm:px-8 [--note-color:var(--sticky-pink)] [--note-rot:1deg]"
            >
              <span
                aria-hidden="true"
                className="stamp stamp-in absolute -right-2 -top-4 h-14 w-14 bg-paper/85 text-[13px] [--stamp-delay:0.2s] [--stamp-rot:12deg]"
              >
                {t('over.stamp')}
              </span>
              <h2 className="font-hand text-[1.9rem] font-bold leading-none mb-2">{t('over.title')}</h2>
              <p className="text-sm text-[#5b5230] mb-5">
                {t('over.body', { level: levelConfig.level, name: levelText(levelConfig.level).name })}
              </p>

              <div className="rounded-[6px] bg-paper/80 p-4 mb-5">
                <span className="block font-hand text-[12px] font-bold uppercase tracking-[0.1em] text-pen mb-0.5">{t('finalScore')}</span>
                <span className="font-mono text-2xl font-bold tabular-nums text-[#2b2614]">{score.toLocaleString()}</span>
              </div>

              <div className="flex flex-col gap-3">
                <button
                  type="button"
                  onClick={handleRestart}
                  className={`btn-ink h-11 w-full text-[14px] ${FOCUS}`}
                >
                  {tc('playAgain')}
                </button>
                <Link
                  href="/leaderboard?game=pikachu"
                  className={`btn-pencil h-11 w-full text-[14px] ${FOCUS}`}
                >
                  {tc('viewLeaderboard')}
                </Link>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── 8. Victory Modal (Passed All Levels) ──────────────────────── */}
      <AnimatePresence>
        {status === 'victory' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[rgb(30_26_20/0.45)] backdrop-blur-[2px] flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              role="dialog"
              aria-modal="true"
              aria-label={t('victory.aria')}
              className="sticky-note taped relative w-full max-w-md px-6 pb-6 pt-8 text-center sm:px-8 [--note-rot:-1deg]"
            >
              <span
                aria-hidden="true"
                className="stamp stamp-in absolute -right-2 -top-4 h-14 w-14 bg-paper/85 text-[15px] tabular-nums [--stamp-delay:0.2s] [--stamp-rot:12deg]"
              >
                6/6
              </span>
              <h2 className="font-hand text-[1.9rem] font-bold leading-none mb-2">
                <span className="hl">{t('victory.title')}</span>
              </h2>
              <p className="text-sm text-[#5b5230] mb-5">{t('victory.body')}</p>

              <div className="rounded-[6px] bg-paper/80 p-4 mb-5">
                <span className="block font-hand text-[12px] font-bold uppercase tracking-[0.1em] text-pen mb-0.5">{t('finalScore')}</span>
                <span className="font-mono text-3xl font-bold tabular-nums text-[#2b2614]">{score.toLocaleString()}</span>
              </div>

              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => void handleNextLevel()}
                  className={`btn-ink h-11 w-full text-[14px] ${FOCUS}`}
                >
                  <span>{t('endlessCta')}</span>
                  <PenArrow className="h-3 w-6" draw={false} />
                </button>
                <button
                  type="button"
                  onClick={handleRestart}
                  className={`btn-pencil h-11 w-full text-[14px] ${FOCUS}`}
                >
                  <span>{t('victory.again')}</span>
                </button>
                <Link
                  href="/leaderboard?game=pikachu"
                  className={`btn-pencil h-11 w-full text-[14px] ${FOCUS}`}
                >
                  {tc('viewLeaderboard')}
                </Link>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── 9. Login Modal ─────────────────────────────────────────── */}
      {showLogin && (
        <LoginModal
          title={status === 'game_over' ? tc('saveTitle') : t('login.title')}
          subtitle={
            status === 'game_over'
              ? t('login.over', { score })
              : t('login.cleared', { level: levelConfig.level, score })
          }
          onSuccess={() => setShowLogin(false)}
          onClose={() => setShowLogin(false)}
        />
      )}
    </div>
  );
}
