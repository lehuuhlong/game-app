'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import {
  SpaceInvadersState,
  PlayerShip,
  Enemy,
  Projectile,
  PowerUp,
  Particle,
  FloatingText,
  Star,
  BossData,
  BezierCurve,
  ActionLogItem,
  PowerUpType,
} from './types';
import * as Sounds from './sounds';

export const CANVAS_WIDTH = 600;
export const CANVAS_HEIGHT = 750;

function sampleBezier(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const oneMinusT = 1 - t;
  return (
    oneMinusT * oneMinusT * oneMinusT * p0 +
    3 * oneMinusT * oneMinusT * t * p1 +
    3 * oneMinusT * t * t * p2 +
    t * t * t * p3
  );
}

function getInitialEcoMode(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const stored = localStorage.getItem('spaceinvaders-eco');
    if (stored !== null) return stored === 'true';
    if (typeof navigator !== 'undefined' && navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) {
      return true;
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return true;
    }
  } catch {}
  return false;
}

export function useSpaceInvadersEngine(initialHighScore = 0) {
  const initialEco = getInitialEcoMode();
  const [hudState, setHudState] = useState<SpaceInvadersState>(() => ({
    status: 'IDLE',
    score: 0,
    highScore: initialHighScore,
    wave: 1,
    combo: 0,
    comboMultiplier: 1,
    comboProgress: 0,
    kills: 0,
    isMuted: false,
    isEcoMode: initialEco,
    fps: 60,
    screenShake: 0,
    empAvailable: 1,
    empFlash: 0,
    lives: 3,
    shield: 100,
    activePowerups: {
      rapidFire: false,
      rapidFireTimer: 0,
      tripleShot: false,
      tripleShotTimer: 0,
    },
  }));

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const actionLogRef = useRef<ActionLogItem[]>([]);
  const gameStartTimeRef = useRef<number>(0);
  const isWaveTransitioningRef = useRef<boolean>(false);
  const waveTransitionTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Performance & Eco Mode settings
  const isEcoModeRef = useRef<boolean>(initialEco);
  const lowFpsCountRef = useRef<number>(0);
  const hudUpdateTimerRef = useRef<number>(0);
  const hudStateDirtyRef = useRef<boolean>(true);
  const currentFpsRef = useRef<number>(60);

  // Sync ref if needed
  useEffect(() => {
    isEcoModeRef.current = getInitialEcoMode();
  }, []);

  // Hot-path mutable state
  const isPlayingRef = useRef<boolean>(false);
  const isPausedRef = useRef<boolean>(false);
  const isMutedRef = useRef<boolean>(false);
  const scoreRef = useRef<number>(0);
  const waveRef = useRef<number>(1);
  const comboRef = useRef<number>(0);
  const comboTimerRef = useRef<number>(0);
  const killsRef = useRef<number>(0);
  const screenShakeRef = useRef<number>(0);
  const empFlashRef = useRef<number>(0);

  // Entities
  const playerRef = useRef<PlayerShip>({
    x: CANVAS_WIDTH / 2,
    y: CANVAS_HEIGHT - 65,
    width: 48,
    height: 42,
    speed: 400,
    lives: 3,
    maxLives: 5,
    shield: 100,
    maxShield: 100,
    invulnerableTimer: 0,
    rapidFireTimer: 0,
    tripleShotTimer: 0,
    empCharges: 1,
    tilt: 0,
    muzzleFlashTimer: 0,
  });

  const enemiesRef = useRef<Enemy[]>([]);
  const projectilesRef = useRef<Projectile[]>([]);
  const powerUpsRef = useRef<PowerUp[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const floatingTextsRef = useRef<FloatingText[]>([]);
  const starsRef = useRef<Star[]>([]);
  const bossRef = useRef<BossData>({
    active: false,
    name: 'CYBER DREADNOUGHT OMEGA',
    x: CANVAS_WIDTH / 2,
    y: 125,
    vx: 130,
    width: 160,
    height: 80,
    hp: 750,
    maxHp: 750,
    attackTimer: 0,
    pattern: 0,
    aimWarningTimer: 0,
  });

  // Fleet oscillation
  const fleetDirectionRef = useRef<number>(1); // 1 = right, -1 = left
  const fleetOffsetXRef = useRef<number>(0);
  const fleetOffsetYRef = useRef<number>(0);
  const fleetStepDownTimerRef = useRef<number>(0);
  const swoopTimerRef = useRef<number>(0);
  const ufoTimerRef = useRef<number>(16);
  const shootCooldownRef = useRef<number>(0);
  const thrusterParticleTimerRef = useRef<number>(0);

  // Controls input state
  const keysRef = useRef<{ left: boolean; right: boolean; fire: boolean }>({
    left: false,
    right: false,
    fire: false,
  });
  const touchTargetXRef = useRef<number | null>(null);

  // Initialize starfield with multi-layer depth (budgeted for device performance)
  const initStars = useCallback(() => {
    const stars: Star[] = [];
    const colors = ['#ffffff', '#38bdf8', '#818cf8', '#c084fc', '#fbcfe8'];
    const starCount = isEcoModeRef.current ? 40 : 75;
    for (let i = 0; i < starCount; i++) {
      const layer = Math.random() > 0.85 ? 2 : Math.random() > 0.5 ? 1 : 0;
      stars.push({
        x: Math.random() * CANVAS_WIDTH,
        y: Math.random() * CANVAS_HEIGHT,
        speed: layer === 2 ? 110 + Math.random() * 60 : layer === 1 ? 55 + Math.random() * 35 : 20 + Math.random() * 20,
        size: layer === 2 ? 2.0 : layer === 1 ? 1.4 : 1.0,
        brightness: 0.3 + Math.random() * 0.7,
        layer,
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    }
    starsRef.current = stars;
  }, []);

  // Spawn Fleet for Wave
  const spawnWave = useCallback((waveNum: number) => {
    if (waveTransitionTimeoutRef.current) {
      clearTimeout(waveTransitionTimeoutRef.current);
      waveTransitionTimeoutRef.current = null;
    }
    isWaveTransitioningRef.current = false;

    waveRef.current = waveNum;
    fleetOffsetXRef.current = 0;
    fleetOffsetYRef.current = 0;
    fleetDirectionRef.current = 1;
    projectilesRef.current = [];
    powerUpsRef.current = [];

    // Wave 5, 10, 15... is BOSS wave
    if (waveNum % 5 === 0) {
      const bossHp = 750 + waveNum * 250;
      bossRef.current = {
        active: true,
        name: `CYBER DREADNOUGHT MK-${Math.floor(waveNum / 5)}`,
        x: CANVAS_WIDTH / 2,
        y: 130,
        vx: 130 + waveNum * 8,
        width: 170,
        height: 85,
        hp: bossHp,
        maxHp: bossHp,
        attackTimer: 0,
        pattern: 0,
        aimWarningTimer: 0,
      };
      enemiesRef.current = [];
      Sounds.playWaveClear(isMutedRef.current);
      return;
    }

    bossRef.current.active = false;
    const newEnemies: Enemy[] = [];
    const rows = 5;
    const cols = 8;
    const cellWidth = 54;
    const cellHeight = 44;
    const startX = (CANVAS_WIDTH - cols * cellWidth) / 2 + cellWidth / 2;
    const startY = 88;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        let type: Enemy['type'] = 'scout';
        let hp = 1;
        let points = 100;
        let color = '#38bdf8'; // Sky cyan

        if (r === 0) {
          type = 'scout';
          hp = 1;
          points = 150;
          color = '#22d3ee'; // Cyan
        } else if (r === 1 || r === 2) {
          type = 'cruiser';
          hp = 1;
          points = 100;
          color = '#fbbf24'; // Amber
        } else {
          type = 'dreadnought';
          hp = waveNum >= 3 ? 2 : 1;
          points = 200;
          color = '#ec4899'; // Pink / Fuchsia
        }

        const id = `invader_${r}_${c}_${Date.now()}`;
        const x = startX + c * cellWidth;
        const y = startY + r * cellHeight;

        newEnemies.push({
          id,
          type,
          x,
          y,
          width: 36,
          height: 30,
          hp,
          maxHp: hp,
          points,
          color,
          gridRow: r,
          gridCol: c,
          formationOffsetX: x - CANVAS_WIDTH / 2,
          formationOffsetY: y,
          state: 'in_formation',
          swoopProgress: 0,
          swoopDuration: 2.2,
          shootTimer: Math.random() * 3,
          shootInterval: Math.max(1.8, 5 - waveNum * 0.3 + Math.random() * 2),
          angle: 0,
        });
      }
    }

    enemiesRef.current = newEnemies;
  }, []);

  // Spawn visual particle burst (capped for silky 60 FPS)
  const spawnExplosion = useCallback((x: number, y: number, color: string, count = 16) => {
    const isEco = isEcoModeRef.current;
    const actualCount = isEco ? Math.min(6, Math.floor(count * 0.45)) : Math.min(14, count);
    const newParticles: Particle[] = [];
    for (let i = 0; i < actualCount; i++) {
      const angle = (Math.PI * 2 * i) / actualCount + (Math.random() - 0.5) * 0.4;
      const speed = 70 + Math.random() * 180;
      newParticles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 2.0 + Math.random() * 2.5,
        color,
        alpha: 1,
        life: 0,
        maxLife: 0.28 + Math.random() * 0.25,
        type: Math.random() > 0.6 ? 'spark' : 'thrust',
      });
    }
    // Only spawn expanding ring on larger impacts or standard graphics
    if (!isEco || count >= 15) {
      newParticles.push({
        x,
        y,
        vx: 0,
        vy: 0,
        size: 4,
        color,
        alpha: 0.85,
        life: 0,
        maxLife: 0.28,
        type: 'ring',
      });
    }

    particlesRef.current.push(...newParticles);
    const particleCap = isEco ? 25 : 60;
    if (particlesRef.current.length > particleCap) {
      particlesRef.current.splice(0, particlesRef.current.length - particleCap);
    }
  }, []);

  // Add floating combo or points text
  const addFloatingText = useCallback((text: string, x: number, y: number, color = '#38bdf8', scale = 1.0) => {
    floatingTextsRef.current.push({
      id: `${Date.now()}_${Math.random()}`,
      text,
      x: x + (Math.random() - 0.5) * 16,
      y,
      vy: -65,
      color,
      alpha: 1,
      life: 0,
      maxLife: 0.85,
      scale,
    });
    if (floatingTextsRef.current.length > 15) {
      floatingTextsRef.current.shift();
    }
  }, []);

  // Toggle Eco Mode for ultra-low latency & 60 FPS on potato devices
  const toggleEcoMode = useCallback(() => {
    const next = !isEcoModeRef.current;
    isEcoModeRef.current = next;
    hudStateDirtyRef.current = true;
    try {
      localStorage.setItem('spaceinvaders-eco', String(next));
    } catch {}
    setHudState((prev) => ({ ...prev, isEcoMode: next }));
    addFloatingText(next ? '⚡ ECO MODE (60 FPS)' : '🚀 HQ GRAPHICS', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, next ? '#22c55e' : '#38bdf8', 1.2);
  }, [addFloatingText]);

  // Trigger EMP bomb shockwave
  const triggerEmp = useCallback(() => {
    if (playerRef.current.empCharges <= 0 || !isPlayingRef.current || isPausedRef.current) return;

    playerRef.current.empCharges -= 1;
    empFlashRef.current = 1.0;
    screenShakeRef.current = 16;
    Sounds.playEmpBomb(isMutedRef.current);

    actionLogRef.current.push({
      t: Date.now(),
      type: 'emp',
      score: scoreRef.current,
      wave: waveRef.current,
    });

    // Clear all enemy projectiles
    projectilesRef.current = projectilesRef.current.filter((p) => p.isPlayer);

    // Damage all enemies and remove those neutralized by EMP
    for (let i = enemiesRef.current.length - 1; i >= 0; i--) {
      const enemy = enemiesRef.current[i];
      enemy.hp -= 2;
      spawnExplosion(enemy.x, enemy.y, '#38bdf8', 8);
      if (enemy.hp <= 0) {
        enemiesRef.current.splice(i, 1);
        killsRef.current += 1;
        scoreRef.current += enemy.points;
        spawnExplosion(enemy.x, enemy.y, enemy.color, 20);
      }
    }

    if (bossRef.current.active) {
      bossRef.current.hp -= 180;
      spawnExplosion(bossRef.current.x, bossRef.current.y, '#38bdf8', 30);
    }

    addFloatingText('EMP DETONATED!', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, '#38bdf8', 1.4);
  }, [addFloatingText, spawnExplosion]);

  // Launch Galaga-style swoop attack
  const launchSwoop = useCallback(() => {
    const available = enemiesRef.current.filter((e) => e.state === 'in_formation');
    if (available.length === 0) return;

    const count = Math.min(available.length, Math.random() > 0.5 ? 2 : 1);
    for (let i = 0; i < count; i++) {
      const idx = Math.floor(Math.random() * available.length);
      const enemy = available[idx];
      if (!enemy) continue;

      enemy.state = 'swooping';
      enemy.swoopProgress = 0;
      enemy.swoopDuration = 2.4 - Math.min(waveRef.current * 0.1, 0.8);

      const playerX = playerRef.current.x;
      const sweepDir = enemy.x > CANVAS_WIDTH / 2 ? -1 : 1;
      const curve: BezierCurve = {
        p0: { x: enemy.x, y: enemy.y },
        p1: { x: enemy.x + sweepDir * 180, y: enemy.y + 130 },
        p2: { x: playerX + (Math.random() - 0.5) * 120, y: CANVAS_HEIGHT - 130 },
        p3: { x: enemy.x + sweepDir * 240, y: CANVAS_HEIGHT + 70 },
      };
      enemy.swoopCurve = curve;
    }
  }, []);

  // Primary firing action
  const firePlayerLaser = useCallback(() => {
    if (!isPlayingRef.current || isPausedRef.current) return;
    if (shootCooldownRef.current > 0) return;

    const p = playerRef.current;
    const isRapid = p.rapidFireTimer > 0;
    const isTriple = p.tripleShotTimer > 0;

    shootCooldownRef.current = isRapid ? 0.13 : 0.26;
    p.muzzleFlashTimer = 0.08;

    if (isTriple) {
      Sounds.playTripleShoot(isMutedRef.current);
      // Center
      projectilesRef.current.push({
        id: `p_${Date.now()}_0`,
        x: p.x,
        y: p.y - 20,
        vx: 0,
        vy: -720,
        radius: 3.5,
        color: '#38bdf8',
        isPlayer: true,
        damage: 1,
        angle: 0,
      });
      // Left spread
      projectilesRef.current.push({
        id: `p_${Date.now()}_1`,
        x: p.x - 14,
        y: p.y - 14,
        vx: -140,
        vy: -680,
        radius: 3.5,
        color: '#38bdf8',
        isPlayer: true,
        damage: 1,
        angle: -0.2,
      });
      // Right spread
      projectilesRef.current.push({
        id: `p_${Date.now()}_2`,
        x: p.x + 14,
        y: p.y - 14,
        vx: 140,
        vy: -680,
        radius: 3.5,
        color: '#38bdf8',
        isPlayer: true,
        damage: 1,
        angle: 0.2,
      });
    } else {
      Sounds.playShoot(isMutedRef.current);
      // Twin wingtip lasers
      projectilesRef.current.push(
        {
          id: `p_${Date.now()}_l`,
          x: p.x - 12,
          y: p.y - 16,
          vx: 0,
          vy: -720,
          radius: 3.2,
          color: isRapid ? '#fbbf24' : '#38bdf8',
          isPlayer: true,
          damage: 1,
          angle: 0,
        },
        {
          id: `p_${Date.now()}_r`,
          x: p.x + 12,
          y: p.y - 16,
          vx: 0,
          vy: -720,
          radius: 3.2,
          color: isRapid ? '#fbbf24' : '#38bdf8',
          isPlayer: true,
          damage: 1,
          angle: 0,
        }
      );
    }

    if (actionLogRef.current.length < 150) {
      actionLogRef.current.push({
        t: Date.now(),
        type: 'shoot',
      });
    }
  }, []);

  // Collect power-up
  const collectPowerUp = useCallback((power: PowerUp) => {
    Sounds.playPowerup(isMutedRef.current);
    const p = playerRef.current;

    switch (power.type) {
      case 'triple':
        p.tripleShotTimer = 14;
        addFloatingText('TRIPLE LASER (14s)', p.x, p.y - 20, '#38bdf8', 1.2);
        break;
      case 'rapid':
        p.rapidFireTimer = 12;
        addFloatingText('RAPID OVERDRIVE (12s)', p.x, p.y - 20, '#fbbf24', 1.2);
        break;
      case 'shield':
        p.shield = Math.min(p.maxShield, p.shield + 50);
        addFloatingText('+50 SHIELD', p.x, p.y - 20, '#22c55e', 1.1);
        break;
      case 'emp':
        p.empCharges = Math.min(3, p.empCharges + 1);
        addFloatingText('+1 EMP CHARGE', p.x, p.y - 20, '#a855f7', 1.2);
        break;
      case 'life':
        p.lives = Math.min(p.maxLives, p.lives + 1);
        addFloatingText('+1 EXTRA SHIP', p.x, p.y - 20, '#f43f5e', 1.3);
        break;
    }

    hudStateDirtyRef.current = true;

    actionLogRef.current.push({
      t: Date.now(),
      type: 'powerup',
      score: scoreRef.current,
    });
  }, [addFloatingText]);

  // Main game tick & render loop
  useEffect(() => {
    initStars();

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const gameLoop = (timestamp: number) => {
      if (!lastTimeRef.current) lastTimeRef.current = timestamp;
      const rawDt = (timestamp - lastTimeRef.current) / 1000;
      const dt = Math.min(rawDt, 0.08);
      lastTimeRef.current = timestamp;

      // Track FPS & dynamically protect against lag on low-power devices
      if (rawDt > 0) {
        const instFps = Math.min(120, Math.round(1 / rawDt));
        currentFpsRef.current = Math.round(currentFpsRef.current * 0.85 + instFps * 0.15);
      }

      // Auto-switch to Eco mode if FPS consistently drops below 42
      if (!isEcoModeRef.current && isPlayingRef.current) {
        if (currentFpsRef.current < 42) {
          lowFpsCountRef.current += 1;
          if (lowFpsCountRef.current > 50) {
            isEcoModeRef.current = true;
            hudStateDirtyRef.current = true;
            addFloatingText('⚡ ECO MODE (60 FPS)', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, '#22c55e', 1.3);
          }
        } else {
          lowFpsCountRef.current = Math.max(0, lowFpsCountRef.current - 1);
        }
      }

      // Ensure HiDPI resolution matches display pixel ratio
      const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
      const targetCanvasW = Math.round(CANVAS_WIDTH * dpr);
      const targetCanvasH = Math.round(CANVAS_HEIGHT * dpr);

      if (canvas.width !== targetCanvasW || canvas.height !== targetCanvasH) {
        canvas.width = targetCanvasW;
        canvas.height = targetCanvasH;
      }

      // 1. UPDATE PHASE
      if (isPlayingRef.current && !isPausedRef.current) {
        const player = playerRef.current;

        // Player input movement
        let moveDir = 0;
        if (keysRef.current.left) moveDir -= 1;
        if (keysRef.current.right) moveDir += 1;

        if (touchTargetXRef.current !== null) {
          const diff = touchTargetXRef.current - player.x;
          if (Math.abs(diff) > 2) {
            // Direct responsive interpolation for mobile touch
            player.x += diff * Math.min(1, 18 * dt);
            moveDir = Math.sign(diff);
          }
        } else {
          player.x += moveDir * player.speed * dt;
        }

        player.x = Math.max(player.width / 2 + 10, Math.min(CANVAS_WIDTH - player.width / 2 - 10, player.x));

        // Smooth flight roll banking angle
        const targetTilt = moveDir * 0.28;
        player.tilt += (targetTilt - player.tilt) * Math.min(1, 14 * dt);

        // Auto fire on key hold
        if (keysRef.current.fire) {
          firePlayerLaser();
        }

        // Fire cooldown & powerup timers
        if (shootCooldownRef.current > 0) shootCooldownRef.current -= dt;
        if (player.muzzleFlashTimer > 0) player.muzzleFlashTimer -= dt;
        if (player.invulnerableTimer > 0) player.invulnerableTimer -= dt;
        if (player.rapidFireTimer > 0) player.rapidFireTimer -= dt;
        if (player.tripleShotTimer > 0) player.tripleShotTimer -= dt;
        if (screenShakeRef.current > 0) screenShakeRef.current -= dt * 32;
        if (empFlashRef.current > 0) empFlashRef.current -= dt * 2.5;

        // Thruster exhaust particle emission (budgeted for frame stability)
        thrusterParticleTimerRef.current += dt;
        const thrusterInterval = isEcoModeRef.current ? 0.08 : 0.04;
        if (thrusterParticleTimerRef.current > thrusterInterval) {
          thrusterParticleTimerRef.current = 0;
          const plumeColor = player.rapidFireTimer > 0 ? '#fbbf24' : '#38bdf8';
          particlesRef.current.push(
            {
              x: player.x - 9 + (Math.random() - 0.5) * 4,
              y: player.y + player.height / 2 + 2,
              vx: (Math.random() - 0.5) * 15,
              vy: 70 + Math.random() * 80,
              size: 2.2 + Math.random() * 2,
              color: plumeColor,
              alpha: 0.8,
              life: 0,
              maxLife: 0.25,
              type: 'thrust',
            },
            {
              x: player.x + 9 + (Math.random() - 0.5) * 4,
              y: player.y + player.height / 2 + 2,
              vx: (Math.random() - 0.5) * 15,
              vy: 70 + Math.random() * 80,
              size: 2.2 + Math.random() * 2,
              color: plumeColor,
              alpha: 0.8,
              life: 0,
              maxLife: 0.25,
              type: 'thrust',
            }
          );
        }

        // Combo decay
        if (comboRef.current > 0) {
          comboTimerRef.current -= dt;
          if (comboTimerRef.current <= 0) {
            comboRef.current = 0;
          }
        }

        // Fleet horizontal oscillation & step down
        fleetStepDownTimerRef.current += dt;
        const fleetSpeed = (52 + waveRef.current * 14) * fleetDirectionRef.current;
        fleetOffsetXRef.current += fleetSpeed * dt;

        // Check boundaries with direction gating and coordinate clamping
        if (fleetDirectionRef.current > 0 && fleetOffsetXRef.current >= 95) {
          fleetDirectionRef.current = -1;
          fleetOffsetXRef.current = 95;
          fleetOffsetYRef.current = Math.min(CANVAS_HEIGHT - 240, fleetOffsetYRef.current + 14);
        } else if (fleetDirectionRef.current < 0 && fleetOffsetXRef.current <= -95) {
          fleetDirectionRef.current = 1;
          fleetOffsetXRef.current = -95;
          fleetOffsetYRef.current = Math.min(CANVAS_HEIGHT - 240, fleetOffsetYRef.current + 14);
        }

        // Swoop attack timer
        swoopTimerRef.current += dt;
        if (swoopTimerRef.current > Math.max(1.8, 4.8 - waveRef.current * 0.4)) {
          swoopTimerRef.current = 0;
          launchSwoop();
        }

        // UFO Mystery Ship spawn
        ufoTimerRef.current -= dt;
        if (ufoTimerRef.current <= 0 && !bossRef.current.active) {
          ufoTimerRef.current = 18 + Math.random() * 14;
          const ufoDir = Math.random() > 0.5 ? 1 : -1;
          enemiesRef.current.push({
            id: `ufo_${Date.now()}`,
            type: 'mothership',
            x: ufoDir === 1 ? -45 : CANVAS_WIDTH + 45,
            y: 45,
            vx: ufoDir * 160,
            width: 52,
            height: 26,
            hp: 2,
            maxHp: 2,
            points: 800,
            color: '#a855f7',
            gridRow: -1,
            gridCol: -1,
            formationOffsetX: 0,
            formationOffsetY: 0,
            state: 'in_formation',
            swoopProgress: 0,
            swoopDuration: 0,
            shootTimer: 0,
            shootInterval: 999,
            angle: 0,
          });
        }

        // Update Boss
        const boss = bossRef.current;
        if (boss.active) {
          boss.x += boss.vx * dt;
          if (boss.x - boss.width / 2 < 20) {
            boss.x = 20 + boss.width / 2;
            boss.vx = Math.abs(boss.vx);
          } else if (boss.x + boss.width / 2 > CANVAS_WIDTH - 20) {
            boss.x = CANVAS_WIDTH - 20 - boss.width / 2;
            boss.vx = -Math.abs(boss.vx);
          }

          boss.attackTimer += dt;
          boss.aimWarningTimer = Math.max(0, 0.8 - boss.attackTimer);

          if (boss.attackTimer > 0.8) {
            boss.attackTimer = 0;
            boss.pattern = (boss.pattern + 1) % 3;

            if (boss.pattern === 0) {
              // Direct aimed twin heavy lasers
              projectilesRef.current.push(
                { id: `b_${Date.now()}_1`, x: boss.x - 34, y: boss.y + 38, vx: 0, vy: 300, radius: 4.5, color: '#ef4444', isPlayer: false, damage: 25, angle: 0 },
                { id: `b_${Date.now()}_2`, x: boss.x + 34, y: boss.y + 38, vx: 0, vy: 300, radius: 4.5, color: '#ef4444', isPlayer: false, damage: 25, angle: 0 }
              );
            } else if (boss.pattern === 1) {
              // 3-way fan bullet burst
              [-130, 0, 130].forEach((vx, idx) => {
                projectilesRef.current.push({
                  id: `b_${Date.now()}_f_${idx}`,
                  x: boss.x,
                  y: boss.y + 38,
                  vx,
                  vy: 250,
                  radius: 4,
                  color: '#f97316',
                  isPlayer: false,
                  damage: 20,
                  angle: vx > 0 ? 0.2 : vx < 0 ? -0.2 : 0,
                });
              });
            } else {
              // Aimed plasma torpedo towards player
              const dx = player.x - boss.x;
              const dy = player.y - boss.y;
              const dist = Math.hypot(dx, dy) || 1;
              projectilesRef.current.push({
                id: `b_${Date.now()}_a`,
                x: boss.x,
                y: boss.y + 38,
                vx: (dx / dist) * 310,
                vy: (dy / dist) * 310,
                radius: 5,
                color: '#ec4899',
                isPlayer: false,
                damage: 30,
                angle: Math.atan2(dy, dx) - Math.PI / 2,
              });
            }
          }
        }

        // Update Enemies
        for (let i = enemiesRef.current.length - 1; i >= 0; i--) {
          const enemy = enemiesRef.current[i];

          // UFO MotherShip special trajectory
          if (enemy.type === 'mothership') {
            const vx = enemy.vx || 160;
            enemy.x += vx * dt;
            if (enemy.x < -60 || enemy.x > CANVAS_WIDTH + 60) {
              enemiesRef.current.splice(i, 1);
              continue;
            }
          } else if (enemy.state === 'in_formation') {
            enemy.x = CANVAS_WIDTH / 2 + enemy.formationOffsetX + fleetOffsetXRef.current;
            enemy.y = enemy.formationOffsetY + fleetOffsetYRef.current;
            enemy.angle = 0;

            // Enemy firing
            enemy.shootTimer -= dt;
            if (enemy.shootTimer <= 0) {
              enemy.shootTimer = enemy.shootInterval;
              if (Math.random() < 0.28) {
                projectilesRef.current.push({
                  id: `ep_${Date.now()}_${i}`,
                  x: enemy.x,
                  y: enemy.y + enemy.height / 2,
                  vx: (Math.random() - 0.5) * 45,
                  vy: 250 + waveRef.current * 10,
                  radius: 3.5,
                  color: enemy.color,
                  isPlayer: false,
                  damage: 20,
                  angle: 0,
                });
              }
            }
          } else if (enemy.state === 'swooping') {
            const prevX = enemy.x;
            const prevY = enemy.y;
            enemy.swoopProgress += dt / enemy.swoopDuration;

            if (enemy.swoopCurve) {
              const t = Math.min(1, enemy.swoopProgress);
              enemy.x = sampleBezier(enemy.swoopCurve.p0.x, enemy.swoopCurve.p1.x, enemy.swoopCurve.p2.x, enemy.swoopCurve.p3.x, t);
              enemy.y = sampleBezier(enemy.swoopCurve.p0.y, enemy.swoopCurve.p1.y, enemy.swoopCurve.p2.y, enemy.swoopCurve.p3.y, t);

              // Authentic Galaga feature: Orient ship towards its velocity vector!
              const vx = enemy.x - prevX;
              const vy = enemy.y - prevY;
              enemy.angle = Math.atan2(vy, vx) - Math.PI / 2;
            }

            // Swoop enemy laser
            if (enemy.swoopProgress > 0.4 && enemy.swoopProgress < 0.7 && Math.random() < 0.05) {
              projectilesRef.current.push({
                id: `swoop_${Date.now()}_${i}`,
                x: enemy.x,
                y: enemy.y + 12,
                vx: 0,
                vy: 330,
                radius: 3.5,
                color: '#ef4444',
                isPlayer: false,
                damage: 25,
                angle: 0,
              });
            }

            // Check physical collision between swooping enemy and player ship (Ramming attack)
            const distToPlayer = Math.hypot(enemy.x - player.x, enemy.y - player.y);
            if (distToPlayer < (player.width + enemy.width) / 2.6) {
              spawnExplosion(enemy.x, enemy.y, enemy.color, 18);
              enemiesRef.current.splice(i, 1);
              killsRef.current += 1;

              if (player.invulnerableTimer <= 0) {
                screenShakeRef.current = 14;
                Sounds.playPlayerHit(isMutedRef.current);
                if (player.shield > 0) {
                  player.shield = Math.max(0, player.shield - 40);
                  addFloatingText('SHIELD -40', player.x, player.y - 30, '#ef4444', 1.1);
                } else {
                  player.lives -= 1;
                  player.shield = 100;
                  player.invulnerableTimer = 2.0;
                  addFloatingText('SHIP DAMAGED!', player.x, player.y - 30, '#f43f5e', 1.3);
                  if (player.lives <= 0) {
                    Sounds.playGameOver(isMutedRef.current);
                    isPlayingRef.current = false;
                    setHudState((prev) => ({ ...prev, status: 'GAME_OVER' }));
                    break;
                  }
                }
              }
              continue;
            }

            if (enemy.swoopProgress >= 1 || enemy.y > CANVAS_HEIGHT + 35) {
              // Return to formation safely and immediately reset coordinates
              enemy.state = 'in_formation';
              enemy.swoopProgress = 0;
              enemy.angle = 0;
              enemy.x = CANVAS_WIDTH / 2 + enemy.formationOffsetX + fleetOffsetXRef.current;
              enemy.y = enemy.formationOffsetY + fleetOffsetYRef.current;
            }
          }

          // Check if enemies in formation reached Earth defense baseline
          if (enemy.state === 'in_formation' && enemy.y >= player.y - 15 && enemy.type !== 'mothership') {
            player.lives = 0;
            Sounds.playPlayerHit(isMutedRef.current);
            Sounds.playGameOver(isMutedRef.current);
            isPlayingRef.current = false;
            setHudState((prev) => ({ ...prev, status: 'GAME_OVER' }));
            break;
          }
        }

        // Update Projectiles & Collisions
        for (let i = projectilesRef.current.length - 1; i >= 0; i--) {
          const p = projectilesRef.current[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;

          // Boundary removal
          if (p.y < -30 || p.y > CANVAS_HEIGHT + 30 || p.x < -30 || p.x > CANVAS_WIDTH + 30) {
            projectilesRef.current.splice(i, 1);
            continue;
          }

          // Player Bullet hits Enemies / Boss
          if (p.isPlayer) {
            let hit = false;

            // Check Boss hit
            if (boss.active) {
              if (
                p.x >= boss.x - boss.width / 2 &&
                p.x <= boss.x + boss.width / 2 &&
                p.y >= boss.y - boss.height / 2 &&
                p.y <= boss.y + boss.height / 2
              ) {
                boss.hp -= p.damage * 10;
                hit = true;
                Sounds.playEnemyHit(isMutedRef.current);
                spawnExplosion(p.x, p.y, '#f59e0b', 5);

                if (boss.hp <= 0) {
                  boss.active = false;
                  scoreRef.current += 3000;
                  killsRef.current += 1;
                  screenShakeRef.current = 26;
                  Sounds.playEnemyExplode(isMutedRef.current);
                  Sounds.playWaveClear(isMutedRef.current);
                  spawnExplosion(boss.x, boss.y, '#f59e0b', 50);
                  spawnExplosion(boss.x - 35, boss.y - 20, '#38bdf8', 35);
                  spawnExplosion(boss.x + 35, boss.y + 20, '#ec4899', 35);
                  addFloatingText('BOSS ANNIHILATED! +3000', boss.x, boss.y, '#f59e0b', 1.5);

                  // Drop powerups
                  powerUpsRef.current.push(
                    { id: `pow_${Date.now()}_1`, x: boss.x - 30, y: boss.y, vy: 95, type: 'emp', color: '#a855f7', label: 'EMP', bobTimer: 0 },
                    { id: `pow_${Date.now()}_2`, x: boss.x + 30, y: boss.y, vy: 95, type: 'triple', color: '#38bdf8', label: 'TRIPLE', bobTimer: 0 }
                  );

                  // Proceed to next wave with unified transition guard
                  if (!isWaveTransitioningRef.current) {
                    isWaveTransitioningRef.current = true;
                    if (waveTransitionTimeoutRef.current) {
                      clearTimeout(waveTransitionTimeoutRef.current);
                    }
                    waveTransitionTimeoutRef.current = setTimeout(() => {
                      if (isPlayingRef.current) {
                        spawnWave(waveRef.current + 1);
                      }
                    }, 1800);
                  }
                }
              }
            }

            // Check regular enemies
            if (!hit) {
              for (let j = enemiesRef.current.length - 1; j >= 0; j--) {
                const enemy = enemiesRef.current[j];
                const halfW = enemy.width / 2;
                const halfH = enemy.height / 2;

                if (
                  p.x >= enemy.x - halfW &&
                  p.x <= enemy.x + halfW &&
                  p.y >= enemy.y - halfH &&
                  p.y <= enemy.y + halfH
                ) {
                  enemy.hp -= p.damage;
                  hit = true;
                  Sounds.playEnemyHit(isMutedRef.current);
                  spawnExplosion(p.x, p.y, enemy.color, 5);

                  if (enemy.hp <= 0) {
                    enemiesRef.current.splice(j, 1);
                    killsRef.current += 1;

                    // Combo increment
                    comboRef.current += 1;
                    comboTimerRef.current = 2.5;
                    const mult = Math.min(5, 1 + Math.floor(comboRef.current / 4));
                    const pointsEarned = enemy.points * mult;
                    scoreRef.current += pointsEarned;

                    Sounds.playEnemyExplode(isMutedRef.current);
                    spawnExplosion(enemy.x, enemy.y, enemy.color, 22);
                    addFloatingText(
                      mult > 1 ? `+${pointsEarned} (x${mult})` : `+${pointsEarned}`,
                      enemy.x,
                      enemy.y,
                      mult > 1 ? '#fbbf24' : '#38bdf8',
                      mult > 1 ? 1.25 : 1.0
                    );

                    // Chance to drop powerup
                    const dropChance = enemy.type === 'mothership' ? 1.0 : 0.09;
                    if (Math.random() < dropChance) {
                      const types: PowerUpType[] = ['triple', 'rapid', 'shield', 'emp', 'life'];
                      const chosenType = types[Math.floor(Math.random() * types.length)];
                      let color = '#38bdf8';
                      let label = 'TRIPLE';
                      if (chosenType === 'rapid') { color = '#fbbf24'; label = 'RAPID'; }
                      else if (chosenType === 'shield') { color = '#22c55e'; label = 'SHIELD'; }
                      else if (chosenType === 'emp') { color = '#a855f7'; label = 'EMP'; }
                      else if (chosenType === 'life') { color = '#f43f5e'; label = 'LIFE'; }

                      powerUpsRef.current.push({
                        id: `p_${Date.now()}_${j}`,
                        x: enemy.x,
                        y: enemy.y,
                        vy: 90,
                        type: chosenType,
                        color,
                        label,
                        bobTimer: Math.random() * 5,
                      });
                    }

                    if (actionLogRef.current.length < 200) {
                      actionLogRef.current.push({
                        t: Date.now(),
                        type: 'kill',
                        score: scoreRef.current,
                      });
                    }
                  }
                  break;
                }
              }
            }

            if (hit) {
              projectilesRef.current.splice(i, 1);
              continue;
            }
          } else {
            // Enemy Bullet hits Player
            if (player.invulnerableTimer <= 0) {
              const dist = Math.hypot(p.x - player.x, p.y - player.y);
              if (dist < player.width / 2 + p.radius) {
                projectilesRef.current.splice(i, 1);
                screenShakeRef.current = 14;
                Sounds.playPlayerHit(isMutedRef.current);
                spawnExplosion(p.x, p.y, '#ef4444', 16);

                if (player.shield > 0) {
                  player.shield = Math.max(0, player.shield - p.damage);
                  addFloatingText(`SHIELD -${p.damage}`, player.x, player.y - 30, '#ef4444', 1.1);
                } else {
                  player.lives -= 1;
                  player.shield = 50; // Recharge emergency shield
                  player.invulnerableTimer = 2.0; // 2 seconds safety
                  addFloatingText('SHIP DAMAGED!', player.x, player.y - 30, '#f43f5e', 1.3);

                  if (player.lives <= 0) {
                    isPlayingRef.current = false;
                    Sounds.playGameOver(isMutedRef.current);
                    setHudState((prev) => ({ ...prev, status: 'GAME_OVER' }));
                  }
                }
                continue;
              }
            }
          }
        }

        // Update Powerups
        for (let i = powerUpsRef.current.length - 1; i >= 0; i--) {
          const power = powerUpsRef.current[i];
          power.y += power.vy * dt;
          power.bobTimer += dt * 4;

          if (power.y > CANVAS_HEIGHT + 30) {
            powerUpsRef.current.splice(i, 1);
            continue;
          }

          const dist = Math.hypot(power.x - player.x, power.y - player.y);
          if (dist < player.width / 2 + 20) {
            collectPowerUp(power);
            powerUpsRef.current.splice(i, 1);
          }
        }

        // Check Wave Clear
        if (enemiesRef.current.length === 0 && !boss.active && !isWaveTransitioningRef.current) {
          isWaveTransitioningRef.current = true;
          Sounds.playWaveClear(isMutedRef.current);
          addFloatingText(`WAVE ${waveRef.current} CLEARED!`, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, '#22c55e', 1.5);

          if (waveTransitionTimeoutRef.current) {
            clearTimeout(waveTransitionTimeoutRef.current);
          }
          waveTransitionTimeoutRef.current = setTimeout(() => {
            if (isPlayingRef.current) {
              spawnWave(waveRef.current + 1);
            }
          }, 1400);
        }

        // Throttled sync to React HUD (~10 FPS) to eliminate frame stutter & high CPU on weak machines
        hudUpdateTimerRef.current += dt;
        if (hudUpdateTimerRef.current >= 0.08 || hudStateDirtyRef.current) {
          hudUpdateTimerRef.current = 0;
          hudStateDirtyRef.current = false;
          setHudState((prev) => ({
            ...prev,
            score: scoreRef.current,
            wave: waveRef.current,
            combo: comboRef.current,
            comboMultiplier: Math.min(5, 1 + Math.floor(comboRef.current / 4)),
            comboProgress: comboTimerRef.current / 2.5,
            kills: killsRef.current,
            isMuted: isMutedRef.current,
            isEcoMode: isEcoModeRef.current,
            fps: currentFpsRef.current,
            screenShake: screenShakeRef.current,
            empFlash: empFlashRef.current,
            lives: player.lives,
            shield: player.shield,
            empAvailable: player.empCharges,
            activePowerups: {
              rapidFire: player.rapidFireTimer > 0,
              rapidFireTimer: Math.max(0, Math.round(player.rapidFireTimer * 10) / 10),
              tripleShot: player.tripleShotTimer > 0,
              tripleShotTimer: Math.max(0, Math.round(player.tripleShotTimer * 10) / 10),
            },
          }));
        }
      }

      // 2. RENDERING PHASE
      const isEco = isEcoModeRef.current;
      ctx.save();
      ctx.scale(dpr, dpr);

      // Screen shake translation
      if (screenShakeRef.current > 0) {
        const shake = screenShakeRef.current;
        ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
      }

      // Clear dark canvas with solid deep space color
      ctx.fillStyle = '#050a18';
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // Draw Parallax Starfield (budgeted fillRect in eco mode for instant 60fps)
      starsRef.current.forEach((star) => {
        star.y += star.speed * dt;
        if (star.y > CANVAS_HEIGHT) {
          star.y = 0;
          star.x = Math.random() * CANVAS_WIDTH;
        }

        ctx.fillStyle = star.color;
        if (isEco) {
          ctx.fillRect(star.x, star.y, star.size, star.size);
        } else {
          const twinkle = 0.7 + Math.sin(timestamp * 0.003 + star.x) * 0.3;
          ctx.globalAlpha = star.brightness * twinkle;
          ctx.beginPath();
          ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1.0;
        }
      });

      // EMP Flash overlay
      if (empFlashRef.current > 0) {
        ctx.fillStyle = `rgba(56, 189, 248, ${Math.min(0.65, empFlashRef.current)})`;
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      }

      // Planetary Horizon Defense Line
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.2)';
      ctx.lineWidth = 1;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(0, CANVAS_HEIGHT - 90);
      ctx.lineTo(CANVAS_WIDTH, CANVAS_HEIGHT - 90);
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw Enemies with authentic sci-fi mechanical details (zero blur on stationary fleet for 60fps)
      enemiesRef.current.forEach((enemy) => {
        ctx.save();
        ctx.translate(enemy.x, enemy.y);
        if (enemy.angle !== 0) {
          ctx.rotate(enemy.angle);
        }

        // Only swooping dive-bombers get halo glow when outside eco mode
        if (!isEco && enemy.state === 'swooping') {
          ctx.shadowColor = enemy.color;
          ctx.shadowBlur = 8;
        }
        ctx.lineWidth = 1.5;

        if (enemy.type === 'scout') {
          // --- VIPER INTERCEPTOR (Swept-forward fighter) ---
          ctx.fillStyle = '#083344';
          ctx.strokeStyle = '#22d3ee';

          ctx.beginPath();
          ctx.moveTo(0, 16);
          ctx.lineTo(-18, -8);
          ctx.lineTo(-8, -4);
          ctx.lineTo(0, -15);
          ctx.lineTo(8, -4);
          ctx.lineTo(18, -8);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Wing Plasma Fins
          ctx.fillStyle = '#67e8f9';
          ctx.fillRect(-17, -9, 3, 6);
          ctx.fillRect(14, -9, 3, 6);

          // Glowing Biomechanical Cockpit Eye
          ctx.fillStyle = '#22d3ee';
          ctx.beginPath();
          ctx.arc(0, -2, 3, 0, Math.PI * 2);
          ctx.fill();
        } else if (enemy.type === 'cruiser') {
          // --- WRAITH CORVETTE (Heavy armored assault gunship) ---
          ctx.fillStyle = '#451a03';
          ctx.strokeStyle = '#fbbf24';

          ctx.beginPath();
          ctx.moveTo(-18, 2);
          ctx.lineTo(-11, -13);
          ctx.lineTo(11, -13);
          ctx.lineTo(18, 2);
          ctx.lineTo(9, 13);
          ctx.lineTo(-9, 13);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Twin Sponson Cannons
          ctx.strokeStyle = '#fef08a';
          ctx.strokeRect(-16, -6, 4, 8);
          ctx.strokeRect(12, -6, 4, 8);

          // Central Reactor Core
          ctx.fillStyle = '#f59e0b';
          ctx.beginPath();
          ctx.arc(0, 0, 4, 0, Math.PI * 2);
          ctx.fill();
        } else if (enemy.type === 'mothership') {
          // --- NEXUS HARVESTER (Rotating alien saucer) ---
          ctx.fillStyle = 'rgba(88, 28, 135, 0.7)';
          ctx.strokeStyle = '#c084fc';
          ctx.beginPath();
          ctx.ellipse(0, 0, 26, 11, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Upper Dome
          ctx.fillStyle = '#e879f9';
          ctx.beginPath();
          ctx.arc(0, -4, 9, Math.PI, 0);
          ctx.fill();

          // Ventral Pulsing Light
          const ufoPulse = 0.5 + Math.sin(timestamp * 0.01) * 0.5;
          ctx.fillStyle = `rgba(232, 121, 249, ${ufoPulse})`;
          ctx.beginPath();
          ctx.arc(0, 4, 3, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // --- GOLIATH DREADNOUGHT (Heavy Crimson Battlecruiser) ---
          ctx.fillStyle = '#4c0519';
          ctx.strokeStyle = '#f43f5e';

          ctx.beginPath();
          ctx.moveTo(-19, -13);
          ctx.lineTo(19, -13);
          ctx.lineTo(15, 13);
          ctx.lineTo(0, 7);
          ctx.lineTo(-15, 13);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Front Ramming Spikes
          ctx.strokeStyle = '#fda4af';
          ctx.beginPath();
          ctx.moveTo(-10, -13);
          ctx.lineTo(-10, -17);
          ctx.moveTo(10, -13);
          ctx.lineTo(10, -17);
          ctx.stroke();

          // Pulsing Core Visor
          ctx.fillStyle = '#f43f5e';
          ctx.beginPath();
          ctx.ellipse(0, 0, 5, 2.5, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      });

      // Draw Boss Dreadnought Omega
      const boss = bossRef.current;
      if (boss.active) {
        ctx.save();
        ctx.translate(boss.x, boss.y);
        if (!isEco) {
          ctx.shadowColor = '#f59e0b';
          ctx.shadowBlur = 16;
        }

        // Boss Aim Warning Sightlines (flashes red before firing)
        if (boss.aimWarningTimer < 0.25) {
          ctx.strokeStyle = 'rgba(239, 68, 68, 0.45)';
          ctx.lineWidth = 1;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(-34, 40);
          ctx.lineTo(playerRef.current.x - boss.x, CANVAS_HEIGHT - 65 - boss.y);
          ctx.moveTo(34, 40);
          ctx.lineTo(playerRef.current.x - boss.x, CANVAS_HEIGHT - 65 - boss.y);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Heavy Warship Chassis (Solid Stone Black)
        ctx.fillStyle = '#1c1917';
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2.5;

        // Multi-segment armor hull
        ctx.beginPath();
        ctx.moveTo(-boss.width / 2, -boss.height / 2);
        ctx.lineTo(boss.width / 2, -boss.height / 2);
        ctx.lineTo(boss.width / 2 - 20, boss.height / 2);
        ctx.lineTo(0, boss.height / 2 + 18);
        ctx.lineTo(-boss.width / 2 + 20, boss.height / 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Gun Batteries on Sponsons
        ctx.fillStyle = '#d97706';
        ctx.fillRect(-boss.width / 2 + 12, -boss.height / 2 + 10, 14, 25);
        ctx.fillRect(boss.width / 2 - 26, -boss.height / 2 + 10, 14, 25);

        // Giant Twin Exhaust Ports
        const bossPlume = 12 + Math.random() * 8;
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-30, -boss.height / 2 - bossPlume, 10, bossPlume);
        ctx.fillRect(20, -boss.height / 2 - bossPlume, 10, bossPlume);

        // Dark Matter Core Pulsing Reactor
        const pulse = 1 + Math.sin(timestamp * 0.009) * 0.22;
        ctx.fillStyle = '#ef4444';
        if (!isEco) {
          ctx.shadowBlur = 18;
        }
        ctx.beginPath();
        ctx.arc(0, 2, 17 * pulse, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();

        // Boss Health Bar Header with Glass Frame
        const barW = CANVAS_WIDTH - 120;
        const hpPct = Math.max(0, boss.hp / boss.maxHp);

        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.fillRect(60, 22, barW, 11);
        ctx.fillStyle = hpPct > 0.35 ? '#f59e0b' : '#ef4444';
        ctx.fillRect(60, 22, barW * hpPct, 11);

        ctx.strokeStyle = 'rgba(245, 158, 11, 0.7)';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(60, 22, barW, 11);

        ctx.font = 'bold 10px monospace';
        ctx.fillStyle = '#f59e0b';
        ctx.textAlign = 'center';
        ctx.fillText(`${boss.name} — ${Math.ceil(boss.hp)} / ${boss.maxHp}`, CANVAS_WIDTH / 2, 18);
      }

      // Draw PowerUp Pods
      powerUpsRef.current.forEach((power) => {
        ctx.save();
        ctx.translate(power.x, power.y + Math.sin(power.bobTimer) * 3);
        if (!isEco) {
          ctx.shadowColor = power.color;
          ctx.shadowBlur = 10;
        }

        // Outer Hex / Ring
        ctx.strokeStyle = power.color;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.font = 'black 9px monospace';
        ctx.fillStyle = power.color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(power.label.substring(0, 3), 0, 0);
        ctx.restore();
      });

      // Draw Projectiles
      projectilesRef.current.forEach((proj) => {
        ctx.save();
        ctx.translate(proj.x, proj.y);
        if (proj.angle !== 0) ctx.rotate(proj.angle);

        if (!isEco) {
          ctx.shadowColor = proj.color;
          ctx.shadowBlur = 8;
        }

        if (proj.isPlayer) {
          // Sleek high-energy plasma beam bolt
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.roundRect(-proj.radius / 1.8, -10, proj.radius * 1.1, 20, 2);
          ctx.fill();

          ctx.fillStyle = proj.color;
          ctx.beginPath();
          ctx.roundRect(-proj.radius, -12, proj.radius * 2, 24, 3);
          ctx.globalAlpha = 0.6;
          ctx.fill();
        } else {
          // Menacing alien plasma sphere
          ctx.fillStyle = proj.color;
          ctx.beginPath();
          ctx.arc(0, 0, proj.radius, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(0, 0, proj.radius * 0.45, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      });

      // Draw Player Starfighter (Realistic High-Tech Interceptor)
      const player = playerRef.current;
      const isFlickering = player.invulnerableTimer > 0 && Math.floor(player.invulnerableTimer * 14) % 2 === 0;

      if (!isFlickering && isPlayingRef.current) {
        ctx.save();
        ctx.translate(player.x, player.y);
        ctx.rotate(player.tilt);

        // Active Twin Thruster Plumes
        const plumeHeight = 12 + Math.random() * 12;
        const plumeColor = player.rapidFireTimer > 0 ? '#fbbf24' : '#38bdf8';

        [-9, 9].forEach((engineX) => {
          ctx.fillStyle = plumeColor;
          ctx.beginPath();
          ctx.moveTo(engineX - 3.5, player.height / 2);
          ctx.lineTo(engineX + 3.5, player.height / 2);
          ctx.lineTo(engineX, player.height / 2 + plumeHeight);
          ctx.closePath();
          ctx.fill();

          // White inner heat core
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.moveTo(engineX - 1.5, player.height / 2);
          ctx.lineTo(engineX + 1.5, player.height / 2);
          ctx.lineTo(engineX, player.height / 2 + plumeHeight * 0.5);
          ctx.closePath();
          ctx.fill();
        });

        // Chassis Geometry (Solid Titanium Slate)
        if (!isEco) {
          ctx.shadowColor = '#38bdf8';
          ctx.shadowBlur = 12;
        }
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.8;

        // Realistic Delta Fuselage
        ctx.beginPath();
        ctx.moveTo(0, -player.height / 2); // Nose cone
        ctx.lineTo(12, -4); // Mid body right
        ctx.lineTo(player.width / 2, player.height / 2 - 4); // Right wingtip
        ctx.lineTo(player.width / 2 - 8, player.height / 2 + 3); // Right engine outrigger
        ctx.lineTo(6, player.height / 2 - 2); // Center engine notch
        ctx.lineTo(0, player.height / 2 + 1); // Center spine
        ctx.lineTo(-6, player.height / 2 - 2);
        ctx.lineTo(-player.width / 2 + 8, player.height / 2 + 3); // Left engine outrigger
        ctx.lineTo(-player.width / 2, player.height / 2 - 4); // Left wingtip
        ctx.lineTo(-12, -4); // Mid body left
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Titanium Panel Lines & Leading Edges
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(0, -player.height / 2 + 6);
        ctx.lineTo(0, player.height / 2 - 6);
        ctx.moveTo(-10, 4);
        ctx.lineTo(-player.width / 2 + 6, player.height / 2 - 6);
        ctx.moveTo(10, 4);
        ctx.lineTo(player.width / 2 - 6, player.height / 2 - 6);
        ctx.stroke();

        // Wingtip Plasma Cannon Muzzles
        ctx.fillStyle = '#64748b';
        ctx.fillRect(-player.width / 2 - 1, player.height / 2 - 12, 3, 10);
        ctx.fillRect(player.width / 2 - 2, player.height / 2 - 12, 3, 10);

        // Muzzle Flash Effect on firing
        if (player.muzzleFlashTimer > 0) {
          ctx.fillStyle = '#ffffff';
          if (!isEco) {
            ctx.shadowColor = '#38bdf8';
            ctx.shadowBlur = 10;
          }
          ctx.beginPath();
          ctx.arc(-player.width / 2, player.height / 2 - 12, 4.5, 0, Math.PI * 2);
          ctx.arc(player.width / 2, player.height / 2 - 12, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }

        // Translucent Holographic Cockpit Canopy
        ctx.fillStyle = player.tripleShotTimer > 0 ? '#38bdf8' : '#0284c7';
        ctx.beginPath();
        ctx.ellipse(0, -5, 4.5, 9, 0, 0, Math.PI * 2);
        ctx.fill();

        // Canopy Glare
        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.beginPath();
        ctx.ellipse(-1.2, -7, 1.5, 4, 0, 0, Math.PI * 2);
        ctx.fill();

        // Energy Shield Dome (Hexagonal Hologram)
        if (player.shield > 0) {
          const shieldAlpha = 0.2 + (player.shield / player.maxShield) * 0.45;
          ctx.strokeStyle = `rgba(56, 189, 248, ${shieldAlpha})`;
          ctx.lineWidth = 1.8;
          if (!isEco) {
            ctx.shadowColor = '#38bdf8';
            ctx.shadowBlur = 10;
          }

          ctx.beginPath();
          ctx.arc(0, 0, player.width / 2 + 12, 0, Math.PI * 2);
          ctx.stroke();

          // Sub-arc energy pulse
          ctx.strokeStyle = `rgba(34, 197, 94, ${shieldAlpha * 0.8})`;
          ctx.setLineDash([8, 8]);
          ctx.beginPath();
          ctx.arc(0, 0, player.width / 2 + 10, timestamp * 0.002, timestamp * 0.002 + Math.PI);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        ctx.restore();
      }

      // Draw Particle Bursts & Sparks (pure fast vector rendering without shadow blur)
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const p = particlesRef.current[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life += dt;
        p.alpha = Math.max(0, 1 - p.life / p.maxLife);

        if (p.life >= p.maxLife) {
          particlesRef.current.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = p.alpha;

        if (p.type === 'ring') {
          // Expanding shockwave ring
          const radius = p.size + (p.life / p.maxLife) * 32;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 1.8 * p.alpha;
          ctx.beginPath();
          ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      // Draw Floating Texts
      for (let i = floatingTextsRef.current.length - 1; i >= 0; i--) {
        const ft = floatingTextsRef.current[i];
        ft.y += ft.vy * dt;
        ft.life += dt;
        ft.alpha = Math.max(0, 1 - ft.life / ft.maxLife);

        if (ft.life >= ft.maxLife) {
          floatingTextsRef.current.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = ft.alpha;
        const fontScale = ft.scale || 1.0;
        ctx.font = `black ${Math.round(12 * fontScale)}px monospace`;
        ctx.fillStyle = ft.color;
        if (!isEco) {
          ctx.shadowColor = ft.color;
          ctx.shadowBlur = 6;
        }
        ctx.textAlign = 'center';
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }

      ctx.restore();
      animFrameRef.current = requestAnimationFrame(gameLoop);
    };

    animFrameRef.current = requestAnimationFrame(gameLoop);

    return () => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
      if (waveTransitionTimeoutRef.current) {
        clearTimeout(waveTransitionTimeoutRef.current);
      }
    };
  }, [initStars, firePlayerLaser, launchSwoop, spawnWave, collectPowerUp, addFloatingText, spawnExplosion]);

  // Public Actions
  const startGame = useCallback(() => {
    if (waveTransitionTimeoutRef.current) {
      clearTimeout(waveTransitionTimeoutRef.current);
      waveTransitionTimeoutRef.current = null;
    }
    isWaveTransitioningRef.current = false;

    gameStartTimeRef.current = Date.now();
    scoreRef.current = 0;
    waveRef.current = 1;
    comboRef.current = 0;
    killsRef.current = 0;
    actionLogRef.current = [{ t: Date.now(), type: 'wave_clear', wave: 1 }];

    playerRef.current = {
      x: CANVAS_WIDTH / 2,
      y: CANVAS_HEIGHT - 65,
      width: 48,
      height: 42,
      speed: 400,
      lives: 3,
      maxLives: 5,
      shield: 100,
      maxShield: 100,
      invulnerableTimer: 0,
      rapidFireTimer: 0,
      tripleShotTimer: 0,
      empCharges: 1,
      tilt: 0,
      muzzleFlashTimer: 0,
    };

    isPlayingRef.current = true;
    isPausedRef.current = false;
    spawnWave(1);

    setHudState((prev) => ({
      ...prev,
      status: 'PLAYING',
      score: 0,
      wave: 1,
      combo: 0,
      comboProgress: 0,
      kills: 0,
      lives: 3,
      shield: 100,
      empAvailable: 1,
      activePowerups: {
        rapidFire: false,
        rapidFireTimer: 0,
        tripleShot: false,
        tripleShotTimer: 0,
      },
    }));
  }, [spawnWave]);

  const togglePause = useCallback(() => {
    if (!isPlayingRef.current) return;
    isPausedRef.current = !isPausedRef.current;
    setHudState((prev) => ({
      ...prev,
      status: isPausedRef.current ? 'PAUSED' : 'PLAYING',
    }));
  }, []);

  const toggleMute = useCallback(() => {
    isMutedRef.current = !isMutedRef.current;
    setHudState((prev) => ({ ...prev, isMuted: isMutedRef.current }));
  }, []);

  // Keyboard Event Listeners
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        keysRef.current.left = true;
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        keysRef.current.right = true;
      } else if (e.code === 'Space') {
        e.preventDefault();
        keysRef.current.fire = true;
        firePlayerLaser();
      } else if (e.code === 'KeyE') {
        triggerEmp();
      } else if (e.code === 'KeyP' || e.code === 'Escape') {
        togglePause();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        keysRef.current.left = false;
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        keysRef.current.right = false;
      } else if (e.code === 'Space') {
        keysRef.current.fire = false;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [firePlayerLaser, triggerEmp, togglePause]);

  // Touch handlers for mobile
  const handleTouchMove = useCallback((clientX: number, rectLeft: number, rectWidth: number) => {
    const scale = CANVAS_WIDTH / rectWidth;
    touchTargetXRef.current = (clientX - rectLeft) * scale;
  }, []);

  const handleTouchEnd = useCallback(() => {
    touchTargetXRef.current = null;
  }, []);

  return {
    canvasRef,
    hudState,
    actions: {
      startGame,
      togglePause,
      toggleMute,
      toggleEcoMode,
      triggerEmp,
      firePlayerLaser,
      handleTouchMove,
      handleTouchEnd,
      setMoveLeft: (active: boolean) => { keysRef.current.left = active; },
      setMoveRight: (active: boolean) => { keysRef.current.right = active; },
      setFire: (active: boolean) => { keysRef.current.fire = active; if (active) firePlayerLaser(); },
      getDuration: () => (gameStartTimeRef.current === 0 ? 0 : Math.max(1, Math.round((Date.now() - gameStartTimeRef.current) / 1000))),
    },
    getActionLog: useCallback(() => actionLogRef.current, []),
  };
}
