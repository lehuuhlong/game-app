'use client';

/**
 * Game engine hook for Neon Maze Muncher.
 *
 * Conventions (see .claude/skills/new-game/SKILL.md):
 * - Per-frame state lives in refs (the World object from world.ts). React state is only the HUD
 *   snapshot, synced on discrete events + throttled every CONFIG.hudSyncInterval while playing.
 * - ONE requestAnimationFrame loop, scheduled first thing every frame and wrapped in
 *   try/catch, so a single exception can never freeze the game.
 * - dt in seconds, clamped; the world integrates movement in small sub-steps.
 * - Never return `someRef.current` from this hook or read refs during render (react-hooks/refs).
 *
 * Sibling modules: config.ts (balance), maze.ts (procedural maze + BFS), walker.ts (grid movement),
 * ai.ts (sentinel personalities), world.ts (simulation + events), render.ts / sprites.ts (canvas),
 * sounds.ts (Web Audio).
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { clearBonus, CONFIG, extraLifeThreshold, streakMultiplier, TILE_SIZE, V_HEIGHT, V_WIDTH } from './config';
import { FieldCache, generateMaze, stageSeed } from './maze';
import { buildWallLayer, COLORS, renderFrame } from './render';
import * as Sfx from './sounds';
import type { Dir, FloatingText, GameStatus, HudState, Particle, PlayPhase, RunSnapshot, World } from './types';
import { createWorld, resetActors, steerWorld, stepWorld } from './world';

export { V_HEIGHT, V_WIDTH };

const HIGH_SCORE_KEY = 'mazemuncher-high-score';

const KEY_DIRS: Record<string, Dir> = {
  ArrowUp: 0,
  KeyW: 0,
  ArrowLeft: 1,
  KeyA: 1,
  ArrowDown: 2,
  KeyS: 2,
  ArrowRight: 3,
  KeyD: 3,
};

function readLocalHighScore(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const n = Number.parseInt(localStorage.getItem(HIGH_SCORE_KEY) || '0', 10);
    return Number.isFinite(n) ? n : 0;
  } catch {
    return 0;
  }
}

function saveLocalHighScore(score: number): void {
  try {
    if (score > readLocalHighScore()) localStorage.setItem(HIGH_SCORE_KEY, String(score));
  } catch {
    /* storage unavailable (private mode) */
  }
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

/** Space / Enter on a focused control belong to that control (its click), not to the game. */
function isControlTarget(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest('button, a, [role="button"]') !== null;
}

const toPx = (t: number) => t * TILE_SIZE + TILE_SIZE / 2;

const COUNTDOWN_SECONDS = CONFIG.countdownSteps * CONFIG.countdownStepSeconds;

interface EngineOptions {
  /** Called synchronously when a scored run is abandoned (restart mid-run), before anything resets. */
  onRunAbandoned?: (run: RunSnapshot) => void;
  /** Localized canvas call-outs; the engine falls back to English. */
  labels?: MazeLabels;
}

export interface MazeLabels {
  extraLife: string;
  streak: (mult: number) => string;
}

export function useMazeMuncherEngine(externalHighScore = 0, hotkeysEnabled = true, options: EngineOptions = {}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // ── Hot-path refs ────────────────────────────────────────────────────────────
  const statusRef = useRef<GameStatus>('IDLE');
  const phaseRef = useRef<PlayPhase>('COUNTDOWN');
  const phaseTimerRef = useRef(0);
  const countdownRef = useRef(0);
  const runIdRef = useRef(0);
  const runSeedRef = useRef(1);
  const stageRef = useRef(1);
  const scoreRef = useRef(0);
  const highScoreRef = useRef(externalHighScore);
  const runStartBestRef = useRef(externalHighScore);
  const livesRef = useRef<number>(CONFIG.startLives);
  const extraLivesRef = useRef(0);
  const gameOverAtRef = useRef(0);
  const hydratedRef = useRef(false);
  const hotkeysRef = useRef(hotkeysEnabled);
  const abandonRef = useRef(options.onRunAbandoned);
  const labelsRef = useRef(options.labels);
  const reducedRef = useRef(false);

  const worldRef = useRef<World | null>(null);
  const fieldCacheRef = useRef<FieldCache | null>(null);
  const clearTimerRef = useRef(0);
  const statsRef = useRef({ bits: 0, takedowns: 0, cores: 0, shards: 0, stagesCleared: 0, lastClearBonus: 0 });

  const particlesRef = useRef<Particle[]>([]);
  const textsRef = useRef<FloatingText[]>([]);
  const shakeRef = useRef(0);
  const timeRef = useRef(0);
  const lastTsRef = useRef(0);
  const hudTimerRef = useRef(0);
  const dprRef = useRef(1);
  const wallLayerRef = useRef<HTMLCanvasElement | null>(null);
  const litLayerRef = useRef<HTMLCanvasElement | null>(null);

  // ── React state: HUD snapshot only ──────────────────────────────────────────
  const [hud, setHud] = useState<HudState>(() => ({
    runId: 0,
    status: 'IDLE',
    score: 0,
    highScore: externalHighScore,
    runStartBest: externalHighScore,
    level: 1,
    lives: CONFIG.startLives,
    isMuted: false, // real value is hydrated on the first animation frame (avoids SSR mismatch)
    countdown: 0,
    multiplier: 1,
    surge: false,
    bitsEaten: 0,
    takedowns: 0,
    coresEaten: 0,
    shardsEaten: 0,
    stagesCleared: 0,
    lastClearBonus: 0,
  }));

  const syncHud = useCallback(() => {
    const st = statsRef.current;
    const w = worldRef.current;
    const playing = statusRef.current === 'PLAYING' || statusRef.current === 'PAUSED';
    setHud({
      runId: runIdRef.current,
      status: statusRef.current,
      score: scoreRef.current,
      highScore: highScoreRef.current,
      runStartBest: runStartBestRef.current,
      level: stageRef.current,
      lives: livesRef.current,
      isMuted: Sfx.isMuted(),
      countdown: playing && phaseRef.current === 'COUNTDOWN' ? countdownRef.current : 0,
      multiplier: playing && w ? streakMultiplier(w.streak) : 1,
      surge: playing && !!w && w.surge > 0,
      bitsEaten: st.bits,
      takedowns: st.takedowns,
      coresEaten: st.cores,
      shardsEaten: st.shards,
      stagesCleared: st.stagesCleared,
      lastClearBonus: st.lastClearBonus,
    });
  }, []);

  useEffect(() => {
    hotkeysRef.current = hotkeysEnabled;
  }, [hotkeysEnabled]);

  useEffect(() => {
    abandonRef.current = options.onRunAbandoned;
  }, [options.onRunAbandoned]);

  useEffect(() => {
    labelsRef.current = options.labels;
  }, [options.labels]);

  // prefers-reduced-motion: read once, then follow changes (never queried per frame)
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedRef.current = mq.matches;
    const onChange = (e: MediaQueryListEvent) => {
      reducedRef.current = e.matches;
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // The DB best (from the logged-in profile) can arrive after mount or after a guest logs in.
  useEffect(() => {
    if (externalHighScore > highScoreRef.current) {
      highScoreRef.current = externalHighScore;
      setHud((h) => ({ ...h, highScore: externalHighScore }));
    }
  }, [externalHighScore]);

  // ── Helpers (stable: they only touch refs) ──────────────────────────────────
  const spawnBurst = useCallback((x: number, y: number, color: string, count = 10, speed = 140) => {
    const wanted = reducedRef.current ? Math.ceil(count / 2) : count;
    const room = Math.max(0, CONFIG.maxParticles - particlesRef.current.length);
    for (let i = 0; i < Math.min(wanted, room); i++) {
      const angle = Math.random() * Math.PI * 2;
      const v = speed * (0.35 + Math.random() * 0.65);
      const life = 0.3 + Math.random() * 0.35;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v,
        life,
        maxLife: life,
        size: 1.5 + Math.random() * 2,
        color,
      });
    }
  }, []);

  const floatText = useCallback((text: string, x: number, y: number, accent = false) => {
    textsRef.current.push({ text, x, y, life: 0.9, maxLife: 0.9, accent });
  }, []);

  const addScore = useCallback(
    (points: number) => {
      scoreRef.current += points;
      if (scoreRef.current > highScoreRef.current) highScoreRef.current = scoreRef.current;
      while (scoreRef.current >= extraLifeThreshold(extraLivesRef.current)) {
        extraLivesRef.current += 1;
        if (livesRef.current < CONFIG.maxLives) {
          livesRef.current += 1;
          const p = worldRef.current?.player;
          if (p) floatText(labelsRef.current?.extraLife ?? 'Extra life', toPx(p.tx), toPx(p.ty) - 16, true);
          Sfx.playExtraLifeSound();
        }
      }
    },
    [floatText],
  );

  const beginCountdown = useCallback(() => {
    phaseRef.current = 'COUNTDOWN';
    phaseTimerRef.current = COUNTDOWN_SECONDS;
    countdownRef.current = CONFIG.countdownSteps;
    Sfx.playCountdownSound(false);
  }, []);

  const buildStage = useCallback((stage: number) => {
    const seed = stageSeed(runSeedRef.current, stage);
    const maze = generateMaze(seed);
    const world = createWorld(maze, stage, seed ^ 0x5bd1e995, fieldCacheRef.current);
    fieldCacheRef.current = world.fieldCache;
    worldRef.current = world;
    clearTimerRef.current = 0;
    wallLayerRef.current = null; // rebuilt lazily at the canvas DPR
    litLayerRef.current = null;
  }, []);

  const snapshot = useCallback(
    (): RunSnapshot => ({
      runId: runIdRef.current,
      score: scoreRef.current,
      level: stageRef.current,
      bits: statsRef.current.bits,
      takedowns: statsRef.current.takedowns,
      cores: statsRef.current.cores,
      shards: statsRef.current.shards,
      stagesCleared: statsRef.current.stagesCleared,
    }),
    [],
  );

  // ── Public actions ──────────────────────────────────────────────────────────
  const startGame = useCallback(() => {
    const status = statusRef.current;
    if (status === 'GAME_OVER' && Date.now() - gameOverAtRef.current < CONFIG.restartCooldownMs) return;
    // Restarting mid-run: hand the run over for its final save before anything resets
    if ((status === 'PLAYING' || status === 'PAUSED' || status === 'STAGE_CLEAR') && scoreRef.current > 0) {
      saveLocalHighScore(highScoreRef.current);
      abandonRef.current?.(snapshot());
    }
    Sfx.unlockAudio();
    runIdRef.current += 1;
    runSeedRef.current = (Math.random() * 0xffffffff) >>> 0;
    runStartBestRef.current = highScoreRef.current;
    stageRef.current = 1;
    scoreRef.current = 0;
    livesRef.current = CONFIG.startLives;
    extraLivesRef.current = 0;
    statsRef.current = { bits: 0, takedowns: 0, cores: 0, shards: 0, stagesCleared: 0, lastClearBonus: 0 };
    particlesRef.current = [];
    textsRef.current = [];
    shakeRef.current = 0;
    lastTsRef.current = 0;
    buildStage(1);
    statusRef.current = 'PLAYING';
    Sfx.playStartSound();
    beginCountdown();
    syncHud();
  }, [beginCountdown, buildStage, snapshot, syncHud]);

  const nextStage = useCallback(() => {
    if (statusRef.current !== 'STAGE_CLEAR') return;
    stageRef.current += 1;
    textsRef.current = [];
    buildStage(stageRef.current);
    statusRef.current = 'PLAYING';
    lastTsRef.current = 0;
    Sfx.playStartSound();
    beginCountdown();
    syncHud();
  }, [beginCountdown, buildStage, syncHud]);

  const endGame = useCallback(() => {
    statusRef.current = 'GAME_OVER';
    gameOverAtRef.current = Date.now();
    saveLocalHighScore(highScoreRef.current);
    Sfx.playGameOverSound();
    syncHud();
  }, [syncHud]);

  /** Coin continue: one more life on the same stage (pickups and score kept). */
  const revive = useCallback(() => {
    const w = worldRef.current;
    if (statusRef.current !== 'GAME_OVER' || !w) return;
    livesRef.current = 1;
    resetActors(w);
    statusRef.current = 'PLAYING';
    lastTsRef.current = 0;
    Sfx.playStartSound();
    beginCountdown();
    syncHud();
  }, [beginCountdown, syncHud]);

  const togglePause = useCallback(() => {
    if (statusRef.current === 'PLAYING') {
      statusRef.current = 'PAUSED';
    } else if (statusRef.current === 'PAUSED') {
      statusRef.current = 'PLAYING';
      lastTsRef.current = 0; // no giant dt after resuming
    } else {
      return;
    }
    syncHud();
  }, [syncHud]);

  const toggleMute = useCallback(() => {
    Sfx.setMuted(!Sfx.isMuted());
    syncHud();
  }, [syncHud]);

  /** Space / Enter: start, restart, or continue to the next stage. */
  const primaryAction = useCallback(() => {
    const status = statusRef.current;
    if (status === 'IDLE' || status === 'GAME_OVER') startGame();
    else if (status === 'STAGE_CLEAR') nextStage();
  }, [nextStage, startGame]);

  /** Queue a turn (keyboard, swipe, D-pad). Held until the corridor allows it or it expires. */
  const steer = useCallback((dir: Dir) => {
    const w = worldRef.current;
    if (statusRef.current !== 'PLAYING' || !w) return;
    steerWorld(w, dir);
  }, []);

  // ── Main loop ───────────────────────────────────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    let rafId = 0;

    // Crisp on high-DPI screens: back the logical canvas with up to 2x device pixels (re-read on resize).
    const setupCanvas = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (dpr === dprRef.current && canvas.width === Math.round(V_WIDTH * dpr)) return;
      dprRef.current = dpr;
      canvas.width = Math.round(V_WIDTH * dpr);
      canvas.height = Math.round(V_HEIGHT * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      wallLayerRef.current = null;
      litLayerRef.current = null;
    };
    dprRef.current = 0;
    setupCanvas();
    window.addEventListener('resize', setupCanvas);

    const handleEvents = (w: World) => {
      const stats = statsRef.current;
      for (const e of w.events) {
        switch (e.type) {
          case 'bit':
            stats.bits += 1;
            addScore(e.points);
            Sfx.playBitSound(e.points / CONFIG.bitPoints, (e.x / w.maze.cols) * 2 - 1);
            break;
          case 'streak':
            floatText(labelsRef.current?.streak(e.mult) ?? `×${e.mult} streak`, toPx(e.x), toPx(e.y) - 12, true);
            Sfx.playStreakSound(e.mult);
            syncHud();
            break;
          case 'streakLost':
            Sfx.playStreakLostSound();
            syncHud();
            break;
          case 'core':
            stats.cores += 1;
            addScore(e.points);
            spawnBurst(toPx(e.x), toPx(e.y), COLORS.accent, 10, 110);
            Sfx.playCoreSound();
            break;
          case 'takedown':
            stats.takedowns += 1;
            addScore(e.points);
            floatText(e.points.toLocaleString(), toPx(e.x), toPx(e.y) - 4);
            spawnBurst(toPx(e.x), toPx(e.y), COLORS.sentinel, 16, 120);
            Sfx.playTakedownSound(e.chain, (e.x / w.maze.cols) * 2 - 1);
            break;
          case 'reform':
            spawnBurst(toPx(e.x), toPx(e.y), COLORS.sentinelCalm, 6, 50);
            Sfx.playReformSound();
            break;
          case 'shardSpawn':
            Sfx.playShardSpawnSound();
            break;
          case 'shard':
            stats.shards += 1;
            addScore(e.points);
            floatText(`+${e.points.toLocaleString()}`, toPx(e.x), toPx(e.y) - 4, true);
            spawnBurst(toPx(e.x), toPx(e.y), COLORS.accentSoft, 10, 100);
            Sfx.playShardSound();
            break;
          case 'surge':
            Sfx.playSurgeSound();
            syncHud();
            break;
          case 'surgeEnd':
            Sfx.playSurgeEndSound();
            syncHud();
            break;
          case 'hit':
            phaseRef.current = 'DYING';
            phaseTimerRef.current = CONFIG.dyingSeconds;
            livesRef.current -= 1;
            spawnBurst(toPx(e.x), toPx(e.y), COLORS.danger, 16, 160);
            shakeRef.current = reducedRef.current ? 0 : 6;
            Sfx.playHitSound();
            syncHud();
            break;
          case 'clear': {
            const bonus = clearBonus(stageRef.current);
            addScore(bonus);
            stats.stagesCleared += 1;
            stats.lastClearBonus = bonus;
            statusRef.current = 'STAGE_CLEAR';
            clearTimerRef.current = 0;
            Sfx.playStageClearSound();
            syncHud();
            break;
          }
        }
      }
      w.events.length = 0;
    };

    const updatePlaying = (w: World, dt: number) => {
      if (phaseRef.current === 'COUNTDOWN') {
        phaseTimerRef.current -= dt;
        const step = Math.max(0, Math.ceil(phaseTimerRef.current / CONFIG.countdownStepSeconds));
        if (step !== countdownRef.current) {
          countdownRef.current = step;
          if (step > 0) Sfx.playCountdownSound(step === 1);
          if (step === 0) phaseRef.current = 'RUN';
          syncHud();
        }
        return;
      }
      if (phaseRef.current === 'DYING') {
        phaseTimerRef.current -= dt;
        if (phaseTimerRef.current <= 0) {
          if (livesRef.current <= 0) endGame();
          else {
            resetActors(w);
            beginCountdown();
            syncHud();
          }
        }
        return;
      }
      stepWorld(w, dt);
      handleEvents(w);
    };

    // Effects keep animating on overlays (except pause)
    const updateFx = (dt: number) => {
      for (const p of particlesRef.current) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 1 - 3 * dt;
        p.vy *= 1 - 3 * dt;
        p.life -= dt;
      }
      particlesRef.current = particlesRef.current.filter((p) => p.life > 0 && Number.isFinite(p.x));
      for (const t of textsRef.current) {
        t.y -= 22 * dt;
        t.life -= dt;
      }
      textsRef.current = textsRef.current.filter((t) => t.life > 0);
      shakeRef.current = Math.max(0, shakeRef.current - 30 * dt);
    };

    const ensureWorld = () => {
      if (worldRef.current) return;
      // IDLE backdrop: a real stage-1 maze for this visit
      runSeedRef.current = (Math.random() * 0xffffffff) >>> 0;
      buildStage(1);
    };

    const render = (w: World) => {
      if (!wallLayerRef.current) {
        wallLayerRef.current = buildWallLayer(w.maze, dprRef.current);
        litLayerRef.current = buildWallLayer(w.maze, dprRef.current, true);
      }
      const status = statusRef.current;
      const time = timeRef.current;
      const phase = phaseRef.current;
      const playing = status === 'PLAYING' || status === 'PAUSED';
      const dyingProgress = playing && phase === 'DYING' ? 1 - phaseTimerRef.current / CONFIG.dyingSeconds : -1;
      const clearT = clearTimerRef.current;
      renderFrame(ctx, {
        world: w,
        wallLayer: wallLayerRef.current,
        litLayer: litLayerRef.current,
        particles: particlesRef.current,
        texts: textsRef.current,
        time,
        munch: w.player.moving && status === 'PLAYING' ? (Math.sin(time * 20) + 1) / 2 : 0.35,
        dying: status === 'GAME_OVER' ? 1 : dyingProgress,
        hideSentinels: dyingProgress >= 0.2 || status === 'STAGE_CLEAR' || status === 'GAME_OVER',
        shake: reducedRef.current ? 0 : shakeRef.current,
        clearWave: status === 'STAGE_CLEAR' && clearT < CONFIG.clearWaveSeconds ? clearT / CONFIG.clearWaveSeconds : -1,
        reducedMotion: reducedRef.current,
      });
    };

    const frame = (ts: number) => {
      rafId = requestAnimationFrame(frame); // schedule first: an exception below cannot kill the loop
      try {
        if (!hydratedRef.current) {
          // First frame: pull client-only values (localStorage) without an SSR mismatch
          hydratedRef.current = true;
          highScoreRef.current = Math.max(highScoreRef.current, readLocalHighScore());
          syncHud();
        }
        ensureWorld();

        const dt = lastTsRef.current ? Math.min((ts - lastTsRef.current) / 1000, CONFIG.maxDt) : 0;
        lastTsRef.current = ts;
        const status = statusRef.current;
        if (status !== 'PAUSED') timeRef.current += dt;
        const w = worldRef.current;

        if (status === 'PLAYING' && w) {
          updatePlaying(w, dt);
          hudTimerRef.current += dt;
          if (hudTimerRef.current >= CONFIG.hudSyncInterval) {
            hudTimerRef.current = 0;
            syncHud();
          }
        } else if (status === 'STAGE_CLEAR') {
          clearTimerRef.current += dt;
          if (clearTimerRef.current >= CONFIG.stageClearAutoSeconds) nextStage();
        }
        if (statusRef.current !== 'PAUSED') updateFx(dt);
        const current = worldRef.current;
        if (current) render(current);
      } catch (err) {
        console.error('[mazemuncher] frame error:', err);
      }
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', setupCanvas);
    };
  }, [addScore, beginCountdown, buildStage, endGame, floatText, nextStage, spawnBurst, syncHud]);

  // ── Keyboard, focus loss & tab visibility ───────────────────────────────────
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!hotkeysRef.current || isTypingTarget(e.target)) return; // never hijack the LoginModal
      const isActivation = e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter';
      // A focused button handles its own Space / Enter (its click); never fire the hotkey as well
      if (isActivation && isControlTarget(e.target)) return;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault(); // stop page scroll
      }
      const dir = KEY_DIRS[e.code];
      if (dir !== undefined) {
        steer(dir); // repeats are harmless: they just re-queue the same turn
        return;
      }
      if (e.repeat) return; // held keys must not restart / toggle repeatedly
      if (isActivation) {
        e.preventDefault();
        primaryAction();
      } else if (e.code === 'KeyP' || e.code === 'Escape') togglePause();
      else if (e.code === 'KeyM') toggleMute();
      else if (e.code === 'KeyR' && statusRef.current !== 'IDLE') startGame();
    };
    const onBlur = () => {
      const w = worldRef.current;
      if (w) w.queued = null;
      if (statusRef.current === 'PLAYING') togglePause();
    };
    const onVisibility = () => {
      if (document.hidden && statusRef.current === 'PLAYING') togglePause();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [primaryAction, startGame, steer, toggleMute, togglePause]);

  return {
    canvasRef,
    hud,
    startGame,
    revive,
    nextStage,
    togglePause,
    toggleMute,
    primaryAction,
    steer,
  };
}
