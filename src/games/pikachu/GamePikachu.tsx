'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth, LoginModal } from '@/components/auth';
import { usePikachuLogic } from './usePikachuLogic';
import { PikachuTile } from './PikachuTile';
import { ElectricPathOverlay } from './ElectricPathOverlay';
import { useGameSession } from '@/hooks/useGameSession';
import {
  loadPikachuProgress,
  savePikachuProgress,
  clearPikachuProgress,
  fetchPikachuDbProgress,
  formatSavedTime,
} from './storage';
import { PikachuSaveData } from './types';
import { getLevelConfig } from './constants';
import { playSelectSound } from './sounds';

export function GamePikachu() {
  const { user, refreshUser } = useAuth();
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
  } = usePikachuLogic();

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
          } else {
            // DB has no save (e.g. was consumed on another device)
            clearPikachuProgress(user.id);
            setSavedProgress(null);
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
      showNotification(`Progress saved! You can resume from Level ${nextConfig.level} anytime.`, 3000);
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
            <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
              Pikachu
            </h1>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
              Level {levelConfig.level}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-foreground-secondary mt-0.5">
            {levelConfig.name} • {levelConfig.description}
          </p>
        </div>

        {/* Scoreboard & Audio */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Score */}
          <div className="flex flex-col items-center rounded-xl border border-border bg-surface px-3.5 py-1.5 min-w-[70px] shadow-xs">
            <span className="text-[10px] uppercase tracking-wider text-foreground-muted font-semibold">
              Score
            </span>
            <span className="text-sm sm:text-base font-bold text-foreground tabular-nums">
              {score.toLocaleString()}
            </span>
          </div>

          {/* Best Score */}
          <div className="flex flex-col items-center rounded-xl border border-border bg-surface px-3.5 py-1.5 min-w-[70px] shadow-xs">
            <span className="text-[10px] uppercase tracking-wider text-foreground-muted font-semibold">
              Best
            </span>
            <span className="text-sm sm:text-base font-bold text-accent tabular-nums" suppressHydrationWarning>
              {bestScore.toLocaleString()}
            </span>
          </div>

          {/* Audio Toggle */}
          <button
            type="button"
            onClick={toggleMute}
            className={`p-2 rounded-xl border transition-colors shadow-xs ${
              isMuted
                ? 'bg-red-500/10 text-red-500 border-red-500/30'
                : 'bg-surface text-foreground-secondary border-border hover:text-foreground hover:bg-surface-hover'
            }`}
            title={isMuted ? 'Unmute sound' : 'Mute sound'}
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
                ? 'bg-emerald-500'
                : timePercent > 15
                  ? 'bg-amber-500'
                  : 'bg-rose-500 animate-pulse'
            }`}
            style={{ width: `${timePercent}%` }}
          />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs sm:text-sm font-mono font-bold text-foreground-secondary tabular-nums min-w-[55px] text-right">
            ⏱️ {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
          </span>

          {/* Reserved slot for Combo Multiplier - zero layout shift */}
          <div className="w-[62px] h-6 flex items-center justify-center shrink-0">
            <span
              className={`inline-flex items-center justify-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-xs font-bold font-mono transition-all duration-150 ${
                combo > 1 ? 'opacity-100 scale-100' : 'opacity-0 scale-95 pointer-events-none'
              }`}
            >
              🔥 x{combo > 1 ? combo : 2}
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
              className="absolute inset-0 z-40 bg-background/85 backdrop-blur-md flex flex-col items-center justify-center p-3.5 sm:p-6 text-center"
            >
              <motion.div
                initial={{ scale: 0.95, y: 15 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="w-full max-w-md p-5 sm:p-7 rounded-2xl bg-surface/95 border border-accent/40 shadow-2xl text-center text-foreground backdrop-blur-xl"
              >
                <div className="w-13 h-13 sm:w-14 sm:h-14 mx-auto mb-3.5 rounded-full bg-accent/10 border border-accent/40 flex items-center justify-center text-2xl shadow-inner">
                  ⚡
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-foreground tracking-tight uppercase mb-1">
                  Resume Adventure
                </h2>
                <p className="text-xs sm:text-sm text-foreground-secondary mb-4">
                  Welcome back! You conquered Level {savedProgress.currentLevel}. Continue where you left off?
                </p>

                {/* Bento Stats */}
                <div className="grid grid-cols-2 gap-2.5 mb-5 text-left">
                  <div className="p-3 rounded-xl bg-surface-hover/70 border border-border/80">
                    <span className="text-[10px] text-foreground-muted block font-semibold uppercase tracking-wider mb-0.5">
                      Next Stage
                    </span>
                    <span className="text-xs sm:text-sm font-bold text-accent truncate block">
                      Level {savedProgress.nextLevelIdx + 1}: {getLevelConfig(savedProgress.nextLevelIdx).name}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-surface-hover/70 border border-border/80">
                    <span className="text-[10px] text-foreground-muted block font-semibold uppercase tracking-wider mb-0.5">
                      Carried Score
                    </span>
                    <span className="text-xs sm:text-sm font-mono font-bold text-foreground block">
                      {savedProgress.score.toLocaleString()} pts
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-surface-hover/70 border border-border/80">
                    <span className="text-[10px] text-foreground-muted block font-semibold uppercase tracking-wider mb-0.5">
                      Hints Available
                    </span>
                    <span className="text-xs sm:text-sm font-bold text-amber-500 block">
                      💡 {savedProgress.hintsLeft} / 3
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-surface-hover/70 border border-border/80">
                    <span className="text-[10px] text-foreground-muted block font-semibold uppercase tracking-wider mb-0.5">
                      Saved Time
                    </span>
                    <span className="text-xs sm:text-sm font-medium text-foreground-secondary block">
                      🕒 {formatSavedTime(savedProgress.savedAt)}
                    </span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={handleResumeSavedGame}
                    className="w-full py-3 rounded-xl font-extrabold text-sm sm:text-base bg-cta hover:bg-cta-hover text-cta-foreground shadow-md hover:opacity-95 hover:-translate-y-0.5 active:scale-95 transition-all flex items-center justify-center gap-2"
                  >
                    <span>▶️ Continue Game (Level {savedProgress.nextLevelIdx + 1})</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleStartNewGame}
                    className="w-full py-2.5 rounded-xl font-semibold text-xs sm:text-sm bg-surface-hover/60 border border-border hover:bg-surface-hover text-foreground-secondary hover:text-foreground transition-all flex items-center justify-center gap-1.5"
                  >
                    <span>🔄 Start New Game (Level 1)</span>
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
              className="absolute inset-0 z-40 bg-background/80 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center"
            >
              <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground mb-4">GAME PAUSED</h2>
              <button
                type="button"
                onClick={togglePause}
                className="px-6 py-2.5 rounded-xl font-bold bg-primary text-primary-foreground shadow-sm hover:opacity-90 transition-opacity"
              >
                Resume Game
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ── 4. Control Action Bar ────────────────────────────────────── */}
      <div className="w-full flex items-center justify-between gap-3 flex-wrap">
        {/* Status: Pairs left */}
        <div className="flex items-center gap-2 text-xs sm:text-sm text-foreground-secondary">
          <span>Pairs Left:</span>
          <span className="font-mono font-bold text-foreground">{pairsLeft} pairs</span>
          <span className="mx-1 text-border hidden sm:inline">|</span>
          <span className="hidden sm:inline text-xs text-foreground-muted">
            Connect 2 identical tiles with at most 2 turns
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Hint Button */}
          <button
            type="button"
            onClick={useHint}
            disabled={hintsLeft <= 0 || status !== 'playing'}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-surface text-xs sm:text-sm font-medium text-foreground-secondary hover:bg-surface-hover hover:text-foreground transition-colors disabled:opacity-40 disabled:pointer-events-none shadow-xs"
            title="Hint (Max 3 for the run)"
          >
            <span>💡 Hint</span>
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
            <span>Restart</span>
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
            className="fixed bottom-6 z-50 px-5 py-2.5 rounded-full bg-surface border border-accent text-accent font-semibold text-sm shadow-xl backdrop-blur-sm"
          >
            {message}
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
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              className="w-full max-w-md p-6 sm:p-8 rounded-2xl bg-surface border border-border shadow-xl text-center text-foreground"
            >
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-3xl">
                {levelConfig.level >= 6 ? '👑' : '✨'}
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground mb-2">LEVEL {levelConfig.level} CLEARED!</h2>
              <p className="text-sm text-foreground-secondary mb-6">
                {levelConfig.level === 6
                  ? 'Congratulations! You conquered the main campaign! Ready for Endless Mode?'
                  : levelConfig.level > 6
                    ? `Endless Loop Master! You completed ${levelConfig.name}.`
                    : `You have successfully conquered ${levelConfig.name}.`}
              </p>

              <div className="grid grid-cols-2 gap-3 mb-6">
                <div className="p-3.5 rounded-xl bg-surface-hover/60 border border-border">
                  <span className="text-xs text-foreground-muted block mb-1 font-medium">Time Bonus</span>
                  <span className="text-lg font-mono font-bold text-accent">+{timeLeft * 10} pts</span>
                </div>
                <div className="p-3.5 rounded-xl bg-surface-hover/60 border border-border">
                  <span className="text-xs text-foreground-muted block mb-1 font-medium">Total Score</span>
                  <span className="text-lg font-mono font-bold text-foreground">{score.toLocaleString()}</span>
                </div>
              </div>

              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => void handleNextLevel()}
                  className="w-full py-3 rounded-xl font-bold bg-primary text-primary-foreground hover:opacity-90 shadow-sm transition-opacity text-sm sm:text-base flex items-center justify-center gap-2"
                >
                  <span>
                    {levelConfig.level === 6
                      ? 'Enter Endless Mode (Level 7) ➔'
                      : `Next Level (Level ${levelConfig.level + 1}) ➔`}
                  </span>
                </button>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleSaveProgress}
                    disabled={isSaved}
                    className={`py-2.5 px-3 rounded-xl font-semibold text-xs sm:text-sm border transition-all flex items-center justify-center gap-1.5 shadow-xs ${
                      isSaved
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400 cursor-default'
                        : 'bg-surface-hover/80 border-border hover:bg-surface-hover hover:text-foreground text-foreground-secondary active:scale-95'
                    }`}
                  >
                    <span>{isSaved ? '✓ Saved!' : '💾 Save Progress'}</span>
                  </button>

                  <Link
                    href="/games"
                    onClick={() => {
                      if (!isSaved) handleSaveProgress();
                    }}
                    className="py-2.5 px-3 rounded-xl font-semibold text-xs sm:text-sm bg-surface border border-border hover:bg-surface-hover text-foreground-secondary hover:text-foreground transition-all text-center flex items-center justify-center gap-1.5 shadow-xs active:scale-95"
                  >
                    <span>🚪 Save & Exit</span>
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
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              className="w-full max-w-md p-6 sm:p-8 rounded-2xl bg-surface border border-border shadow-xl text-center text-foreground"
            >
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-500/10 border border-red-500/30 flex items-center justify-center text-3xl">
                ⌛
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground mb-2">TIME&apos;S UP!</h2>
              <p className="text-sm text-foreground-secondary mb-6">
                You reached Level {levelConfig.level} ({levelConfig.name}).
              </p>

              <div className="p-4 rounded-xl bg-surface-hover/60 border border-border mb-6">
                <span className="text-xs text-foreground-muted block mb-1 font-medium">Final Score</span>
                <span className="text-2xl font-mono font-bold text-foreground">{score.toLocaleString()}</span>
              </div>

              <div className="flex flex-col gap-3">
                <button
                  type="button"
                  onClick={handleRestart}
                  className="w-full py-3 rounded-xl font-bold bg-primary text-primary-foreground hover:opacity-90 shadow-sm transition-opacity text-sm sm:text-base"
                >
                  🔄 Play Again
                </button>
                <Link
                  href="/leaderboard?game=pikachu"
                  className="w-full py-2.5 rounded-xl font-semibold bg-surface border border-border hover:bg-surface-hover text-foreground-secondary hover:text-foreground text-sm transition-colors text-center shadow-xs"
                >
                  🏆 View Leaderboard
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
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              className="w-full max-w-md p-6 sm:p-8 rounded-2xl bg-surface border border-border shadow-xl text-center text-foreground"
            >
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-3xl">
                👑
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground mb-2">
                ONET MASTER!
              </h2>
              <p className="text-sm text-foreground-secondary mb-6">Incredible! You have conquered all 6 stages of Pikachu!</p>

              <div className="p-4 rounded-xl bg-surface-hover/60 border border-border mb-6">
                <span className="text-xs text-foreground-muted block mb-1 font-medium">Final High Score</span>
                <span className="text-3xl font-mono font-black text-foreground">{score.toLocaleString()}</span>
              </div>

              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => void handleNextLevel()}
                  className="w-full py-3 rounded-xl font-bold bg-primary text-primary-foreground hover:opacity-90 shadow-sm transition-opacity text-sm sm:text-base flex items-center justify-center gap-2"
                >
                  <span>Enter Endless Mode (Level 7) ➔</span>
                </button>
                <button
                  type="button"
                  onClick={handleRestart}
                  className="w-full py-2.5 rounded-xl font-semibold text-xs sm:text-sm bg-surface border border-border hover:bg-surface-hover text-foreground-secondary hover:text-foreground transition-all text-center flex items-center justify-center gap-1.5 shadow-xs active:scale-95"
                >
                  <span>🔄 Play Again from Level 1</span>
                </button>
                <Link
                  href="/leaderboard?game=pikachu"
                  className="w-full py-2.5 rounded-xl font-semibold bg-surface border border-border hover:bg-surface-hover text-foreground-secondary hover:text-foreground text-sm transition-colors text-center shadow-xs"
                >
                  🏆 View Leaderboard
                </Link>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── 9. Login Modal ─────────────────────────────────────────── */}
      {showLogin && (
        <LoginModal
          title={status === 'game_over' ? 'Save your score!' : 'Level Cleared!'}
          subtitle={
            status === 'game_over'
              ? `You scored ${score.toLocaleString()} points! Choose a username to save your score to the leaderboard.`
              : `Level ${levelConfig.level} conquered with ${score.toLocaleString()} points! Choose a username to save your progress.`
          }
          onSuccess={() => setShowLogin(false)}
          onClose={() => setShowLogin(false)}
        />
      )}
    </div>
  );
}
