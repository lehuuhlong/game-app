'use client';

/**
 * Neon Maze Muncher — main component.
 * Layout follows the portal standard (Flappy Bird / Brick Breaker / Cyber Tank):
 *   1. Header: title + subtitle | Score · Stage · Best cards (streak and alert badges ride on them)
 *   2. Status bar: lives | mute · pause · restart
 *   3. Arena: fixed-resolution canvas CSS-scaled to the container, with AnimatePresence overlays
 *      and the 3-2-1 countdown chip
 *   4. Keyboard hints (sm+) or the touch D-pad (sm:hidden); swipes on the arena steer too
 * Persistence (progressive, like Brick Breaker): a checkpoint save (isFinal: false) on every stage
 * clear, the final save (isFinal: true) + one match record on game over or on a mid-run restart —
 * all on the run's token.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useHydratedReducedMotion } from '@/components/shared/useHydratedReducedMotion';
import { useAuth } from '@/components/auth';
import { LoginModal } from '@/components/auth/LoginModal';
import { useGameSession } from '@/hooks/useGameSession';
import { ContinueOffer, useContinue } from '@/components/progress';
import { CONFIG } from './config';
import type { Dir, RunSnapshot } from './types';
import { useMazeMuncherEngine, V_HEIGHT, V_WIDTH } from './useMazeMuncherEngine';
import { useTranslations } from 'next-intl';

const GAME_ID = 'mazemuncher';
const ARENA_MAX_WIDTH = 460; // CSS px
const ARENA_MIN_WIDTH = 240;
const ARENA_ASPECT = V_HEIGHT / V_WIDTH;
/** Sticky nav + header + status bar + hint row + margins; desktop caps the arena to the viewport. */
const DESKTOP_CHROME_PX = 290;
/**
 * Phones: once the run starts the page scrolls the status bar under the 64 px nav, so the viewport
 * must hold nav + status bar (56) + arena + D-pad (16 + 3 × 56 + 2 × 8) + hint row (28) + slack.
 */
const MOBILE_CHROME_PX = 364;
const MATCH_WIN_STAGES = 2; // clearing two stages counts as a "win" in match history
const SWIPE_THRESHOLD_PX = 18;

const FOCUS_RING = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';
const BTN_PRIMARY = `inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-cta px-5 text-sm font-semibold text-cta-foreground shadow-sm transition-[background-color,transform] duration-200 hover:bg-cta-hover active:scale-[0.97] ${FOCUS_RING}`;
const BTN_BASE = `inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-surface text-sm font-medium text-foreground-secondary transition-[background-color,border-color,color,transform] duration-200 hover:border-border-hover hover:bg-surface-hover hover:text-foreground active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40 ${FOCUS_RING}`;
const BTN_SECONDARY = `${BTN_BASE} px-4`;
const BTN_ICON = `${BTN_BASE} w-11 shrink-0`;
const OVERLAY = 'absolute inset-0 z-10 flex overflow-y-auto bg-background/75 p-3 backdrop-blur-[3px] sm:p-4';
const OVERLAY_CARD =
  'm-auto w-full max-w-[300px] rounded-2xl border border-border bg-surface/95 p-5 text-center shadow-2xl';
const EASE_OUT = [0.16, 1, 0.3, 1] as const;

interface RunStats {
  score: number;
  level: number;
  bits: number;
  takedowns: number;
  cores: number;
  shards: number;
  stagesCleared: number;
}

export function GameMazeMuncher() {
  const t = useTranslations('play.mazemuncher');
  const tc = useTranslations('play.common');
  const labels = useMemo(
    () => ({ extraLife: t('canvas.extraLife'), streak: (mult: number) => t('canvas.streak', { mult }) }),
    [t],
  );
  const { user, refreshUser } = useAuth();
  const { startSession, getSessionToken, ensureSessionToken, getElapsedDuration } = useGameSession(GAME_ID);
  const dbBest = user?.bestScoreMazeMuncher ?? 0;
  const [showLogin, setShowLogin] = useState(false);

  // Save bookkeeping lives in refs (never read during render)
  const lastRunIdRef = useRef(0);
  const savedKeysRef = useRef(new Set<string>());
  const matchSavedRunIdRef = useRef(0);
  const pendingGuestScoreRef = useRef<{ stats: RunStats; duration: number } | null>(null);
  const swipeRef = useRef<{ id: number; x: number; y: number } | null>(null);

  // ── PATCH /api/users/:id/score — one automatic retry on an expired/consumed token ──
  // `duration` and `token` are captured by the caller before any await, so a run that starts while
  // this request is in flight can never lend its session or start time to the previous run's save.
  // Resolves to the token that was last used (the match record reuses it).
  const submitScore = useCallback(
    async (
      userId: string,
      username: string,
      stats: RunStats,
      isFinal: boolean,
      duration: number,
      token: Promise<string | null>,
    ): Promise<string | null> => {
      let usedToken = await token;
      if (stats.score <= 0) return usedToken;
      try {
        const send = (sessionToken: string | null) =>
          fetch(`/api/users/${userId}/score`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              game: GAME_ID, // the API reads `game`, NOT `gameType`
              score: stats.score,
              level: stats.level,
              bits: stats.bits,
              takedowns: stats.takedowns,
              cores: stats.cores,
              shards: stats.shards,
              stagesCleared: stats.stagesCleared,
              isFinal, // progressive: false for stage checkpoints, true for the final save
              duration,
              sessionToken,
            }),
          });

        let res = await send(usedToken);
        if (res.status === 403 || res.status === 409) {
          // Renew while keeping the original start time, so duration checks still see the whole run
          usedToken = await startSession(userId, username, true, true);
          res = await send(usedToken);
        }
        if (!res.ok) {
          // 400 = anti-cheat rejection (reason in body) — recalibrate gameSecurity.ts, don't hide it
          console.error(`[${GAME_ID}] score rejected (${res.status}):`, await res.json().catch(() => ({})));
          return usedToken;
        }
        const data = await res.json().catch(() => ({}));
        if (typeof data.bestScoreMazeMuncher === 'number') {
          refreshUser({ bestScoreMazeMuncher: data.bestScoreMazeMuncher });
        }
      } catch (err) {
        console.error(`[${GAME_ID}] score submission failed:`, err);
      }
      return usedToken;
    },
    [refreshUser, startSession],
  );

  /**
   * Checkpoint (isFinal: false) or final save (+ one match record) for a run, exactly once per key.
   * Everything that depends on the current session is captured synchronously, before any await.
   */
  const persistRun = useCallback(
    (stats: RunStats, runId: number, isFinal: boolean, fromGameOver: boolean) => {
      const key = isFinal ? `${runId}:FINAL` : `${runId}:STAGE:${stats.level}`;
      if (savedKeysRef.current.has(key)) return;
      savedKeysRef.current.add(key);

      const userId = user?.id;
      const username = user?.username ?? 'Guest';
      const duration = getElapsedDuration();
      const tokenPromise = ensureSessionToken(userId, username);

      void (async () => {
        let sessionToken: string | null;
        if (userId) {
          sessionToken = await submitScore(userId, username, stats, isFinal, duration, tokenPromise);
        } else {
          sessionToken = await tokenPromise;
          if (isFinal && fromGameOver && stats.score > 0) {
            pendingGuestScoreRef.current = { stats, duration }; // saved after the guest logs in
          }
        }
        if (!isFinal || stats.score <= 0 || matchSavedRunIdRef.current === runId) return;
        matchSavedRunIdRef.current = runId;
        const res = await fetch('/api/matches', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            gameType: GAME_ID, // Match.ts enum must include this id
            sessionToken,
            duration,
            players: [
              {
                userId,
                username,
                score: stats.score,
                result: stats.stagesCleared >= MATCH_WIN_STAGES ? 'win' : 'loss',
              },
            ],
            gameData: {
              score: stats.score,
              level: stats.level,
              bits: stats.bits,
              takedowns: stats.takedowns,
              cores: stats.cores,
              shards: stats.shards,
              stagesCleared: stats.stagesCleared,
            },
          }),
        }).catch((err) => {
          console.error(`[${GAME_ID}] match record failed:`, err);
          return null;
        });
        if (res && !res.ok) {
          console.error(`[${GAME_ID}] match record rejected (${res.status}):`, await res.json().catch(() => ({})));
        }
      })();
    },
    [user?.id, user?.username, submitScore, ensureSessionToken, getElapsedDuration],
  );

  // Restart mid-run (R / Restart): the engine hands over the run before it resets anything
  const onRunAbandoned = useCallback(
    (run: RunSnapshot) => {
      persistRun(
        {
          score: run.score,
          level: run.level,
          bits: run.bits,
          takedowns: run.takedowns,
          cores: run.cores,
          shards: run.shards,
          stagesCleared: run.stagesCleared,
        },
        run.runId,
        true,
        false,
      );
    },
    [persistRun],
  );

  const cont = useContinue(GAME_ID, Boolean(user));
  const offerOpen = cont.phase === 'offering' || cont.phase === 'paying';
  const { canvasRef, hud, startGame, revive, nextStage, togglePause, toggleMute, steer } =
    useMazeMuncherEngine(dbBest, !showLogin && !offerOpen, { onRunAbandoned, labels }); // hotkeys off while a modal is open

  // ── Offer a coin continue before a lost run is final ──
  const isOver = hud.status === 'GAME_OVER';
  useEffect(() => {
    if (!isOver) {
      cont.reset();
      return;
    }
    if (hud.score <= 0) {
      cont.decline();
      return;
    }
    void cont.offer({ stage: hud.level, score: hud.score, getToken: () => getSessionToken(), onRevive: revive });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOver]);

  const containerRef = useRef<HTMLDivElement>(null);
  const [arenaWidth, setArenaWidth] = useState(ARENA_MAX_WIDTH);
  const reduceMotion = useHydratedReducedMotion();

  const displayBest = Math.max(dbBest, hud.highScore);
  const isNewBest = hud.score > 0 && hud.score > hud.runStartBest && hud.score >= dbBest;
  const arenaHeight = Math.round(arenaWidth * ARENA_ASPECT);
  const canPause = hud.status === 'PLAYING' || hud.status === 'PAUSED';
  const announcement =
    hud.status === 'STAGE_CLEAR'
      ? t('announce.cleared', { level: hud.level, score: hud.score })
      : hud.status === 'GAME_OVER'
        ? t('announce.over', { level: hud.level, score: hud.score })
        : '';

  // ── Responsive arena: fit the container width and the viewport height (minus the chrome) ──
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const desktop = window.matchMedia('(min-width: 640px)');
    const fit = () => {
      const chrome = desktop.matches ? DESKTOP_CHROME_PX : MOBILE_CHROME_PX;
      let width = Math.min(ARENA_MAX_WIDTH, Math.floor(el.clientWidth));
      width = Math.min(width, Math.floor((window.innerHeight - chrome) / ARENA_ASPECT));
      setArenaWidth(Math.max(ARENA_MIN_WIDTH, width));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    window.addEventListener('resize', fit);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', fit);
    };
  }, []);

  // ── Session lifecycle: pre-warm on mount, force a fresh token for every new run ──
  useEffect(() => {
    startSession(user?.id, user?.username);
  }, [startSession, user?.id, user?.username]);

  useEffect(() => {
    if (hud.runId > 0 && hud.runId !== lastRunIdRef.current) {
      lastRunIdRef.current = hud.runId;
      pendingGuestScoreRef.current = null;
      startSession(user?.id, user?.username, true);
      // Phones: bring the status bar, arena and D-pad into view together for the run
      const el = containerRef.current;
      if (el && !window.matchMedia('(min-width: 640px)').matches) {
        el.scrollIntoView({ block: 'start', behavior: reduceMotion ? 'auto' : 'smooth' });
      }
    }
  }, [hud.runId, startSession, user?.id, user?.username, reduceMotion]);

  // ── Stage clear → checkpoint save; game over → final save + match record (same token) ──
  useEffect(() => {
    if (hud.status !== 'STAGE_CLEAR' && hud.status !== 'GAME_OVER') return;
    const isGameOver = hud.status === 'GAME_OVER';
    if (isGameOver && !cont.settled) return; // a continue offer is pending
    persistRun(
      {
        score: hud.score,
        level: hud.level,
        bits: hud.bitsEaten,
        takedowns: hud.takedowns,
        cores: hud.coresEaten,
        shards: hud.shardsEaten,
        stagesCleared: hud.stagesCleared,
      },
      hud.runId,
      isGameOver,
      isGameOver,
    );
  }, [
    hud.status,
    cont.settled,
    hud.runId,
    hud.score,
    hud.level,
    hud.bitsEaten,
    hud.takedowns,
    hud.coresEaten,
    hud.shardsEaten,
    hud.stagesCleared,
    persistRun,
  ]);

  // ── Guests: offer login after game over; save the pending score once they log in ──
  useEffect(() => {
    if (hud.status !== 'GAME_OVER' || user || hud.score <= 0) return;
    const timer = setTimeout(() => setShowLogin(true), 650);
    return () => clearTimeout(timer);
  }, [hud.status, hud.score, user]);

  useEffect(() => {
    const pending = pendingGuestScoreRef.current;
    if (!user?.id || !pending) return;
    pendingGuestScoreRef.current = null;
    void submitScore(
      user.id,
      user.username,
      pending.stats,
      true,
      pending.duration,
      ensureSessionToken(user.id, user.username),
    );
  }, [user?.id, user?.username, submitScore, ensureSessionToken]);

  // ── Arena pointer: swipe to steer (continuous — each 18 px of travel is a new swipe) ──
  // Overlays cover the canvas whenever the game is not running, so taps need no handling here.
  const handlePointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* unsupported */
    }
    swipeRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  const handlePointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const sw = swipeRef.current;
    if (!sw || sw.id !== e.pointerId) return;
    const dx = e.clientX - sw.x;
    const dy = e.clientY - sw.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_THRESHOLD_PX) return;
    const dir: Dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 3) : dy < 0 ? 0 : 2;
    steer(dir);
    swipeRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  const handlePointerEnd = () => {
    swipeRef.current = null;
  };

  const padPress = (dir: Dir) => (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.preventDefault(); // no focus steal / ghost click on touch
    steer(dir);
  };
  // Keyboard / assistive activation (a pointer press already steered: its click has detail ≥ 1)
  const padClick = (dir: Dir) => (e: ReactMouseEvent<HTMLButtonElement>) => {
    if (e.detail === 0) steer(dir);
  };

  const overlayMotion = reduceMotion
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.15 } }
    : {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        exit: { opacity: 0 },
        transition: { duration: 0.2, ease: EASE_OUT },
      };
  const cardMotion = reduceMotion
    ? {}
    : {
        initial: { opacity: 0, y: 10, scale: 0.98 },
        animate: { opacity: 1, y: 0, scale: 1 },
        exit: { opacity: 0, y: 6, scale: 0.99 },
        transition: { duration: 0.28, ease: EASE_OUT },
      };

  return (
    <>
      <ContinueOffer controller={cont} />
      {showLogin && (
        <LoginModal
          title={tc('saveTitle')}
          subtitle={t('loginSubtitle', { score: hud.score })}
          onSuccess={() => setShowLogin(false)}
          onClose={() => setShowLogin(false)}
        />
      )}

      <p className="sr-only" aria-live="polite" role="status">
        {announcement}
      </p>

      <div className="flex w-full select-none flex-col items-center gap-5 sm:gap-6">
        {/* 1. Header */}
        <div className="flex w-full flex-col items-center justify-between gap-4 sm:flex-row sm:items-end">
          <div className="text-center sm:text-left">
            <h1 className="text-balance font-hand text-[clamp(2rem,4.4vw,2.75rem)] font-bold leading-tight tracking-[-0.005em] text-accent">
              Neon Maze Muncher
            </h1>
            <p className="mt-1 text-pretty text-sm text-foreground-secondary">
              {t('subtitle')}
            </p>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <StatCard
              label={tc('score')}
              value={hud.score.toLocaleString()}
              badge={hud.multiplier > 1 ? `×${hud.multiplier}` : undefined}
              badgeLabel={t('streakAria', { mult: hud.multiplier })}
            />
            <StatCard
              label={t('stage')}
              value={String(hud.level)}
              badge={hud.surge ? t('alert') : undefined}
              badgeLabel={t('alertSurge')}
              badgeNeutral
            />
            <StatCard label={tc('best')} value={displayBest.toLocaleString()} accent />
          </div>
        </div>

        <div ref={containerRef} className="flex w-full scroll-mt-[72px] flex-col items-center">
          {/* 2. Status bar: lives + actions, aligned to the arena edges */}
          <div className="mb-3 flex items-center justify-between gap-3" style={{ width: arenaWidth }}>
            <Lives count={hud.lives} label={t('lives')} aria={t('livesAria', { count: Math.max(0, Math.min(CONFIG.maxLives, hud.lives)) })} />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleMute}
                className={BTN_ICON}
                aria-label={hud.isMuted ? t('unmute') : t('mute')}
                aria-pressed={hud.isMuted}
                title={hud.isMuted ? t('unmuteKey') : t('muteKey')}
              >
                {hud.isMuted ? <IconMuted /> : <IconSound />}
              </button>
              <button
                type="button"
                onClick={togglePause}
                disabled={!canPause}
                className={BTN_ICON}
                aria-label={hud.status === 'PAUSED' ? t('resumeGame') : t('pauseGame')}
                title={hud.status === 'PAUSED' ? t('resumeKey') : t('pauseKey')}
              >
                {hud.status === 'PAUSED' ? <IconPlay /> : <IconPause />}
              </button>
              <button type="button" onClick={startGame} className={BTN_SECONDARY} title={t('restartKey')}>
                <IconRestart />
                <span className="hidden sm:inline">{tc('restart')}</span>
                <span className="sr-only sm:hidden">{tc('restart')}</span>
              </button>
            </div>
          </div>

          {/* 3. Arena (the border lifts during an alert surge) */}
          <div
            data-surface="arena"
            className={`dark screen relative overflow-hidden rounded-2xl border bg-background shadow-2xl transition-colors duration-300 ${
              hud.surge ? 'border-foreground-secondary/60' : 'border-border'
            }`}
            style={{ width: arenaWidth, height: arenaHeight }}
          >
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerEnd}
              onPointerCancel={handlePointerEnd}
              className="block touch-none select-none"
              style={{ width: arenaWidth, height: arenaHeight }}
              aria-label={t('arena')}
              role="img"
            />

            {/* 3-2-1 countdown chip */}
            <AnimatePresence>
              {hud.status === 'PLAYING' && hud.countdown > 0 && (
                <motion.div
                  key="countdown"
                  initial={{ opacity: 0, y: reduceMotion ? 0 : -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18, ease: EASE_OUT }}
                  className="pointer-events-none absolute left-1/2 top-3 z-[5] flex -translate-x-1/2 items-center gap-2 rounded-full border border-border bg-surface/95 py-1 pl-3 pr-1 shadow-md"
                  aria-hidden="true"
                >
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-foreground-secondary">
                    {t('stageN', { level: hud.level })}
                  </span>
                  <motion.span
                    key={hud.countdown}
                    initial={reduceMotion ? false : { scale: 0.7, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.2, ease: EASE_OUT }}
                    className="flex h-6 min-w-6 items-center justify-center rounded-full bg-surface-hover px-1.5 font-mono text-sm font-bold tabular-nums text-foreground"
                  >
                    {hud.countdown}
                  </motion.span>
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {hud.status === 'IDLE' && (
                <motion.div key="idle" {...overlayMotion} className={OVERLAY}>
                  <motion.div {...cardMotion} className={OVERLAY_CARD}>
                    <h2 className="text-xl font-bold tracking-tight text-foreground">{t('idle.title')}</h2>
                    <p className="mt-1.5 text-pretty text-xs leading-relaxed text-foreground-secondary">
                      {t('idle.body')}
                    </p>
                    <ul className="mt-4 space-y-2 text-left text-xs text-foreground-secondary">
                      <LegendRow icon={<LegendBit />} label={t('legend.bit')} value="5–15" />
                      <LegendRow icon={<LegendCore />} label={t('legend.core')} value="25" />
                      <LegendRow icon={<LegendSentinel />} label={t('legend.takedown')} value="150–1,000" />
                      <LegendRow icon={<LegendShard />} label={t('legend.shard')} value="250–3,000" />
                    </ul>
                    <button type="button" onClick={startGame} className={`${BTN_PRIMARY} mt-5 w-full`}>
                      <IconPlay />
                      <span>{t('playNow')}</span>
                    </button>
                    <p className="mt-2.5 hidden text-[11px] text-foreground-secondary sm:block">
                      {t.rich('orPress', { k: () => <Kbd>{tc('space')}</Kbd> })}
                    </p>
                  </motion.div>
                </motion.div>
              )}

              {hud.status === 'PAUSED' && (
                <motion.div key="paused" {...overlayMotion} className={OVERLAY}>
                  <motion.div {...cardMotion} className={OVERLAY_CARD}>
                    <h2 className="text-lg font-bold tracking-tight text-foreground">{t('paused')}</h2>
                    <p className="mt-1 text-xs text-foreground-secondary">
                      {t('pausedLine', { level: hud.level, score: hud.score })}
                    </p>
                    <div className="mt-4 flex flex-col gap-2">
                      <button type="button" onClick={togglePause} className={`${BTN_PRIMARY} w-full`}>
                        <IconPlay />
                        <span>{t('resume')}</span>
                      </button>
                      <button type="button" onClick={startGame} className={`${BTN_SECONDARY} w-full`}>
                        <IconRestart />
                        <span>{tc('restart')}</span>
                      </button>
                    </div>
                  </motion.div>
                </motion.div>
              )}

              {hud.status === 'STAGE_CLEAR' && (
                <motion.div key={`clear-${hud.level}`} {...overlayMotion} className={OVERLAY}>
                  <motion.div {...cardMotion} className={OVERLAY_CARD}>
                    <h2 className="text-lg font-bold tracking-tight text-foreground">{t('clear.title', { level: hud.level })}</h2>
                    <p className="mt-1 text-xs text-foreground-secondary">
                      {t('clear.bonus')}{' '}
                      <span className="font-mono font-semibold tabular-nums text-accent">
                        +{hud.lastClearBonus.toLocaleString()}
                      </span>
                    </p>
                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <MiniStat label={tc('score')} value={hud.score.toLocaleString()} />
                      <MiniStat label={t('lives')} value={String(hud.lives)} />
                    </div>
                    <p className="mt-3 text-[11px] text-foreground-secondary">
                      {t('clear.next')}
                    </p>
                    <button type="button" onClick={nextStage} className={`${BTN_PRIMARY} mt-4 w-full`}>
                      <span>{t('clear.button')}</span>
                      <IconArrow dir={3} />
                    </button>
                    {!reduceMotion && (
                      <div className="mt-3 h-0.5 overflow-hidden rounded-full bg-border" aria-hidden="true">
                        <motion.div
                          className="h-full origin-left rounded-full bg-accent/70"
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: 1 }}
                          transition={{ duration: CONFIG.stageClearAutoSeconds, ease: 'linear' }}
                        />
                      </div>
                    )}
                  </motion.div>
                </motion.div>
              )}

              {hud.status === 'GAME_OVER' && (
                <motion.div key="over" {...overlayMotion} className={OVERLAY}>
                  <motion.div {...cardMotion} className={OVERLAY_CARD}>
                    <h2 className="text-lg font-bold tracking-tight text-foreground">{tc('gameOver')}</h2>
                    <div className="mt-2 font-mono text-4xl font-extrabold tabular-nums tracking-tight text-foreground">
                      {hud.score.toLocaleString()}
                    </div>
                    <p className="mt-1 flex items-center justify-center gap-2 text-xs text-foreground-secondary">
                      {isNewBest ? (
                        <span className="inline-flex items-center rounded-full border border-accent/40 px-2.5 py-0.5 text-[11px] font-semibold text-accent">
                          {t('newBest')}
                        </span>
                      ) : (
                        <span>
                          {tc('best')}{' '}
                          <span className="font-mono font-bold tabular-nums text-accent">
                            {displayBest.toLocaleString()}
                          </span>
                        </span>
                      )}
                    </p>
                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <MiniStat label={t('stage')} value={String(hud.level)} />
                      <MiniStat label={t('bits')} value={hud.bitsEaten.toLocaleString()} />
                      <MiniStat label={t('takedowns')} value={String(hud.takedowns)} />
                      <MiniStat label={t('shards')} value={String(hud.shardsEaten)} />
                    </div>
                    <button type="button" onClick={startGame} className={`${BTN_PRIMARY} mt-4 w-full`}>
                      <IconRestart />
                      <span>{tc('playAgain')}</span>
                    </button>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* 4a. Keyboard hints (desktop) */}
          <div className="mt-3 hidden flex-wrap items-center justify-center gap-x-2 gap-y-1.5 text-xs text-foreground-secondary sm:flex">
            <Kbd>{t('keys.arrows')}</Kbd>
            <span>{tc('or')}</span>
            <Kbd>WASD</Kbd>
            <span>{t('keys.steer')}</span>
            <Divider />
            <Kbd>{tc('space')}</Kbd>
            <span>/</span>
            <Kbd>Enter</Kbd>
            <span>{t('keys.start')}</span>
            <Divider />
            <Kbd>P</Kbd>
            <span>{t('keys.pause')}</span>
            <Divider />
            <Kbd>R</Kbd>
            <span>{t('keys.restart')}</span>
            <Divider />
            <Kbd>M</Kbd>
            <span>{t('keys.mute')}</span>
          </div>

          {/* 4b. Touch D-pad (≥ 56 px targets, same path as the keyboard) */}
          <div className="mt-4 grid grid-cols-3 grid-rows-3 gap-2 sm:hidden" aria-label={t('pad.label')} role="group">
            <span />
            <PadButton label={t('pad.up')} onPointerDown={padPress(0)} onClick={padClick(0)}>
              <IconArrow dir={0} />
            </PadButton>
            <span />
            <PadButton label={t('pad.left')} onPointerDown={padPress(1)} onClick={padClick(1)}>
              <IconArrow dir={1} />
            </PadButton>
            <span className="flex items-center justify-center" aria-hidden="true">
              <span className="h-1.5 w-1.5 rounded-full bg-border-hover" />
            </span>
            <PadButton label={t('pad.right')} onPointerDown={padPress(3)} onClick={padClick(3)}>
              <IconArrow dir={3} />
            </PadButton>
            <span />
            <PadButton label={t('pad.down')} onPointerDown={padPress(2)} onClick={padClick(2)}>
              <IconArrow dir={2} />
            </PadButton>
            <span />
          </div>
          <p className="mt-3 text-center text-xs text-foreground-secondary sm:hidden">{t('pad.hint')}</p>
        </div>
      </div>
    </>
  );
}

// ── Small presentational pieces ───────────────────────────────────────────────

function StatCard({
  label,
  value,
  accent = false,
  badge,
  badgeLabel,
  badgeNeutral = false,
}: {
  label: string;
  value: string;
  accent?: boolean;
  badge?: string;
  badgeLabel?: string;
  badgeNeutral?: boolean;
}) {
  return (
    <div className="relative flex min-w-[76px] flex-col items-center rounded-[6px] border-[1.5px] border-pen/55 bg-paper/60 px-3 py-1.5 sm:min-w-[84px] sm:px-4">
      <span className="font-hand text-[12px] font-bold uppercase leading-tight tracking-[0.1em] text-pen">{label}</span>
      <span className={`font-mono text-lg font-bold tabular-nums ${accent ? 'text-accent' : 'text-foreground'}`}>{value}</span>
      {badge && (
        <span
          className={`absolute -top-2 right-1.5 rounded-full border bg-surface px-1.5 font-mono text-[11px] font-semibold leading-4 tabular-nums ${
            badgeNeutral ? 'border-border-hover text-foreground' : 'border-accent/40 text-accent'
          }`}
          aria-label={badgeLabel}
        >
          {badge}
        </span>
      )}
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-background-secondary/60 px-2 py-2">
      <span className="block text-[11px] font-semibold uppercase tracking-wider text-foreground-secondary">{label}</span>
      <span className="font-mono text-sm font-bold tabular-nums text-foreground">{value}</span>
    </div>
  );
}

function Lives({ count, label, aria }: { count: number; label: string; aria: string }) {
  const shown = Math.max(0, Math.min(CONFIG.maxLives, count));
  return (
    <div className="flex min-h-11 items-center gap-2" aria-label={aria} role="img">
      <span className="text-[11px] font-semibold uppercase tracking-wider text-foreground-secondary">{label}</span>
      <span className="flex items-center gap-1">
        {Array.from({ length: CONFIG.maxLives }, (_, i) => (
          <svg
            key={i}
            width="14"
            height="14"
            viewBox="0 0 24 24"
            aria-hidden="true"
            className={`transition-opacity duration-200 ${i < shown ? 'text-accent' : 'text-border'}`}
          >
            <polygon points="12 2.5 20.5 7.25 20.5 16.75 12 21.5 3.5 16.75 3.5 7.25" fill="currentColor" />
          </svg>
        ))}
      </span>
    </div>
  );
}

function LegendRow({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <li className="flex items-center gap-2.5">
      <span className="flex h-5 w-5 shrink-0 items-center justify-center">{icon}</span>
      <span className="flex-1">{label}</span>
      <span className="font-mono tabular-nums text-foreground">{value}</span>
    </li>
  );
}

function LegendBit() {
  return <span className="h-1 w-1 rounded-[1px] bg-foreground-secondary" aria-hidden="true" />;
}

function LegendCore() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" className="text-accent">
      <circle cx="7" cy="7" r="3.5" fill="currentColor" />
      <circle cx="7" cy="7" r="6" fill="none" stroke="currentColor" strokeOpacity="0.45" />
    </svg>
  );
}

/** Hollow sentinel silhouette with its ring timer: the state in which it can be taken down. */
function LegendSentinel() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" className="text-foreground-secondary">
      <polygon points="9 3.5 14.5 9 9 14.5 3.5 9" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M9 1A8 8 0 1 1 1.6 12" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

function LegendShard() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
      <polygon points="7 1 12 6 7 13 2 6" fill="#e2e8f0" stroke="#60a5fa" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M2 6H12M7 1V13" stroke="#64748b" strokeWidth="0.8" />
    </svg>
  );
}

function PadButton({
  label,
  children,
  onPointerDown,
  onClick,
}: {
  label: string;
  children: ReactNode;
  onPointerDown: (e: ReactPointerEvent<HTMLButtonElement>) => void;
  onClick: (e: ReactMouseEvent<HTMLButtonElement>) => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onPointerDown={onPointerDown}
      onClick={onClick}
      className={`${BTN_SECONDARY} h-14 w-14 touch-none px-0 active:bg-surface-hover active:text-foreground`}
    >
      {children}
    </button>
  );
}

function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-[11px] text-foreground-secondary">
      {children}
    </kbd>
  );
}

function Divider() {
  return <span className="mx-1 h-3 w-px bg-border" aria-hidden="true" />;
}

const ICON_PROPS = {
  width: 16,
  height: 16,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2.2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
};

function IconPlay() {
  return (
    <svg {...ICON_PROPS} fill="currentColor" stroke="none">
      <polygon points="7 4.5 19.5 12 7 19.5 7 4.5" />
    </svg>
  );
}

function IconPause() {
  return (
    <svg {...ICON_PROPS}>
      <line x1="9" y1="5" x2="9" y2="19" />
      <line x1="15" y1="5" x2="15" y2="19" />
    </svg>
  );
}

function IconRestart() {
  return (
    <svg {...ICON_PROPS}>
      <polyline points="1 4 1 10 7 10" />
      <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
    </svg>
  );
}

function IconSound() {
  return (
    <svg {...ICON_PROPS}>
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
      <path d="M15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14" />
    </svg>
  );
}

function IconMuted() {
  return (
    <svg {...ICON_PROPS}>
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
      <line x1="23" y1="9" x2="17" y2="15" />
      <line x1="17" y1="9" x2="23" y2="15" />
    </svg>
  );
}

const ARROW_POINTS: Record<Dir, string> = {
  0: '6 15 12 9 18 15',
  1: '15 18 9 12 15 6',
  2: '6 9 12 15 18 9',
  3: '9 18 15 12 9 6',
};

function IconArrow({ dir }: { dir: Dir }) {
  return (
    <svg {...ICON_PROPS} width={20} height={20}>
      <polyline points={ARROW_POINTS[dir]} />
    </svg>
  );
}
