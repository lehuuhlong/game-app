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
  InputKeys,
  WaveType,
  Asteroid,
} from './types';
import * as Sounds from './sounds';

export const CANVAS_WIDTH = 600;
export const CANVAS_HEIGHT = 750;
export const ORBITAL_DEFENSE_Y = CANVAS_HEIGHT - 90; // 660px

export function sampleBezier(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const oneMinusT = 1 - t;
  return (
    oneMinusT * oneMinusT * oneMinusT * p0 +
    3 * oneMinusT * oneMinusT * t * p1 +
    3 * oneMinusT * t * t * p2 +
    t * t * t * p3
  );
}

export function sampleBezierTangent(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const oneMinusT = 1 - t;
  return (
    3 * oneMinusT * oneMinusT * (p1 - p0) +
    6 * oneMinusT * t * (p2 - p1) +
    3 * t * t * (p3 - p2)
  );
}

export function createAsteroid(
  tier: 'large' | 'medium' | 'small',
  x: number,
  y: number,
  vx?: number,
  vy?: number
): Asteroid {
  const radius = tier === 'large' ? 32 : tier === 'medium' ? 20 : 11;
  const hp = tier === 'large' ? 3 : tier === 'medium' ? 2 : 1;
  const scoreValue = tier === 'large' ? 150 : tier === 'medium' ? 250 : 400;
  const color = tier === 'large' ? '#94a3b8' : tier === 'medium' ? '#38bdf8' : '#f59e0b';
  const numVertices = tier === 'large' ? 10 : tier === 'medium' ? 9 : 8;

  const vertices: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < numVertices; i++) {
    const ang = (Math.PI * 2 * i) / numVertices;
    const r = radius * (0.8 + Math.random() * 0.4);
    vertices.push({
      x: Math.cos(ang) * r,
      y: Math.sin(ang) * r,
    });
  }

  return {
    id: `ast_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
    tier,
    x,
    y,
    vx: vx !== undefined ? vx : (Math.random() - 0.5) * 80,
    vy: vy !== undefined ? vy : 80 + Math.random() * 90,
    radius,
    hp,
    maxHp: hp,
    angle: Math.random() * Math.PI * 2,
    rotationSpeed: (Math.random() - 0.5) * 2.5,
    vertices,
    color,
    scoreValue,
  };
}

export function splitAsteroid(parent: Asteroid): Asteroid[] {
  if (parent.tier === 'small') return [];

  const nextTier = parent.tier === 'large' ? 'medium' : 'small';
  const divergenceDeg = parent.tier === 'large' ? 35 : 45;
  const divergenceRad = (divergenceDeg * Math.PI) / 180;

  const currentSpeed = Math.max(90, Math.hypot(parent.vx, parent.vy));
  const currentAngle = Math.atan2(parent.vy, parent.vx);
  const speedBoost = 1.18;

  const angle1 = currentAngle + divergenceRad;
  const angle2 = currentAngle - divergenceRad;

  const vx1 = Math.cos(angle1) * currentSpeed * speedBoost;
  const vy1 = Math.sin(angle1) * currentSpeed * speedBoost;
  const vx2 = Math.cos(angle2) * currentSpeed * speedBoost;
  const vy2 = Math.sin(angle2) * currentSpeed * speedBoost;

  const child1 = createAsteroid(nextTier, parent.x, parent.y, vx1, vy1);
  const child2 = createAsteroid(nextTier, parent.x, parent.y, vx2, vy2);

  return [child1, child2];
}

export function createBossEscortDrone(
  startX: number,
  startY: number,
  targetPlayerX: number,
  targetPlayerY: number,
  side: -1 | 1
): Enemy {
  const p1X = startX + side * 90;
  const p1Y = startY + 60;
  const p2X = targetPlayerX + side * 40;
  const p2Y = targetPlayerY - 70;
  const p3X = startX - side * 110;
  const p3Y = CANVAS_HEIGHT + 60;

  return {
    id: `escort_drone_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    type: 'scout',
    x: startX,
    y: startY,
    width: 28,
    height: 24,
    hp: 40,
    maxHp: 40,
    points: 300,
    color: '#f97316',
    gridRow: -1,
    gridCol: -1,
    formationOffsetX: side * 65,
    formationOffsetY: 35,
    state: 'swooping',
    swoopProgress: 0,
    swoopDuration: 2.3,
    swoopCurve: {
      p0: { x: startX, y: startY },
      p1: { x: p1X, y: p1Y },
      p2: { x: p2X, y: p2Y },
      p3: { x: p3X, y: p3Y },
    },
    shootTimer: 0.5,
    shootInterval: 1.1,
    angle: Math.PI,
  };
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
    waveType: 'classic_grid',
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
    bossHealth: null,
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
  const currentWaveTypeRef = useRef<WaveType>('classic_grid');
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
  const asteroidsRef = useRef<Asteroid[]>([]);
  const projectilesRef = useRef<Projectile[]>([]);
  const powerUpsRef = useRef<PowerUp[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const floatingTextsRef = useRef<FloatingText[]>([]);
  const starsRef = useRef<Star[]>([]);
  const bossRef = useRef<BossData>({
    active: false,
    name: 'DREADNOUGHT WARSHIP MK-I',
    x: CANVAS_WIDTH / 2,
    y: 125,
    vx: 130,
    width: 170,
    height: 85,
    hp: 1500,
    maxHp: 1500,
    attackTimer: 0,
    pattern: 0,
    aimWarningTimer: 0,
    phase: 1,
    phaseTimer: 0,
    beamActive: false,
    beamAngle: 0,
    beamWarning: false,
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
  const keysRef = useRef<InputKeys>({
    left: false,
    right: false,
    up: false,
    down: false,
    fire: false,
  });
  const touchTargetRef = useRef<{ x: number; y: number } | null>(null);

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

  // Spawn Fleet or Hazard for Wave (5-Wave Cyclic Stage Engine)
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
    asteroidsRef.current = [];

    // Cyclic wave assignment based on waveNum % 5
    // 1: 'classic_grid'
    // 2: 'convoy_sweep'
    // 3: 'asteroid_belt'
    // 4: 'dive_squadron'
    // 0: 'boss_dreadnought'
    const mod = waveNum % 5;
    let waveType: WaveType = 'classic_grid';
    if (mod === 1) waveType = 'classic_grid';
    else if (mod === 2) waveType = 'convoy_sweep';
    else if (mod === 3) waveType = 'asteroid_belt';
    else if (mod === 4) waveType = 'dive_squadron';
    else if (mod === 0) waveType = 'boss_dreadnought';
    currentWaveTypeRef.current = waveType;

    // 0: BOSS DREADNOUGHT ENCOUNTER WAVE (waveNum % 5 === 0)
    if (waveType === 'boss_dreadnought') {
      const mkNum = Math.max(1, Math.floor(waveNum / 5));
      const mkRoman = mkNum === 1 ? 'MK-I' : mkNum === 2 ? 'MK-II' : mkNum === 3 ? 'MK-III' : `MK-${mkNum}`;
      // HP scaling: MK-I (Wave 5) = 1,500 HP; MK-II (Wave 10) = 3,000 HP; MK-III (Wave 15+) = 5,000 HP
      const bossHp = waveNum <= 5 ? 1500 : waveNum <= 10 ? 3000 : 5000 + (mkNum - 3) * 1000;
      bossRef.current = {
        active: true,
        name: `DREADNOUGHT WARSHIP ${mkRoman}`,
        x: CANVAS_WIDTH / 2,
        y: 125,
        vx: 125 + mkNum * 8,
        width: 170,
        height: 85,
        hp: bossHp,
        maxHp: bossHp,
        attackTimer: 0,
        pattern: 0,
        aimWarningTimer: 0,
        phase: 1,
        phaseTimer: 0,
        beamActive: false,
        beamAngle: 0,
        beamWarning: false,
      };
      enemiesRef.current = [];
      Sounds.playBossSiren(isMutedRef.current);
      addFloatingText(`BOSS ENGAGED: ${bossRef.current.name}`, CANVAS_WIDTH / 2, 175, '#f59e0b', 1.4);
      return;
    }

    bossRef.current.active = false;

    // 3: ASTEROID BELT HAZARD WAVE
    if (waveType === 'asteroid_belt') {
      enemiesRef.current = [];
      const asteroidCount = 6 + waveNum * 2;
      const newAsteroids: Asteroid[] = [];
      for (let i = 0; i < asteroidCount; i++) {
        const x = 50 + Math.random() * (CANVAS_WIDTH - 100);
        // Stagger vertically above viewport so they cascade into combat continuously
        const y = -40 - i * 65 - Math.random() * 30;
        const vx = (Math.random() - 0.5) * 90;
        const vy = 95 + Math.random() * 85;
        newAsteroids.push(createAsteroid('large', x, y, vx, vy));
      }
      asteroidsRef.current = newAsteroids;
      Sounds.playWaveClear(isMutedRef.current);
      addFloatingText('ASTEROID BELT HAZARD! DODGE & DESTROY', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, '#38bdf8', 1.35);
      return;
    }

    // Grid formations for classic_grid, convoy_sweep, dive_squadron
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
          hp = waveType === 'convoy_sweep' && waveNum >= 4 ? 2 : 1;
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
          swoopDuration: waveType === 'dive_squadron' ? 1.9 : 2.2,
          shootTimer: Math.random() * 3,
          shootInterval: Math.max(1.8, 5 - waveNum * 0.3 + Math.random() * 2),
          angle: 0,
        });
      }
    }

    enemiesRef.current = newEnemies;

    if (waveType === 'convoy_sweep') {
      addFloatingText('CONVOY SWEEP! SYNCHRONIZED ATTACK', CANVAS_WIDTH / 2, 70, '#fbbf24', 1.25);
    } else if (waveType === 'dive_squadron') {
      addFloatingText('DIVE SQUADRON! INCOMING SWOOP', CANVAS_WIDTH / 2, 70, '#f43f5e', 1.25);
    } else {
      addFloatingText(`WAVE ${waveNum}: FLEET VANGUARD`, CANVAS_WIDTH / 2, 70, '#38bdf8', 1.2);
    }
  }, [addFloatingText]);

  // Dreadnought Boss Defeat Sequence
  const handleBossDefeat = useCallback(() => {
    const boss = bossRef.current;
    if (!boss.active) return;
    boss.active = false;
    boss.beamActive = false;
    boss.beamWarning = false;

    const mkNum = Math.max(1, Math.floor(waveRef.current / 5));
    // Score bonus: MK-I = +3000, MK-II = +4500, MK-III = +6000
    const bossBonus = mkNum === 1 ? 3000 : mkNum === 2 ? 4500 : 6000;
    scoreRef.current += bossBonus;
    killsRef.current += 1;
    screenShakeRef.current = 32;

    Sounds.playBossDefeat(isMutedRef.current);
    Sounds.playWaveClear(isMutedRef.current);

    // Multi-stage explosion fireworks across the warship footprint
    const explosionColors = ['#f59e0b', '#ef4444', '#38bdf8', '#ec4899', '#a855f7', '#fbbf24'];
    for (let k = 0; k < 14; k++) {
      const offX = (Math.random() - 0.5) * (boss.width * 0.95);
      const offY = (Math.random() - 0.5) * (boss.height * 0.85);
      spawnExplosion(boss.x + offX, boss.y + offY, explosionColors[k % explosionColors.length], 28 + Math.random() * 22);
    }

    addFloatingText(`WARSHIP DESTROYED! +${bossBonus}`, boss.x, boss.y, '#f59e0b', 1.55);

    // Drop bountiful high-tier powerups
    powerUpsRef.current.push(
      { id: `pow_${Date.now()}_1`, x: boss.x - 45, y: boss.y, vy: 95, type: 'emp', color: '#a855f7', label: 'EMP', bobTimer: 0 },
      { id: `pow_${Date.now()}_2`, x: boss.x, y: boss.y, vy: 95, type: 'rapid', color: '#f59e0b', label: 'RAPID', bobTimer: 0.5 },
      { id: `pow_${Date.now()}_3`, x: boss.x + 45, y: boss.y, vy: 95, type: 'triple', color: '#38bdf8', label: 'TRIPLE', bobTimer: 1.0 }
    );

    // Clean transition to next wave with guard
    if (!isWaveTransitioningRef.current) {
      isWaveTransitioningRef.current = true;
      if (waveTransitionTimeoutRef.current) {
        clearTimeout(waveTransitionTimeoutRef.current);
      }
      waveTransitionTimeoutRef.current = setTimeout(() => {
        if (isPlayingRef.current) {
          spawnWave(waveRef.current + 1);
        }
      }, 2000);
    }
  }, [addFloatingText, spawnExplosion, spawnWave]);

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

    // Damage all active asteroids and trigger splitting physics
    const empFragmentSpawns: Asteroid[] = [];
    for (let i = asteroidsRef.current.length - 1; i >= 0; i--) {
      const ast = asteroidsRef.current[i];
      ast.hp -= 2;
      spawnExplosion(ast.x, ast.y, '#38bdf8', 8);
      if (ast.hp <= 0) {
        const splits = splitAsteroid(ast);
        empFragmentSpawns.push(...splits);
        asteroidsRef.current.splice(i, 1);
        killsRef.current += 1; // Anti-cheat compliance
        scoreRef.current += ast.scoreValue;
        spawnExplosion(ast.x, ast.y, ast.color, ast.tier === 'large' ? 24 : 14);
        Sounds.playAsteroidBreak(isMutedRef.current);
      }
    }
    if (empFragmentSpawns.length > 0) {
      asteroidsRef.current.push(...empFragmentSpawns);
    }

    if (bossRef.current.active) {
      bossRef.current.hp -= 220;
      spawnExplosion(bossRef.current.x, bossRef.current.y, '#38bdf8', 30);
      if (bossRef.current.hp <= 0) {
        handleBossDefeat();
      }
    }

    addFloatingText('EMP DETONATED!', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, '#38bdf8', 1.4);
  }, [addFloatingText, spawnExplosion, handleBossDefeat]);

  // Launch Galaga-style swoop attack with parametric Bézier curves & wave archetypes
  const launchSwoop = useCallback(() => {
    const available = enemiesRef.current.filter((e) => e.state === 'in_formation');
    if (available.length === 0) return;

    Sounds.playSwoopAlarm(isMutedRef.current);

    const waveType = currentWaveTypeRef.current;
    const player = playerRef.current;

    // Archetype B: Pincer / Double-Helix Cross-Attack for Convoy Sweep wave
    if (waveType === 'convoy_sweep' && available.length >= 2) {
      const leftEnemies = available.filter((e) => e.x <= CANVAS_WIDTH / 2);
      const rightEnemies = available.filter((e) => e.x > CANVAS_WIDTH / 2);

      const leftEnemy = leftEnemies[Math.floor(Math.random() * leftEnemies.length)] || available[0];
      const rightEnemy = rightEnemies[Math.floor(Math.random() * rightEnemies.length)] || available[available.length - 1];

      if (leftEnemy && rightEnemy && leftEnemy.id !== rightEnemy.id) {
        leftEnemy.state = 'swooping';
        leftEnemy.swoopProgress = 0;
        leftEnemy.swoopDuration = 2.1 - Math.min(waveRef.current * 0.05, 0.5);
        const leftCurve: BezierCurve = {
          p0: { x: leftEnemy.x, y: leftEnemy.y },
          p1: { x: leftEnemy.x - 70, y: leftEnemy.y + 110 },
          p2: { x: CANVAS_WIDTH * 0.75, y: CANVAS_HEIGHT - 130 },
          p3: { x: CANVAS_WIDTH * 0.85, y: CANVAS_HEIGHT + 70 },
        };
        leftEnemy.swoopCurve = leftCurve;

        rightEnemy.state = 'swooping';
        rightEnemy.swoopProgress = 0;
        rightEnemy.swoopDuration = 2.1 - Math.min(waveRef.current * 0.05, 0.5);
        const rightCurve: BezierCurve = {
          p0: { x: rightEnemy.x, y: rightEnemy.y },
          p1: { x: rightEnemy.x + 70, y: rightEnemy.y + 110 },
          p2: { x: CANVAS_WIDTH * 0.25, y: CANVAS_HEIGHT - 130 },
          p3: { x: CANVAS_WIDTH * 0.15, y: CANVAS_HEIGHT + 70 },
        };
        rightEnemy.swoopCurve = rightCurve;
        return;
      }
    }

    // Archetype C: Targeted Lead Dive for Dive Squadron wave
    if (waveType === 'dive_squadron') {
      const diverCount = Math.min(available.length, Math.random() > 0.4 ? 3 : 2);
      const shuffled = [...available].sort(() => Math.random() - 0.5);

      for (let i = 0; i < diverCount; i++) {
        const enemy = shuffled[i];
        if (!enemy) continue;

        enemy.state = 'swooping';
        enemy.swoopProgress = 0;
        enemy.swoopDuration = 1.9 - Math.min(waveRef.current * 0.06, 0.6);

        const sweepDir = enemy.x > CANVAS_WIDTH / 2 ? -1 : 1;
        const leadOffset = (Math.random() - 0.5) * 80;

        enemy.swoopCurve = {
          p0: { x: enemy.x, y: enemy.y },
          p1: { x: enemy.x + sweepDir * 160, y: enemy.y - 30 },
          p2: { x: player.x + leadOffset, y: player.y - 60 },
          p3: { x: enemy.x - sweepDir * 150, y: CANVAS_HEIGHT + 70 },
        };
      }
      return;
    }

    // Archetype A: Classic Peel-Off Dive
    const count = Math.min(available.length, Math.random() > 0.6 ? 2 : 1);
    for (let i = 0; i < count; i++) {
      const idx = Math.floor(Math.random() * available.length);
      const enemy = available[idx];
      if (!enemy || enemy.state !== 'in_formation') continue;

      enemy.state = 'swooping';
      enemy.swoopProgress = 0;
      enemy.swoopDuration = 2.4 - Math.min(waveRef.current * 0.08, 0.7);

      const sweepDir = enemy.x > CANVAS_WIDTH / 2 ? -1 : 1;
      enemy.swoopCurve = {
        p0: { x: enemy.x, y: enemy.y },
        p1: { x: enemy.x + sweepDir * 170, y: enemy.y + 110 },
        p2: { x: player.x + (Math.random() - 0.5) * 110, y: CANVAS_HEIGHT - 130 },
        p3: { x: enemy.x + sweepDir * 230, y: CANVAS_HEIGHT + 70 },
      };
    }
  }, []);

  // Primary firing action
  const firePlayerLaser = useCallback(() => {
    if (!isPlayingRef.current || isPausedRef.current) return;

    const p = playerRef.current;
    const isRapid = p.rapidFireTimer > 0;
    const isTriple = p.tripleShotTimer > 0;

    p.muzzleFlashTimer = 0.08;

    if (isTriple) {
      Sounds.playAutoShoot(isMutedRef.current, { isRapid: false, isTriple: true });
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
      Sounds.playAutoShoot(isMutedRef.current, { isRapid, isTriple: false });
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

        // Player input movement (Keyboard / Virtual D-Pad + 2D Touch Drag)
        let moveDirX = 0;

        if (touchTargetRef.current !== null) {
          // 2D Touch Drag with exponential smooth pursuit
          const targetX = Math.max(
            player.width / 2 + 10,
            Math.min(CANVAS_WIDTH - player.width / 2 - 10, touchTargetRef.current.x)
          );
          const targetY = Math.max(
            player.height / 2 + 35,
            Math.min(CANVAS_HEIGHT - player.height / 2 - 15, touchTargetRef.current.y)
          );

          const diffX = targetX - player.x;
          const diffY = targetY - player.y;

          if (Math.abs(diffX) > 1) {
            player.x += diffX * Math.min(1, 18 * dt);
            moveDirX = Math.sign(diffX);
          }
          if (Math.abs(diffY) > 1) {
            player.y += diffY * Math.min(1, 18 * dt);
          }
        } else {
          // Keyboard / Mobile D-Pad 4-way movement
          let dx = 0;
          let dy = 0;
          if (keysRef.current.left) dx -= 1;
          if (keysRef.current.right) dx += 1;
          if (keysRef.current.up) dy -= 1;
          if (keysRef.current.down) dy += 1;

          // Diagonal velocity normalization: 1 / sqrt(2) ≈ 0.70710678
          if (dx !== 0 && dy !== 0) {
            dx *= 0.70710678;
            dy *= 0.70710678;
          }

          player.x += dx * player.speed * dt;
          player.y += dy * player.speed * dt;
          moveDirX = dx;
        }

        // Clamping boundaries to prevent flying outside virtual canvas
        // X: [width/2 + 10, CANVAS_WIDTH - width/2 - 10] ([34, 566])
        // Y: [height/2 + 35, CANVAS_HEIGHT - height/2 - 15] ([56, 714])
        player.x = Math.max(player.width / 2 + 10, Math.min(CANVAS_WIDTH - player.width / 2 - 10, player.x));
        player.y = Math.max(player.height / 2 + 35, Math.min(CANVAS_HEIGHT - player.height / 2 - 15, player.y));

        // Smooth flight roll banking angle based on horizontal movement
        const targetTilt = (moveDirX !== 0 ? Math.sign(moveDirX) : 0) * 0.28;
        player.tilt += (targetTilt - player.tilt) * Math.min(1, 14 * dt);

        // Continuous automatic weapon firing
        shootCooldownRef.current -= dt;
        if (shootCooldownRef.current <= 0) {
          if (!isWaveTransitioningRef.current) {
            firePlayerLaser();
          }
          const nextCooldown = player.rapidFireTimer > 0 ? 0.12 : 0.22;
          shootCooldownRef.current = nextCooldown;
        }

        // Powerup timers and screen effects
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

        // Fleet horizontal oscillation & step down (only active during grid fleet waves)
        if (currentWaveTypeRef.current !== 'asteroid_belt' && !bossRef.current.active) {
          fleetStepDownTimerRef.current += dt;
          const speedMultiplier = currentWaveTypeRef.current === 'convoy_sweep' ? 1.38 : 1.0;
          const fleetSpeed = (52 + waveRef.current * 14) * speedMultiplier * fleetDirectionRef.current;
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

          // Swoop attack timer tailored to wave archetype
          swoopTimerRef.current += dt;
          let swoopInterval = Math.max(1.8, 4.8 - waveRef.current * 0.4);
          if (currentWaveTypeRef.current === 'convoy_sweep') {
            swoopInterval = Math.max(1.4, 2.7 - waveRef.current * 0.15);
          } else if (currentWaveTypeRef.current === 'dive_squadron') {
            swoopInterval = Math.max(1.1, 2.0 - waveRef.current * 0.2);
          }

          if (swoopTimerRef.current > swoopInterval) {
            swoopTimerRef.current = 0;
            launchSwoop();
          }

          // UFO Mystery Ship spawn
          ufoTimerRef.current -= dt;
          if (ufoTimerRef.current <= 0) {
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
        }

        // Update Dreadnought Multi-Phase Boss
        const boss = bossRef.current;
        if (boss.active) {
          boss.phaseTimer += dt;

          // Lateral strafe movement
          boss.x += boss.vx * dt;
          if (boss.x - boss.width / 2 < 20) {
            boss.x = 20 + boss.width / 2;
            boss.vx = Math.abs(boss.vx);
          } else if (boss.x + boss.width / 2 > CANVAS_WIDTH - 20) {
            boss.x = CANVAS_WIDTH - 20 - boss.width / 2;
            boss.vx = -Math.abs(boss.vx);
          }

          // Phase Shifts
          // Phase 1 -> Phase 2 (HP <= 66%): Radial Barrage & Escort Drones
          if (boss.phase === 1 && boss.hp <= boss.maxHp * 0.66) {
            boss.phase = 2;
            boss.phaseTimer = 0;
            boss.attackTimer = 0;
            Sounds.playBossSiren(isMutedRef.current);
            screenShakeRef.current = 22;
            spawnExplosion(boss.x - 45, boss.y, '#f59e0b', 25);
            spawnExplosion(boss.x + 45, boss.y, '#f59e0b', 25);
            addFloatingText('PHASE 2: RADIAL BARRAGE!', boss.x, boss.y + 40, '#f59e0b', 1.4);

            // Spawns 2 escort drone interceptors that dive-bomb the player
            const drone1 = createBossEscortDrone(boss.x - 55, boss.y + 20, player.x, player.y, -1);
            const drone2 = createBossEscortDrone(boss.x + 55, boss.y + 20, player.x, player.y, 1);
            enemiesRef.current.push(drone1, drone2);
            Sounds.playSwoopAlarm(isMutedRef.current);
          }
          // Phase 2 -> Phase 3 (HP <= 33%): Enraged Overclocked Void Core
          else if (boss.phase === 2 && boss.hp <= boss.maxHp * 0.33) {
            boss.phase = 3;
            boss.phaseTimer = 0;
            boss.attackTimer = 0;
            // Movement speed +65%
            boss.vx = (boss.vx > 0 ? 1 : -1) * (Math.abs(boss.vx) * 1.65);
            Sounds.playBossSiren(isMutedRef.current);
            screenShakeRef.current = 28;
            spawnExplosion(boss.x, boss.y, '#ef4444', 35);
            addFloatingText('PHASE 3: ENRAGED VOID CORE!', boss.x, boss.y + 40, '#ef4444', 1.5);
          }

          // Attack Logic per Phase
          if (boss.phase === 1) {
            // Phase 1 (100% - 66% HP): Armored Fortress
            // Heavy kinetic cannons firing twin targeted plasma salvos towards player ship; lateral strafe and directional shields
            boss.attackTimer += dt;
            boss.aimWarningTimer = Math.max(0, 0.9 - boss.attackTimer);

            if (boss.attackTimer >= 0.9) {
              boss.attackTimer = 0;
              const leftAngle = Math.atan2(player.y - (boss.y + 36), player.x - (boss.x - 38));
              const rightAngle = Math.atan2(player.y - (boss.y + 36), player.x - (boss.x + 38));
              const speed = 310;
              projectilesRef.current.push(
                {
                  id: `boss_p1_l_${Date.now()}`,
                  x: boss.x - 38,
                  y: boss.y + 36,
                  vx: Math.cos(leftAngle) * speed,
                  vy: Math.sin(leftAngle) * speed,
                  radius: 4.5,
                  color: '#f59e0b',
                  isPlayer: false,
                  damage: 25,
                  angle: leftAngle - Math.PI / 2,
                },
                {
                  id: `boss_p1_r_${Date.now()}`,
                  x: boss.x + 38,
                  y: boss.y + 36,
                  vx: Math.cos(rightAngle) * speed,
                  vy: Math.sin(rightAngle) * speed,
                  radius: 4.5,
                  color: '#f59e0b',
                  isPlayer: false,
                  damage: 25,
                  angle: rightAngle - Math.PI / 2,
                }
              );
            }
          } else if (boss.phase === 2) {
            // Phase 2 (66% - 33% HP): Radial Barrage
            // Central core opens, firing 8-way rotating bullet curtains (omega = 1.8 rad/s); spawns 2 escort drone interceptors
            boss.attackTimer += dt;

            if (boss.attackTimer >= 0.72) {
              boss.attackTimer = 0;
              const omega = 1.8;
              const baseAngle = boss.phaseTimer * omega;
              for (let k = 0; k < 8; k++) {
                const ang = baseAngle + (k * (Math.PI * 2)) / 8;
                const speed = 230;
                projectilesRef.current.push({
                  id: `boss_p2_${Date.now()}_${k}`,
                  x: boss.x,
                  y: boss.y + 38,
                  vx: Math.cos(ang) * speed,
                  vy: Math.sin(ang) * speed,
                  radius: 4.2,
                  color: '#f97316',
                  isPlayer: false,
                  damage: 20,
                  angle: ang - Math.PI / 2,
                });
              }
            }
          } else {
            // Phase 3 (33% - 0% HP): Enraged Overclocked Void Core
            // Movement speed +65%, red engine afterburner flares, sweeping mega-beam laser across bottom quadrant (with 1.2s telegraph warning line) forcing vertical evasion, and high-frequency targeted plasma bursts

            // Red engine afterburner flares
            if (Math.random() < 0.6) {
              particlesRef.current.push({
                x: boss.x - 30 + (Math.random() - 0.5) * 10,
                y: boss.y - boss.height / 2,
                vx: (Math.random() - 0.5) * 35,
                vy: -130 - Math.random() * 90,
                size: 3.5,
                color: '#ef4444',
                alpha: 1,
                life: 0,
                maxLife: 0.28,
                type: 'thrust',
              });
              particlesRef.current.push({
                x: boss.x + 20 + (Math.random() - 0.5) * 10,
                y: boss.y - boss.height / 2,
                vx: (Math.random() - 0.5) * 35,
                vy: -130 - Math.random() * 90,
                size: 3.5,
                color: '#f43f5e',
                alpha: 1,
                life: 0,
                maxLife: 0.28,
                type: 'thrust',
              });
            }

            // Mega-beam laser cycle (period = 4.2s)
            const beamCycle = boss.phaseTimer % 4.2;
            if (beamCycle < 1.2) {
              // 1.2s telegraph warning line
              boss.beamWarning = true;
              boss.beamActive = false;
              boss.beamAngle = Math.sin(boss.phaseTimer * 2.5) * 0.45;
              if (Math.floor(beamCycle * 10) % 3 === 0 && Math.random() < 0.3) {
                Sounds.playSwoopAlarm(isMutedRef.current);
              }
            } else if (beamCycle >= 1.2 && beamCycle < 2.4) {
              // Sweeping mega-beam laser active
              boss.beamWarning = false;
              boss.beamActive = true;
              boss.beamAngle = Math.sin(boss.phaseTimer * 2.5) * 0.45;

              // Check laser collision with player ship (forces vertical evasion)
              if (player.y > boss.y + 35) {
                const beamXAtPlayerY = boss.x + (player.y - (boss.y + 36)) * Math.tan(boss.beamAngle);
                if (Math.abs(player.x - beamXAtPlayerY) < 22 + player.width / 2) {
                  if (player.invulnerableTimer <= 0) {
                    player.invulnerableTimer = 1.4;
                    screenShakeRef.current = 18;
                    Sounds.playPlayerHit(isMutedRef.current);
                    spawnExplosion(player.x, player.y, '#ef4444', 20);
                    if (player.shield > 0) {
                      player.shield = Math.max(0, player.shield - 50);
                      addFloatingText('MEGA-BEAM HIT! -50 SHIELD', player.x, player.y - 30, '#ef4444', 1.3);
                    } else {
                      player.lives -= 1;
                      player.shield = 100;
                      addFloatingText('CRITICAL DAMAGE!', player.x, player.y - 30, '#f43f5e', 1.4);
                      if (player.lives <= 0) {
                        Sounds.playGameOver(isMutedRef.current);
                        isPlayingRef.current = false;
                        setHudState((prev) => ({ ...prev, status: 'GAME_OVER' }));
                      }
                    }
                  }
                }
              }
            } else {
              boss.beamWarning = false;
              boss.beamActive = false;
            }

            // High-frequency targeted plasma bursts
            boss.attackTimer += dt;
            if (boss.attackTimer >= 0.42) {
              boss.attackTimer = 0;
              const angle = Math.atan2(player.y - (boss.y + 38), player.x - boss.x);
              const speed = 380;
              projectilesRef.current.push({
                id: `boss_p3_${Date.now()}`,
                x: boss.x,
                y: boss.y + 38,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                radius: 4.8,
                color: '#f43f5e',
                isPlayer: false,
                damage: 28,
                angle: angle - Math.PI / 2,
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
            enemy.swoopProgress += dt / enemy.swoopDuration;

            if (enemy.swoopCurve) {
              const t = Math.min(1, enemy.swoopProgress);
              const c = enemy.swoopCurve;
              enemy.x = sampleBezier(c.p0.x, c.p1.x, c.p2.x, c.p3.x, t);
              enemy.y = sampleBezier(c.p0.y, c.p1.y, c.p2.y, c.p3.y, t);

              // Parametric cubic Bézier tangent derivative: B'(t) = 3(1-t)^2(P1-P0) + 6(1-t)t(P2-P1) + 3t^2(P3-P2)
              const vx = sampleBezierTangent(c.p0.x, c.p1.x, c.p2.x, c.p3.x, t);
              const vy = sampleBezierTangent(c.p0.y, c.p1.y, c.p2.y, c.p3.y, t);
              // Tangent-derived orientation angle: θ(t) = atan2(B'y, B'x) - π/2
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
              // Transition smoothly to returning state (wrap around to top ceiling)
              enemy.state = 'returning';
              enemy.y = -35;
              enemy.x = Math.max(30, Math.min(CANVAS_WIDTH - 30, enemy.x));
              enemy.swoopProgress = 0;
            }
          } else if (enemy.state === 'returning') {
            let targetX = CANVAS_WIDTH / 2 + enemy.formationOffsetX + fleetOffsetXRef.current;
            let targetY = enemy.formationOffsetY + fleetOffsetYRef.current;

            if (bossRef.current.active) {
              targetX = bossRef.current.x + enemy.formationOffsetX;
              targetY = bossRef.current.y + enemy.formationOffsetY;
            }

            const dx = targetX - enemy.x;
            const dy = targetY - enemy.y;
            const dist = Math.hypot(dx, dy);

            if (dist > 12) {
              const speed = Math.min(380, 140 + dist * 3.2);
              enemy.x += (dx / dist) * speed * dt;
              enemy.y += (dy / dist) * speed * dt;
              enemy.angle = Math.atan2(dy, dx) - Math.PI / 2;
            } else {
              if (bossRef.current.active) {
                // Re-launch escort drone dive-bomb swoop towards player
                enemy.state = 'swooping';
                enemy.swoopProgress = 0;
                enemy.swoopDuration = 2.4;
                enemy.swoopCurve = {
                  p0: { x: enemy.x, y: enemy.y },
                  p1: { x: enemy.x + (enemy.formationOffsetX < 0 ? -90 : 90), y: enemy.y + 60 },
                  p2: { x: player.x, y: player.y - 60 },
                  p3: { x: enemy.formationOffsetX < 0 ? 80 : CANVAS_WIDTH - 80, y: CANVAS_HEIGHT + 60 },
                };
              } else {
                // Snap to formation slot only when within 10px! Zero teleportation!
                enemy.x = targetX;
                enemy.y = targetY;
                enemy.angle = 0;
                enemy.state = 'in_formation';
              }
            }
          }

          // Check if enemies in formation reached Earth defense baseline
          if (enemy.state === 'in_formation' && enemy.y >= ORBITAL_DEFENSE_Y && enemy.type !== 'mothership') {
            player.lives = 0;
            Sounds.playPlayerHit(isMutedRef.current);
            Sounds.playGameOver(isMutedRef.current);
            isPlayingRef.current = false;
            setHudState((prev) => ({ ...prev, status: 'GAME_OVER' }));
            break;
          }
        }

        // Update Asteroid Hazards & Player-Asteroid Collisions
        for (let i = asteroidsRef.current.length - 1; i >= 0; i--) {
          const ast = asteroidsRef.current[i];
          ast.x += ast.vx * dt;
          ast.y += ast.vy * dt;
          ast.angle += ast.rotationSpeed * dt;

          // Lateral boundary bouncing
          if (ast.x - ast.radius < 10 && ast.vx < 0) {
            ast.x = 10 + ast.radius;
            ast.vx = Math.abs(ast.vx);
          } else if (ast.x + ast.radius > CANVAS_WIDTH - 10 && ast.vx > 0) {
            ast.x = CANVAS_WIDTH - 10 - ast.radius;
            ast.vx = -Math.abs(ast.vx);
          }

          // Screen bottom wrap: re-enters from top to ensure hazard persistence until destroyed
          if (ast.y > CANVAS_HEIGHT + ast.radius + 25) {
            ast.y = -ast.radius - 20 - Math.random() * 40;
            ast.x = ast.radius + 20 + Math.random() * (CANVAS_WIDTH - 2 * ast.radius - 40);
            ast.vy = Math.max(70, Math.abs(ast.vy));
          }

          // Collision with Player Ship
          const distToPlayer = Math.hypot(ast.x - player.x, ast.y - player.y);
          const playerRadius = player.width / 2.6;
          if (distToPlayer < playerRadius + ast.radius) {
            const shake = ast.tier === 'large' ? 18 : ast.tier === 'medium' ? 14 : 10;
            const dmg = ast.tier === 'large' ? 60 : ast.tier === 'medium' ? 35 : 20;

            // Split or shatter the asteroid on physical collision
            const splits = splitAsteroid(ast);
            asteroidsRef.current.splice(i, 1);
            asteroidsRef.current.push(...splits);
            killsRef.current += 1; // Strict anti-cheat compliance
            spawnExplosion(ast.x, ast.y, ast.color, ast.tier === 'large' ? 24 : ast.tier === 'medium' ? 16 : 10);
            Sounds.playAsteroidBreak(isMutedRef.current);

            if (player.invulnerableTimer <= 0) {
              screenShakeRef.current = shake;
              Sounds.playPlayerHit(isMutedRef.current);
              if (player.shield > 0) {
                player.shield = Math.max(0, player.shield - dmg);
                addFloatingText(`SHIELD -${dmg}`, player.x, player.y - 30, '#ef4444', 1.1);
              } else {
                player.lives -= 1;
                player.shield = 50;
                player.invulnerableTimer = 2.0;
                addFloatingText('HULL BREACH!', player.x, player.y - 30, '#f43f5e', 1.3);
                if (player.lives <= 0) {
                  isPlayingRef.current = false;
                  Sounds.playGameOver(isMutedRef.current);
                  setHudState((prev) => ({ ...prev, status: 'GAME_OVER' }));
                  break;
                }
              }
            }
            continue;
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
                // Phase 1 directional armor shield absorbs 20%
                const dmgMult = boss.phase === 1 && p.y >= boss.y ? 8 : 10;
                boss.hp -= p.damage * dmgMult;
                hit = true;
                Sounds.playEnemyHit(isMutedRef.current);
                spawnExplosion(p.x, p.y, boss.phase === 3 ? '#ef4444' : '#f59e0b', 5);

                if (boss.hp <= 0) {
                  handleBossDefeat();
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

            // Check Asteroid hits
            if (!hit) {
              for (let j = asteroidsRef.current.length - 1; j >= 0; j--) {
                const ast = asteroidsRef.current[j];
                const maxDist = ast.radius + p.radius;
                // Broad-phase AABB bounding rejection
                const dx = Math.abs(p.x - ast.x);
                if (dx > maxDist) continue;
                const dy = Math.abs(p.y - ast.y);
                if (dy > maxDist) continue;

                // Exact squared distance
                if (dx * dx + dy * dy <= maxDist * maxDist) {
                  hit = true;
                  ast.hp -= p.damage;
                  Sounds.playEnemyHit(isMutedRef.current);
                  spawnExplosion(p.x, p.y, ast.color, 6);

                  if (ast.hp <= 0) {
                    const splits = splitAsteroid(ast);
                    asteroidsRef.current.splice(j, 1);
                    asteroidsRef.current.push(...splits);

                    killsRef.current += 1; // Strict anti-cheat increment
                    comboRef.current += 1;
                    comboTimerRef.current = 2.5;
                    const mult = Math.min(5, 1 + Math.floor(comboRef.current / 4));
                    const pointsEarned = ast.scoreValue * mult;
                    scoreRef.current += pointsEarned;

                    Sounds.playAsteroidBreak(isMutedRef.current);
                    spawnExplosion(ast.x, ast.y, ast.color, ast.tier === 'large' ? 24 : ast.tier === 'medium' ? 16 : 10);
                    addFloatingText(
                      mult > 1 ? `+${pointsEarned} (x${mult})` : `+${pointsEarned}`,
                      ast.x,
                      ast.y,
                      mult > 1 ? '#fbbf24' : '#38bdf8',
                      mult > 1 ? 1.25 : 1.0
                    );

                    // Chance to drop powerup
                    if (Math.random() < 0.10) {
                      const types: PowerUpType[] = ['triple', 'rapid', 'shield', 'emp', 'life'];
                      const chosenType = types[Math.floor(Math.random() * types.length)];
                      let color = '#38bdf8';
                      let label = 'TRIPLE';
                      if (chosenType === 'rapid') { color = '#fbbf24'; label = 'RAPID'; }
                      else if (chosenType === 'shield') { color = '#22c55e'; label = 'SHIELD'; }
                      else if (chosenType === 'emp') { color = '#a855f7'; label = 'EMP'; }
                      else if (chosenType === 'life') { color = '#f43f5e'; label = 'LIFE'; }

                      powerUpsRef.current.push({
                        id: `p_ast_${Date.now()}_${j}`,
                        x: ast.x,
                        y: ast.y,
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

        // Check Wave Clear (both alien fleet and asteroid hazard field must be eliminated)
        if (
          enemiesRef.current.length === 0 &&
          asteroidsRef.current.length === 0 &&
          !boss.active &&
          !isWaveTransitioningRef.current
        ) {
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
            waveType: currentWaveTypeRef.current,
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
            bossHealth: bossRef.current.active
              ? {
                  visible: true,
                  hp: Math.max(0, bossRef.current.hp),
                  maxHp: bossRef.current.maxHp,
                  phase: bossRef.current.phase,
                  name: bossRef.current.name,
                }
              : null,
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
      ctx.moveTo(0, ORBITAL_DEFENSE_Y);
      ctx.lineTo(CANVAS_WIDTH, ORBITAL_DEFENSE_Y);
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

      // Draw Boss Dreadnought Warship (Multi-Phase Visuals)
      const boss = bossRef.current;
      if (boss.active) {
        // 1. Sweeping Mega-Beam Telegraph Warning Line
        if (boss.beamWarning) {
          ctx.save();
          ctx.strokeStyle = 'rgba(239, 68, 68, 0.65)';
          ctx.lineWidth = 1.8;
          ctx.setLineDash([8, 6]);
          ctx.beginPath();
          ctx.moveTo(boss.x, boss.y + 36);
          const targetBeamX = boss.x + (CANVAS_HEIGHT - (boss.y + 36)) * Math.tan(boss.beamAngle);
          ctx.lineTo(targetBeamX, CANVAS_HEIGHT);
          ctx.stroke();
          ctx.setLineDash([]);

          // Warning reticle at bottom impact
          ctx.strokeStyle = '#ef4444';
          ctx.beginPath();
          ctx.arc(targetBeamX, CANVAS_HEIGHT - 25, 14, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // 2. Sweeping Mega-Beam Laser (Searing Full-Quadrant Pillar)
        if (boss.beamActive) {
          ctx.save();
          const targetBeamX = boss.x + (CANVAS_HEIGHT - (boss.y + 36)) * Math.tan(boss.beamAngle);
          const beamWidth = 28;

          // Outer Neon Glow Aura
          ctx.strokeStyle = 'rgba(239, 68, 68, 0.4)';
          ctx.lineWidth = beamWidth + 16;
          ctx.beginPath();
          ctx.moveTo(boss.x, boss.y + 36);
          ctx.lineTo(targetBeamX, CANVAS_HEIGHT);
          ctx.stroke();

          // Main Laser Beam
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = beamWidth;
          ctx.beginPath();
          ctx.moveTo(boss.x, boss.y + 36);
          ctx.lineTo(targetBeamX, CANVAS_HEIGHT);
          ctx.stroke();

          // White-Hot High-Energy Core
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 10;
          ctx.beginPath();
          ctx.moveTo(boss.x, boss.y + 36);
          ctx.lineTo(targetBeamX, CANVAS_HEIGHT);
          ctx.stroke();
          ctx.restore();
        }

        // Boss Aim Warning Sightlines for Phase 1 twin kinetic cannons
        if (boss.phase === 1 && boss.aimWarningTimer < 0.3) {
          ctx.save();
          ctx.strokeStyle = 'rgba(245, 158, 11, 0.45)';
          ctx.lineWidth = 1;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(boss.x - 38, boss.y + 36);
          ctx.lineTo(playerRef.current.x, playerRef.current.y);
          ctx.moveTo(boss.x + 38, boss.y + 36);
          ctx.lineTo(playerRef.current.x, playerRef.current.y);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }

        // 3. Render Dreadnought Warship Hull
        ctx.save();
        ctx.translate(boss.x, boss.y);
        const isEnraged = boss.phase === 3;
        const mainColor = isEnraged ? '#ef4444' : '#f59e0b';

        if (!isEco) {
          ctx.shadowColor = mainColor;
          ctx.shadowBlur = isEnraged ? 22 : 16;
        }

        // Heavy Warship Chassis (Solid Stone Black)
        ctx.fillStyle = isEnraged ? '#2a0a0a' : '#1c1917';
        ctx.strokeStyle = mainColor;
        ctx.lineWidth = isEnraged ? 3 : 2.5;

        // Multi-segment armored hull
        ctx.beginPath();
        ctx.moveTo(-boss.width / 2, -boss.height / 2);
        ctx.lineTo(boss.width / 2, -boss.height / 2);
        ctx.lineTo(boss.width / 2 - 20, boss.height / 2);
        ctx.lineTo(0, boss.height / 2 + 20);
        ctx.lineTo(-boss.width / 2 + 20, boss.height / 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Phase 1: Directional Armor / Front Kinetic Barrier
        if (boss.phase === 1) {
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.75)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, boss.height / 2 + 6, 52, 0.25, Math.PI - 0.25);
          ctx.stroke();
        }

        // Gun Batteries on Sponsons
        ctx.fillStyle = isEnraged ? '#dc2626' : '#d97706';
        ctx.fillRect(-boss.width / 2 + 12, -boss.height / 2 + 10, 14, 25);
        ctx.fillRect(boss.width / 2 - 26, -boss.height / 2 + 10, 14, 25);

        // Giant Exhaust Ports with Afterburners
        const bossPlume = (isEnraged ? 24 : 12) + Math.random() * (isEnraged ? 16 : 8);
        ctx.fillStyle = isEnraged ? '#f43f5e' : '#ef4444';
        ctx.fillRect(-30, -boss.height / 2 - bossPlume, 10, bossPlume);
        ctx.fillRect(20, -boss.height / 2 - bossPlume, 10, bossPlume);

        // Central Reactor Core
        const pulse = 1 + Math.sin(timestamp * (isEnraged ? 0.022 : 0.009)) * (isEnraged ? 0.35 : 0.2);
        ctx.fillStyle = isEnraged ? '#f43f5e' : boss.phase === 2 ? '#f59e0b' : '#ef4444';
        ctx.beginPath();
        ctx.arc(0, 4, (isEnraged ? 20 : 16) * pulse, 0, Math.PI * 2);
        ctx.fill();

        // Phase 2: Rotating 8-spoke reactor emitter
        if (boss.phase === 2) {
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 2;
          const rotAngle = timestamp * 0.003;
          for (let sp = 0; sp < 8; sp++) {
            const a = rotAngle + (sp * Math.PI) / 4;
            ctx.beginPath();
            ctx.moveTo(0, 4);
            ctx.lineTo(Math.cos(a) * 22, 4 + Math.sin(a) * 22);
            ctx.stroke();
          }
        }

        ctx.restore();
        // Notice: In-canvas health bar at top removed completely
        // so it never occludes or collides visually when player ship ascends to y < 80!
      }

      // Draw Asteroids (100% Solid Color Palette, Zero Gradients, precomputed vertices)
      asteroidsRef.current.forEach((ast) => {
        ctx.save();
        ctx.translate(ast.x, ast.y);
        ctx.rotate(ast.angle);

        if (!isEco) {
          ctx.shadowColor = ast.color;
          ctx.shadowBlur = ast.tier === 'large' ? 10 : ast.tier === 'medium' ? 7 : 4;
        }

        ctx.fillStyle = '#0f172a'; // Solid dark slate hull
        ctx.strokeStyle = ast.color; // High-contrast glowing neon rim
        ctx.lineWidth = ast.tier === 'large' ? 2.2 : ast.tier === 'medium' ? 1.8 : 1.4;

        // Draw irregular polygon from precomputed vertices
        ctx.beginPath();
        const verts = ast.vertices;
        if (verts.length > 0) {
          ctx.moveTo(verts[0].x, verts[0].y);
          for (let v = 1; v < verts.length; v++) {
            ctx.lineTo(verts[v].x, verts[v].y);
          }
          ctx.closePath();
        }
        ctx.fill();
        ctx.stroke();

        // Inner structural facets for retro mechanical geometric depth
        if (verts.length >= 6) {
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.moveTo(verts[0].x * 0.45, verts[0].y * 0.45);
          ctx.lineTo(verts[Math.floor(verts.length / 3)].x * 0.45, verts[Math.floor(verts.length / 3)].y * 0.45);
          ctx.lineTo(verts[Math.floor((2 * verts.length) / 3)].x * 0.45, verts[Math.floor((2 * verts.length) / 3)].y * 0.45);
          ctx.closePath();
          ctx.stroke();
        }

        ctx.restore();
      });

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
  }, [initStars, firePlayerLaser, launchSwoop, spawnWave, collectPowerUp, addFloatingText, spawnExplosion, handleBossDefeat]);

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
    currentWaveTypeRef.current = 'classic_grid';
    asteroidsRef.current = [];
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
    shootCooldownRef.current = 0.10;
    bossRef.current.active = false;
    bossRef.current.beamActive = false;
    bossRef.current.beamWarning = false;
    spawnWave(1);

    setHudState((prev) => ({
      ...prev,
      status: 'PLAYING',
      score: 0,
      wave: 1,
      waveType: 'classic_grid',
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
      bossHealth: null,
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
      } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        keysRef.current.up = true;
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        keysRef.current.down = true;
      } else if (e.code === 'Space') {
        e.preventDefault();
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
      } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        keysRef.current.up = false;
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        keysRef.current.down = false;
      }
    };

    const handleBlur = () => {
      keysRef.current.left = false;
      keysRef.current.right = false;
      keysRef.current.up = false;
      keysRef.current.down = false;
      keysRef.current.fire = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [triggerEmp, togglePause]);

  // Touch handlers for mobile 2D drag
  const handleTouchMove = useCallback((
    clientX: number,
    clientY: number,
    rectLeft: number,
    rectTop: number,
    rectWidth: number,
    rectHeight: number
  ) => {
    if (rectWidth <= 0 || rectHeight <= 0) return;
    const scaleX = CANVAS_WIDTH / rectWidth;
    const scaleY = CANVAS_HEIGHT / rectHeight;
    touchTargetRef.current = {
      x: (clientX - rectLeft) * scaleX,
      y: (clientY - rectTop) * scaleY,
    };
  }, []);

  const handleTouchEnd = useCallback(() => {
    touchTargetRef.current = null;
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
      setMoveUp: (active: boolean) => { keysRef.current.up = active; },
      setMoveDown: (active: boolean) => { keysRef.current.down = active; },
      /** @deprecated Continuous auto-firing is active during combat; manual setFire is a backwards-compatible no-op. */
      setFire: () => { /* no-op */ },
      getDuration: () => (gameStartTimeRef.current === 0 ? 0 : Math.max(1, Math.round((Date.now() - gameStartTimeRef.current) / 1000))),
    },
    getActionLog: useCallback(() => actionLogRef.current, []),
  };
}
