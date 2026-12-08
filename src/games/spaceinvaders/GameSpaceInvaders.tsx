'use client';

import { useEffect, useState, useRef, useCallback, useSyncExternalStore } from 'react';
import { useSpaceInvadersEngine, CANVAS_WIDTH, CANVAS_HEIGHT } from './useSpaceInvadersEngine';
import { useInvadersText } from './canvasText';
import { useAuth } from '@/components/auth';
import { LoginModal } from '@/components/auth/LoginModal';
import { useGameSession } from '@/hooks/useGameSession';
import { ContinueOffer, useContinue } from '@/components/progress';
import { Link } from '@/i18n/navigation';
import { Glyph } from '@/components/notebook/Glyph';
import { useTranslations } from 'next-intl';

const STORAGE_KEY = 'cyber-space-invaders-high-score';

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
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('spaceinvaders-highscore-change'));
    }
  } catch {
    /* noop */
  }
}

function subscribeHighScore(callback: () => void) {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('storage', callback);
  window.addEventListener('spaceinvaders-highscore-change', callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('spaceinvaders-highscore-change', callback);
  };
}

function getHighScoreSnapshot(): number {
  return loadLocalHighScore();
}

function getHighScoreServerSnapshot(): number {
  return 0;
}

export function GameSpaceInvaders() {
  const t = useTranslations('play.spaceinvaders');
  const tc = useTranslations('play.common');
  const tx = useInvadersText();
  const strong = (chunks: React.ReactNode) => <strong>{chunks}</strong>;
  const { user, refreshUser } = useAuth();
  const { startSession, getSessionToken, ensureSessionToken, getElapsedDuration } = useGameSession('spaceinvaders');

  const localHighScore = useSyncExternalStore(
    subscribeHighScore,
    getHighScoreSnapshot,
    getHighScoreServerSnapshot
  );
  const [showLogin, setShowLogin] = useState(false);
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const userScoreSavedRef = useRef(false);
  const wasPlayingRef = useRef(false);

  const {
    canvasRef,
    hudState,
    actions,
    getActionLog,
  } = useSpaceInvadersEngine(localHighScore, tx);

  // Dedicated Boss Health Bar smooth lag-damage animation state
  const [bossLagHp, setBossLagHp] = useState<number>(0);
  const currentBossHp = hudState.bossHealth?.hp;

  useEffect(() => {
    if (currentBossHp !== undefined && currentBossHp !== null) {
      const timer = setTimeout(() => {
        setBossLagHp(currentBossHp);
      }, 260);
      return () => clearTimeout(timer);
    } else {
      const timer = setTimeout(() => {
        setBossLagHp(0);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [currentBossHp]);

  // Sync high score to localStorage when current score surpasses it
  useEffect(() => {
    if (hudState.score > localHighScore) {
      saveLocalHighScore(hudState.score);
    }
  }, [hudState.score, localHighScore]);

  const displayHighScore = Math.max(user?.bestScoreSpaceInvaders || 0, localHighScore, hudState.score);

  // Initialize and renew game session on game start / restart
  useEffect(() => {
    if (hudState.status === 'PLAYING' && !wasPlayingRef.current) {
      startSession(user?.id, user?.username, false);
      userScoreSavedRef.current = false;
    }
    wasPlayingRef.current = hudState.status === 'PLAYING';
  }, [hudState.status, startSession, user?.id, user?.username]);

  // Start game session trigger for buttons
  const handleStartGame = useCallback(() => {
    userScoreSavedRef.current = false;
    startSession(user?.id, user?.username, true);
    actions.startGame();
  }, [actions, startSession, user?.id, user?.username]);

  // Offer a coin continue before a lost run is final
  const cont = useContinue('spaceinvaders', Boolean(user));
  const isOver = hudState.status === 'GAME_OVER';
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
      stage: hudState.wave,
      score: hudState.score,
      getToken: () => getSessionToken(),
      onRevive: actions.revive,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOver]);

  // Submit score on Game Over (once no continue is pending) or Campaign Victory
  useEffect(() => {
    if (hudState.status !== 'GAME_OVER' && hudState.status !== 'VICTORY') {
      userScoreSavedRef.current = false;
      return;
    }
    if (hudState.status === 'GAME_OVER' && !cont.settled) return;

    if (userScoreSavedRef.current) return;
    userScoreSavedRef.current = true;

    const targetScore = hudState.score;
    saveLocalHighScore(targetScore);

    const targetUserId = user?.id;
    if (!targetUserId || targetScore <= 0) return;

    (async () => {
      try {
        const sessionToken = await ensureSessionToken(user?.id, user?.username);
        if (!sessionToken) {
          console.warn('Cannot save score: sessionToken unavailable');
          return;
        }

        const sessionElapsed = getElapsedDuration();
        const engineElapsed = actions.getDuration ? actions.getDuration() : 0;
        const elapsed = Math.max(sessionElapsed, engineElapsed, 1);
        const actionLog = getActionLog();

        // 1. Record Match in /api/matches (for player stats and history)
        fetch('/api/matches', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            gameType: 'spaceinvaders',
            sessionToken,
            players: [
              {
                userId: targetUserId,
                username: user?.username || 'Pilot',
                score: targetScore,
                result: hudState.status === 'VICTORY' || targetScore >= 2000 ? 'win' : 'loss',
              },
            ],
            duration: elapsed,
            gameData: {
              score: targetScore,
              wave: hudState.wave,
              kills: hudState.kills,
            },
          }),
        }).catch((err) => console.error('Failed to save Space Invaders match:', err));

        // 2. Submit high score to /api/users/[id]/score
        const res = await fetch(`/api/users/${targetUserId}/score`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            game: 'spaceinvaders',
            score: targetScore,
            sessionToken,
            duration: elapsed,
            actionLog,
            kills: hudState.kills,
            wave: hudState.wave,
            extraData: {
              kills: hudState.kills,
              wave: hudState.wave,
            },
          }),
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          console.error(`Failed to update Space Invaders score (${res.status}):`, errData);
          return;
        }

        const data = await res.json();
        if (data.bestScoreSpaceInvaders !== undefined) {
          saveLocalHighScore(data.bestScoreSpaceInvaders);
          refreshUser({ bestScoreSpaceInvaders: data.bestScoreSpaceInvaders });
          try {
            const stored = localStorage.getItem('game-portal-user');
            if (stored) {
              const u = JSON.parse(stored);
              u.bestScoreSpaceInvaders = data.bestScoreSpaceInvaders;
              localStorage.setItem('game-portal-user', JSON.stringify(u));
            }
          } catch {}
        }
      } catch (err) {
        console.error('Error submitting Space Invaders score:', err);
      }
    })();
  }, [
    hudState.status,
    cont.settled,
    hudState.score,
    hudState.kills,
    hudState.wave,
    user?.id,
    user?.username,
    ensureSessionToken,
    getElapsedDuration,
    getActionLog,
    actions,
    refreshUser,
  ]);

  // Mobile touch handlers for responsive 2D drag movement
  const handleTouchStartOrMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    const touch = e.touches[0];
    if (!touch || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    actions.handleTouchMove(
      touch.clientX,
      touch.clientY,
      rect.left,
      rect.top,
      rect.width,
      rect.height
    );
  };

  return (
    <div className="flex flex-col items-center gap-5 w-full mx-auto p-2 sm:p-4 select-none">
      <ContinueOffer controller={cont} />
      {/* ── 1. Game Header (Spacious, Clean & Professional) ── */}
      <div className="w-full flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-hand text-[clamp(2rem,4.4vw,2.75rem)] font-bold leading-tight tracking-[-0.005em] text-accent">
            Cyber Space Invaders
          </h1>
          <p className="text-sm text-foreground-secondary mt-1">
            {t('subtitle')}
          </p>
          <div className="flex items-center gap-1.5 text-xs text-foreground-muted mt-2.5 flex-wrap">
            <kbd className="px-1.5 py-0.5 rounded border border-border bg-surface text-foreground-secondary font-mono text-[10px]">
              WASD
            </kbd>
            <span>/</span>
            <kbd className="px-1.5 py-0.5 rounded border border-border bg-surface text-foreground-secondary font-mono text-[10px]">
              {t('bar.arrows')}
            </kbd>
            <span className="hidden sm:inline">{t('bar.move')}</span>
            <span className="text-foreground-muted/40">|</span>
            <kbd className="px-1.5 py-0.5 rounded border border-cyan-500/30 bg-cyan-950/40 text-cyan-300 font-mono text-[10px]">
              {t('bar.autoFire')}
            </kbd>
            <span>{t('bar.continuous')}</span>
            <span className="text-foreground-muted/40">|</span>
            <kbd className="px-1.5 py-0.5 rounded border border-purple-500/30 bg-purple-950/40 text-purple-300 font-mono text-[10px]">
              E
            </kbd>
            <span>{t('bar.hyper')}</span>
            <span className="text-foreground-muted/40 hidden sm:inline">|</span>
            <span className="text-[11px] text-foreground-muted hidden sm:inline">{t('bar.touch')}</span>
          </div>
        </div>

        {/* Scoreboard Cards */}
        <div className="flex items-center gap-2.5 sm:gap-3 self-end sm:self-auto shrink-0">
          <div className="flex flex-col items-center rounded-[6px] border-[1.5px] border-pen/55 bg-paper/60 px-4 py-1.5 min-w-[76px] sm:min-w-[84px]">
            <span className="font-hand text-[12px] font-bold uppercase leading-tight tracking-[0.1em] text-pen">
              {tc('score')}
            </span>
            <span className="text-base sm:text-lg font-bold font-mono text-foreground tabular-nums">
              {hudState.score.toLocaleString()}
            </span>
          </div>

          <div className="flex flex-col items-center rounded-[6px] border-[1.5px] border-pen/55 bg-paper/60 px-4 py-1.5 min-w-[76px] sm:min-w-[84px]">
            <span className="font-hand text-[12px] font-bold uppercase leading-tight tracking-[0.1em] text-pen">
              {t('level')}
            </span>
            <span className="text-base sm:text-lg font-bold font-mono text-pen tabular-nums">
              {hudState.wave}
            </span>
          </div>

          <div className="flex flex-col items-center rounded-[6px] border-[1.5px] border-pen/55 bg-paper/60 px-4 py-1.5 min-w-[76px] sm:min-w-[84px]">
            <span className="font-hand text-[12px] font-bold uppercase leading-tight tracking-[0.1em] text-pen">
              {tc('best')}
            </span>
            <span className="text-base sm:text-lg font-bold font-mono text-accent tabular-nums" suppressHydrationWarning>
              {displayHighScore.toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      {/* ── 2. Tactical Cabinet Frame (Clean Solid Border, Zero Glow Halo) ── */}
      <div data-surface="arena" className="dark screen relative w-full max-w-[600px] rounded-2xl overflow-hidden border border-border bg-surface shadow-xs">
        {/* Tactical In-Game Bar: Fleet Ships + Shield Status + Combo Indicator */}
        <div className="relative z-10 flex items-center justify-between px-3.5 sm:px-5 py-2.5 border-b border-border/70 bg-surface/95 backdrop-blur-md">
          {/* Fleet Lives (Mini Starfighters) */}
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-foreground-muted">{t('fleet')}</span>
            <div className="flex items-center gap-1">
              {Array.from({ length: 3 }).map((_, i) => (
                <svg
                  key={i}
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill={i < hudState.lives ? '#38bdf8' : 'none'}
                  stroke={i < hudState.lives ? '#38bdf8' : '#334155'}
                  strokeWidth="2"
                  className="transition-colors duration-200"
                >
                  <polygon points="12 2 22 21 12 17 2 21 12 2" />
                </svg>
              ))}
            </div>
          </div>

          {/* Shield Battery Status */}
          <div className="flex items-center gap-2 px-2.5 py-1 rounded-xl bg-slate-900/60 border border-border/60">
            <span className="text-[10px] font-bold uppercase tracking-wider text-foreground-muted">{t('shield')}</span>
            <div className="w-14 sm:w-20 h-2 rounded-full bg-slate-950 p-0.5 border border-slate-800 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-200 ${
                  hudState.shield > 50
                    ? 'bg-cyan-400'
                    : hudState.shield > 25
                    ? 'bg-amber-400'
                    : 'bg-rose-500 animate-pulse'
                }`}
                style={{ width: `${Math.max(0, Math.min(100, hudState.shield))}%` }}
              />
            </div>
            <span className={`text-[10px] font-mono font-bold tabular-nums ${
              hudState.shield > 50 ? 'text-cyan-400' : hudState.shield > 25 ? 'text-amber-400' : 'text-rose-400'
            }`}>
              {Math.round(hudState.shield)}%
            </span>
          </div>

          {/* Active Combo Multiplier Pill / Kills */}
          <div className="flex items-center gap-2">
            {hudState.comboMultiplier > 1 ? (
              <span className="px-2 py-0.5 text-[10px] font-black font-mono rounded-md bg-amber-500/20 text-amber-400 border border-amber-500/40 shadow-[0_0_10px_rgba(245,158,11,0.3)] animate-pulse">
                {t('combo', { n: hudState.comboMultiplier })}
              </span>
            ) : (
              <span className="text-[10px] font-mono font-semibold text-foreground-muted">
                {t('killsLine', { n: hudState.kills })}
              </span>
            )}
          </div>
        </div>

        {/* Sector & Stage Telemetry Strip */}
        <div className="flex items-center justify-between px-3.5 sm:px-5 py-1 bg-slate-950/90 border-b border-border/50 text-[10px] font-mono gap-2">
          <span className="font-bold text-cyan-400 tracking-wider uppercase truncate">
            {hudState.loop > 1 ? `${t('loop', { n: hudState.loop })} • ` : ''}{t('sector', { n: hudState.sector, name: tx(hudState.sectorName) })}
          </span>
          <div className="flex items-center gap-2 shrink-0">
            {hudState.asteroidQuota && (
              <span
                className={`px-2 py-0.5 rounded font-bold font-mono text-[11px] ${
                  hudState.asteroidQuota.current >= hudState.asteroidQuota.target
                    ? 'bg-emerald-500/20 border border-emerald-500/50 text-emerald-300'
                    : 'bg-amber-500/20 border border-amber-500/50 text-amber-300 animate-pulse'
                }`}
              >
                {t('meteors', { current: hudState.asteroidQuota.current, target: hudState.asteroidQuota.target })}
                {hudState.asteroidQuota.current >= hudState.asteroidQuota.target && <Glyph name="check" size={11} className="ml-1" />}
              </span>
            )}
            <span className="px-1.5 py-0.5 rounded bg-sky-500/15 border border-sky-500/30 text-sky-300 font-bold">
              {t('weapon', { n: hudState.weaponLevel })}
            </span>
            <span className="text-foreground-muted font-semibold uppercase tracking-wide">
              {tx(hudState.stageLabel)}
            </span>
          </div>
        </div>

        {/* Dual Energy Sub-Headers: Shield Battery + Combo Decay Gauge */}
        <div className="flex flex-col w-full bg-slate-950/80 border-b border-border/40">
          {/* Shield Health Gauge */}
          <div className="w-full bg-slate-900 h-1.5 overflow-hidden">
            <div
              className={`h-full transition-all duration-200 ${
                hudState.shield > 50
                  ? 'bg-cyan-400'
                  : hudState.shield > 25
                  ? 'bg-amber-400'
                  : 'bg-rose-500 animate-pulse'
              }`}
              style={{ width: `${Math.max(0, Math.min(100, hudState.shield))}%` }}
            />
          </div>

          {/* Active Combo Timer Drain Line */}
          {hudState.comboMultiplier > 1 && (
            <div className="w-full bg-slate-950 h-1 overflow-hidden">
              <div
                className="h-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)] transition-all duration-75"
                style={{ width: `${Math.max(0, Math.min(100, hudState.comboProgress * 100))}%` }}
              />
            </div>
          )}
        </div>

        {/* ── Dedicated React DOM Dreadnought Boss Health Bar ── */}
        {hudState.bossHealth && hudState.bossHealth.visible && (
          <div
            className={`w-full px-3.5 sm:px-5 py-2.5 border-b transition-all duration-300 ${
              hudState.bossHealth.phase === 3
                ? 'bg-rose-950/75 border-rose-500/80 text-rose-300 shadow-[0_0_20px_rgba(244,63,94,0.35)]'
                : hudState.bossHealth.phase === 2
                ? 'bg-amber-950/70 border-amber-500/70 text-amber-300 shadow-[0_0_15px_rgba(245,158,11,0.25)]'
                : 'bg-slate-950/90 border-amber-500/50 text-amber-200'
            }`}
          >
            {/* Boss Identity & Phase Indicator */}
            <div className="flex items-center justify-between mb-1.5 flex-wrap gap-1">
              <div className="flex items-center gap-2">
                <span
                  className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                    hudState.bossHealth.phase === 3
                      ? 'bg-rose-500 animate-ping'
                      : hudState.bossHealth.phase === 2
                      ? 'bg-amber-400 animate-pulse'
                      : 'bg-amber-500'
                  }`}
                />
                <span className="text-xs sm:text-sm font-black font-mono tracking-wide uppercase">
                  {t('bossPhase', { name: tx(hudState.bossHealth.name), phase: hudState.bossHealth.phase })}
                </span>
                <span
                  className={`text-[9px] font-bold px-1.5 py-0.5 rounded border font-mono tracking-wider ${
                    hudState.bossHealth.phase === 3
                      ? 'bg-rose-500/20 text-rose-300 border-rose-500/60 animate-pulse'
                      : hudState.bossHealth.phase === 2
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/60'
                      : 'bg-sky-500/20 text-sky-300 border-sky-500/60'
                  }`}
                >
                  {hudState.bossHealth.skillTitle
                    ? tx(hudState.bossHealth.skillTitle)
                    : hudState.bossHealth.bossTier === 'mini'
                      ? hudState.bossHealth.phase === 1
                        ? t('skill.escort')
                        : t('skill.radial')
                      : hudState.bossHealth.phase === 1
                      ? t('skill.fortress')
                      : hudState.bossHealth.phase === 2
                      ? t('skill.barrage')
                      : t('skill.core')}
                </span>
              </div>

              <div className="flex items-center gap-2 font-mono text-[11px] sm:text-xs">
                <span className="font-bold tabular-nums text-foreground">
                  {Math.ceil(hudState.bossHealth.hp)} / {hudState.bossHealth.maxHp}
                </span>
                <span
                  className={`font-black ${
                    hudState.bossHealth.phase === 3
                      ? 'text-rose-400'
                      : 'text-amber-400'
                  }`}
                >
                  ({Math.max(0, Math.ceil((hudState.bossHealth.hp / hudState.bossHealth.maxHp) * 100))}%)
                </span>
              </div>
            </div>

            {/* Dual-Layer Animated Lag-Damage Health Bar */}
            <div className="relative w-full h-3 sm:h-3.5 bg-slate-950 rounded-md overflow-hidden border border-border/80 shadow-inner">
              {/* Delayed Damage Lag Bar (smooth catch-up) */}
              <div
                className="absolute top-0 left-0 h-full bg-amber-600/70 transition-all duration-500 ease-out"
                style={{
                  width: `${Math.max(0, Math.min(100, (bossLagHp / hudState.bossHealth.maxHp) * 100))}%`,
                }}
              />
              {/* Immediate Health Foreground Bar (amber shifting to rose red in enraged phase) */}
              <div
                className={`relative h-full transition-all duration-150 ${
                  hudState.bossHealth.phase === 3
                    ? 'bg-rose-500 shadow-[0_0_12px_rgba(244,63,94,0.8)]'
                    : hudState.bossHealth.phase === 2
                    ? 'bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.7)]'
                    : 'bg-amber-400'
                }`}
                style={{
                  width: `${Math.max(0, Math.min(100, (hudState.bossHealth.hp / hudState.bossHealth.maxHp) * 100))}%`,
                }}
              />
              {/* Tri-Segment Phase Dividers (33.3% and 66.6%) */}
              <div className="absolute top-0 bottom-0 left-[33.3%] w-0.5 bg-slate-900/90 pointer-events-none" />
              <div className="absolute top-0 bottom-0 left-[66.6%] w-0.5 bg-slate-900/90 pointer-events-none" />
            </div>
          </div>
        )}

        {/* Canvas Gameplay Viewport */}
        <div className="relative aspect-[4/5] sm:aspect-[600/750] w-full bg-[#050a18] flex items-center justify-center overflow-hidden">
          <canvas
            ref={canvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            onTouchStart={handleTouchStartOrMove}
            onTouchMove={handleTouchStartOrMove}
            onTouchEnd={actions.handleTouchEnd}
            onTouchCancel={actions.handleTouchEnd}
            className="w-full h-full object-contain cursor-crosshair touch-none select-none"
          />

          {/* Active Weapon & Overdrive HUD Dock with Exact Countdowns */}
          {hudState.status === 'PLAYING' &&
            (hudState.activePowerups.rapidFire ||
              hudState.activePowerups.tripleShot ||
              hudState.activePowerups.speedBoost ||
              hudState.activePowerups.hyperLaser) && (
            <div className="absolute top-3 left-3 flex flex-col gap-2 pointer-events-none z-10 w-44 sm:w-48">
              {hudState.activePowerups.hyperLaser && (
                <div className="px-2.5 py-1.5 rounded-xl border backdrop-blur-md transition-all shadow-md bg-purple-950/90 border-purple-400 text-purple-200">
                  <div className="flex items-center justify-between text-[10px] font-black font-mono leading-none mb-1">
                    <span className="flex items-center gap-1.5">
                      <span>{t('pw.hyper')}</span>
                    </span>
                    <span className="tabular-nums text-purple-300 font-bold">
                      {hudState.activePowerups.hyperLaserTimer.toFixed(1)}s
                    </span>
                  </div>
                  <div className="w-full h-1 bg-slate-900 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full bg-purple-400 transition-all duration-75"
                      style={{
                        width: `${Math.min(100, Math.max(0, (hudState.activePowerups.hyperLaserTimer / 3.0) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              )}

              {hudState.activePowerups.speedBoost && (
                <div
                  className={`px-2.5 py-1.5 rounded-xl border backdrop-blur-md transition-all shadow-md ${
                    hudState.activePowerups.speedBoostTimer < 3.0
                      ? 'bg-rose-950/85 border-rose-500 text-rose-300 animate-pulse'
                      : 'bg-slate-950/85 border-teal-400/60 text-teal-300'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-black font-mono leading-none mb-1">
                    <span className="flex items-center gap-1.5">
                      <span>{t('pw.turbo')}</span>
                    </span>
                    <span className={`tabular-nums ${
                      hudState.activePowerups.speedBoostTimer < 3.0 ? 'text-rose-400 font-bold' : 'text-teal-300 font-bold'
                    }`}>
                      {hudState.activePowerups.speedBoostTimer.toFixed(1)}s
                    </span>
                  </div>
                  <div className="w-full h-1 bg-slate-900 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-75 ${
                        hudState.activePowerups.speedBoostTimer < 3.0 ? 'bg-rose-500' : 'bg-teal-400'
                      }`}
                      style={{
                        width: `${Math.min(100, Math.max(0, (hudState.activePowerups.speedBoostTimer / 9) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              )}

              {hudState.activePowerups.rapidFire && (
                <div
                  className={`px-2.5 py-1.5 rounded-xl border backdrop-blur-md transition-all shadow-md ${
                    hudState.activePowerups.rapidFireTimer < 3.0
                      ? 'bg-rose-950/85 border-rose-500 text-rose-300 animate-pulse'
                      : 'bg-slate-950/85 border-amber-500/60 text-amber-300'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-black font-mono leading-none mb-1">
                    <span className="flex items-center gap-1.5">
                      <Glyph name="bolt" size={11} />
                      <span>{hudState.activePowerups.tripleShot ? t('pw.goldenOverdrive') : t('pw.rapid')}</span>
                    </span>
                    <span className={`tabular-nums ${
                      hudState.activePowerups.rapidFireTimer < 3.0 ? 'text-rose-400 font-bold' : 'text-amber-400 font-bold'
                    }`}>
                      {hudState.activePowerups.rapidFireTimer.toFixed(1)}s
                    </span>
                  </div>
                  {/* Progress Countdown Bar */}
                  <div className="w-full h-1 bg-slate-900 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-75 ${
                        hudState.activePowerups.rapidFireTimer < 3.0 ? 'bg-rose-500' : 'bg-amber-400'
                      }`}
                      style={{
                        width: `${Math.min(100, Math.max(0, (hudState.activePowerups.rapidFireTimer / 7.5) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              )}

              {hudState.activePowerups.tripleShot && (
                <div
                  className={`px-2.5 py-1.5 rounded-xl border backdrop-blur-md transition-all shadow-md ${
                    hudState.activePowerups.tripleShotTimer < 3.0
                      ? 'bg-rose-950/85 border-rose-500 text-rose-300 animate-pulse'
                      : hudState.activePowerups.rapidFire
                      ? 'bg-slate-950/85 border-amber-400/70 text-amber-300'
                      : 'bg-slate-950/85 border-sky-500/60 text-sky-300'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-black font-mono leading-none mb-1">
                    <span className="flex items-center gap-1.5">
                      <Glyph name="trident" size={11} />
                      <span>{hudState.activePowerups.rapidFire ? t('pw.goldenTriple') : t('pw.triple')}</span>
                    </span>
                    <span className={`tabular-nums ${
                      hudState.activePowerups.tripleShotTimer < 3.0
                        ? 'text-rose-400 font-bold'
                        : hudState.activePowerups.rapidFire
                        ? 'text-amber-400 font-bold'
                        : 'text-sky-400 font-bold'
                    }`}>
                      {hudState.activePowerups.tripleShotTimer.toFixed(1)}s
                    </span>
                  </div>
                  {/* Progress Countdown Bar */}
                  <div className="w-full h-1 bg-slate-900 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-75 ${
                        hudState.activePowerups.tripleShotTimer < 3.0
                          ? 'bg-rose-500'
                          : hudState.activePowerups.rapidFire
                          ? 'bg-amber-400'
                          : 'bg-sky-400'
                      }`}
                      style={{
                        width: `${Math.min(100, Math.max(0, (hudState.activePowerups.tripleShotTimer / 8.5) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Hyper Plasma Laser Trigger Capsule Button (In-Canvas) */}
          {hudState.status === 'PLAYING' && (
            <button
              onClick={actions.triggerEmp}
              disabled={hudState.empAvailable <= 0 || hudState.activePowerups.hyperLaser}
              className={`absolute bottom-4 right-4 z-10 flex items-center gap-2 px-3 py-1.5 rounded-2xl border font-mono text-xs font-bold backdrop-blur-md active:scale-95 transition-all ${
                hudState.empAvailable > 0 && !hudState.activePowerups.hyperLaser
                  ? 'border-purple-500 bg-purple-950/90 hover:bg-purple-900 text-purple-200 shadow-[0_0_20px_rgba(168,85,247,0.4)] cursor-pointer'
                  : 'border-slate-800 bg-slate-950/60 text-slate-500 opacity-40 cursor-not-allowed'
              }`}
              title={t('fireHyperKey')}
            >
              <span className="flex items-center gap-1.5">
                <span className="flex items-center gap-1"><Glyph name="bolt" size={12} /> {t('hyper')}</span>
                <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-black ${
                  hudState.empAvailable > 0 ? 'bg-purple-500/30 text-purple-300' : 'bg-slate-800 text-slate-500'
                }`}>
                  {hudState.empAvailable}
                </span>
              </span>
              <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[9px] bg-purple-900/80 rounded border border-purple-400/40">E</kbd>
            </button>
          )}

          {/* OVERLAY: START SCREEN */}
          {hudState.status === 'IDLE' && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center p-6 bg-background/90 backdrop-blur-xl text-center animate-in fade-in duration-300">
              {/* Animated Hologram Fighter Emblem */}
              <div className="relative w-20 h-20 rounded-3xl bg-cyan-500/10 border border-cyan-500/40 flex items-center justify-center mb-4 text-cyan-400 shadow-[0_0_30px_rgba(56,189,248,0.25)]">
                <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="animate-pulse">
                  <polygon points="12 2 22 21 12 17 2 21 12 2" fill="rgba(56,189,248,0.2)" />
                  <line x1="12" y1="2" x2="12" y2="17" stroke="currentColor" strokeWidth="1.5" />
                  <circle cx="12" cy="10" r="2" fill="currentColor" />
                </svg>
              </div>

              <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-foreground uppercase">
                Cyber Space Invaders
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-foreground-secondary max-w-sm">
                {t('intro')}
              </p>

              {/* High-Tech Controls Dossier */}
              <div className="my-5 grid grid-cols-2 gap-2 text-left w-full max-w-xs text-xs font-mono bg-surface/90 p-3.5 rounded-2xl border border-border/80 shadow-md">
                <div className="text-foreground-muted">{t('dossier.flight')}</div>
                <div className="text-foreground font-semibold">{t('dossier.flightKeys')}</div>
                <div className="text-foreground-muted">{t('dossier.blaster')}</div>
                <div className="text-cyan-400 font-semibold">{t('dossier.blasterKeys')}</div>
                <div className="text-foreground-muted">{t('dossier.hyper')}</div>
                <div className="text-purple-400 font-semibold">{t('dossier.hyperKeys')}</div>
                <div className="text-foreground-muted">{t('dossier.pause')}</div>
                <div className="text-foreground font-semibold">[P] / [Esc]</div>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-2.5 w-full max-w-xs">
                <button
                  onClick={handleStartGame}
                  className="flex-1 w-full py-3.5 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-white font-black text-xs tracking-widest uppercase shadow-[0_0_25px_rgba(6,182,212,0.4)] hover:-translate-y-0.5 active:scale-95 transition-all"
                >
                  {t('launch')}
                </button>
                <button
                  onClick={() => setShowHowToPlay(true)}
                  className="w-full sm:w-auto px-4 py-3.5 rounded-2xl border border-border bg-surface hover:bg-surface-hover text-foreground font-bold text-xs uppercase tracking-wider active:scale-95 transition-all"
                >
                  {t('intel')}
                </button>
              </div>

              {!user && (
                <button
                  onClick={() => setShowLogin(true)}
                  className="mt-4 text-xs text-accent hover:underline flex items-center gap-1.5"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
                    <polyline points="10 17 15 12 10 7" />
                    <line x1="15" y1="12" x2="3" y2="12" />
                  </svg>
                  <span>{t('signIn')}</span>
                </button>
              )}
            </div>
          )}

          {/* OVERLAY: PAUSE SCREEN */}
          {hudState.status === 'PAUSED' && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center p-6 bg-background/90 backdrop-blur-xl text-center">
              <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center mb-3 text-amber-400 shadow-lg shadow-amber-500/20">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor">
                  <rect x="6" y="4" width="4" height="16" />
                  <rect x="14" y="4" width="4" height="16" />
                </svg>
              </div>

              <h2 className="text-2xl font-black uppercase tracking-wider text-foreground">
                {t('paused')}
              </h2>
              <p className="mt-1 text-xs text-foreground-secondary">
                {t('pausedHint')}
              </p>

              <div className="mt-6 flex flex-col gap-2.5 w-52">
                <button
                  onClick={actions.togglePause}
                  className="w-full py-3 rounded-xl bg-accent hover:bg-accent/90 text-white font-bold text-xs uppercase tracking-wider shadow-lg shadow-accent/25 active:scale-95 transition-all"
                >
                  {t('resume')}
                </button>
                <button
                  onClick={handleStartGame}
                  className="w-full py-2.5 rounded-xl border border-border bg-surface hover:bg-surface-hover text-foreground font-semibold text-xs transition-all"
                >
                  {t('restart')}
                </button>
              </div>
            </div>
          )}

          {/* OVERLAY: CAMPAIGN VICTORY SCREEN (50/50 LEVELS CLEARED) */}
          {hudState.status === 'VICTORY' && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center p-6 bg-background/95 backdrop-blur-xl text-center animate-in zoom-in-95 duration-200">
              <div className="w-16 h-16 rounded-3xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center mb-3 text-emerald-400 shadow-[0_0_30px_rgba(34,197,94,0.25)]">
                <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
                  <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
                  <path d="M4 22h16" />
                  <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
                  <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
                  <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
                </svg>
              </div>

              <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-emerald-400">
                {t('victory.title')}
              </h2>
              <p className="text-xs text-foreground-secondary mt-1">
                {t('victory.body')}
              </p>

              <div className="grid grid-cols-3 gap-2.5 my-5 w-full max-w-sm">
                <div className="p-3 rounded-2xl bg-surface/90 border border-border/80 flex flex-col items-center">
                  <span className="text-[9px] font-bold uppercase tracking-wider text-foreground-muted">{t('finalScore')}</span>
                  <span className="text-base font-black font-mono text-foreground tabular-nums">
                    {hudState.score.toLocaleString()}
                  </span>
                </div>
                <div className="p-3 rounded-2xl bg-surface/90 border border-border/80 flex flex-col items-center">
                  <span className="text-[9px] font-bold uppercase tracking-wider text-foreground-muted">{t('levels')}</span>
                  <span className="text-base font-black font-mono text-emerald-400 tabular-nums">
                    50 / 50
                  </span>
                </div>
                <div className="p-3 rounded-2xl bg-surface/90 border border-border/80 flex flex-col items-center">
                  <span className="text-[9px] font-bold uppercase tracking-wider text-foreground-muted">{t('kills')}</span>
                  <span className="text-base font-black font-mono text-cyan-400 tabular-nums">
                    {hudState.kills}
                  </span>
                </div>
              </div>

              {hudState.score >= displayHighScore && hudState.score > 0 && (
                <div className="mb-4 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-black tracking-wider uppercase animate-bounce">
                  <Glyph name="trophy" size={13} /> {t('record')}
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-2.5 w-full max-w-xs">
                <button
                  onClick={handleStartGame}
                  className="flex-1 py-3.5 rounded-2xl bg-accent hover:bg-accent/90 text-white font-bold text-xs uppercase tracking-wider shadow-lg shadow-accent/25 active:scale-95 transition-all"
                >
                  {tc('playAgain')}
                </button>
                <Link
                  href="/leaderboard?game=spaceinvaders"
                  className="flex-1 py-3.5 rounded-2xl border border-border bg-surface hover:bg-surface-hover text-foreground font-semibold text-xs flex items-center justify-center transition-all"
                >
                  {t('leaderboard')}
                </Link>
              </div>
            </div>
          )}

          {/* OVERLAY: GAME OVER SCREEN */}
          {hudState.status === 'GAME_OVER' && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center p-6 bg-background/95 backdrop-blur-xl text-center animate-in zoom-in-95 duration-200">
              <div className="w-16 h-16 rounded-3xl bg-rose-500/15 border border-rose-500/40 flex items-center justify-center mb-3 text-rose-500 shadow-[0_0_30px_rgba(244,63,94,0.25)]">
                <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="15" y1="9" x2="9" y2="15" />
                  <line x1="9" y1="9" x2="15" y2="15" />
                </svg>
              </div>

              <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-rose-500">
                {t('over.title')}
              </h2>
              <p className="text-xs text-foreground-secondary mt-1">
                {t('over.body')}
              </p>

              {/* Performance Telemetry Grid */}
              <div className="grid grid-cols-3 gap-2.5 my-5 w-full max-w-sm">
                <div className="p-3 rounded-2xl bg-surface/90 border border-border/80 flex flex-col items-center">
                  <span className="text-[9px] font-bold uppercase tracking-wider text-foreground-muted">{t('finalScore')}</span>
                  <span className="text-base font-black font-mono text-foreground tabular-nums">
                    {hudState.score.toLocaleString()}
                  </span>
                </div>
                <div className="p-3 rounded-2xl bg-surface/90 border border-border/80 flex flex-col items-center">
                  <span className="text-[9px] font-bold uppercase tracking-wider text-foreground-muted">{t('wave')}</span>
                  <span className="text-base font-black font-mono text-cyan-400 tabular-nums">
                    {hudState.wave}
                  </span>
                </div>
                <div className="p-3 rounded-2xl bg-surface/90 border border-border/80 flex flex-col items-center">
                  <span className="text-[9px] font-bold uppercase tracking-wider text-foreground-muted">{t('kills')}</span>
                  <span className="text-base font-black font-mono text-emerald-400 tabular-nums">
                    {hudState.kills}
                  </span>
                </div>
              </div>

              {hudState.score >= displayHighScore && hudState.score > 0 && (
                <div className="mb-4 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-black tracking-wider uppercase shadow-[0_0_15px_rgba(245,158,11,0.3)] animate-bounce">
                  <Glyph name="trophy" size={13} /> {t('record')}
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-2.5 w-full max-w-xs">
                <button
                  onClick={handleStartGame}
                  className="flex-1 py-3.5 rounded-2xl bg-accent hover:bg-accent/90 text-white font-bold text-xs uppercase tracking-wider shadow-lg shadow-accent/25 active:scale-95 transition-all"
                >
                  {t('over.again')}
                </button>
                <Link
                  href="/leaderboard?game=spaceinvaders"
                  className="flex-1 py-3.5 rounded-2xl border border-border bg-surface hover:bg-surface-hover text-foreground font-semibold text-xs flex items-center justify-center transition-all"
                >
                  {t('leaderboard')}
                </Link>
              </div>

              {!user && (
                <button
                  onClick={() => setShowLogin(true)}
                  className="mt-4 text-xs text-accent hover:underline"
                >
                  {t('signIn')}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Responsive Mobile Virtual Controller Dock (sm:hidden) */}
        <div className="sm:hidden p-3 border-t border-border/70 bg-surface/95 flex items-center justify-between gap-2 select-none touch-none">
          {/* 4-Way Virtual D-Pad Matrix */}
          <div className="grid grid-cols-3 gap-1.5 w-32 h-32 shrink-0">
            {/* Row 1 */}
            <div />
            <button
              type="button"
              onTouchStart={(e) => { e.preventDefault(); actions.setMoveUp(true); }}
              onTouchEnd={(e) => { e.preventDefault(); actions.setMoveUp(false); }}
              onTouchCancel={(e) => { e.preventDefault(); actions.setMoveUp(false); }}
              onMouseDown={() => actions.setMoveUp(true)}
              onMouseUp={() => actions.setMoveUp(false)}
              onMouseLeave={() => actions.setMoveUp(false)}
              className="w-10 h-10 rounded-xl bg-surface-hover border border-border flex items-center justify-center text-foreground active:bg-accent active:text-white transition-all active:scale-95 shadow-xs"
              aria-label={t('move.up')}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M18 15l-6-6-6 6" />
              </svg>
            </button>
            <div />

            {/* Row 2 */}
            <button
              type="button"
              onTouchStart={(e) => { e.preventDefault(); actions.setMoveLeft(true); }}
              onTouchEnd={(e) => { e.preventDefault(); actions.setMoveLeft(false); }}
              onTouchCancel={(e) => { e.preventDefault(); actions.setMoveLeft(false); }}
              onMouseDown={() => actions.setMoveLeft(true)}
              onMouseUp={() => actions.setMoveLeft(false)}
              onMouseLeave={() => actions.setMoveLeft(false)}
              className="w-10 h-10 rounded-xl bg-surface-hover border border-border flex items-center justify-center text-foreground active:bg-accent active:text-white transition-all active:scale-95 shadow-xs"
              aria-label={t('move.left')}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>
            <div className="w-10 h-10 rounded-xl bg-surface/50 border border-border/40 flex items-center justify-center pointer-events-none">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-600" />
            </div>
            <button
              type="button"
              onTouchStart={(e) => { e.preventDefault(); actions.setMoveRight(true); }}
              onTouchEnd={(e) => { e.preventDefault(); actions.setMoveRight(false); }}
              onTouchCancel={(e) => { e.preventDefault(); actions.setMoveRight(false); }}
              onMouseDown={() => actions.setMoveRight(true)}
              onMouseUp={() => actions.setMoveRight(false)}
              onMouseLeave={() => actions.setMoveRight(false)}
              className="w-10 h-10 rounded-xl bg-surface-hover border border-border flex items-center justify-center text-foreground active:bg-accent active:text-white transition-all active:scale-95 shadow-xs"
              aria-label={t('move.right')}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M9 18l6-6-6-6" />
              </svg>
            </button>

            {/* Row 3 */}
            <div />
            <button
              type="button"
              onTouchStart={(e) => { e.preventDefault(); actions.setMoveDown(true); }}
              onTouchEnd={(e) => { e.preventDefault(); actions.setMoveDown(false); }}
              onTouchCancel={(e) => { e.preventDefault(); actions.setMoveDown(false); }}
              onMouseDown={() => actions.setMoveDown(true)}
              onMouseUp={() => actions.setMoveDown(false)}
              onMouseLeave={() => actions.setMoveDown(false)}
              className="w-10 h-10 rounded-xl bg-surface-hover border border-border flex items-center justify-center text-foreground active:bg-accent active:text-white transition-all active:scale-95 shadow-xs"
              aria-label={t('move.down')}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M6 9l6 6 6-6" />
              </svg>
            </button>
            <div />
          </div>

          {/* Center Tactical Guidance Pill */}
          <div className="flex flex-col items-center justify-center gap-1 text-center px-1">
            <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-[9px] font-mono font-bold text-cyan-400">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
              {t('autoFireBadge')}
            </div>
            <span className="text-[9px] text-foreground-muted font-mono leading-tight">
              {t('dragHint1')}
              <br />
              {t('dragHint2')}
            </span>
          </div>

          {/* Tactical Hyper Plasma Laser Trigger */}
          <div className="flex flex-col items-center justify-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={actions.triggerEmp}
              disabled={hudState.empAvailable <= 0 || hudState.activePowerups.hyperLaser}
              className={`w-20 h-20 rounded-3xl border flex flex-col items-center justify-center gap-1 font-mono active:scale-95 transition-all shadow-lg select-none ${
                hudState.empAvailable > 0 && !hudState.activePowerups.hyperLaser
                  ? 'border-purple-500 bg-purple-950/90 text-purple-200 shadow-purple-950/50 hover:bg-purple-900 active:bg-purple-800 cursor-pointer'
                  : 'border-slate-800 bg-slate-950/50 text-slate-600 opacity-40 cursor-not-allowed'
              }`}
              title={t('fireHyperKey')}
              aria-label={t('fireHyper')}
            >
              <Glyph name="bolt" size={24} />
              <span className="text-xs font-black uppercase tracking-wider">{t('hyper')}</span>
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                hudState.empAvailable > 0 ? 'bg-purple-500/30 text-purple-300' : 'bg-slate-800 text-slate-600'
              }`}>
                {t('ready', { n: hudState.empAvailable })}
              </span>
            </button>
            <span className="text-[9px] uppercase tracking-wider font-mono text-foreground-muted">{t('beam')}</span>
          </div>
        </div>
      </div>

      {/* ── 3. Bottom Controls & Utility Bar (HQ/Eco, Guide/Intel, Sound, Pause, Restart) ── */}
      <div className="w-full max-w-[600px] flex items-center justify-between flex-wrap gap-2.5 pt-1">
        {/* Left: Performance Mode & Intel Guide */}
        <div className="flex items-center gap-2">
          {/* Performance Mode Switch (Eco 60FPS vs HQ) */}
          <button
            onClick={actions.toggleEcoMode}
            className={`px-3 py-1.5 rounded-xl border text-xs font-mono font-bold tracking-tight active:scale-95 transition-all shadow-xs ${
              hudState.isEcoMode
                ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25'
                : 'border-border bg-surface hover:bg-surface-hover text-foreground-secondary hover:text-foreground'
            }`}
            title={hudState.isEcoMode ? t('ecoOn') : t('ecoOff')}
          >
            <span className="flex items-center gap-1.5">{hudState.isEcoMode ? <><Glyph name="bolt" size={12} /> {t('eco')}</> : <><Glyph name="rocket" size={12} /> {t('hq')}</>}</span>
          </button>

          {/* Mission Intel / Guide Modal Trigger */}
          <button
            onClick={() => setShowHowToPlay(true)}
            className="px-3 py-1.5 rounded-xl border border-border bg-surface hover:bg-surface-hover text-foreground-secondary hover:text-foreground text-xs font-semibold flex items-center gap-1.5 active:scale-95 transition-all shadow-xs"
            title={t('guide.open')}
          >
            <Glyph name="question" size={14} />
            <span>{t('guide.button')}</span>
          </button>
        </div>

        {/* Right: Sound, Pause, Restart */}
        <div className="flex items-center gap-2">
          {/* Sound Toggle */}
          <button
            onClick={actions.toggleMute}
            className="p-2 rounded-xl border border-border bg-surface hover:bg-surface-hover text-foreground-secondary hover:text-foreground active:scale-95 transition-all shadow-xs"
            title={hudState.isMuted ? t('unmute') : t('mute')}
          >
            {hudState.isMuted ? (
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M11 5L6 9H2v6h4l5 4V5z" />
                <line x1="23" y1="9" x2="17" y2="15" />
                <line x1="17" y1="9" x2="23" y2="15" />
              </svg>
            ) : (
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M11 5L6 9H2v6h4l5 4V5z" />
                <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
              </svg>
            )}
          </button>

          {/* Pause Button */}
          <button
            onClick={actions.togglePause}
            disabled={hudState.status !== 'PLAYING' && hudState.status !== 'PAUSED'}
            className="p-2 rounded-xl border border-border bg-surface hover:bg-surface-hover text-foreground-secondary hover:text-foreground active:scale-95 transition-all shadow-xs disabled:opacity-40"
            title={t('pauseKey')}
          >
            {hudState.status === 'PAUSED' ? (
              <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
            ) : (
              <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                <rect x="6" y="4" width="4" height="16" />
                <rect x="14" y="4" width="4" height="16" />
              </svg>
            )}
          </button>

          {/* Restart Button */}
          <button
            onClick={handleStartGame}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-border bg-surface hover:bg-surface-hover text-foreground-secondary hover:text-foreground text-xs font-semibold active:scale-95 transition-all shadow-xs"
            title={t('restart')}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" />
            </svg>
            <span>{tc('restart')}</span>
          </button>
        </div>
      </div>

      {/* Login Modal */}
      {showLogin && <LoginModal onClose={() => setShowLogin(false)} />}

      {/* Mission Intel & How To Play Modal */}
      {showHowToPlay && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className="relative w-full max-w-lg max-h-[88vh] overflow-y-auto rounded-3xl border border-border/80 bg-surface/95 p-5 sm:p-7 shadow-2xl text-left">
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-border/80">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-cyan-500/15 border border-cyan-500/40 flex items-center justify-center text-cyan-400">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="16" x2="12" y2="12" />
                    <line x1="12" y1="8" x2="12.01" y2="8" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-black tracking-tight text-foreground uppercase">
                    {t('guide.title')}
                  </h3>
                  <p className="text-[11px] text-foreground-muted">{t('guide.subtitle')}</p>
                </div>
              </div>

              <button
                onClick={() => setShowHowToPlay(false)}
                className="w-8 h-8 rounded-xl border border-border bg-surface-hover flex items-center justify-center text-foreground-secondary hover:text-foreground active:scale-95 transition-all"
                aria-label={t('guide.close')}
              >
                <Glyph name="close" size={14} />
              </button>
            </div>

            {/* Content Sections */}
            <div className="mt-5 space-y-5 text-xs text-foreground-secondary leading-relaxed">
              {/* Mission Objective */}
              <div>
                <h4 className="text-xs font-black uppercase tracking-wider text-cyan-400 mb-1.5 flex items-center gap-1.5">
                  <Glyph name="target" size={13} /><span>{t('guide.campaign')}</span>
                </h4>
                <p>
                  {t.rich('guide.campaignBody', { b: strong })}
                </p>
              </div>

              {/* Combat Controls */}
              <div className="rounded-2xl bg-surface-secondary/40 border border-border/70 p-3.5 space-y-2">
                <h4 className="text-xs font-black uppercase tracking-wider text-foreground mb-2 flex items-center gap-1.5">
                  <Glyph name="joystick" size={13} /><span>{t('guide.controls')}</span>
                </h4>
                <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
                  <div>{t.rich('guide.c1', { b: (c) => <span className="text-foreground font-bold">{c}</span> })}</div>
                  <div>{t('guide.c1d')}</div>
                  <div><span className="text-cyan-400 font-bold">{t('bar.autoFire')}</span></div>
                  <div>{t('guide.c2d')}</div>
                  <div><span className="text-purple-400 font-bold">{t('dossier.hyperKeys')}</span></div>
                  <div>{t('guide.c3d')}</div>
                  <div><span className="text-foreground font-bold">[P] / [Esc]</span></div>
                  <div>{t('guide.c4d')}</div>
                </div>
                <p className="text-[11px] text-foreground-muted pt-1">
                  {t('guide.mobile')}
                </p>
              </div>

              {/* Alien Fleet Ranks */}
              <div>
                <h4 className="text-xs font-black uppercase tracking-wider text-cyan-400 mb-2 flex items-center gap-1.5">
                  <Glyph name="ufo" size={13} /><span>{t('guide.fleet')}</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                  <div className="p-2.5 rounded-xl border border-border bg-surface flex items-start gap-2.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 mt-1 shrink-0" />
                    <div>
                      <div className="font-bold text-foreground">{t('guide.f1')}</div>
                      <div className="text-foreground-muted">{t('guide.f1d')}</div>
                    </div>
                  </div>

                  <div className="p-2.5 rounded-xl border border-border bg-surface flex items-start gap-2.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-500 mt-1 shrink-0" />
                    <div>
                      <div className="font-bold text-foreground">{t('guide.f2')}</div>
                      <div className="text-foreground-muted">{t('guide.f2d')}</div>
                    </div>
                  </div>

                  <div className="p-2.5 rounded-xl border border-border bg-surface flex items-start gap-2.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-orange-400 mt-1 shrink-0" />
                    <div>
                      <div className="font-bold text-foreground">{t('guide.f3')}</div>
                      <div className="text-foreground-muted">{t('guide.f3d')}</div>
                    </div>
                  </div>

                  <div className="p-2.5 rounded-xl border border-border bg-surface flex items-start gap-2.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-purple-400 mt-1 shrink-0" />
                    <div>
                      <div className="font-bold text-foreground">{t('guide.f4')}</div>
                      <div className="text-foreground-muted">{t('guide.f4d')}</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Power-Up Pods */}
              <div>
                <h4 className="text-xs font-black uppercase tracking-wider text-cyan-400 mb-2 flex items-center gap-1.5">
                  <Glyph name="box" size={13} /><span>{t('guide.drops')}</span>
                </h4>
                <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                  <div className="p-2 rounded-xl bg-surface border border-border flex items-center gap-2">
                    <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400 font-bold inline-flex items-center gap-1"><Glyph name="bolt" size={11} /> RAP</span>
                    <span>{t('guide.d1')}</span>
                  </div>
                  <div className="p-2 rounded-xl bg-surface border border-border flex items-center gap-2">
                    <span className="px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-400 font-bold inline-flex items-center gap-1"><Glyph name="trident" size={11} /> TRI</span>
                    <span>{t('guide.d2')}</span>
                  </div>
                  <div className="p-2 rounded-xl bg-surface border border-border flex items-center gap-2">
                    <span className="px-1.5 py-0.5 rounded bg-teal-500/20 text-teal-300 font-bold inline-flex items-center gap-1"><Glyph name="rocket" size={11} /> SPD</span>
                    <span>{t('guide.d3')}</span>
                  </div>
                  <div className="p-2 rounded-xl bg-surface border border-border flex items-center gap-2">
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-bold inline-flex items-center gap-1"><Glyph name="shield" size={11} /> SHD</span>
                    <span>{t('guide.d4')}</span>
                  </div>
                  <div className="p-2 rounded-xl bg-surface border border-border flex items-center gap-2 col-span-2">
                    <span className="px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-400 font-bold inline-flex items-center gap-1"><Glyph name="bolt" size={11} /> HYP</span>
                    <span>{t('guide.d5')}</span>
                  </div>
                </div>
                <p className="text-[11px] text-foreground-muted mt-2">
                  • {t.rich('guide.n1', { b: strong })}<br />
                  • {t.rich('guide.n2', { b: strong })}<br />
                  • {t.rich('guide.n3', { b: strong })}
                </p>
              </div>

              {/* Scoring & Shield System */}
              <div className="rounded-2xl bg-surface-secondary/40 border border-border/70 p-3.5 space-y-1.5">
                <h4 className="text-xs font-black uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                  <Glyph name="bolt" size={13} /><span>{t('guide.comboTitle')}</span>
                </h4>
                <p className="text-[11px]">
                  • {t.rich('guide.combo', { b: strong })}
                </p>
                <p className="text-[11px]">
                  • {t.rich('guide.shield', { b: strong })}
                </p>
              </div>

              {/* Eco Mode / Low-End Hardware */}
              <div className="rounded-2xl bg-emerald-950/20 border border-emerald-500/30 p-3.5 space-y-1.5">
                <h4 className="text-xs font-black uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                  <Glyph name="bolt" size={13} /><span>{t('guide.ecoTitle')}</span>
                </h4>
                <p className="text-[11px]">
                  {t.rich('guide.eco', { b: strong })}
                </p>
              </div>
            </div>

            {/* Footer Action */}
            <div className="mt-6 pt-4 border-t border-border flex justify-end">
              <button
                onClick={() => setShowHowToPlay(false)}
                className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-white font-bold text-xs uppercase tracking-wider active:scale-95 transition-all shadow-md shadow-cyan-500/20"
              >
                {t('guide.ok')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default GameSpaceInvaders;
