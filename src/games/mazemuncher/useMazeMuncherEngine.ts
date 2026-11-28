'use client';

/**
 * Game engine hook for Neon Maze Muncher.
 *
 * Conventions (see .claude/skills/new-game/SKILL.md):
 * - Per-frame state lives in refs. React state is only the HUD snapshot, synced on
 *   discrete events + throttled every CONFIG.hudSyncInterval while playing.
 * - ONE requestAnimationFrame loop, scheduled first thing every frame and wrapped in
 *   try/catch, so a single exception can never freeze the game.
 * - dt in seconds, clamped; movement integrated in small sub-steps (tiles per second).
 * - Never return `someRef.current` from this hook or read refs during render (react-hooks/refs).
 *
 * Sibling modules: config.ts (balance), maze.ts (procedural maze + BFS), walker.ts (grid
 * movement), ai.ts (sentinel personalities), render.ts (canvas drawing), sounds.ts (Web Audio).
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { chooseDirection, FieldCache, SENTINEL_ORDER } from './ai';
import {
  bonusValue,
  clearBonus,
  CONFIG,
  extraLifeThreshold,
  flashSeconds,
  frightenedSeconds,
  modeSchedule,
  playerSpeed,
  releaseDelay,
  sentinelSpeed,
  TILE_SIZE,
  V_HEIGHT,
  V_WIDTH,
} from './config';
import { buildPellets, createRng, generateMaze, isTunnel, stageSeed, tileAt } from './maze';
import { buildWallLayer, COLORS, renderFrame, SENTINEL_COLORS } from './render';
import * as Sfx from './sounds';
import {
  DX,
  DY,
  opposite,
  TILE,
  type BonusItem,
  type Dir,
  type FloatingText,
  type GameStatus,
  type HudState,
  type Maze,
  type Particle,
  type PlayPhase,
  type Sentinel,
  type Walker,
} from './types';
import { advanceWalker, canMove, reverseWalker, walkerPos } from './walker';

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

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

const toPx = (t: number) => t * TILE_SIZE + TILE_SIZE / 2;

function freshPlayer(maze: Maze): Walker {
  return { tx: maze.playerSpawn.x, ty: maze.playerSpawn.y, dir: 1, progress: 0, moving: false };
}

function freshSentinels(maze: Maze, stage: number): Sentinel[] {
  const { penExit, penCenter } = maze;
  const starts = [
    { x: penExit.x, y: penExit.y, dir: 1 as Dir },
    { x: penCenter.x, y: penCenter.y, dir: 0 as Dir },
    { x: penCenter.x - 1, y: penCenter.y, dir: 2 as Dir },
    { x: penCenter.x + 1, y: penCenter.y, dir: 0 as Dir },
  ];
  return SENTINEL_ORDER.map((kind, i) => ({
    kind,
    tx: starts[i].x,
    ty: starts[i].y,
    dir: starts[i].dir,
    progress: 0,
    moving: i > 0, // pen sentinels bob; the hunter starts on the first decision
    state: i === 0 ? 'ACTIVE' : 'PEN',
    releaseIn: releaseDelay(i, stage),
    frightened: false,
    side: i % 2 === 0 ? 1 : -1,
  }));
}

export function useMazeMuncherEngine(externalHighScore = 0, hotkeysEnabled = true) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // ── Hot-path refs ────────────────────────────────────────────────────────────
  const statusRef = useRef<GameStatus>('IDLE');
  const phaseRef = useRef<PlayPhase>('READY');
  const phaseTimerRef = useRef(0);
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

  const mazeRef = useRef<Maze | null>(null);
  const pelletsRef = useRef<Uint8Array>(new Uint8Array(0));
  const pelletsLeftRef = useRef(0);
  const pelletsTotalRef = useRef(0);
  const stagePelletsRef = useRef(0);
  const playerRef = useRef<Walker>({ tx: 0, ty: 0, dir: 1, progress: 0, moving: false });
  const queuedDirRef = useRef<Dir | null>(null);
  const sentinelsRef = useRef<Sentinel[]>([]);
  const fieldsRef = useRef<FieldCache | null>(null);
  const aiRandomRef = useRef<() => number>(Math.random);

  const modeIndexRef = useRef(0);
  const modeTimerRef = useRef(0);
  const frightTimerRef = useRef(0);
  const chainRef = useRef(0);
  const freezeRef = useRef(0);
  const flankTimerRef = useRef(0);
  const bonusRef = useRef<BonusItem | null>(null);
  const bonusSpawnedRef = useRef(0);
  const clearTimerRef = useRef(0);

  const statsRef = useRef({ pellets: 0, sentinels: 0, cores: 0, bonuses: 0, stagesCleared: 0, lastClearBonus: 0 });

  const particlesRef = useRef<Particle[]>([]);
  const textsRef = useRef<FloatingText[]>([]);
  const shakeRef = useRef(0);
  const timeRef = useRef(0);
  const lastTsRef = useRef(0);
  const hudTimerRef = useRef(0);
  const dprRef = useRef(1);
  const wallLayerRef = useRef<HTMLCanvasElement | null>(null);
  const flashLayerRef = useRef<HTMLCanvasElement | null>(null);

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
    pelletsEaten: 0,
    sentinelsEaten: 0,
    coresEaten: 0,
    bonusesEaten: 0,
    stagesCleared: 0,
    lastClearBonus: 0,
  }));

  const syncHud = useCallback(() => {
    const st = statsRef.current;
    setHud({
      runId: runIdRef.current,
      status: statusRef.current,
      score: scoreRef.current,
      highScore: highScoreRef.current,
      runStartBest: runStartBestRef.current,
      level: stageRef.current,
      lives: livesRef.current,
      isMuted: Sfx.isMuted(),
      pelletsEaten: st.pellets,
      sentinelsEaten: st.sentinels,
      coresEaten: st.cores,
      bonusesEaten: st.bonuses,
      stagesCleared: st.stagesCleared,
      lastClearBonus: st.lastClearBonus,
    });
  }, []);

  useEffect(() => {
    hotkeysRef.current = hotkeysEnabled;
  }, [hotkeysEnabled]);

  // The DB best (from the logged-in profile) can arrive after mount or after a guest logs in.
  useEffect(() => {
    if (externalHighScore > highScoreRef.current) {
      highScoreRef.current = externalHighScore;
      setHud((h) => ({ ...h, highScore: externalHighScore }));
    }
  }, [externalHighScore]);

  // ── Helpers (stable: they only touch refs) ──────────────────────────────────
  const spawnBurst = useCallback((x: number, y: number, color: string, count = 10, speed = 140) => {
    const wanted = prefersReducedMotion() ? Math.ceil(count / 2) : count;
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

  const floatText = useCallback((text: string, x: number, y: number) => {
    textsRef.current.push({ text, x, y, life: 0.9, maxLife: 0.9 });
  }, []);

  const addScore = useCallback(
    (points: number) => {
      scoreRef.current += points;
      if (scoreRef.current > highScoreRef.current) highScoreRef.current = scoreRef.current;
      while (scoreRef.current >= extraLifeThreshold(extraLivesRef.current)) {
        extraLivesRef.current += 1;
        if (livesRef.current < CONFIG.maxLives) {
          livesRef.current += 1;
          const p = walkerPos(playerRef.current);
          floatText('Extra life', toPx(p.x), toPx(p.y) - 16);
          Sfx.playExtraLifeSound();
        }
      }
    },
    [floatText],
  );

  /** Puts the muncher and sentinels back on their spawns (new stage or after a lost life). */
  const resetActors = useCallback(() => {
    const maze = mazeRef.current;
    if (!maze) return;
    playerRef.current = freshPlayer(maze);
    queuedDirRef.current = null;
    sentinelsRef.current = freshSentinels(maze, stageRef.current);
    modeIndexRef.current = 0;
    modeTimerRef.current = modeSchedule(stageRef.current)[0];
    frightTimerRef.current = 0;
    chainRef.current = 0;
    freezeRef.current = 0;
    flankTimerRef.current = CONFIG.flankSwapSeconds;
    phaseRef.current = 'READY';
    phaseTimerRef.current = CONFIG.readySeconds;
  }, []);

  const buildStage = useCallback(
    (stage: number) => {
      const maze = generateMaze(stageSeed(runSeedRef.current, stage));
      mazeRef.current = maze;
      const { pellets, count } = buildPellets(maze);
      pelletsRef.current = pellets;
      pelletsLeftRef.current = count;
      pelletsTotalRef.current = count;
      stagePelletsRef.current = 0;
      bonusRef.current = null;
      bonusSpawnedRef.current = 0;
      clearTimerRef.current = 0;
      if (fieldsRef.current) fieldsRef.current.reset(maze);
      else fieldsRef.current = new FieldCache(maze);
      aiRandomRef.current = createRng(stageSeed(runSeedRef.current, stage) ^ 0x5bd1e995);
      wallLayerRef.current = null; // rebuilt lazily at the canvas DPR
      flashLayerRef.current = null;
      resetActors();
    },
    [resetActors],
  );

  // ── Public actions ──────────────────────────────────────────────────────────
  const startGame = useCallback(() => {
    if (
      statusRef.current === 'GAME_OVER' &&
      Date.now() - gameOverAtRef.current < CONFIG.restartCooldownMs
    ) {
      return;
    }
    Sfx.unlockAudio();
    runIdRef.current += 1;
    runSeedRef.current = (Math.random() * 0xffffffff) >>> 0;
    runStartBestRef.current = highScoreRef.current;
    stageRef.current = 1;
    scoreRef.current = 0;
    livesRef.current = CONFIG.startLives;
    extraLivesRef.current = 0;
    statsRef.current = { pellets: 0, sentinels: 0, cores: 0, bonuses: 0, stagesCleared: 0, lastClearBonus: 0 };
    particlesRef.current = [];
    textsRef.current = [];
    shakeRef.current = 0;
    lastTsRef.current = 0;
    buildStage(1);
    statusRef.current = 'PLAYING';
    Sfx.playStartSound();
    syncHud();
  }, [buildStage, syncHud]);

  const nextStage = useCallback(() => {
    if (statusRef.current !== 'STAGE_CLEAR') return;
    stageRef.current += 1;
    textsRef.current = [];
    buildStage(stageRef.current);
    statusRef.current = 'PLAYING';
    lastTsRef.current = 0;
    Sfx.playStartSound();
    syncHud();
  }, [buildStage, syncHud]);

  const endGame = useCallback(() => {
    statusRef.current = 'GAME_OVER';
    gameOverAtRef.current = Date.now();
    saveLocalHighScore(highScoreRef.current);
    Sfx.playGameOverSound();
    syncHud();
  }, [syncHud]);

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

  /** Tap / Space / Enter: start, restart, or continue to the next stage. */
  const primaryAction = useCallback(() => {
    const status = statusRef.current;
    if (status === 'IDLE' || status === 'GAME_OVER') startGame();
    else if (status === 'STAGE_CLEAR') nextStage();
  }, [nextStage, startGame]);

  /** Queue a turn (keyboard, swipe, D-pad). It is held until the corridor allows it. */
  const steer = useCallback((dir: Dir) => {
    if (statusRef.current !== 'PLAYING') return;
    queuedDirRef.current = dir;
  }, []);

  // ── Main loop ───────────────────────────────────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    let rafId = 0;

    // Crisp on high-DPI screens: back the logical canvas with up to 2x device pixels.
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    dprRef.current = dpr;
    canvas.width = Math.round(V_WIDTH * dpr);
    canvas.height = Math.round(V_HEIGHT * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    wallLayerRef.current = null;
    flashLayerRef.current = null;

    const eatAt = (maze: Maze, x: number, y: number) => {
      const i = y * maze.cols + x;
      const v = pelletsRef.current[i];
      if (v === 0) return;
      pelletsRef.current[i] = 0;
      pelletsLeftRef.current -= 1;
      stagePelletsRef.current += 1;
      const stats = statsRef.current;
      if (v === 1) {
        stats.pellets += 1;
        addScore(CONFIG.pelletPoints);
        Sfx.playPelletSound((x / maze.cols) * 2 - 1);
      } else {
        stats.cores += 1;
        addScore(CONFIG.corePoints);
        frightTimerRef.current = frightenedSeconds(stageRef.current);
        chainRef.current = 0;
        for (const s of sentinelsRef.current) {
          if (s.state === 'EATEN') continue;
          s.frightened = true;
          if (s.state === 'ACTIVE') reverseWalker(s, maze);
        }
        spawnBurst(toPx(x), toPx(y), COLORS.accent, 10, 110);
        Sfx.playPowerCoreSound();
      }
      const due = CONFIG.bonusPellets[bonusSpawnedRef.current];
      if (due !== undefined && stagePelletsRef.current >= due) {
        bonusSpawnedRef.current += 1;
        bonusRef.current = {
          x: maze.playerSpawn.x,
          y: maze.playerSpawn.y,
          value: bonusValue(stageRef.current),
          life: CONFIG.bonusLifetime,
        };
      }
      if (pelletsLeftRef.current <= 0) {
        const bonus = clearBonus(stageRef.current);
        addScore(bonus);
        stats.stagesCleared += 1;
        stats.lastClearBonus = bonus;
        statusRef.current = 'STAGE_CLEAR';
        clearTimerRef.current = 0;
        bonusRef.current = null;
        Sfx.playStageClearSound();
        syncHud();
      }
    };

    const movePlayer = (maze: Maze, h: number) => {
      const p = playerRef.current;
      const q = queuedDirRef.current;
      if (q !== null) {
        if (p.moving && p.progress > 0 && q === opposite(p.dir)) {
          reverseWalker(p, maze);
          queuedDirRef.current = null;
        } else if ((!p.moving || p.progress === 0) && canMove(maze, p.tx, p.ty, q, false)) {
          p.dir = q;
          p.moving = true;
          queuedDirRef.current = null;
        }
      }
      advanceWalker(p, playerSpeed(stageRef.current) * h, maze, () => false, (w) => {
        eatAt(maze, w.tx, w.ty);
        const turn = queuedDirRef.current;
        if (turn !== null && canMove(maze, w.tx, w.ty, turn, false)) {
          w.dir = turn;
          queuedDirRef.current = null;
        }
      });
    };

    const moveSentinels = (maze: Maze, h: number) => {
      const fields = fieldsRef.current;
      if (!fields) return;
      const scatter = frightTimerRef.current <= 0 && modeIndexRef.current % 2 === 0 && modeIndexRef.current < modeSchedule(stageRef.current).length;
      const aiCtx = { maze, fields, player: playerRef.current, scatter, random: aiRandomRef.current };
      const base = sentinelSpeed(stageRef.current);
      const overdrive = pelletsLeftRef.current < pelletsTotalRef.current * CONFIG.hunterOverdriveShare;

      for (const s of sentinelsRef.current) {
        let speed: number;
        if (s.state === 'EATEN') speed = CONFIG.eatenSpeed;
        else if (s.state === 'PEN') speed = CONFIG.penSpeed;
        else if (s.state === 'EXIT') speed = CONFIG.penSpeed * 1.25;
        else {
          speed = base;
          if (s.frightened) speed *= CONFIG.frightenedFactor;
          if (isTunnel(maze, s.tx, s.ty)) speed *= CONFIG.tunnelFactor;
          if (s.kind === 'hunter' && overdrive && !s.frightened) speed *= CONFIG.hunterOverdriveFactor;
        }

        if (s.state === 'PEN') {
          s.moving = true;
          advanceWalker(s, speed * h, maze, () => true, (w) => {
            if (tileAt(maze, w.tx + DX[w.dir], w.ty + DY[w.dir]) !== TILE.Pen) w.dir = opposite(w.dir);
          });
          continue;
        }

        if (!s.moving && s.progress === 0) {
          const d = chooseDirection(s, aiCtx);
          if (d === null) continue;
          s.dir = d;
          s.moving = true;
        }
        advanceWalker(s, speed * h, maze, () => s.state !== 'ACTIVE', () => {
          if (s.state === 'EXIT' && s.tx === maze.penExit.x && s.ty === maze.penExit.y) {
            s.state = 'ACTIVE';
          } else if (s.state === 'EATEN' && s.tx === maze.penCenter.x && s.ty === maze.penCenter.y) {
            s.state = 'EXIT';
            s.dir = opposite(s.dir); // turn around inside the pen to head for the gate
          }
          const d = chooseDirection(s, aiCtx);
          if (d === null) s.moving = false;
          else s.dir = d;
        });
      }
    };

    const loseLife = () => {
      phaseRef.current = 'DYING';
      phaseTimerRef.current = CONFIG.dyingSeconds;
      livesRef.current -= 1;
      bonusRef.current = null;
      const p = walkerPos(playerRef.current);
      spawnBurst(toPx(p.x), toPx(p.y), COLORS.accent, 16, 160);
      shakeRef.current = prefersReducedMotion() ? 0 : 6;
      Sfx.playDeathSound();
      syncHud();
    };

    const checkCollisions = (maze: Maze): boolean => {
      const pp = walkerPos(playerRef.current);
      for (const s of sentinelsRef.current) {
        if (s.state !== 'ACTIVE') continue;
        const sp = walkerPos(s);
        let dx = Math.abs(pp.x - sp.x);
        if (dx > maze.cols / 2) dx = maze.cols - dx;
        const dy = pp.y - sp.y;
        if (dx * dx + dy * dy > CONFIG.hitRadius * CONFIG.hitRadius) continue;
        if (s.frightened) {
          const chain = Math.min(chainRef.current, CONFIG.chainPoints.length - 1);
          const points = CONFIG.chainPoints[chain];
          chainRef.current += 1;
          statsRef.current.sentinels += 1;
          addScore(points);
          s.state = 'EATEN';
          s.frightened = false;
          freezeRef.current = 0.32;
          floatText(String(points), toPx(sp.x), toPx(sp.y) - 4);
          spawnBurst(toPx(sp.x), toPx(sp.y), SENTINEL_COLORS[s.kind], 12, 130);
          Sfx.playSentinelEatenSound(chain, (sp.x / maze.cols) * 2 - 1);
        } else {
          loseLife();
          return true;
        }
      }
      const b = bonusRef.current;
      if (b && Math.abs(pp.x - b.x) < 0.5 && Math.abs(pp.y - b.y) < 0.5) {
        statsRef.current.bonuses += 1;
        addScore(b.value);
        floatText(`+${b.value}`, toPx(b.x), toPx(b.y) - 4);
        spawnBurst(toPx(b.x), toPx(b.y), COLORS.bonus, 10, 100);
        Sfx.playBonusSound();
        bonusRef.current = null;
      }
      return false;
    };

    const updateTimers = (maze: Maze, dt: number) => {
      if (frightTimerRef.current > 0) {
        frightTimerRef.current -= dt;
        if (frightTimerRef.current <= 0) {
          frightTimerRef.current = 0;
          for (const s of sentinelsRef.current) s.frightened = false;
        }
      } else {
        const schedule = modeSchedule(stageRef.current);
        if (modeIndexRef.current < schedule.length) {
          modeTimerRef.current -= dt;
          if (modeTimerRef.current <= 0) {
            modeIndexRef.current += 1;
            modeTimerRef.current = schedule[modeIndexRef.current] ?? Infinity;
            for (const s of sentinelsRef.current) if (s.state === 'ACTIVE') reverseWalker(s, maze);
          }
        }
      }
      for (const s of sentinelsRef.current) {
        if (s.state !== 'PEN') continue;
        s.releaseIn -= dt;
        if (s.releaseIn <= 0) s.state = 'EXIT';
      }
      flankTimerRef.current -= dt;
      if (flankTimerRef.current <= 0) {
        flankTimerRef.current = CONFIG.flankSwapSeconds;
        for (const s of sentinelsRef.current) s.side = -s.side;
      }
      const b = bonusRef.current;
      if (b) {
        b.life -= dt;
        if (b.life <= 0) bonusRef.current = null;
      }
    };

    const updateWorld = (dt: number) => {
      const maze = mazeRef.current;
      if (!maze) return;

      if (phaseRef.current === 'READY') {
        phaseTimerRef.current -= dt;
        if (phaseTimerRef.current <= 0) phaseRef.current = 'RUN';
        return;
      }
      if (phaseRef.current === 'DYING') {
        phaseTimerRef.current -= dt;
        if (phaseTimerRef.current <= 0) {
          if (livesRef.current <= 0) endGame();
          else {
            resetActors();
            syncHud();
          }
        }
        return;
      }
      if (freezeRef.current > 0) {
        freezeRef.current -= dt;
        return;
      }

      updateTimers(maze, dt);
      const steps = Math.max(1, Math.ceil(dt / CONFIG.subStep));
      const h = dt / steps;
      for (let i = 0; i < steps; i++) {
        fieldsRef.current?.clear();
        movePlayer(maze, h);
        if (statusRef.current !== 'PLAYING') return; // stage cleared
        moveSentinels(maze, h);
        if (checkCollisions(maze) || freezeRef.current > 0) return;
      }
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
      if (mazeRef.current) return;
      // IDLE backdrop: a real stage-1 maze for this visit
      runSeedRef.current = (Math.random() * 0xffffffff) >>> 0;
      buildStage(1);
    };

    const render = (maze: Maze) => {
      if (!wallLayerRef.current) {
        wallLayerRef.current = buildWallLayer(maze, dprRef.current);
        flashLayerRef.current = buildWallLayer(maze, dprRef.current, true);
      }
      const status = statusRef.current;
      const reduced = prefersReducedMotion();
      const time = timeRef.current;
      const player = playerRef.current;
      const phase = phaseRef.current;
      const playing = status === 'PLAYING' || status === 'PAUSED';
      const dyingProgress = playing && phase === 'DYING' ? 1 - phaseTimerRef.current / CONFIG.dyingSeconds : -1;
      const fright = frightTimerRef.current;
      const clearT = clearTimerRef.current;
      renderFrame(ctx, {
        maze,
        wallLayer: wallLayerRef.current,
        flashLayer: flashLayerRef.current,
        pellets: pelletsRef.current,
        player,
        sentinels: sentinelsRef.current,
        bonus: bonusRef.current,
        particles: particlesRef.current,
        texts: textsRef.current,
        time,
        munch: player.moving && status === 'PLAYING' ? (Math.sin(time * 20) + 1) / 2 : 0.35,
        dying: status === 'GAME_OVER' ? 1 : dyingProgress,
        hideSentinels: (dyingProgress >= 0.2) || status === 'STAGE_CLEAR' || status === 'GAME_OVER',
        frightFlash: fright > 0 && fright < flashSeconds(stageRef.current) && Math.floor(time * 8) % 2 === 0,
        wallFlash:
          !reduced && status === 'STAGE_CLEAR' && clearT < CONFIG.stageClearFlashSeconds && Math.floor(clearT * 6) % 2 === 1,
        shake: reduced ? 0 : shakeRef.current,
        ready: status === 'PLAYING' && phase === 'READY' ? { stage: stageRef.current } : null,
        reducedMotion: reduced,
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

        if (status === 'PLAYING') {
          updateWorld(dt);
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
        const maze = mazeRef.current;
        if (maze) render(maze);
      } catch (err) {
        console.error('[mazemuncher] frame error:', err);
      }
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [addScore, buildStage, endGame, floatText, nextStage, resetActors, spawnBurst, syncHud]);

  // ── Keyboard, focus loss & tab visibility ───────────────────────────────────
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!hotkeysRef.current || isTypingTarget(e.target)) return; // never hijack the LoginModal
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault(); // stop page scroll
      }
      const dir = KEY_DIRS[e.code];
      if (dir !== undefined) {
        steer(dir); // repeats are harmless: they just re-queue the same turn
        return;
      }
      if (e.repeat) return; // held keys must not restart / toggle repeatedly
      if (e.code === 'Space' || e.code === 'Enter') primaryAction();
      else if (e.code === 'KeyP' || e.code === 'Escape') togglePause();
      else if (e.code === 'KeyM') toggleMute();
      else if (e.code === 'KeyR' && statusRef.current !== 'IDLE') startGame();
    };
    const onBlur = () => {
      queuedDirRef.current = null;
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
    nextStage,
    togglePause,
    toggleMute,
    primaryAction,
    steer,
  };
}
