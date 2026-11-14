'use client';

/**
 * Neon Drift — 3D Third-Person Cyber Racing & Ghost Replay.
 * Main Game Component with WebGL viewport, HUD overlay, 3D Supercar visuals,
 * mobile virtual touch controls, and session integration.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/components/auth/AuthProvider';
import { useGameSession } from '@/hooks/useGameSession';
import { LoginModal } from '@/components/auth/LoginModal';
import { LapRecord } from './types';
import { useNeonDriftEngine } from './useNeonDriftEngine';
import { NeonDriftMiniMap } from './NeonDriftMiniMap';

function formatLapTime(ms: number): string {
  if (ms <= 0) return '--:--.---';
  const minutes = Math.floor(ms / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);
  const millis = Math.floor(ms % 1000);
  return `${minutes.toString().padStart(2, '0')}:${seconds
    .toString()
    .padStart(2, '0')}.${millis.toString().padStart(3, '0')}`;
}

export function GameNeonDrift() {
  const { user, refreshUser } = useAuth();
  const { startSession: startAuthSession, ensureSessionToken, getElapsedDuration } =
    useGameSession('neondrift');

  const userDbBest = user?.bestLapTimeNeonDrift || 0;

  const {
    containerRef,
    hudState,
    startSession,
    pauseGame,
    toggleMute,
    setTouchInput,
    setOnNewPersonalBest,
    setOnSessionComplete,
  } = useNeonDriftEngine(userDbBest);

  const [showLogin, setShowLogin] = useState<boolean>(false);
  const [showGuide, setShowGuide] = useState<boolean>(false);
  const lastSubmittedPbRef = useRef<number>(0);
  const lastRunIdRef = useRef<number>(0);

  // Initialize Game Session on Mount
  useEffect(() => {
    startAuthSession(user?.id, user?.username);
  }, [startAuthSession, user?.id, user?.username]);

  // Auto-renew session when fresh run starts
  useEffect(() => {
    if (hudState.runId > 0 && hudState.runId !== lastRunIdRef.current) {
      lastRunIdRef.current = hudState.runId;
      startAuthSession(user?.id, user?.username, true);
    }
  }, [hudState.runId, startAuthSession, user?.id, user?.username]);

  // Handle score & lap time persistence when a personal best is achieved
  const handlePersonalBest = useCallback(
    async (record: LapRecord) => {
      if (!record.cleanLap || record.lapTime <= 0) return;
      if (lastSubmittedPbRef.current > 0 && record.lapTime >= lastSubmittedPbRef.current) return;
      lastSubmittedPbRef.current = record.lapTime;

      const token = ensureSessionToken();
      if (!token || !user?.id) return;

      const duration = getElapsedDuration();

      try {
        const res = await fetch(`/api/users/${user.id}/score`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            game: 'neondrift',
            lapTime: record.lapTime,
            score: record.driftScore,
            sessionDuration: duration,
            sessionToken: token,
            isFinal: true,
          }),
        });

        if (res.ok) {
          const updated = await res.json();
          refreshUser({
            bestLapTimeNeonDrift: updated.bestLapTimeNeonDrift,
            bestScoreNeonDrift: updated.bestScoreNeonDrift,
          });
        }

        // Submit match record
        await fetch('/api/matches', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            gameType: 'neondrift',
            players: [
              {
                userId: user.id,
                username: user.username,
                score: record.driftScore,
                result: 'win',
              },
            ],
            duration: Math.round(duration),
            gameData: {
              lapTime: record.lapTime,
              driftScore: record.driftScore,
              track: 'Neon Metropolis GP 3D',
            },
            sessionToken: token,
          }),
        }).catch(() => {
          /* ignore match log fail */
        });
      } catch (err) {
        console.error('Failed to submit Neon Drift lap score:', err);
      }
    },
    [ensureSessionToken, getElapsedDuration, refreshUser, user]
  );

  useEffect(() => {
    setOnNewPersonalBest(handlePersonalBest);
  }, [handlePersonalBest, setOnNewPersonalBest]);

  // Session complete callback (prompt guest login if not logged in)
  useEffect(() => {
    setOnSessionComplete(() => {
      if (!user) {
        setShowLogin(true);
      }
    });
  }, [setOnSessionComplete, user]);

  return (
    <div className="relative w-full max-w-5xl mx-auto flex flex-col items-center select-none">
      {/* ── Top Bar Controls ────────────────────────────────────────── */}
      <div className="w-full flex items-center justify-between mb-3 px-2">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowGuide(true)}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-surface border border-border text-foreground-secondary hover:text-foreground hover:bg-surface-hover transition-all"
          >
            How to Play
          </button>
          <button
            onClick={toggleMute}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-surface border border-border text-foreground-secondary hover:text-foreground hover:bg-surface-hover transition-all"
            aria-label={hudState.isMuted ? 'Unmute Sound' : 'Mute Sound'}
          >
            {hudState.isMuted ? 'Muted' : 'Sound ON'}
          </button>
        </div>

        {/* Status badges */}
        <div className="flex items-center gap-3">
          {hudState.hasGhost && (
            <span className="px-2.5 py-1 rounded-md text-xs font-mono font-medium bg-surface border border-border text-foreground-secondary flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
              3D Ghost Active
            </span>
          )}
          {user && (
            <span className="text-xs text-foreground-muted hidden sm:inline">
              Driver: <strong className="text-foreground">{user.username}</strong>
            </span>
          )}
        </div>
      </div>

      {/* ── Main 3D WebGL Viewport Container ────────────────────────── */}
      <div className="relative w-full aspect-[16/10] max-h-[620px] overflow-hidden rounded-xl border border-border bg-background shadow-lg">
        {/* Three.js Canvas mounts here */}
        <div ref={containerRef} className="absolute inset-0 w-full h-full" />

        {/* ── In-Game HUD Elements (Overlay) ────────────────────────── */}
        <div className="absolute inset-0 pointer-events-none p-3 sm:p-4 flex flex-col justify-between">
          {/* Top HUD Stats Bar */}
          <div className="flex items-start justify-between w-full">
            <div className="flex flex-col gap-1.5">
              {/* Lap indicator & Lap Timer */}
              <div className="bg-surface/85 backdrop-blur-md border border-border rounded-lg px-3 py-1.5 shadow-sm flex items-center gap-3">
                <span className="text-xs font-bold text-foreground-muted tracking-wider">
                  LAP {hudState.currentLap}/{hudState.totalLaps}
                </span>
                <span className="text-base sm:text-xl font-mono font-black text-foreground tabular-nums">
                  {formatLapTime(hudState.currentLapTime)}
                </span>
              </div>

              {/* Personal Best & Real-Time Delta Time */}
              <div className="bg-surface/85 backdrop-blur-md border border-border rounded-lg px-3 py-1 shadow-sm flex items-center gap-2 text-xs">
                <span className="text-foreground-muted">PB:</span>
                <span className="font-mono font-semibold text-accent tabular-nums">
                  {formatLapTime(hudState.bestLapTime)}
                </span>

                {hudState.deltaGhostTime !== null && (
                  <span
                    className={`font-mono font-bold ml-1 ${
                      hudState.deltaGhostTime <= 0 ? 'text-accent' : 'text-foreground-muted'
                    }`}
                  >
                    Δ {hudState.deltaGhostTime > 0 ? '+' : ''}
                    {hudState.deltaGhostTime.toFixed(2)}s
                  </span>
                )}
              </div>
            </div>

            {/* Drift Combo Display (Center-Top) */}
            <div className="flex-1 flex justify-center">
              {hudState.isDrifting && (
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.8, opacity: 0 }}
                  className="bg-surface/90 backdrop-blur-md border border-accent/40 rounded-lg px-4 py-1.5 text-center shadow-md"
                >
                  <span className="text-[10px] tracking-widest text-accent font-bold uppercase block">
                    DRIFT ACTIVE
                  </span>
                  <span className="text-sm sm:text-base font-mono font-black text-foreground tabular-nums">
                    +{hudState.driftScoreCurrent}{' '}
                    <span className="text-accent text-xs">x{hudState.driftMultiplier}</span>
                  </span>
                </motion.div>
              )}
            </div>

            {/* Glassmorphic Cyber Mini-Map (Top-Right) */}
            <div className="pointer-events-auto">
              <NeonDriftMiniMap
                trackProgress={hudState.trackProgress}
                ghostProgress={hudState.ghostProgress}
                hasGhost={hudState.hasGhost}
                isDrifting={hudState.isDrifting}
              />
            </div>
          </div>

          {/* Bottom HUD: Speedometer, RPM Bar & Drift Score */}
          <div className="flex items-end justify-between w-full">
            {/* Speedometer & RPM */}
            <div className="bg-surface/85 backdrop-blur-md border border-border rounded-lg p-3 shadow-sm flex flex-col gap-1.5 min-w-[130px]">
              <div className="flex items-baseline gap-2">
                <span className="text-3xl sm:text-4xl font-mono font-black text-foreground tabular-nums tracking-tight">
                  {hudState.speedKmh}
                </span>
                <span className="text-[11px] font-bold text-foreground-muted">KM/H</span>
              </div>
              {/* RPM Bar */}
              <div className="w-full bg-background rounded-full h-1.5 overflow-hidden border border-border">
                <div
                  className="h-full bg-accent transition-all duration-75"
                  style={{ width: `${hudState.rpm}%` }}
                />
              </div>
            </div>

            {/* Total Drift Score */}
            <div className="bg-surface/85 backdrop-blur-md border border-border rounded-lg px-4 py-2.5 shadow-sm text-right">
              <span className="text-[10px] uppercase tracking-wider text-foreground-muted block font-semibold">
                DRIFT SCORE
              </span>
              <span className="text-base sm:text-lg font-mono font-bold text-accent tabular-nums">
                {hudState.totalDriftScore.toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        {/* ── Countdown Overlay (3, 2, 1, GO!) ─────────────────────── */}
        <AnimatePresence>
          {hudState.status === 'COUNTDOWN' && (
            <motion.div
              key={hudState.countdownValue}
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 1.4, opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="absolute inset-0 flex items-center justify-center pointer-events-none"
            >
              <span className="text-7xl sm:text-9xl font-black font-mono tracking-tight text-accent drop-shadow-lg">
                {hudState.countdownValue > 0 ? hudState.countdownValue : 'GO!'}
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Start Screen Overlay (IDLE) ───────────────────────────── */}
        {hudState.status === 'IDLE' && (
          <div
            onClick={startSession}
            className="absolute inset-0 bg-background/90 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center z-10 cursor-pointer"
          >
            <h1 className="text-3xl sm:text-5xl font-black text-foreground tracking-tight mb-2">
              Neon Drift 3D
            </h1>
            <p className="text-xs sm:text-sm text-foreground-secondary max-w-md mb-6 leading-relaxed">
              Third-Person Cyber Racing. Drive the sleek GT Supercar, carve high-speed drift lines
              through neon bends, and chase your 3D Holographic Ghost.
            </p>

            <button
              onClick={(e) => {
                e.stopPropagation();
                startSession();
              }}
              className="px-8 py-3.5 rounded-lg text-sm font-bold bg-accent-solid text-white hover:bg-accent-solid-hover active:scale-95 transition-all shadow-md mb-2"
            >
              Start Race
            </button>
            <span className="text-[11px] text-accent font-mono">
              Press [W], [↑], [Space] or Tap to Launch
            </span>

            <div className="mt-8 flex flex-wrap justify-center items-center gap-4 sm:gap-6 text-xs text-foreground-muted">
              <span>[W] / [↑] Gas</span>
              <span>[S] / [↓] Brake / Reverse</span>
              <span>[A]/[D] or [←]/[→] Steer</span>
              <span>[Space] Handbrake Drift</span>
              <span>[R] Restart</span>
            </div>
          </div>
        )}

        {/* ── Pause Screen Overlay ─────────────────────────────────── */}
        {hudState.status === 'PAUSED' && (
          <div className="absolute inset-0 bg-background/85 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center z-10">
            <h2 className="text-2xl font-bold text-foreground mb-4">Race Paused</h2>
            <div className="flex gap-3">
              <button
                onClick={pauseGame}
                className="px-6 py-2.5 rounded-lg text-xs font-bold bg-accent-solid text-white hover:bg-accent-solid-hover transition-all"
              >
                Resume Race
              </button>
              <button
                onClick={startSession}
                className="px-6 py-2.5 rounded-lg text-xs font-bold bg-surface border border-border text-foreground hover:bg-surface-hover transition-all"
              >
                Restart Lap
              </button>
            </div>
          </div>
        )}

        {/* ── Session Complete Overlay ─────────────────────────────── */}
        {hudState.status === 'SESSION_OVER' && (
          <div className="absolute inset-0 bg-background/90 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center z-10">
            <h2 className="text-3xl font-extrabold text-foreground mb-1">Session Complete!</h2>
            <p className="text-xs text-foreground-secondary mb-6">
              All 3 time-trial laps recorded on Neon Metropolis GP 3D.
            </p>

            <div className="bg-surface border border-border rounded-xl p-4 max-w-sm w-full mb-6 flex flex-col gap-3">
              <div className="flex justify-between items-center text-xs">
                <span className="text-foreground-muted">Best Lap Time:</span>
                <span className="font-mono font-bold text-accent text-sm">
                  {formatLapTime(hudState.bestLapTime)}
                </span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-foreground-muted">Total Drift Score:</span>
                <span className="font-mono font-bold text-foreground text-sm">
                  {hudState.totalDriftScore.toLocaleString()} pts
                </span>
              </div>
              {hudState.hasGhost && (
                <div className="text-[11px] text-foreground-muted text-center pt-2 border-t border-border">
                  3D Holographic Ghost saved for next race
                </div>
              )}
            </div>

            <button
              onClick={startSession}
              className="px-8 py-3 rounded-lg text-sm font-bold bg-accent-solid text-white hover:bg-accent-solid-hover active:scale-95 transition-all shadow-md"
            >
              Race Again
            </button>
          </div>
        )}
      </div>

      {/* ── Mobile Virtual Touch Controls ───────────────────────────── */}
      <div className="w-full max-w-md mt-4 flex items-center justify-between px-4 sm:hidden">
        {/* Left Side: Steering */}
        <div className="flex items-center gap-2">
          <button
            onPointerDown={() => setTouchInput('steerLeft', true)}
            onPointerUp={() => setTouchInput('steerLeft', false)}
            onPointerLeave={() => setTouchInput('steerLeft', false)}
            className="w-14 h-14 rounded-xl bg-surface border border-border text-foreground font-bold active:bg-accent/20 active:border-accent text-lg flex items-center justify-center touch-none select-none"
            aria-label="Steer Left"
          >
            ←
          </button>
          <button
            onPointerDown={() => setTouchInput('steerRight', true)}
            onPointerUp={() => setTouchInput('steerRight', false)}
            onPointerLeave={() => setTouchInput('steerRight', false)}
            className="w-14 h-14 rounded-xl bg-surface border border-border text-foreground font-bold active:bg-accent/20 active:border-accent text-lg flex items-center justify-center touch-none select-none"
            aria-label="Steer Right"
          >
            →
          </button>
        </div>

        {/* Right Side: Drift & Gas/Brake */}
        <div className="flex items-center gap-2">
          <button
            onPointerDown={() => setTouchInput('handbrake', true)}
            onPointerUp={() => setTouchInput('handbrake', false)}
            onPointerLeave={() => setTouchInput('handbrake', false)}
            className="w-14 h-14 rounded-xl bg-surface border border-accent/40 text-accent font-bold text-xs flex items-center justify-center active:bg-accent active:text-white touch-none select-none"
            aria-label="Handbrake Drift"
          >
            DRIFT
          </button>
          <button
            onPointerDown={() => setTouchInput('brake', true)}
            onPointerUp={() => setTouchInput('brake', false)}
            onPointerLeave={() => setTouchInput('brake', false)}
            className="w-14 h-14 rounded-xl bg-surface border border-border text-foreground font-bold text-xs flex items-center justify-center active:bg-surface-hover touch-none select-none"
            aria-label="Brake"
          >
            BRAKE
          </button>
          <button
            onPointerDown={() => setTouchInput('throttle', true)}
            onPointerUp={() => setTouchInput('throttle', false)}
            onPointerLeave={() => setTouchInput('throttle', false)}
            className="w-14 h-14 rounded-xl bg-accent-solid text-white font-bold text-sm flex items-center justify-center active:scale-95 touch-none select-none shadow-md"
            aria-label="Accelerate"
          >
            GAS
          </button>
        </div>
      </div>

      {/* ── Rules & Guide Modal ────────────────────────────────────── */}
      <AnimatePresence>
        {showGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-surface border border-border rounded-xl p-6 max-w-md w-full shadow-2xl text-left"
            >
              <div className="flex items-center justify-between pb-3 border-b border-border mb-4">
                <h3 className="text-base font-bold text-foreground">How to Play Neon Drift 3D</h3>
                <button
                  onClick={() => setShowGuide(false)}
                  className="text-foreground-muted hover:text-foreground text-sm font-semibold"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-4 text-xs text-foreground-secondary leading-relaxed">
                <div>
                  <h4 className="font-semibold text-foreground mb-1">Third-Person Cyber Racing</h4>
                  <p>
                    Pilot the high-performance Cyber GT Supercar with animated wheel steering, realistic
                    suspension roll, dynamic brake light flares, and trailing chase camera with speed-dependent FOV expansion.
                  </p>
                </div>

                <div>
                  <h4 className="font-semibold text-foreground mb-1">3D Holographic Ghost & Delta Time</h4>
                  <p>
                    Your personal best (PB) lap is recorded in 3D and projected on track as a translucent
                    cyan Ghost Car. Delta Time (Δ) compares your split time against the ghost at every cyber arch.
                  </p>
                </div>

                <div>
                  <h4 className="font-semibold text-foreground mb-1">Precision Drifting & Controls</h4>
                  <ul className="list-disc pl-4 space-y-1">
                    <li><strong className="text-foreground">[W] / [↑]</strong>: Accelerate (Gas)</li>
                    <li><strong className="text-foreground">[S] / [↓]</strong>: Brake / Reverse</li>
                    <li><strong className="text-foreground">[A] / [D] / [←] / [→]</strong>: Steer Left / Right</li>
                    <li><strong className="text-foreground">[Space] / [Shift]</strong>: Handbrake Drift</li>
                    <li><strong className="text-foreground">[R]</strong>: Quick Restart Lap</li>
                    <li><strong className="text-foreground">[P]</strong>: Pause / Resume</li>
                  </ul>
                </div>
              </div>

              <div className="mt-6 pt-3 border-t border-border flex justify-end">
                <button
                  onClick={() => setShowGuide(false)}
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-accent-solid text-white hover:bg-accent-solid-hover transition-all"
                >
                  Got It
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Guest Login Modal */}
      {showLogin && (
        <LoginModal
          title="Save your lap time!"
          subtitle="Choose a username to save your Personal Best lap time and drift score to the global leaderboard."
          onSuccess={() => setShowLogin(false)}
          onClose={() => setShowLogin(false)}
        />
      )}
    </div>
  );
}
