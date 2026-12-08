'use client';

/**
 * Cyber Tank — main component.
 * Layout follows the portal standard (Flappy Bird / Brick Breaker):
 *   1. Header: title + subtitle | Score · Sector · Best cards
 *   2. Controls bar (sm+): keyboard hints | mute + restart
 *   3. Console frame around the arena:
 *        mission bar (sector + uplinks + hostiles, or the boss bar on boss sectors)
 *        fixed-resolution canvas CSS-scaled to the container, with AnimatePresence overlays
 *        vitals bar (hull · lives · heat · combo) and the power-up tray (4 always-rendered slots)
 *      Every HUD row has a fixed height and fixed-width values: nothing around the arena may change
 *      size during play (pickups, overheat, combo, boss phases), so the arena never moves.
 *   4. Mobile twin-stick controls with pause + mute between them (sm:hidden)
 * Persistence (progressive, like Brick Breaker): a checkpoint save (isFinal: false) on every sector
 * clear, the final save (isFinal: true) + one match record on game over — all on the run's token.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useHydratedReducedMotion } from '@/components/shared/useHydratedReducedMotion';
import { useAuth } from '@/components/auth';
import { LoginModal } from '@/components/auth/LoginModal';
import { useGameSession } from '@/hooks/useGameSession';
import { ContinueOffer, useContinue } from '@/components/progress';
import { CONFIG, comboMultiplier } from './config';
import {
  DANGER,
  PHANTOM,
  RAM,
  SAPPER,
  SLATE_200,
  SLATE_400,
  SLATE_500,
  SLATE_600,
  SLATE_700,
  SLATE_800,
  SPLITTER,
  WARDEN,
} from './renderShared';
import type { EnemyKind, HudState } from './types';
import { useTankBattleEngine, V_HEIGHT, V_WIDTH } from './useTankBattleEngine';
import { useTankText } from './canvasText';

const GAME_ID = 'tankbattle';
const ARENA_MAX_WIDTH = 480; // CSS px
const ARENA_MIN_WIDTH = 240;
const ARENA_ASPECT = V_HEIGHT / V_WIDTH;
/** Sticky site nav (64) + console rows around the canvas (mission 48 + vitals 48 + tray 44 + borders) + margin. */
const CONSOLE_CHROME_PX = 232;
const MATCH_WIN_BOSSES = 1; // destroying the first boss (sector 4) counts as a "win" in match history

const BTN_PRIMARY =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-cta px-5 text-sm font-semibold text-cta-foreground shadow-sm transition-all duration-200 hover:bg-cta-hover active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';
const BTN_SECONDARY =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 text-sm font-medium text-foreground-secondary transition-all duration-200 hover:border-border-hover hover:bg-surface-hover hover:text-foreground active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';
// The overlay scrolls (m-auto centring) if a card is ever taller than a small arena.
const OVERLAY = 'absolute inset-0 z-10 flex overflow-y-auto bg-background/75 p-3 backdrop-blur-[3px] sm:p-4';
const OVERLAY_CARD =
  'm-auto w-full max-w-[320px] rounded-2xl border border-border bg-surface/95 p-4 text-center shadow-2xl backdrop-blur-md sm:p-5';

interface RunStats {
  score: number;
  level: number;
  kills: number;
  maxCombo: number;
  bossesDefeated: number;
}

export function GameTankBattle() {
  const t = useTranslations('play.tankbattle');
  const tc = useTranslations('play.common');
  const tx = useTankText();
  const { user, refreshUser } = useAuth();
  const { startSession, getSessionToken, ensureSessionToken, getElapsedDuration } = useGameSession(GAME_ID);
  const dbBest = user?.bestScoreTankBattle ?? 0;
  const [showLogin, setShowLogin] = useState(false);

  const cont = useContinue(GAME_ID, Boolean(user));
  const offerOpen = cont.phase === 'offering' || cont.phase === 'paying';

  const {
    canvasRef,
    hud,
    startGame,
    revive,
    nextSector,
    togglePause,
    toggleMute,
    setStick,
    setPointerAim,
    setPointerFiring,
  } = useTankBattleEngine(dbBest, !showLogin && !offerOpen, tx); // hotkeys off while a modal is open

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

  // Save bookkeeping lives in refs (never read during render)
  const lastRunIdRef = useRef(0);
  const lastSavedKeyRef = useRef('');
  const matchSavedRunIdRef = useRef(0);
  const pendingGuestScoreRef = useRef<{ stats: RunStats; duration: number } | null>(null);
  const canvasPointerIdRef = useRef<number | null>(null);

  const reduceMotion = useHydratedReducedMotion();
  const displayBest = Math.max(dbBest, hud.highScore);
  const arenaHeight = Math.round(arenaWidth * ARENA_ASPECT);
  const frameWidth = arenaWidth + 2; // console border (1px each side)

  // ── Responsive arena: fit the container width (ResizeObserver also fires once on observe).
  // On sm+ screens the console is also capped to the viewport height. Phones are width-bound only:
  // their innerHeight changes while the URL bar slides, which must never resize the arena mid-run.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const desktop = window.matchMedia('(min-width: 640px)');
    const fit = () => {
      let width = Math.min(ARENA_MAX_WIDTH, Math.floor(el.clientWidth) - 2);
      if (desktop.matches) {
        width = Math.min(width, Math.floor((window.innerHeight - CONSOLE_CHROME_PX) / ARENA_ASPECT));
      }
      setArenaWidth(Math.max(ARENA_MIN_WIDTH, width));
    };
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
      lastSavedKeyRef.current = '';
      pendingGuestScoreRef.current = null;
      startSession(user?.id, user?.username, true);
    }
  }, [hud.runId, startSession, user?.id, user?.username]);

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
              kills: stats.kills,
              maxCombo: stats.maxCombo,
              isFinal, // progressive: false for sector checkpoints, true for the final save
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
        if (typeof data.bestScoreTankBattle === 'number') {
          refreshUser({ bestScoreTankBattle: data.bestScoreTankBattle });
        }
      } catch (err) {
        console.error(`[${GAME_ID}] score submission failed:`, err);
      }
      return usedToken;
    },
    [refreshUser, startSession],
  );

  // ── Sector clear → checkpoint save; game over → final save + match record (same token) ──
  useEffect(() => {
    if (hud.status !== 'SECTOR_CLEAR' && hud.status !== 'GAME_OVER') return;
    const isGameOver = hud.status === 'GAME_OVER';
    if (isGameOver && !cont.settled) return; // a continue offer is pending
    const key = isGameOver ? `${hud.runId}:GAME_OVER` : `${hud.runId}:SECTOR:${hud.level}`;
    if (lastSavedKeyRef.current === key) return; // effect may re-run; save exactly once per key
    lastSavedKeyRef.current = key;

    // Capture before any await — the next run may start meanwhile
    const stats: RunStats = {
      score: hud.score,
      level: hud.level,
      kills: hud.kills,
      maxCombo: hud.maxCombo,
      bossesDefeated: hud.bossesDefeated,
    };
    const runId = hud.runId;
    const userId = user?.id;
    const username = user?.username ?? 'Guest';
    // ensureSessionToken resolves synchronously from the current run's token; both are taken now,
    // before "Play Again" can swap in the next run's session.
    const duration = getElapsedDuration();
    const tokenPromise = ensureSessionToken(userId, username);

    void (async () => {
      let sessionToken: string | null;
      if (userId) {
        sessionToken = await submitScore(userId, username, stats, isGameOver, duration, tokenPromise);
      } else {
        sessionToken = await tokenPromise;
        if (isGameOver && stats.score > 0) {
          pendingGuestScoreRef.current = { stats, duration }; // saved after the guest logs in
        }
      }
      if (!isGameOver || stats.score <= 0 || matchSavedRunIdRef.current === runId) return;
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
              result: stats.bossesDefeated >= MATCH_WIN_BOSSES ? 'win' : 'loss',
            },
          ],
          gameData: {
            score: stats.score,
            level: stats.level,
            kills: stats.kills,
            maxCombo: stats.maxCombo,
            bossesDefeated: stats.bossesDefeated,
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
  }, [
    hud.status,
    cont.settled,
    hud.runId,
    hud.score,
    hud.level,
    hud.kills,
    hud.maxCombo,
    hud.bossesDefeated,
    user?.id,
    user?.username,
    submitScore,
    ensureSessionToken,
    getElapsedDuration,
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

  // ── Pointer on the arena: aim at the cursor / finger, hold to fire ──
  const toLogical = useCallback(
    (clientX: number, clientY: number): [number, number] | null => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      return [((clientX - rect.left) / rect.width) * V_WIDTH, ((clientY - rect.top) / rect.height) * V_HEIGHT];
    },
    [canvasRef],
  );

  const handlePointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (canvasPointerIdRef.current !== null) return; // one aiming finger at a time
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* unsupported */
    }
    canvasPointerIdRef.current = e.pointerId;
    const pt = toLogical(e.clientX, e.clientY);
    if (pt) setPointerAim(pt[0], pt[1]);
    setPointerFiring(true);
  };
  const handlePointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    // Mouse hover always aims; touch only aims with the finger that is holding the arena
    if (e.pointerType === 'touch' && canvasPointerIdRef.current !== e.pointerId) return;
    if (canvasPointerIdRef.current !== null && canvasPointerIdRef.current !== e.pointerId) return;
    const pt = toLogical(e.clientX, e.clientY);
    if (pt) setPointerAim(pt[0], pt[1]);
  };
  const handlePointerUp = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (canvasPointerIdRef.current !== e.pointerId) return; // another finger lifting must not stop fire
    canvasPointerIdRef.current = null;
    setPointerFiring(false);
  };

  const heatPct = Math.max(0, Math.min(100, hud.heat));
  const comboMult = comboMultiplier(hud.combo);
  const isNewBest = hud.score > 0 && hud.score >= displayBest;
  const overlayMotion = reduceMotion
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : { initial: { opacity: 0, scale: 0.97 }, animate: { opacity: 1, scale: 1 }, exit: { opacity: 0 } };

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

      <div className="flex w-full select-none flex-col items-center gap-5">
        {/* 1. Header */}
        <div className="flex w-full flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="text-center sm:text-left">
            <h1 className="font-hand text-[clamp(2rem,4.4vw,2.75rem)] font-bold leading-tight tracking-[-0.005em] text-accent">Cyber Tank</h1>
            <p className="mt-0.5 text-sm text-foreground-secondary">
              {t('subtitle')}
            </p>
          </div>
          <div className="flex flex-nowrap items-center justify-center gap-2 sm:gap-3">
            <StatCard label={tc('score')} value={hud.score.toLocaleString()} wide />
            <StatCard label={t('sector')} value={String(hud.level)} />
            <StatCard label={tc('best')} value={displayBest.toLocaleString()} accent wide />
          </div>
        </div>

        {/* 2. Controls bar (desktop; on phones mute + pause sit between the sticks) */}
        <div className="hidden w-full items-center justify-between gap-2 sm:flex" style={{ maxWidth: frameWidth }}>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-foreground-muted">
            <span className="inline-flex items-center gap-1">
              <Kbd>WASD</Kbd> {t('bar.move')}
            </span>
            <span className="inline-flex items-center gap-1">
              <Kbd>{t('bar.arrows')}</Kbd>/<Kbd>{t('bar.mouse')}</Kbd> {t('bar.fire')}
            </span>
            <span className="inline-flex items-center gap-1">
              <Kbd>P</Kbd> {t('bar.pause')}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <MuteButton muted={hud.isMuted} onClick={toggleMute} />
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur(); // Space must fire, not press Restart again (which ends the run)
                startGame();
              }}
              className={BTN_SECONDARY}
              title={t('restartTitle')}
            >
              <IconRestart />
              <span>{tc('restart')}</span>
            </button>
          </div>
        </div>

        {/* 3. Console: mission/boss bar · arena · vitals · power-up tray.
            Every HUD row has a fixed height and fixed-width values, so the arena never moves. */}
        <div ref={containerRef} className="flex w-full flex-col items-center">
          <section
            aria-label={t('console')}
            data-surface="arena"
            className="dark screen overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl"
            style={{ width: frameWidth }}
          >
            <MissionBar hud={hud} />

            <div className="relative bg-background" style={{ width: arenaWidth, height: arenaHeight }}>
              <canvas
                ref={canvasRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                onContextMenu={(e) => e.preventDefault()}
                className="block cursor-crosshair touch-none select-none"
                style={{ width: arenaWidth, height: arenaHeight }}
                role="img"
                aria-label={t('arena')}
              />

              <AnimatePresence>
                {hud.status === 'IDLE' && (
                  <motion.div key="idle" {...overlayMotion} className={OVERLAY}>
                    <section className={`${OVERLAY_CARD} max-w-[400px]`} aria-labelledby="tank-idle-title">
                      <h2 id="tank-idle-title" className="text-lg font-bold tracking-tight text-foreground sm:text-xl">
                        {t('idle.title')}
                      </h2>
                      <p className="mt-1 text-[11px] leading-relaxed text-foreground-secondary sm:text-xs">
                        {t('idle.body')}
                      </p>

                      <div className="mt-3 text-left">
                        <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-foreground-muted">
                          {t('hostiles')}
                        </div>
                        <ul className="grid grid-cols-3 gap-1">
                          {ENEMY_LEGEND.map((e) => (
                            <li
                              key={e.kind}
                              className="flex min-w-0 items-center gap-1.5 rounded-lg border border-border bg-background-secondary/60 px-1.5 py-1"
                              title={`${t(`enemies.${e.kind}.name`)}: ${t(`enemies.${e.kind}.desc`)}`}
                            >
                              <EnemyGlyph kind={e.kind} />
                              <span className="min-w-0 leading-tight">
                                <span className="block truncate text-[11px] font-semibold text-foreground">{t(`enemies.${e.kind}.name`)}</span>
                                <span className="hidden truncate text-[10px] text-foreground-muted sm:block">{t(`enemies.${e.kind}.desc`)}</span>
                              </span>
                            </li>
                          ))}
                        </ul>
                        <p className="mt-2 flex items-start gap-1.5 rounded-lg border border-border bg-background-secondary/60 px-2 py-1.5 text-[11px] leading-snug text-foreground-secondary">
                          <BossGlyph />
                          <span>
                            {t.rich('idle.boss', { b: (c) => <span className="font-semibold text-foreground">{c}</span> })}
                          </span>
                        </p>
                      </div>

                      <button type="button" onClick={startGame} className={`${BTN_PRIMARY} mt-3 w-full`}>
                        <IconPlay />
                        <span>{t('playNow')}</span>
                      </button>
                      <p className="mt-2 hidden text-[11px] text-foreground-muted sm:block">
                        {t.rich('orPress', { k: () => <Kbd>{tc('space')}</Kbd> })}
                      </p>
                    </section>
                  </motion.div>
                )}

                {hud.status === 'PAUSED' && (
                  <motion.div key="paused" {...overlayMotion} className={OVERLAY}>
                    <section className={OVERLAY_CARD} aria-labelledby="tank-paused-title">
                      <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background-secondary text-accent">
                        <IconPause />
                      </div>
                      <h2 id="tank-paused-title" className="text-lg font-bold tracking-tight text-foreground">
                        {t('paused')}
                      </h2>
                      <p className="mt-0.5 text-xs text-foreground-secondary">
                        {t('sector')} <span className="font-mono tabular-nums">{hud.level}</span>
                        {hud.sectorName ? ` · ${tx(hud.sectorName)}` : ''}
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
                      <p className="mt-2 hidden text-[11px] text-foreground-muted sm:block">
                        <Kbd>P</Kbd> {t('keys.resume')} · <Kbd>M</Kbd> {t('keys.mute')}
                      </p>
                    </section>
                  </motion.div>
                )}

                {hud.status === 'SECTOR_CLEAR' && hud.summary && (
                  <motion.div key="clear" {...overlayMotion} className={OVERLAY}>
                    <section className={OVERLAY_CARD} aria-labelledby="tank-clear-title">
                      <div
                        id="tank-clear-title"
                        className="text-[11px] font-bold uppercase tracking-[0.2em] text-accent"
                      >
                        {t('clear.title', { sector: hud.summary.sector })}
                      </div>
                      {hud.sectorName && (
                        <div className="mt-0.5 truncate text-xs text-foreground-muted">{tx(hud.sectorName)}</div>
                      )}
                      <div className="mt-2 font-mono text-3xl font-extrabold tabular-nums text-foreground">
                        {hud.score.toLocaleString()}
                      </div>
                      <dl className="my-3 divide-y divide-border rounded-xl border border-border bg-background-secondary/60 px-3 text-xs">
                        <SummaryRow label={t('kills')} value={String(hud.summary.kills)} />
                        <SummaryRow label={t('clear.time')} value={`${hud.summary.seconds}s`} />
                        <SummaryRow label={t('clear.clearBonus')} value={`+${hud.summary.clearBonus.toLocaleString()}`} />
                        <SummaryRow label={t('clear.timeBonus')} value={`+${hud.summary.timeBonus.toLocaleString()}`} />
                        <SummaryRow label={t('clear.noDamage')} value={`+${hud.summary.noDamageBonus.toLocaleString()}`} />
                        {hud.summary.bossBonus > 0 && (
                          <SummaryRow label={t('clear.bossBonus')} value={`+${hud.summary.bossBonus.toLocaleString()}`} accent />
                        )}
                      </dl>
                      <button type="button" onClick={nextSector} className={`${BTN_PRIMARY} w-full`}>
                        <IconPlay />
                        <span>{t('clear.next')}</span>
                      </button>
                      <p className="mt-2 hidden text-[11px] text-foreground-muted sm:block">
                        {t.rich('orPress', { k: () => <Kbd>{tc('space')}</Kbd> })}
                      </p>
                    </section>
                  </motion.div>
                )}

                {hud.status === 'GAME_OVER' && (
                  <motion.div key="over" {...overlayMotion} className={OVERLAY}>
                    <section className={OVERLAY_CARD} aria-labelledby="tank-over-title">
                      <div
                        id="tank-over-title"
                        className="text-[11px] font-bold uppercase tracking-[0.2em] text-foreground-muted"
                      >
                        {tc('gameOver')}
                      </div>
                      <div className="mt-2 font-mono text-3xl font-extrabold tabular-nums text-foreground">
                        {hud.score.toLocaleString()}
                      </div>
                      <p className="mt-0.5 text-xs text-foreground-secondary">
                        {isNewBest ? (
                          <span className="inline-flex items-center rounded-full border border-accent/40 bg-background px-2 py-0.5 text-[11px] font-semibold text-accent">
                            {t('newBest')}
                          </span>
                        ) : (
                          <>
                            {t('bestLabel')}{' '}
                            <span className="font-mono font-bold tabular-nums text-accent">
                              {displayBest.toLocaleString()}
                            </span>
                          </>
                        )}
                      </p>
                      <div className="my-3 grid grid-cols-2 gap-2">
                        <MiniStat label={t('sector')} value={String(hud.level)} />
                        <MiniStat label={t('kills')} value={String(hud.kills)} />
                        <MiniStat label={t('maxCombo')} value={String(hud.maxCombo)} />
                        <MiniStat label={t('bosses')} value={String(hud.bossesDefeated)} />
                      </div>
                      <button type="button" onClick={startGame} className={`${BTN_PRIMARY} w-full`}>
                        <IconRestart />
                        <span>{tc('playAgain')}</span>
                      </button>
                    </section>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <VitalsBar hud={hud} heatPct={heatPct} comboMult={comboMult} />
            <PowerTray hud={hud} />
          </section>

          {/* 4. Mobile twin-stick controls (same input path as keyboard / mouse) */}
          <div className="mt-4 flex w-full max-w-[480px] items-center justify-between gap-2 sm:hidden">
            <Joystick label={t('stick.move')} stickLabel={t('stick.moveAria')} onChange={(x, y) => setStick('move', x, y)} />
            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                aria-label={hud.status === 'PAUSED' ? t('resume') : t('pause')}
                className={`${BTN_SECONDARY} h-11 w-11 px-0`}
                onClick={togglePause}
              >
                {hud.status === 'PAUSED' ? <IconPlay /> : <IconPause />}
              </button>
              <MuteButton muted={hud.isMuted} onClick={toggleMute} square />
            </div>
            <Joystick label={t('stick.aim')} stickLabel={t('stick.aimAria')} onChange={(x, y) => setStick('aim', x, y)} />
          </div>
          <p className="mt-3 text-center text-xs text-foreground-muted sm:hidden">
            {t('stick.hint')}
          </p>
        </div>
      </div>
    </>
  );
}

// ── HUD rows (fixed heights: nothing here may change size during play) ─────────

const ROW_LABEL = 'text-[9px] font-semibold uppercase tracking-wider text-foreground-muted';

function MissionBar({ hud }: { hud: HudState }) {
  const t = useTranslations('play.tankbattle');
  const tx = useTankText();
  const sectorTag = `S${String(hud.level).padStart(2, '0')}`;
  if (hud.isBossSector) return <BossBar hud={hud} sectorTag={sectorTag} />;

  const allUplinks = hud.nodesTotal > 0 && hud.nodesCaptured >= hud.nodesTotal;
  return (
    <div className="flex h-12 items-center gap-3 border-b border-border px-3">
      <span className="shrink-0 rounded-md border border-border bg-background px-1.5 py-0.5 font-mono text-[11px] font-bold tabular-nums text-foreground-secondary">
        {sectorTag}
      </span>
      <div className="min-w-0 flex-1 leading-tight">
        <div className={ROW_LABEL}>{t('sector')}</div>
        <div className="truncate text-sm font-semibold text-foreground">{hud.sectorName ? tx(hud.sectorName) : t('standby')}</div>
      </div>
      <div
        className="flex shrink-0 items-center gap-1.5"
        role="img"
        aria-label={t('uplinksAria', { captured: hud.nodesCaptured, total: hud.nodesTotal })}
      >
        <IconUplink className={allUplinks ? 'text-accent' : 'text-foreground-muted'} />
        <span className="flex flex-col leading-tight">
          <span className={`${ROW_LABEL} hidden sm:block`}>{t('uplinks')}</span>
          <span
            className={`w-[3ch] font-mono text-sm font-bold tabular-nums ${allUplinks ? 'text-accent' : 'text-foreground'}`}
          >
            {hud.nodesCaptured}/{hud.nodesTotal}
          </span>
        </span>
      </div>
      <div className="flex shrink-0 items-center gap-1.5" role="img" aria-label={t('hostilesAria', { count: hud.hostilesLeft })}>
        <IconTarget className="text-foreground-muted" />
        <span className="flex flex-col leading-tight">
          <span className={`${ROW_LABEL} hidden sm:block`}>{t('hostiles')}</span>
          <span className="w-[3ch] font-mono text-sm font-bold tabular-nums text-foreground">{hud.hostilesLeft}</span>
        </span>
      </div>
    </div>
  );
}

function BossBar({ hud, sectorTag }: { hud: HudState; sectorTag: string }) {
  const t = useTranslations('play.tankbattle');
  const tx = useTankText();
  const boss = hud.boss;
  const frac = boss ? Math.max(0, Math.min(1, boss.hp / boss.maxHp)) : 0;
  const pct = Math.round(frac * 100);
  const state = boss?.state ?? 'destroyed';
  const vulnerable = state === 'fighting';
  const statusText =
    state === 'intro'
      ? t('boss.incoming')
      : state === 'shifting'
        ? t('boss.shielded')
        : state === 'destroyed'
          ? t('boss.destroyed')
          : `${pct}%`;

  return (
    <div className="flex h-12 flex-col justify-center gap-1.5 border-b border-border px-3">
      <div className="flex items-center gap-2 leading-none">
        <span className="shrink-0 rounded-full border border-red-400/40 bg-red-500/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-red-300">
          {t('boss.tag')}
        </span>
        <span className="min-w-0 flex-1 truncate text-sm font-semibold text-foreground">
          {boss ? tx(boss.name) : hud.sectorName ? tx(hud.sectorName) : sectorTag}
          {boss && (
            <span className="ml-2 hidden text-xs font-normal text-foreground-muted sm:inline">{tx(boss.subtitle)}</span>
          )}
        </span>
        {boss && (
          <span
            className="flex shrink-0 items-center gap-1"
            role="img"
            aria-label={t('boss.phaseAria', { phase: boss.phase, phases: boss.phases })}
          >
            {Array.from({ length: boss.phases }, (_, i) => (
              <span
                key={i}
                className={`h-1.5 w-1.5 rounded-full ${
                  i < boss.phase ? 'bg-foreground-secondary' : 'border border-border-hover'
                }`}
              />
            ))}
            <span className="ml-1 font-mono text-[10px] tabular-nums text-foreground-muted">
              P{boss.phase}/{boss.phases}
            </span>
          </span>
        )}
        <span
          className={`w-[9ch] shrink-0 text-right font-mono text-[11px] font-bold tabular-nums ${
            vulnerable ? 'text-red-300' : 'text-foreground-secondary'
          }`}
        >
          {statusText}
        </span>
      </div>
      <div
        className="relative h-2 overflow-hidden rounded-full border border-border bg-background"
        role="meter"
        aria-label={boss ? t('boss.hullOf', { name: tx(boss.name) }) : t('boss.hull')}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-valuetext={`${pct}% · ${statusText}`}
      >
        {/* Lagging damage trail, then the live bar */}
        <div
          className="absolute inset-y-0 left-0 bg-red-400/30 transition-[width] duration-700 ease-out motion-reduce:transition-none"
          style={{ width: `${pct}%` }}
        />
        <div
          className={`absolute inset-y-0 left-0 transition-[width,background-color] duration-150 motion-reduce:transition-none ${
            vulnerable ? 'bg-red-400' : 'bg-slate-400'
          }`}
          style={{ width: `${pct}%` }}
        />
        {(boss?.thresholds ?? []).map((t) => (
          <span key={t} className="absolute inset-y-0 w-0.5 bg-surface" style={{ left: `calc(${t * 100}% - 1px)` }} />
        ))}
      </div>
    </div>
  );
}

function VitalsBar({ hud, heatPct, comboMult }: { hud: HudState; heatPct: number; comboMult: number }) {
  const hullCritical = hud.hull === 1;
  const heatFill = hud.overheated ? 'bg-red-400' : heatPct >= 70 ? 'bg-amber-400' : 'bg-slate-400';
  const comboOn = hud.combo > 1;
  const t = useTranslations('play.tankbattle');
  return (
    <div className="grid h-12 grid-cols-4 divide-x divide-border border-t border-border">
      <VitalCell label={t('hull')}>
        <div className="flex w-full gap-1" role="img" aria-label={t('hullAria', { hull: hud.hull, max: CONFIG.maxHull })}>
          {Array.from({ length: CONFIG.maxHull }, (_, i) => (
            <span
              key={i}
              className={`h-2 flex-1 rounded-sm transition-colors duration-200 ${
                i < hud.hull ? (hullCritical ? 'bg-red-400' : 'bg-accent') : 'border border-border-hover bg-background'
              }`}
            />
          ))}
        </div>
      </VitalCell>
      <VitalCell label={t('lives')}>
        <span className="flex items-center gap-1 text-foreground" role="img" aria-label={t('livesAria', { count: hud.lives })}>
          <IconTank />
          <span className="font-mono text-sm font-bold tabular-nums">×{hud.lives}</span>
        </span>
      </VitalCell>
      <VitalCell
        label={t('heat')}
        aside={
          <span
            className={`w-[4ch] text-right font-mono text-[9px] font-bold tabular-nums ${
              hud.overheated ? 'text-red-300' : 'text-foreground-muted'
            }`}
          >
            {hud.overheated ? t('lock') : `${heatPct}%`}
          </span>
        }
      >
        <div
          className="h-1.5 w-full overflow-hidden rounded-full bg-background"
          role="meter"
          aria-label={t('heatAria')}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={heatPct}
          aria-valuetext={hud.overheated ? t('overheated') : `${heatPct}%`}
        >
          <div
            className={`h-full ${heatFill} transition-[width] duration-100 motion-reduce:transition-none`}
            style={{ width: `${heatPct}%` }}
          />
        </div>
      </VitalCell>
      <VitalCell label={t('combo')}>
        <span className={`font-mono text-sm font-bold tabular-nums ${comboOn ? 'text-accent' : 'text-foreground-muted'}`}>
          x{comboMult.toFixed(2)}
        </span>
      </VitalCell>
    </div>
  );
}

function VitalCell({ label, aside, children }: { label: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col justify-center gap-1 px-2.5 sm:px-3">
      <div className="flex items-center justify-between gap-1 leading-none">
        <span className={ROW_LABEL}>{label}</span>
        {aside}
      </div>
      <div className="flex h-5 items-center">{children}</div>
    </div>
  );
}

type TimedPower = 'overclock' | 'ricochet' | 'barrier' | 'scatter';

const POWER_SLOTS: { kind: TimedPower; duration: number; Icon: () => ReactNode }[] = [
  { kind: 'overclock', duration: CONFIG.overclockDuration, Icon: IconOverclock },
  { kind: 'ricochet', duration: CONFIG.ricochetDuration, Icon: IconRicochet },
  { kind: 'barrier', duration: CONFIG.barrierDuration, Icon: IconBarrier },
  { kind: 'scatter', duration: CONFIG.scatterDuration, Icon: IconScatter },
];

const RING_R = 11;
const RING_C = 2 * Math.PI * RING_R;

function PowerTray({ hud }: { hud: HudState }) {
  const t = useTranslations('play.tankbattle');
  return (
    <ul className="grid h-11 grid-cols-4 gap-1.5 border-t border-border bg-background-secondary/40 px-2" aria-label={t('powerUps')}>
      {POWER_SLOTS.map(({ kind, duration, Icon }) => {
        const label = t(`power.${kind}`);
        const left = Math.max(0, hud[kind]);
        const active = left > 0;
        const frac = active ? Math.min(1, left / duration) : 0;
        const secs = Math.ceil(left);
        const expiring = active && left < 2;
        return (
          <li
            key={kind}
            className="flex min-w-0 items-center gap-1.5"
            aria-label={active ? t('powerActive', { label, secs }) : t('powerInactive', { label })}
          >
            <span className={`relative flex h-7 w-7 shrink-0 items-center justify-center ${active ? 'text-accent' : 'text-foreground-muted/60'}`}>
              <svg className="absolute inset-0 -rotate-90" width="28" height="28" viewBox="0 0 28 28" aria-hidden>
                <circle cx="14" cy="14" r={RING_R} fill="none" stroke="currentColor" strokeOpacity="0.18" strokeWidth="2" />
                <circle
                  cx="14"
                  cy="14"
                  r={RING_R}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeDasharray={RING_C}
                  strokeDashoffset={RING_C * (1 - frac)}
                  className={`transition-[stroke-dashoffset] duration-150 ease-linear motion-reduce:transition-none ${
                    expiring ? 'motion-safe:animate-pulse' : ''
                  }`}
                />
              </svg>
              <Icon />
            </span>
            <span className="flex min-w-0 flex-col leading-tight">
              <span
                className={`hidden truncate text-[9px] font-semibold uppercase tracking-wider sm:block ${
                  active ? 'text-foreground-secondary' : 'text-foreground-muted/70'
                }`}
              >
                {label}
              </span>
              <span
                className={`w-[3ch] font-mono text-[11px] font-bold tabular-nums ${
                  active ? 'text-foreground' : 'text-foreground-muted/60'
                }`}
              >
                {active ? `${secs}s` : '--'}
              </span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

// ── Small presentational pieces ───────────────────────────────────────────────

function Joystick({
  label,
  stickLabel,
  onChange,
}: {
  label: string;
  stickLabel: string;
  onChange: (x: number, y: number) => void;
}) {
  const baseRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLDivElement>(null);
  const pointerIdRef = useRef<number | null>(null);

  const update = (clientX: number, clientY: number) => {
    const base = baseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const r = rect.width / 2;
    const max = Math.max(1, r - 20);
    let dx = clientX - (rect.left + r);
    let dy = clientY - (rect.top + r);
    const d = Math.hypot(dx, dy);
    if (d > max) {
      dx = (dx / d) * max;
      dy = (dy / d) * max;
    }
    const knob = knobRef.current;
    if (knob) knob.style.transform = `translate(${dx}px, ${dy}px)`;
    onChange(dx / max, dy / max);
  };

  const release = (pointerId: number) => {
    if (pointerIdRef.current !== pointerId) return; // a second finger lifting must not reset the stick
    pointerIdRef.current = null;
    const knob = knobRef.current;
    if (knob) {
      knob.style.transform = 'translate(0px, 0px)';
      knob.dataset.active = 'false';
    }
    onChange(0, 0);
  };

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div
        ref={baseRef}
        role="group"
        aria-label={stickLabel}
        className="relative h-32 w-32 touch-none select-none rounded-full border border-border bg-surface"
        onPointerDown={(e) => {
          if (pointerIdRef.current !== null) return; // already held by another finger
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            /* unsupported */
          }
          pointerIdRef.current = e.pointerId;
          if (knobRef.current) knobRef.current.dataset.active = 'true';
          update(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (pointerIdRef.current === e.pointerId) update(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => release(e.pointerId)}
        onPointerCancel={(e) => release(e.pointerId)}
      >
        <svg className="pointer-events-none absolute inset-0 text-border-hover" viewBox="0 0 128 128" aria-hidden>
          <circle cx="64" cy="64" r="42" fill="none" stroke="currentColor" strokeDasharray="3 5" />
          <path d="M64 8v8M64 112v8M8 64h8M112 64h8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <div
          ref={knobRef}
          data-active="false"
          className="pointer-events-none absolute left-1/2 top-1/2 -ml-6 -mt-6 h-12 w-12 rounded-full border border-accent/40 bg-surface-hover shadow-md transition-colors duration-150 data-[active=true]:border-accent data-[active=true]:bg-accent/30"
        />
      </div>
      <span className="text-[10px] font-semibold uppercase tracking-wider text-foreground-muted">{label}</span>
    </div>
  );
}

function MuteButton({ muted, onClick, square = false }: { muted: boolean; onClick: () => void; square?: boolean }) {
  const t = useTranslations('play.tankbattle');
  return (
    <button
      type="button"
      onClick={(e) => {
        e.currentTarget.blur(); // keep Space as a fire key, not a re-click of this button
        onClick();
      }}
      className={`${BTN_SECONDARY} ${square ? 'h-11 w-11 px-0' : ''}`}
      aria-label={muted ? t('unmute') : t('mute')}
      aria-pressed={muted}
      title={muted ? t('unmuteKey') : t('muteKey')}
    >
      {muted ? <IconMuted /> : <IconSound />}
    </button>
  );
}

function StatCard({
  label,
  value,
  accent = false,
  wide = false,
}: {
  label: string;
  value: string;
  accent?: boolean;
  wide?: boolean;
}) {
  return (
    <div
      className={`flex flex-col items-center whitespace-nowrap rounded-[6px] border-[1.5px] border-pen/55 bg-paper/60 px-3 py-1.5 sm:px-4 ${
        wide ? 'min-w-[100px] sm:min-w-[112px]' : 'min-w-[72px] sm:min-w-[80px]'
      }`}
    >
      <span className="font-hand text-[12px] font-bold uppercase leading-tight tracking-[0.1em] text-pen">{label}</span>
      <span className={`font-mono text-lg font-bold tabular-nums ${accent ? 'text-accent' : 'text-foreground'}`}>{value}</span>
    </div>
  );
}

function SummaryRow({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="flex items-center justify-between py-1.5">
      <dt className="text-foreground-secondary">{label}</dt>
      <dd className={`font-mono font-bold tabular-nums ${accent ? 'text-accent' : 'text-foreground'}`}>{value}</dd>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-background-secondary/60 p-2">
      <span className="block text-[9px] font-semibold uppercase tracking-wider text-foreground-muted">{label}</span>
      <span className="font-mono text-sm font-bold tabular-nums text-foreground">{value}</span>
    </div>
  );
}

function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-[10px] text-foreground-secondary">
      {children}
    </kbd>
  );
}

// ── Briefing legend: mini silhouettes in the same colours as the canvas units (renderShared.ts) ──

/** Names and one-line notes live in `play.tankbattle.enemies.<kind>`. */
const ENEMY_LEGEND: { kind: EnemyKind }[] = [
  { kind: 'skitter' },
  { kind: 'bulwark' },
  { kind: 'mortar' },
  { kind: 'hunter' },
  { kind: 'ram' },
  { kind: 'sapper' },
  { kind: 'splitter' },
  { kind: 'warden' },
  { kind: 'phantom' },
];

function hexPoints(r: number, rot = 0): string {
  const pts: string[] = [];
  for (let k = 0; k < 6; k++) {
    const a = rot + (k / 6) * Math.PI * 2;
    pts.push(`${(Math.cos(a) * r).toFixed(2)},${(Math.sin(a) * r).toFixed(2)}`);
  }
  return pts.join(' ');
}

const HEX_12 = hexPoints(12);
const HEX_12_ROT = hexPoints(12, Math.PI / 6);
const HEX_8_ROT = hexPoints(8, Math.PI / 6);
const SHIELD_ARC = (() => {
  const a = CONFIG.bulwarkShieldArc;
  const r = 17;
  return `M${(Math.cos(-a) * r).toFixed(2)} ${(Math.sin(-a) * r).toFixed(2)}A${r} ${r} 0 0 1 ${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}`;
})();

function EnemyGlyph({ kind }: { kind: EnemyKind }) {
  return (
    <svg width="22" height="22" viewBox="-19 -19 38 38" className="shrink-0" aria-hidden>
      {kind === 'skitter' && (
        <>
          <g fill={SLATE_600}>
            <circle cx="7" cy="7" r="3.5" />
            <circle cx="-7" cy="7" r="3.5" />
            <circle cx="7" cy="-7" r="3.5" />
            <circle cx="-7" cy="-7" r="3.5" />
          </g>
          <path d="M9 0L0 6L-9 0L0 -6Z" fill={SLATE_400} />
        </>
      )}
      {kind === 'bulwark' && (
        <>
          <rect x="-12" y="-13" width="22" height="3" fill={SLATE_700} />
          <rect x="-12" y="10" width="22" height="3" fill={SLATE_700} />
          <rect x="-12" y="-11" width="22" height="22" rx="4" fill={SLATE_500} />
          <path d={SHIELD_ARC} fill="none" stroke={SLATE_200} strokeWidth="4" strokeLinecap="round" />
        </>
      )}
      {kind === 'mortar' && (
        <>
          <polygon points={HEX_12} fill={SLATE_500} />
          <circle r="6" fill={SLATE_700} />
        </>
      )}
      {kind === 'hunter' && (
        <>
          <path d="M13 0L-9 10L-5 0L-9 -10Z" fill={SLATE_500} />
          <rect x="0" y="-1.5" width="15" height="3" fill={SLATE_200} />
        </>
      )}
      {kind === 'ram' && (
        <>
          <path d="M12 0L-8 10L-11 0L-8 -10Z" fill={SLATE_600} />
          <path d="M14 0L6 7L6 -7Z" fill={RAM} />
        </>
      )}
      {kind === 'sapper' && (
        <>
          <rect x="-11" y="-12" width="20" height="3" fill={SLATE_700} />
          <rect x="-11" y="9" width="20" height="3" fill={SLATE_700} />
          <rect x="-9" y="-9" width="18" height="18" rx="3" fill={SLATE_600} />
          <rect x="-13" y="-5" width="6" height="10" fill={SAPPER} />
          <rect x="-6.5" y="-6.5" width="13" height="13" fill="none" stroke={SAPPER} strokeWidth="1.5" />
        </>
      )}
      {kind === 'splitter' && (
        <>
          <g fill={SLATE_600}>
            <circle cx="4" cy="0" r="7" />
            <circle cx="-4" cy="6" r="7" />
            <circle cx="-4" cy="-6" r="7" />
          </g>
          <path d="M-4 0H4M-4 0L-8 6M-4 0L-8 -6" stroke={SPLITTER} strokeWidth="1.5" fill="none" />
        </>
      )}
      {kind === 'warden' && (
        <>
          <polygon points={HEX_12_ROT} fill={SLATE_600} />
          <polygon points={HEX_8_ROT} fill="none" stroke={WARDEN} strokeWidth="2" />
        </>
      )}
      {kind === 'phantom' && (
        <>
          <path d="M13 0L0 8L-10 0L0 -8Z" fill={SLATE_600} stroke={PHANTOM} strokeWidth="1.5" />
          <rect x="0" y="-1" width="17" height="2" fill={PHANTOM} />
        </>
      )}
      <circle r={kind === 'skitter' ? 2.5 : 3.5} fill={DANGER} />
    </svg>
  );
}

function BossGlyph() {
  return (
    <svg width="22" height="22" viewBox="-19 -19 38 38" className="mt-px shrink-0" aria-hidden>
      <rect x="-18" y="-14" width="7" height="28" fill={SLATE_800} />
      <rect x="11" y="-14" width="7" height="28" fill={SLATE_800} />
      <rect x="-13" y="-12" width="26" height="24" rx="4" fill={SLATE_700} stroke={DANGER} strokeWidth="1.5" />
      <circle r="4" fill={DANGER} />
    </svg>
  );
}

// ── Icons (24×24, stroke = currentColor) ─────────────────────────────────────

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

const SMALL_ICON = { ...ICON_PROPS, width: 14, height: 14, strokeWidth: 2.4 };

function IconPlay() {
  return (
    <svg {...ICON_PROPS} fill="currentColor" stroke="none">
      <polygon points="6 4 20 12 6 20 6 4" />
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

function IconUplink({ className }: { className?: string }) {
  return (
    <svg {...SMALL_ICON} className={className}>
      <path d="M12 20v-9" />
      <path d="M8.5 8.5a5 5 0 0 1 7 0" />
      <path d="M5.5 5.5a9.5 9.5 0 0 1 13 0" />
      <circle cx="12" cy="11" r="1" fill="currentColor" />
    </svg>
  );
}

function IconTarget({ className }: { className?: string }) {
  return (
    <svg {...SMALL_ICON} className={className}>
      <circle cx="12" cy="12" r="7" />
      <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
      <circle cx="12" cy="12" r="1.5" fill="currentColor" />
    </svg>
  );
}

function IconTank() {
  return (
    <svg {...SMALL_ICON} className="text-accent">
      <rect x="3" y="11" width="16" height="7" rx="2" />
      <path d="M7 11V8h7v3" />
      <path d="M14 9.5h7" />
    </svg>
  );
}

function IconOverclock() {
  return (
    <svg {...SMALL_ICON}>
      <path d="M13 3L6 13h5l-1 8 7-10h-5l1-8z" />
    </svg>
  );
}

function IconRicochet() {
  return (
    <svg {...SMALL_ICON}>
      <path d="M4 5l7 11 9-11" />
      <path d="M3 20h18" />
    </svg>
  );
}

function IconBarrier() {
  return (
    <svg {...SMALL_ICON}>
      <path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3z" />
    </svg>
  );
}

function IconScatter() {
  return (
    <svg {...SMALL_ICON}>
      <path d="M5 19L19 5M5 19l15-6M5 19L11 4" />
    </svg>
  );
}
