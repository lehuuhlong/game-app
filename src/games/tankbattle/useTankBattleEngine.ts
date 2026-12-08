'use client';

/**
 * Game engine hook for Cyber Tank.
 *
 * Conventions (see .claude/skills/new-game/SKILL.md):
 * - Per-frame state lives in one mutable World held by a ref. React state is only the HUD
 *   snapshot, synced on discrete events + throttled every CONFIG.hudSyncInterval while playing.
 * - ONE requestAnimationFrame loop, scheduled first thing every frame and wrapped in
 *   try/catch, so a single exception can never freeze the game.
 * - Physics in px/second with a clamped delta time.
 * - Entities are flagged `dead` and compacted once per frame inside stepWorld().
 * - Game logic lives in sibling modules: levels.ts (sectors), physics.ts (collision / LOS / BFS),
 *   ai.ts (enemy archetypes), boss.ts (bosses), hazards.ts (gates / mines / detonations),
 *   combat.ts (damage / kills / blasts), simulation.ts (the step), render.ts (canvas drawing).
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { CONFIG, V_HEIGHT, V_WIDTH } from './config';
import { renderWorld } from './render';
import { revivePlayer, bossHud, createWorld, hostilesLeft, loadSector, stepWorld, updateFx } from './simulation';
import type { GameEvent, GameStatus, HudState, InputState, World } from './types';
import * as Sfx from './sounds';

export { V_HEIGHT, V_WIDTH } from './config';

const HIGH_SCORE_KEY = 'tankbattle-high-score';

type AimSource = 'none' | 'pointer' | 'keys' | 'stick';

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

/** Space / Enter on a focused button or link (or anything in a dialog) belongs to that element. */
function isActivationTarget(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest('button, a[href], [role="dialog"]') !== null;
}

function panFor(x: number): number {
  return Math.max(-1, Math.min(1, (x / V_WIDTH) * 2 - 1)) * 0.7;
}

/** Sound for each simulation event (called outside render, only while the step ran). */
function playEventSound(ev: GameEvent): void {
  switch (ev.type) {
    case 'fire':
      Sfx.playFireSound(panFor(ev.x));
      break;
    case 'enemyFire':
      Sfx.playEnemyFireSound(panFor(ev.x));
      break;
    case 'ricochet':
      Sfx.playRicochetSound(panFor(ev.x));
      break;
    case 'blockHit':
      Sfx.playBlockHitSound(panFor(ev.x));
      break;
    case 'blockBreak':
      Sfx.playBlockBreakSound(panFor(ev.x));
      break;
    case 'enemyHit':
      Sfx.playEnemyHitSound(panFor(ev.x));
      break;
    case 'deflect':
      Sfx.playDeflectSound(panFor(ev.x));
      break;
    case 'kill':
      Sfx.playExplodeSound(ev.combo, panFor(ev.x));
      break;
    case 'playerHit':
      Sfx.playPlayerHitSound();
      break;
    case 'lifeLost':
      Sfx.playLifeLostSound();
      break;
    case 'overheat':
      Sfx.playOverheatSound();
      break;
    case 'pickup':
      if (ev.kind === 'emp') Sfx.playEmpSound();
      else Sfx.playPickupSound();
      break;
    case 'shieldBlock':
      Sfx.playShieldBlockSound();
      break;
    case 'nodeCapture':
      Sfx.playNodeCaptureSound();
      break;
    case 'mortarLaunch':
      Sfx.playMortarLaunchSound(panFor(ev.x));
      break;
    case 'mortarImpact':
      Sfx.playMortarImpactSound(panFor(ev.x));
      break;
    case 'charge':
      Sfx.playChargeSound(panFor(ev.x));
      break;
    case 'warp':
      Sfx.playWarpSound(panFor(ev.x));
      break;
    case 'blast':
      Sfx.playBlastSound(ev.big, panFor(ev.x));
      break;
    case 'fuse':
      Sfx.playFuseSound(panFor(ev.x));
      break;
    case 'mineDrop':
      Sfx.playMineDropSound(panFor(ev.x));
      break;
    case 'mineTrigger':
      Sfx.playMineTriggerSound(panFor(ev.x));
      break;
    case 'ramLock':
      Sfx.playRamLockSound(panFor(ev.x));
      break;
    case 'ramCrash':
      Sfx.playRamCrashSound(panFor(ev.x));
      break;
    case 'blink':
      Sfx.playBlinkSound(panFor(ev.x));
      break;
    case 'split':
      Sfx.playSplitSound(panFor(ev.x));
      break;
    case 'wardBlock':
      Sfx.playWardBlockSound(panFor(ev.x));
      break;
    case 'gateShift':
      Sfx.playGateSound(ev.closing);
      break;
    case 'bossIntro':
      Sfx.playBossIntroSound();
      break;
    case 'bossTelegraph':
      Sfx.playBossTelegraphSound(ev.attack, panFor(ev.x));
      break;
    case 'bossBeam':
      Sfx.playBossBeamSound(panFor(ev.x));
      break;
    case 'bossHit':
      Sfx.playBossHitSound(panFor(ev.x));
      break;
    case 'bossPhase':
      Sfx.playBossPhaseSound();
      break;
    case 'bossDefeat':
      Sfx.playBossDefeatSound();
      break;
    case 'sectorClear':
      Sfx.playSectorClearSound();
      break;
    case 'gameOver':
      Sfx.playGameOverSound();
      break;
  }
}

function initialHud(highScore: number): HudState {
  return {
    runId: 0,
    status: 'IDLE',
    score: 0,
    highScore,
    level: 1,
    sectorName: '',
    isBossSector: false,
    lives: CONFIG.startLives,
    hull: CONFIG.maxHull,
    heat: 0,
    overheated: false,
    combo: 0,
    nodesCaptured: 0,
    nodesTotal: 0,
    hostilesLeft: 0,
    overclock: 0,
    ricochet: 0,
    barrier: 0,
    scatter: 0,
    boss: null,
    bossesDefeated: 0,
    kills: 0,
    maxCombo: 0,
    summary: null,
    isMuted: false, // real value is hydrated on the first animation frame (avoids SSR mismatch)
  };
}

export function useTankBattleEngine(
  externalHighScore = 0,
  hotkeysEnabled = true,
  translateText?: (text: string) => string,
) {
  // Canvas text is stored in English and drawn in the player's language.
  const translateTextRef = useRef(translateText);
  useEffect(() => {
    translateTextRef.current = translateText;
  }, [translateText]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hotkeysEnabledRef = useRef(hotkeysEnabled);
  useEffect(() => {
    hotkeysEnabledRef.current = hotkeysEnabled;
  }, [hotkeysEnabled]);

  // ── Hot-path refs ────────────────────────────────────────────────────────────
  const worldRef = useRef<World | null>(null);
  const statusRef = useRef<GameStatus>('IDLE');
  const runIdRef = useRef(0);
  const highScoreRef = useRef(externalHighScore);
  const gameOverAtRef = useRef(0);
  const hydratedRef = useRef(false);
  const lastTsRef = useRef(0);
  const hudTimerRef = useRef(0);

  // Input
  const keysRef = useRef<Set<string>>(new Set());
  const moveStickRef = useRef({ x: 0, y: 0 });
  const aimStickRef = useRef({ x: 0, y: 0 });
  const pointerRef = useRef<{ x: number; y: number } | null>(null);
  const pointerFiringRef = useRef(false);
  const aimSourceRef = useRef<AimSource>('none');
  const inputRef = useRef<InputState>({ moveX: 0, moveY: 0, aimAngle: null, firing: false });

  // ── React state: HUD snapshot only ──────────────────────────────────────────
  const [hud, setHud] = useState<HudState>(() => initialHud(externalHighScore));

  const getWorld = useCallback((): World => {
    if (!worldRef.current) worldRef.current = createWorld(prefersReducedMotion());
    return worldRef.current;
  }, []);

  const syncHud = useCallback(() => {
    const w = getWorld();
    setHud({
      runId: runIdRef.current,
      status: statusRef.current,
      score: w.score,
      highScore: highScoreRef.current,
      level: w.sector,
      sectorName: w.sectorName,
      isBossSector: w.isBossSector,
      lives: Math.max(0, w.lives),
      hull: w.player.alive ? w.player.hull : 0,
      heat: Math.round(w.player.heat),
      overheated: w.player.overheated,
      combo: w.combo,
      nodesCaptured: w.nodes.filter((n) => n.captured).length,
      nodesTotal: w.nodes.length,
      hostilesLeft: hostilesLeft(w),
      overclock: w.overclock,
      ricochet: w.ricochet,
      barrier: w.barrier,
      scatter: w.scatter,
      boss: bossHud(w),
      bossesDefeated: w.bossesDefeated,
      kills: w.kills,
      maxCombo: w.maxCombo,
      summary: w.summary,
      isMuted: Sfx.isMuted(),
    });
  }, [getWorld]);

  // The DB best (from the logged-in profile) can arrive after mount or after a guest logs in.
  useEffect(() => {
    if (externalHighScore > highScoreRef.current) {
      highScoreRef.current = externalHighScore;
      setHud((h) => ({ ...h, highScore: externalHighScore }));
    }
  }, [externalHighScore]);

  const clearInput = useCallback(() => {
    keysRef.current.clear();
    moveStickRef.current = { x: 0, y: 0 };
    aimStickRef.current = { x: 0, y: 0 };
    pointerFiringRef.current = false;
  }, []);

  const endGame = useCallback(() => {
    statusRef.current = 'GAME_OVER';
    gameOverAtRef.current = Date.now();
    saveLocalHighScore(highScoreRef.current);
    syncHud();
  }, [syncHud]);

  // ── Public actions ──────────────────────────────────────────────────────────
  const startGame = useCallback(() => {
    const status = statusRef.current;
    if (status === 'GAME_OVER' && Date.now() - gameOverAtRef.current < CONFIG.restartCooldownMs) {
      return;
    }
    // Restarting a scored run in progress forfeits it through GAME_OVER, so the final save and the
    // match record still happen (otherwise points since the last checkpoint and the match are lost).
    if ((status === 'PLAYING' || status === 'PAUSED' || status === 'SECTOR_CLEAR') && getWorld().score > 0) {
      clearInput();
      endGame();
      return;
    }
    Sfx.unlockAudio();
    runIdRef.current += 1;
    worldRef.current = createWorld(prefersReducedMotion());
    statusRef.current = 'PLAYING';
    lastTsRef.current = 0;
    clearInput();
    Sfx.playStartSound();
    syncHud();
  }, [clearInput, endGame, getWorld, syncHud]);

  /** Coin continue: one more tank on the same sector, score and stats kept. */
  const revive = useCallback(() => {
    if (statusRef.current !== 'GAME_OVER') return;
    revivePlayer(getWorld());
    statusRef.current = 'PLAYING';
    lastTsRef.current = 0;
    clearInput();
    Sfx.playStartSound();
    syncHud();
  }, [clearInput, getWorld, syncHud]);

  const nextSector = useCallback(() => {
    if (statusRef.current !== 'SECTOR_CLEAR') return;
    const w = getWorld();
    loadSector(w, w.sector + 1);
    statusRef.current = 'PLAYING';
    lastTsRef.current = 0;
    clearInput();
    Sfx.playStartSound();
    syncHud();
  }, [clearInput, getWorld, syncHud]);

  const togglePause = useCallback(() => {
    if (statusRef.current === 'PLAYING') {
      statusRef.current = 'PAUSED';
    } else if (statusRef.current === 'PAUSED') {
      statusRef.current = 'PLAYING';
      lastTsRef.current = 0; // no giant dt after resuming
    } else {
      return;
    }
    clearInput();
    syncHud();
  }, [clearInput, syncHud]);

  const toggleMute = useCallback(() => {
    Sfx.setMuted(!Sfx.isMuted());
    syncHud();
  }, [syncHud]);

  /** Primary action (Space / Enter / overlay buttons): start, restart or deploy to the next sector. */
  const primaryAction = useCallback(() => {
    const status = statusRef.current;
    if (status === 'IDLE' || status === 'GAME_OVER') startGame();
    else if (status === 'SECTOR_CLEAR') nextSector();
  }, [nextSector, startGame]);

  /** Lets on-screen buttons share the keyboard input path. */
  const pressKey = useCallback((code: string, down: boolean) => {
    if (down) keysRef.current.add(code);
    else keysRef.current.delete(code);
  }, []);

  /** Touch twin-sticks: normalized vectors (-1..1). The aim stick fires while deflected. */
  const setStick = useCallback((which: 'move' | 'aim', x: number, y: number) => {
    const v = { x: Number.isFinite(x) ? x : 0, y: Number.isFinite(y) ? y : 0 };
    if (which === 'move') moveStickRef.current = v;
    else {
      aimStickRef.current = v;
      if (Math.hypot(v.x, v.y) > 0.25) aimSourceRef.current = 'stick';
    }
  }, []);

  /** Mouse / touch aim point in logical canvas coordinates. */
  const setPointerAim = useCallback((x: number, y: number) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    pointerRef.current = { x, y };
    aimSourceRef.current = 'pointer';
  }, []);

  const setPointerFiring = useCallback((down: boolean) => {
    pointerFiringRef.current = down;
  }, []);

  // ── Main loop ───────────────────────────────────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    let rafId = 0;

    // Crisp on high-DPI screens: back the logical canvas with up to 2x device pixels.
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(V_WIDTH * dpr);
    canvas.height = Math.round(V_HEIGHT * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    /** Merge keyboard (WASD move, arrows aim+fire, Space fire), mouse and touch sticks. */
    const readInput = (world: World): InputState => {
      const keys = keysRef.current;
      const input = inputRef.current;
      const p = world.player;

      let mx = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0);
      let my = (keys.has('KeyS') ? 1 : 0) - (keys.has('KeyW') ? 1 : 0);
      const stick = moveStickRef.current;
      if (Math.hypot(stick.x, stick.y) > 0.15) {
        mx = stick.x;
        my = stick.y;
      }
      input.moveX = mx;
      input.moveY = my;

      const ax = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0);
      const ay = (keys.has('ArrowDown') ? 1 : 0) - (keys.has('ArrowUp') ? 1 : 0);
      const aim = aimStickRef.current;
      const aimMag = Math.hypot(aim.x, aim.y);
      let firing = keys.has('Space') || pointerFiringRef.current;

      if (ax !== 0 || ay !== 0) {
        aimSourceRef.current = 'keys';
        input.aimAngle = Math.atan2(ay, ax);
        firing = true;
      } else if (aimMag > 0.25) {
        input.aimAngle = Math.atan2(aim.y, aim.x);
        firing = true;
      } else if (aimSourceRef.current === 'pointer' && pointerRef.current) {
        input.aimAngle = Math.atan2(pointerRef.current.y - p.y, pointerRef.current.x - p.x);
      } else if (aimSourceRef.current === 'none' && (mx !== 0 || my !== 0)) {
        input.aimAngle = Math.atan2(my, mx); // keyboard-only players: turret follows the hull
      } else {
        input.aimAngle = null;
      }
      input.firing = firing;
      return input;
    };

    const drainEvents = (world: World) => {
      if (world.events.length === 0) return;
      let needsSync = false;
      for (const ev of world.events) {
        playEventSound(ev);
        if (ev.type === 'sectorClear') {
          statusRef.current = 'SECTOR_CLEAR';
          saveLocalHighScore(highScoreRef.current);
          needsSync = true;
        } else if (ev.type === 'gameOver') {
          endGame();
        } else if (
          ev.type === 'lifeLost' ||
          ev.type === 'playerHit' ||
          ev.type === 'nodeCapture' ||
          ev.type === 'pickup' ||
          ev.type === 'overheat' ||
          ev.type === 'bossPhase' ||
          ev.type === 'bossDefeat'
        ) {
          needsSync = true;
        }
      }
      world.events.length = 0;
      if (needsSync) syncHud();
    };

    const frame = (ts: number) => {
      rafId = requestAnimationFrame(frame); // schedule first: an exception below cannot kill the loop
      try {
        const world = getWorld();
        if (!hydratedRef.current) {
          // First frame: pull client-only values (localStorage) without an SSR mismatch
          hydratedRef.current = true;
          highScoreRef.current = Math.max(highScoreRef.current, readLocalHighScore());
          syncHud();
        }

        const raw = lastTsRef.current ? (ts - lastTsRef.current) / 1000 : 0;
        const dt = Number.isFinite(raw) ? Math.max(0, Math.min(raw, CONFIG.maxDt)) : 0;
        lastTsRef.current = ts;

        if (statusRef.current === 'PLAYING') {
          stepWorld(world, readInput(world), dt);
          if (world.score > highScoreRef.current) highScoreRef.current = world.score;
          drainEvents(world);
          hudTimerRef.current += dt;
          if (hudTimerRef.current >= CONFIG.hudSyncInterval && statusRef.current === 'PLAYING') {
            hudTimerRef.current = 0;
            syncHud();
          }
        }
        if (statusRef.current !== 'PAUSED') updateFx(world, dt);
        renderWorld(ctx, world, translateTextRef.current);
      } catch (err) {
        console.error('[tankbattle] frame error:', err);
      }
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [endGame, getWorld, syncHud]);

  // ── Keyboard, focus loss & tab visibility ───────────────────────────────────
  useEffect(() => {
    const GAME_KEYS = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
    const onKeyDown = (e: KeyboardEvent) => {
      if (!hotkeysEnabledRef.current) return; // e.g. the guest LoginModal is open
      if (isTypingTarget(e.target)) return; // never hijack the LoginModal username field
      if ((e.code === 'Space' || e.code === 'Enter') && isActivationTarget(e.target)) return; // let the button act
      if (GAME_KEYS.includes(e.code)) e.preventDefault(); // stop page scroll
      keysRef.current.add(e.code);
      if (e.repeat) return; // held keys must not restart / toggle repeatedly
      if (e.code === 'Space' || e.code === 'Enter') primaryAction();
      else if (e.code === 'KeyP' || e.code === 'Escape') togglePause();
      else if (e.code === 'KeyM') toggleMute();
      else if (e.code === 'KeyR' && statusRef.current !== 'IDLE') startGame();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };
    const onBlur = () => clearInput(); // no stuck keys after alt-tab
    const onVisibility = () => {
      if (document.hidden && statusRef.current === 'PLAYING') togglePause();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [clearInput, primaryAction, startGame, toggleMute, togglePause]);

  return {
    canvasRef,
    hud,
    startGame,
    revive,
    nextSector,
    togglePause,
    toggleMute,
    primaryAction,
    pressKey,
    setStick,
    setPointerAim,
    setPointerFiring,
  };
}
