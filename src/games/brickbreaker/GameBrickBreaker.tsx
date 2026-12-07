'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useBrickBreakerEngine, V_WIDTH, V_HEIGHT } from './useBrickBreakerEngine';
import { useAuth } from '@/components/auth';
import { LoginModal } from '@/components/auth/LoginModal';
import { useGameSession } from '@/hooks/useGameSession';
import { ContinueOffer, useContinue } from '@/components/progress';
import { Glyph } from '@/components/notebook/Glyph';

export function GameBrickBreaker() {
  const { user, refreshUser } = useAuth();
  const { startSession, getSessionToken, ensureSessionToken, getElapsedDuration } = useGameSession('brickbreaker');

  const userDbBest = user?.bestScoreBrickBreaker || 0;

  const {
    canvasRef,
    hudState,
    setPaddleTargetX,
    launchBall,
    fireLaser,
    startGame,
    revive,
    pauseGame,
    toggleMute,
    nextLevel,
  } = useBrickBreakerEngine(userDbBest);
  const cont = useContinue('brickbreaker', Boolean(user));
  const isOver = hudState.status === 'GAME_OVER';

  // ── Offer a coin continue before the run is final ──────────────────────────
  useEffect(() => {
    if (!isOver) {
      cont.reset();
      return;
    }
    if (hudState.score <= 0) {
      cont.decline();
      return;
    }
    void cont.offer({
      stage: hudState.level,
      score: hudState.score,
      getToken: () => getSessionToken(),
      onRevive: revive,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOver]);

  const containerRef = useRef<HTMLDivElement>(null);
  const lastRunIdRef = useRef<number>(0);
  const lastSavedStageKeyRef = useRef<string>('');
  const matchSavedRunIdRef = useRef<number>(0);
  const userScoreSavedRef = useRef<boolean>(false);
  const lastScoreRef = useRef<number>(0);
  const lastStatsRef = useRef<{ level: number; bricksBroken: number; maxCombo: number }>({
    level: 1,
    bricksBroken: 0,
    maxCombo: 0,
  });
  const [showLogin, setShowLogin] = useState<boolean>(false);
  const isDraggingRef = useRef<boolean>(false);
  const [showGuide, setShowGuide] = useState<boolean>(false);
  const [guideTab, setGuideTab] = useState<'basics' | 'angles' | 'bricks' | 'powerups'>('basics');

  const displayHighScore = Math.max(userDbBest, hudState.highScore);

  // ── Responsive canvas sizing (Standard Portal Layout matching Flappy Bird) ──
  const [canvasScale, setCanvasScale] = useState<number>(1);

  useEffect(() => {
    function handleResize() {
      if (!containerRef.current) return;
      const containerW = containerRef.current.clientWidth;
      const scale = Math.min(1, (containerW - 8) / 480);
      setCanvasScale(scale);
    }
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // ── Proactive Game Session Initialization on Mount ────────────────────────
  useEffect(() => {
    startSession(user?.id, user?.username);
  }, [startSession, user?.id, user?.username]);

  // ── Auto-renew session on fresh run start ─────────────────────────────────
  useEffect(() => {
    if (hudState.runId > 0 && hudState.runId !== lastRunIdRef.current) {
      lastRunIdRef.current = hudState.runId;
      lastSavedStageKeyRef.current = '';
      userScoreSavedRef.current = false;
      startSession(user?.id, user?.username, true);
    }
  }, [hudState.runId, startSession, user?.id, user?.username]);

  // ── Guest login prompt on Game Over ───────────────────────────────────────
  useEffect(() => {
    if (hudState.status === 'GAME_OVER') {
      lastScoreRef.current = hudState.score;
      lastStatsRef.current = {
        level: hudState.level,
        bricksBroken: hudState.bricksBroken,
        maxCombo: hudState.maxCombo,
      };
      if (!user && hudState.score > 0) {
        const timer = setTimeout(() => setShowLogin(true), 650);
        return () => clearTimeout(timer);
      }
    }
  }, [hudState.bricksBroken, hudState.level, hudState.maxCombo, hudState.score, hudState.status, user]);

  // ── Helper to persist score to user profile & update global state ─────────
  const saveUserScore = useCallback(
    async (
      targetUserId: string,
      targetUsername: string | null | undefined,
      scoreToSave: number,
      stats: { level: number; bricksBroken: number; maxCombo: number },
      isFinal: boolean
    ) => {
      if (!targetUserId || scoreToSave <= 0) return;

      try {
        const sessionToken = await ensureSessionToken(targetUserId, targetUsername);
        const elapsed = getElapsedDuration();

        const doSubmit = async (token: string | null) => {
          return fetch(`/api/users/${targetUserId}/score`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              game: 'brickbreaker',
              score: scoreToSave,
              sessionToken: token,
              duration: elapsed,
              isFinal,
              level: stats.level,
              bricksBroken: stats.bricksBroken,
              maxCombo: stats.maxCombo,
              extraData: {
                level: stats.level,
                bricksBroken: stats.bricksBroken,
                maxCombo: stats.maxCombo,
              },
            }),
          });
        };

        let scoreRes = await doSubmit(sessionToken);

        // Auto-recover if session expired or was already consumed
        if (!scoreRes.ok && (scoreRes.status === 400 || scoreRes.status === 403 || scoreRes.status === 409)) {
          const freshToken = await startSession(targetUserId, targetUsername, true, true);
          if (freshToken) {
            scoreRes = await doSubmit(freshToken);
          }
        }

        if (scoreRes.ok) {
          const data = await scoreRes.json().catch(() => ({}));
          const nextBest =
            typeof data.bestScoreBrickBreaker === 'number'
              ? data.bestScoreBrickBreaker
              : Math.max(userDbBest, scoreToSave);
          refreshUser({
            bestScoreBrickBreaker: nextBest,
          });
          if (typeof window !== 'undefined') {
            const local = Number.parseInt(localStorage.getItem('neon-brick-breaker-high-score') || '0', 10);
            if (nextBest > local) {
              localStorage.setItem('neon-brick-breaker-high-score', String(nextBest));
            }
          }
        } else {
          const errData = await scoreRes.json().catch(() => ({}));
          console.error(`Failed to save Brick Breaker score (${scoreRes.status}):`, errData);
        }
      } catch (err) {
        console.error('Failed to submit Brick Breaker score:', err);
      }
    },
    [ensureSessionToken, getElapsedDuration, refreshUser, startSession, userDbBest]
  );

  // ── Auto-save pending score when guest logs in ─────────────────────────────
  useEffect(() => {
    if (user?.id && lastScoreRef.current > 0 && !userScoreSavedRef.current) {
      userScoreSavedRef.current = true;
      saveUserScore(
        user.id,
        user.username,
        lastScoreRef.current,
        lastStatsRef.current,
        true
      );
    }
  }, [saveUserScore, user?.id, user?.username]);

  // ── Primary Save lifecycle for Stage Clear & Game Over ─────────────────────
  useEffect(() => {
    if (hudState.status !== 'STAGE_CLEAR' && hudState.status !== 'GAME_OVER') {
      return;
    }

    const isGameOver = hudState.status === 'GAME_OVER';
    // Wait for the continue offer: the run is only final once it is declined.
    if (isGameOver && !cont.settled) return;
    const currentRunId = hudState.runId;
    const currentScore = hudState.score;
    const stateKey = isGameOver
      ? `${currentRunId}:GAME_OVER`
      : `${currentRunId}:STAGE_CLEAR:${hudState.level}`;

    if (lastSavedStageKeyRef.current === stateKey) return;
    lastSavedStageKeyRef.current = stateKey;

    const currentLevel = hudState.level;
    const currentBricksBroken = hudState.bricksBroken;
    const currentMaxCombo = hudState.maxCombo;
    const stats = {
      level: currentLevel,
      bricksBroken: currentBricksBroken,
      maxCombo: currentMaxCombo,
    };

    if (isGameOver) {
      lastScoreRef.current = currentScore;
      lastStatsRef.current = stats;
      if (typeof window !== 'undefined') {
        const local = Number.parseInt(localStorage.getItem('neon-brick-breaker-high-score') || '0', 10);
        if (currentScore > local) {
          localStorage.setItem('neon-brick-breaker-high-score', String(currentScore));
        }
      }
    }

    (async () => {
      try {
        const sessionToken = await ensureSessionToken(user?.id, user?.username);
        const elapsed = getElapsedDuration();

        // 1. Submit score to user profile first (if authenticated)
        if (user?.id && currentScore > 0) {
          userScoreSavedRef.current = true;
          await saveUserScore(user.id, user.username, currentScore, stats, isGameOver);
        }

        // 2. Record Match History once per run on Game Over (sequential, after score save)
        if (isGameOver && matchSavedRunIdRef.current !== currentRunId) {
          matchSavedRunIdRef.current = currentRunId;
          fetch('/api/matches', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              gameType: 'brickbreaker',
              sessionToken,
              players: [
                {
                  userId: user?.id,
                  username: user?.username || 'Guest',
                  score: currentScore,
                  result: currentScore >= 1000 ? 'win' : 'loss',
                },
              ],
              duration: elapsed,
              gameData: {
                score: currentScore,
                level: currentLevel,
                bricksBroken: currentBricksBroken,
                maxCombo: currentMaxCombo,
              },
            }),
          }).catch((err) => console.error('Failed to save Brick Breaker match:', err));
        }
      } catch (err) {
        console.error('Failed in score/match lifecycle:', err);
      }
    })();
  }, [
    ensureSessionToken,
    getElapsedDuration,
    hudState.bricksBroken,
    hudState.level,
    hudState.maxCombo,
    hudState.runId,
    hudState.score,
    hudState.status,
    cont.settled,
    saveUserScore,
    user?.id,
    user?.username,
  ]);

  // Pointer Tracking with Pointer Capture for Butter-Smooth Dragging
  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        /* noop */
      }
      isDraggingRef.current = true;

      const rect = canvas.getBoundingClientRect();
      const scaleX = V_WIDTH / rect.width;
      const canvasX = (e.clientX - rect.left) * scaleX;
      setPaddleTargetX(canvasX);

      if (hudState.status === 'STAGE_CLEAR') {
        nextLevel();
        return;
      }

      if (hudState.status === 'PLAYING') {
        launchBall();
        fireLaser();
      }
    },
    [canvasRef, fireLaser, hudState.status, launchBall, nextLevel, setPaddleTargetX]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (!isDraggingRef.current && e.pointerType === 'touch') return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const scaleX = V_WIDTH / rect.width;
      const canvasX = (e.clientX - rect.left) * scaleX;
      setPaddleTargetX(canvasX);
    },
    [canvasRef, setPaddleTargetX]
  );

  const handlePointerUp = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    isDraggingRef.current = false;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      /* noop */
    }
  }, []);

  return (
    <>
      <ContinueOffer controller={cont} />
      {showLogin && (
        <LoginModal
          title="Save your score!"
          subtitle={`You scored ${(lastScoreRef.current || hudState.score).toLocaleString()}! Choose a username to save your score to the global leaderboard.`}
          onSuccess={() => {
            setShowLogin(false);
          }}
          onClose={() => setShowLogin(false)}
        />
      )}
      <div className="flex flex-col items-center gap-6 w-full select-none">
      {/* ── 1. Header (Standardized Portal Layout matching Flappy Bird) ── */}
      <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h1 className="font-hand text-[clamp(2rem,4.4vw,2.75rem)] font-bold leading-tight tracking-[-0.005em] text-accent">
            Brick Breaker
          </h1>
          <p className="text-sm text-foreground-secondary mt-0.5">
            Shatter glass bricks, master deflection angles, and chase high score combos.
          </p>
        </div>

        {/* Scoreboard Cards */}
        <div className="flex items-center gap-3">
          <div className="flex flex-col items-center rounded-[6px] border-[1.5px] border-pen/55 bg-paper/60 px-4 py-1.5 min-w-[80px]">
            <span className="font-hand text-[12px] font-bold uppercase leading-tight tracking-[0.1em] text-pen">
              Score
            </span>
            <span className="font-mono text-lg font-bold text-foreground tabular-nums">
              {hudState.score.toLocaleString()}
            </span>
          </div>
          <div className="flex flex-col items-center rounded-[6px] border-[1.5px] border-pen/55 bg-paper/60 px-4 py-1.5 min-w-[80px]">
            <span className="font-hand text-[12px] font-bold uppercase leading-tight tracking-[0.1em] text-pen">
              Stage
            </span>
            <span className="font-mono text-lg font-bold text-foreground tabular-nums">
              {hudState.level}
            </span>
          </div>
          <div className="flex flex-col items-center rounded-[6px] border-[1.5px] border-pen/55 bg-paper/60 px-4 py-1.5 min-w-[80px]">
            <span className="font-hand text-[12px] font-bold uppercase leading-tight tracking-[0.1em] text-pen">
              Best
            </span>
            <span className="font-mono text-lg font-bold text-accent tabular-nums" suppressHydrationWarning>
              {displayHighScore.toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      {/* ── 2. Controls Bar (Clean, Solid, Pro matching Flappy Bird) ── */}
      <div className="w-full flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2 text-xs text-foreground-muted">
          <kbd className="px-1.5 py-0.5 rounded border border-border bg-surface text-foreground-secondary font-mono text-[10px]">
            A
          </kbd>
          <span>/</span>
          <kbd className="px-1.5 py-0.5 rounded border border-border bg-surface text-foreground-secondary font-mono text-[10px]">
            D
          </kbd>
          <span>move</span>
          <span className="mx-1 text-border">|</span>
          <kbd className="px-1.5 py-0.5 rounded border border-border bg-surface text-foreground-secondary font-mono text-[10px]">
            Space
          </kbd>
          <span>launch / laser</span>
          <span className="mx-1 text-border">|</span>
          <span>drag to steer</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleMute}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-surface text-xs font-medium transition-all cursor-pointer ${
              hudState.isMuted ? 'bg-pen-light text-pen' : 'text-foreground-secondary hover:bg-surface-hover hover:text-foreground'
            }`}
            title={hudState.isMuted ? 'Unmute Sound' : 'Mute Sound'}
            aria-label={hudState.isMuted ? 'Unmute sound' : 'Mute sound'}
            aria-pressed={hudState.isMuted}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
              {hudState.isMuted ? <path d="m16 9.5 5 5m0-5-5 5" /> : <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />}
            </svg>
          </button>

          <button
            type="button"
            onClick={startGame}
            className="flex items-center gap-2 px-4 py-2 rounded-lg border border-border bg-surface text-sm font-medium text-foreground-secondary hover:bg-surface-hover hover:text-foreground transition-all hover:-translate-y-0.5 cursor-pointer"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
            >
              <polyline points="1 4 1 10 7 10" />
              <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
            </svg>
            <span>Restart</span>
          </button>
        </div>
      </div>

      {/* ── 3. Canvas Container (Centered Arena matching Flappy Bird) ── */}
      <div ref={containerRef} className="w-full flex flex-col items-center">
        {/* Active Status Strip (Shields & Active Power-ups) */}
        <div
          className="flex items-center justify-between px-1 mb-2 text-xs transition-all"
          style={{
            width: 480 * canvasScale,
            maxWidth: '100%',
          }}
        >
          <div className="flex items-center gap-1.5">
            <span className="font-hand text-[12px] font-bold uppercase leading-tight tracking-[0.1em] text-pen">
              Shields
            </span>
            <div className="flex items-center gap-1" role="img" aria-label={`${hudState.lives} shields`}>
              {[1, 2, 3, 4, 5].slice(0, Math.max(3, hudState.lives)).map((heartIndex) => (
                <span
                  key={heartIndex}
                  aria-hidden="true"
                  className={`flex text-pen transition-transform duration-200 ${
                    heartIndex <= hudState.lives ? 'scale-100' : 'scale-75 opacity-30'
                  }`}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
                    <path
                      d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"
                      fill={heartIndex <= hudState.lives ? 'currentColor' : 'none'}
                    />
                  </svg>
                </span>
              ))}
            </div>
          </div>

          {/* Active Power-up Badges */}
          <div className="flex items-center gap-1.5">
            {hudState.activePowerups.laser > 0 && (
              <span className="inline-flex items-center gap-1 rounded-[4px] border border-border bg-surface px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums text-accent shadow-surface-sm">
                LASER {hudState.activePowerups.laser}s
              </span>
            )}
            {hudState.activePowerups.expand > 0 && (
              <span className="inline-flex items-center gap-1 rounded-[4px] border border-border bg-surface px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums text-[#9a6a06] shadow-surface-sm">
                <Glyph name="arrows-h" size={11} /> EXPAND {hudState.activePowerups.expand}s
              </span>
            )}
            {hudState.activePowerups.fireball > 0 && (
              <span className="inline-flex items-center gap-1 rounded-[4px] border border-border bg-surface px-2 py-0.5 font-mono text-[11px] font-bold text-pen shadow-surface-sm">
                FIREBALL
              </span>
            )}
          </div>
        </div>

        {/* Main Canvas Arena */}
        <div
          data-surface="arena"
          className="dark screen relative rounded-2xl border border-border bg-[#060b18] overflow-hidden shadow-2xl"
          style={{
            width: 480 * canvasScale,
            height: 600 * canvasScale,
            maxWidth: '100%',
          }}
        >
          <canvas
            ref={canvasRef}
            width={V_WIDTH}
            height={V_HEIGHT}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="block cursor-ew-resize touch-none select-none"
            style={{
              width: 480 * canvasScale,
              height: 600 * canvasScale,
              maxWidth: '100%',
              aspectRatio: `${V_WIDTH}/${V_HEIGHT}`,
            }}
            aria-label="Neon Brick Breaker arena"
          />

        {/* ── Pre-game Overlay (Clean, Human-crafted, No AI Gradients) ─── */}
        <AnimatePresence>
          {hudState.status === 'IDLE' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex items-center justify-center bg-slate-950/70 backdrop-blur-[3px] p-4"
            >
              <div className="w-full max-w-[300px] rounded-2xl border border-border bg-surface/95 p-4 sm:p-5 text-center text-foreground shadow-2xl backdrop-blur-md">
                <div className="flex justify-center text-accent">
                  <Glyph name="brick" size={30} />
                </div>
                <h2 className="mt-1 text-xl font-bold tracking-tight text-foreground">
                  Ready to Break?
                </h2>
                <p className="mt-1 text-[11px] leading-relaxed text-foreground-secondary">
                  Shatter glass bricks, collect power-up modules, and master paddle deflection physics.
                </p>

                {/* Controls breakdown */}
                <div className="mt-3 p-2.5 rounded-xl border border-border bg-background-secondary/60 text-xs text-foreground-secondary space-y-1 text-left">
                  <div className="flex items-center justify-between">
                    <span className="text-foreground-muted">Move Paddle:</span>
                    <span className="font-mono text-[11px] text-foreground font-medium">[A] / [D] or Drag</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-foreground-muted">Launch & Fire:</span>
                    <span className="font-mono text-[11px] text-foreground font-medium">[Space] or Click</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={startGame}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-accent hover:bg-accent-hover px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all active:scale-[0.98] cursor-pointer"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                    <polygon points="5 3 19 12 5 21 5 3" />
                  </svg>
                  <span>Start Game</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowGuide(true)}
                  className="mt-1.5 flex w-full items-center justify-center gap-1.5 rounded-xl border border-border bg-surface hover:bg-surface-hover px-3 py-1.5 text-xs font-medium text-foreground-secondary hover:text-foreground transition-all cursor-pointer"
                >
                  <span>Rules &amp; Guide</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── 5. Pause Screen Overlay ─────────────────────────────────── */}
        <AnimatePresence>
          {hudState.status === 'PAUSED' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex items-center justify-center bg-slate-950/70 backdrop-blur-[3px] p-4"
            >
              <div className="w-full max-w-[280px] rounded-2xl border border-border bg-surface/95 p-4 sm:p-5 text-center shadow-2xl backdrop-blur-md">
                <h2 className="text-lg font-bold tracking-tight text-foreground">
                  Game Paused
                </h2>
                <p className="mt-1 text-xs text-foreground-secondary mb-4">
                  Press [P] or click Resume to continue.
                </p>
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={pauseGame}
                    className="w-full rounded-xl bg-accent hover:bg-accent-hover px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all active:scale-[0.98] cursor-pointer"
                  >
                    Resume
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowGuide(true)}
                    className="w-full rounded-xl border border-border bg-surface hover:bg-surface-hover px-4 py-1.5 text-xs font-medium text-foreground-secondary hover:text-foreground transition-all cursor-pointer"
                  >
                    Rules &amp; Guide
                  </button>
                  <button
                    type="button"
                    onClick={startGame}
                    className="w-full rounded-xl border border-border bg-surface hover:bg-surface-hover px-4 py-1.5 text-xs font-medium text-foreground-secondary hover:text-foreground transition-all cursor-pointer"
                  >
                    Restart
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── 6. Stage Clear Modal ────────────────────────────────────── */}
        <AnimatePresence>
          {hudState.status === 'STAGE_CLEAR' && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex items-center justify-center bg-slate-950/75 backdrop-blur-[3px] p-4 z-20"
            >
              <div className="w-full max-w-[300px] rounded-2xl border border-border bg-surface/95 p-4 sm:p-5 text-center shadow-2xl backdrop-blur-md">
                <div className="mb-1 flex justify-center text-[#c48a0c]"><Glyph name="trophy" size={26} /></div>
                <h2 className="text-lg font-bold text-foreground tracking-tight">
                  Stage {hudState.level} Complete!
                </h2>
                <p className="text-xs text-foreground-secondary mt-0.5 mb-3">
                  {hudState.level === 15
                    ? 'All 15 handcrafted stages cleared! Entering Endless Mode.'
                    : hudState.level > 15
                    ? 'Endless sector cleared. Power-up modules reset.'
                    : 'Sector cleared. Power-up modules reset.'}
                </p>

                {/* Stats Summary */}
                <div className="grid grid-cols-2 gap-2 text-center mb-3">
                  <div className="rounded-xl border border-border bg-background-secondary/60 p-2">
                    <span className="block text-[9px] font-semibold tracking-wider text-foreground-muted uppercase">Sector Bonus</span>
                    <span className="font-mono text-sm font-bold text-emerald-400">
                      +{(1000 * hudState.level).toLocaleString()}
                    </span>
                  </div>
                  <div className="rounded-xl border border-border bg-background-secondary/60 p-2">
                    <span className="block text-[9px] font-semibold tracking-wider text-foreground-muted uppercase">Total Score</span>
                    <span className="font-mono text-sm font-bold text-foreground">
                      {hudState.score.toLocaleString()}
                    </span>
                  </div>
                  <div className="rounded-xl border border-border bg-background-secondary/60 p-2">
                    <span className="block text-[9px] font-semibold tracking-wider text-foreground-muted uppercase">Bricks Broken</span>
                    <span className="font-mono text-xs font-semibold text-foreground-secondary">
                      {hudState.bricksBroken}
                    </span>
                  </div>
                  <div className="rounded-xl border border-border bg-background-secondary/60 p-2">
                    <span className="block text-[9px] font-semibold tracking-wider text-foreground-muted uppercase">Max Combo</span>
                    <span className="font-mono text-xs font-semibold text-amber-400">
                      x{hudState.maxCombo}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={nextLevel}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-accent hover:bg-accent-hover px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all active:scale-[0.98] cursor-pointer"
                >
                  <span>Continue to Stage {hudState.level + 1}</span>
                  <span>▶</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── 7. Game Over Modal ──────────────────────────────────────── */}
        <AnimatePresence>
          {hudState.status === 'GAME_OVER' && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex items-center justify-center bg-slate-950/75 backdrop-blur-[3px] p-4 z-20"
            >
              <div className="w-full max-w-[300px] rounded-2xl border border-border bg-surface/95 p-4 sm:p-5 text-center shadow-2xl backdrop-blur-md">
                <div className="text-[11px] font-bold uppercase tracking-[0.24em] text-rose-400">
                  Game Over
                </div>

                <div className="mt-2 text-3xl font-extrabold tracking-tight tabular-nums text-foreground">
                  {hudState.score.toLocaleString()}
                </div>

                <p className="mt-0.5 text-xs text-foreground-secondary">
                  Best Score: <span className="font-bold text-accent tabular-nums">{displayHighScore.toLocaleString()}</span>
                </p>

                {/* Stats Summary */}
                <div className="grid grid-cols-2 gap-2 text-center my-3">
                  <div className="rounded-xl border border-border bg-background-secondary/60 p-2">
                    <span className="block text-[9px] font-semibold tracking-wider text-foreground-muted uppercase">Stage Reached</span>
                    <span className="font-mono text-xs font-bold text-foreground">
                      Stage {hudState.level}
                    </span>
                  </div>
                  <div className="rounded-xl border border-border bg-background-secondary/60 p-2">
                    <span className="block text-[9px] font-semibold tracking-wider text-foreground-muted uppercase">Bricks Broken</span>
                    <span className="font-mono text-xs font-bold text-foreground">
                      {hudState.bricksBroken}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={startGame}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-accent hover:bg-accent-hover px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all active:scale-[0.98] cursor-pointer"
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  >
                    <polyline points="1 4 1 10 7 10" />
                    <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
                  </svg>
                  <span>Play Again</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        </div>

        {/* Mobile touch hint (Like Flappy Bird) */}
        <p className="sm:hidden text-xs text-foreground-muted text-center mt-3">
          Touch and drag anywhere on screen to steer paddle • Tap to launch/fire
        </p>
      </div>

      {/* ── 8. Interactive Game Guide Modal ("How to Play") ─────────────── */}
      <AnimatePresence>
        {showGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.2 }}
              className="relative flex flex-col w-full max-w-lg max-h-[88vh] rounded-3xl border border-white/10 bg-slate-900/95 p-5 sm:p-6 shadow-2xl backdrop-blur-2xl text-slate-200 overflow-hidden"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-500/20 text-sky-300 font-bold text-base border border-sky-400/30">
                    <Glyph name="book" size={16} />
                  </span>
                  <div>
                    <h3 className="text-base sm:text-lg font-black tracking-wide text-white">
                      HOW TO PLAY
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      Master paddle angles, shatter bricks & chain combos
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setShowGuide(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-slate-800/80 hover:bg-slate-700 text-slate-300 transition-colors cursor-pointer"
                  title="Close Guide"
                  aria-label="Close guide"
                >
                  <Glyph name="close" size={14} />
                </button>
              </div>

              {/* Tab Navigation */}
              <div className="flex items-center gap-1.5 my-3 p-1 rounded-2xl bg-background-secondary/60 border border-border text-xs font-semibold">
                <button
                  onClick={() => setGuideTab('basics')}
                  className={`flex-1 py-1.5 rounded-xl transition-all cursor-pointer text-center ${
                    guideTab === 'basics'
                      ? 'bg-accent text-white shadow-sm font-semibold'
                      : 'text-foreground-secondary hover:text-foreground'
                  }`}
                >
                  Basics
                </button>
                <button
                  onClick={() => setGuideTab('angles')}
                  className={`flex-1 py-1.5 rounded-xl transition-all cursor-pointer text-center ${
                    guideTab === 'angles'
                      ? 'bg-accent text-white shadow-sm font-semibold'
                      : 'text-foreground-secondary hover:text-foreground'
                  }`}
                >
                  Angles
                </button>
                <button
                  onClick={() => setGuideTab('bricks')}
                  className={`flex-1 py-1.5 rounded-xl transition-all cursor-pointer text-center ${
                    guideTab === 'bricks'
                      ? 'bg-accent text-white shadow-sm font-semibold'
                      : 'text-foreground-secondary hover:text-foreground'
                  }`}
                >
                  Bricks
                </button>
                <button
                  onClick={() => setGuideTab('powerups')}
                  className={`flex-1 py-1.5 rounded-xl transition-all cursor-pointer text-center ${
                    guideTab === 'powerups'
                      ? 'bg-accent text-white shadow-sm font-semibold'
                      : 'text-foreground-secondary hover:text-foreground'
                  }`}
                >
                  Power-ups
                </button>
              </div>

              {/* Tab Content (Scrollable) */}
              <div className="flex-1 overflow-y-auto pr-1 space-y-3 text-xs text-slate-300 custom-scrollbar">
                {/* ── TAB 1: BASICS ── */}
                {guideTab === 'basics' && (
                  <div className="space-y-3">
                    <div className="rounded-2xl border border-sky-400/20 bg-sky-950/30 p-3.5">
                      <h4 className="font-bold text-sky-300 text-sm mb-1 flex items-center gap-1.5">
                        <Glyph name="target" size={14} /> Primary Objective
                      </h4>
                      <p className="text-slate-300 leading-relaxed text-[12px]">
                        Deflect the glowing cyber balls with your paddle to shatter all destructible neon glass bricks. Clear every stage to progress through infinite cyber sectors!
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div className="rounded-2xl border border-white/10 bg-slate-950/50 p-3">
                        <div className="font-bold text-indigo-300 mb-1 flex items-center gap-1.5">
                          <Glyph name="keyboard" size={14} /> Desktop Controls
                        </div>
                        <ul className="space-y-1 text-slate-400 text-[11px]">
                          <li>• <strong className="text-slate-200">[A] / [D]</strong> or <strong className="text-slate-200">[←] / [→]</strong>: Move Paddle</li>
                          <li>• <strong className="text-slate-200">Mouse Drag</strong>: Direct paddle steering</li>
                          <li>• <strong className="text-slate-200">[Space] / Click</strong>: Launch ball & Fire Lasers</li>
                          <li>• <strong className="text-slate-200">[P]</strong>: Pause / Resume</li>
                        </ul>
                      </div>

                      <div className="rounded-2xl border border-white/10 bg-slate-950/50 p-3">
                        <div className="font-bold text-rose-300 mb-1 flex items-center gap-1.5">
                          <Glyph name="phone" size={14} /> Mobile Controls
                        </div>
                        <ul className="space-y-1 text-slate-400 text-[11px]">
                          <li>• <strong className="text-slate-200">Touch & Drag</strong>: Smooth paddle tracking</li>
                          <li>• <strong className="text-slate-200">LAUNCH / FIRE Button</strong>: Launch & blast lasers</li>
                          <li>• <strong className="text-slate-200">Tap Screen</strong>: Fast one-tap laser firing</li>
                        </ul>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-white/10 bg-slate-950/50 p-3 flex items-start gap-3">
                      <span className="text-rose-400"><Glyph name="heart" size={24} /></span>
                      <div className="text-[12px]">
                        <strong className="text-slate-200 block mb-0.5">Shield System (Lives)</strong>
                        <p className="text-slate-400 leading-relaxed">
                          You start with 3 heart shields. If all balls fall below the paddle, you lose 1 life and respawn a fresh ball. Game ends when all 3 shields shatter!
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* ── TAB 2: ANGLES ── */}
                {guideTab === 'angles' && (
                  <div className="space-y-3">
                    <div className="rounded-2xl border border-amber-400/20 bg-amber-950/20 p-3.5">
                      <h4 className="font-bold text-amber-300 text-sm mb-1 flex items-center gap-1.5">
                        <Glyph name="angle" size={14} /> Paddle Angle Physics
                      </h4>
                      <p className="text-slate-300 leading-relaxed text-[12px]">
                        The ball does not bounce symmetrically! The trajectory depends on <strong>where the ball strikes your paddle</strong>.
                      </p>
                    </div>

                    {/* Visual Angle Diagram */}
                    <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-4 flex flex-col items-center">
                      <div className="text-[10px] text-slate-400 uppercase tracking-wider mb-2 font-semibold">
                        Paddle Deflection Diagram
                      </div>
                      
                      <div className="relative w-full max-w-xs h-24 border-b-2 border-sky-400/50 flex items-end justify-between px-2 pb-1">
                        {/* Trajectory rays */}
                        <div className="absolute left-4 bottom-2 text-rose-300 text-[10px] font-mono flex flex-col items-center">
                          <span>↖ -68°</span>
                          <span className="text-[9px] text-slate-500">Sharp Left</span>
                        </div>
                        <div className="absolute left-1/4 bottom-7 text-sky-300 text-[10px] font-mono">
                          <span>↖ -35°</span>
                        </div>
                        <div className="absolute left-1/2 -translate-x-1/2 bottom-12 text-emerald-300 text-[10px] font-mono flex flex-col items-center">
                          <span>↑ 90°</span>
                          <span className="text-[9px] text-emerald-400">Vertical Safe</span>
                        </div>
                        <div className="absolute right-1/4 bottom-7 text-sky-300 text-[10px] font-mono">
                          <span>↗ +35°</span>
                        </div>
                        <div className="absolute right-4 bottom-2 text-rose-300 text-[10px] font-mono flex flex-col items-center">
                          <span>↗ +68°</span>
                          <span className="text-[9px] text-slate-500">Sharp Right</span>
                        </div>
                      </div>

                      {/* Paddle graphic representation */}
                      <div className="w-full max-w-xs mt-2 h-4 rounded-full border border-border bg-surface flex items-center justify-between px-3 text-[8px] font-bold text-foreground">
                        <span className="text-rose-400">EDGE</span>
                        <span className="text-emerald-400">SWEET SPOT</span>
                        <span className="text-rose-400">EDGE</span>
                      </div>
                    </div>

                    <div className="space-y-2 text-[11px] text-slate-400">
                      <p>
                        <Glyph name="bulb" size={12} className="text-amber-300" /> <strong className="text-slate-200">Center Hit:</strong> Returns the ball vertically into the center cluster.
                      </p>
                      <p>
                        <Glyph name="bolt" size={12} className="text-amber-300" /> <strong className="text-slate-200">Edge Hit:</strong> Launches the ball at steep sideways angles — essential for slipping behind brick barricades and carving up the ceiling!
                      </p>
                    </div>
                  </div>
                )}

                {/* ── TAB 3: BRICKS ── */}
                {guideTab === 'bricks' && (
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div className="rounded-xl border border-sky-400/30 bg-sky-950/30 p-2.5 flex items-center gap-3">
                        <div className="h-6 w-10 rounded border border-sky-300 bg-sky-400/30 flex items-center justify-center font-bold text-[10px] text-sky-200">
                          1
                        </div>
                        <div className="text-[11px]">
                          <strong className="text-sky-300 block">Sky Glass (Normal)</strong>
                          <span className="text-slate-400">1 hit to shatter • 100 pts</span>
                        </div>
                      </div>

                      <div className="rounded-xl border border-indigo-400/30 bg-indigo-950/30 p-2.5 flex items-center gap-3">
                        <div className="h-6 w-10 rounded border border-indigo-300 bg-indigo-400/30 flex items-center justify-center font-bold text-[10px] text-indigo-200">
                          2
                        </div>
                        <div className="text-[11px]">
                          <strong className="text-indigo-300 block">Lavender (Reinforced)</strong>
                          <span className="text-slate-400">2 hits required • 200 pts</span>
                        </div>
                      </div>

                      <div className="rounded-xl border border-rose-400/30 bg-rose-950/30 p-2.5 flex items-center gap-3">
                        <div className="h-6 w-10 rounded border border-rose-300 bg-rose-400/30 flex items-center justify-center text-xs text-rose-200">
                          <Glyph name="burst" size={14} />
                        </div>
                        <div className="text-[11px]">
                          <strong className="text-rose-300 block">Blush (Explosive)</strong>
                          <span className="text-slate-400">Chain blasts neighbors! • 300 pts</span>
                        </div>
                      </div>

                      <div className="rounded-xl border border-slate-500/30 bg-slate-900/60 p-2.5 flex items-center gap-3">
                        <div className="h-6 w-10 rounded border border-slate-400 bg-slate-600/40 flex items-center justify-center text-xs text-slate-300">
                          <Glyph name="shield" size={14} />
                        </div>
                        <div className="text-[11px]">
                          <strong className="text-slate-300 block">Titanium Barrier</strong>
                          <span className="text-slate-400">Indestructible • Deflects ball</span>
                        </div>
                      </div>

                      <div className="rounded-xl border border-amber-400/30 bg-amber-950/30 p-2.5 flex items-center gap-3 sm:col-span-2">
                        <div className="h-6 w-10 rounded border border-amber-300 bg-amber-400/30 flex items-center justify-center text-xs text-amber-200">
                          <Glyph name="star4" size={14} />
                        </div>
                        <div className="text-[11px]">
                          <strong className="text-amber-300 block">Golden Star (Power-up)</strong>
                          <span className="text-slate-400">Guaranteed to drop a special capsule! • 250 pts</span>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-white/10 bg-slate-950/50 p-3">
                      <strong className="text-slate-200 text-[12px] mb-1 flex items-center gap-1.5"><span className="text-rose-300"><Glyph name="flame" size={13} /></span> Combo Multiplier</strong>
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        Destroying multiple bricks in a single volley without the ball returning to the paddle multiplies points up to <strong className="text-amber-300">5.0x</strong>!
                      </p>
                    </div>
                  </div>
                )}

                {/* ── TAB 4: POWER-UPS ── */}
                {guideTab === 'powerups' && (
                  <div className="space-y-2">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                      <div className="rounded-xl border border-pink-400/20 bg-pink-950/20 p-2.5 flex items-center gap-2.5">
                        <span className="text-pink-300"><Glyph name="bolt" size={16} /></span>
                        <div>
                          <strong className="text-pink-300 block">Laser Cannons (3s)</strong>
                          <span className="text-slate-400">Dual blasters. Shoot with Space or Tap!</span>
                        </div>
                      </div>

                      <div className="rounded-xl border border-sky-400/20 bg-sky-950/20 p-2.5 flex items-center gap-2.5">
                        <span className="text-sky-300"><Glyph name="star4" size={16} /></span>
                        <div>
                          <strong className="text-sky-300 block">Multi-Ball</strong>
                          <span className="text-slate-400">Spawns 2 extra balls simultaneously.</span>
                        </div>
                      </div>

                      <div className="rounded-xl border border-amber-400/20 bg-amber-950/20 p-2.5 flex items-center gap-2.5">
                        <span className="text-amber-300"><Glyph name="arrows-h" size={16} /></span>
                        <div>
                          <strong className="text-amber-300 block">Expand Paddle (6s)</strong>
                          <span className="text-slate-400">Increases paddle width by 40%.</span>
                        </div>
                      </div>

                      <div className="rounded-xl border border-rose-400/20 bg-rose-950/20 p-2.5 flex items-center gap-2.5">
                        <span className="text-rose-300"><Glyph name="flame" size={16} /></span>
                        <div>
                          <strong className="text-rose-300 block">Fireball (5s)</strong>
                          <span className="text-slate-400">Rips through bricks without bouncing.</span>
                        </div>
                      </div>

                      <div className="rounded-xl border border-emerald-400/20 bg-emerald-950/20 p-2.5 flex items-center gap-2.5">
                        <span className="text-emerald-300"><Glyph name="hourglass" size={16} /></span>
                        <div>
                          <strong className="text-emerald-300 block">Slow Motion (10s)</strong>
                          <span className="text-slate-400">Calms ball speed for pinpoint aiming.</span>
                        </div>
                      </div>

                      <div className="rounded-xl border border-rose-400/20 bg-rose-950/20 p-2.5 flex items-center gap-2.5">
                        <span className="text-rose-300"><Glyph name="heart" size={16} /></span>
                        <div>
                          <strong className="text-rose-300 block">Shield Restore</strong>
                          <span className="text-slate-400">Restores +1 heart shield (up to 5).</span>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-3 mt-2 flex items-center gap-2.5">
                      <span className="text-sky-300"><Glyph name="rocket" size={20} /></span>
                      <div className="text-[11px] text-slate-400">
                        <strong className="text-slate-200 block">Ultra-Smooth Potato-Engine</strong>
                        Zero shadow-blur overhead, batched rendering calls, and 120ms throttled HUD guarantee a solid 60 FPS on any laptop or mobile device!
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Close Button */}
              <div className="pt-3 mt-2 border-t border-border flex justify-end">
                <button
                  onClick={() => setShowGuide(false)}
                  className="rounded-xl bg-accent hover:bg-accent-hover px-6 py-2 text-xs font-semibold text-white transition-colors cursor-pointer shadow-sm"
                >
                  Got It! Let&apos;s Play
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  </>
);
}
