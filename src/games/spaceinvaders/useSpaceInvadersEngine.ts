'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import {
  SpaceInvadersState,
  PlayerShip,
  Enemy,
  EnemyType,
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
  SectorInfo,
  LEVELS_PER_LOOP,
} from './types';
import * as Sounds from './sounds';
import { isTypingTarget } from '@/lib/keyTargets';

export const CANVAS_WIDTH = 600;
export const CANVAS_HEIGHT = 750;

export function getLoopNumber(level: number): number {
  return Math.floor(Math.max(0, level - 1) / LEVELS_PER_LOOP) + 1;
}

export function getSectorInfo(level: number): SectorInfo {
  const sectorIdx = (Math.floor(Math.max(0, level - 1) / 10) % 5) + 1;
  if (sectorIdx === 1) {
    return { sector: 1, name: 'ORBITAL FRONTIER', accentColor: '#38bdf8', secondaryColor: '#22d3ee' };
  }
  if (sectorIdx === 2) {
    return { sector: 2, name: 'SOLAR FORGE', accentColor: '#fbbf24', secondaryColor: '#f59e0b' };
  }
  if (sectorIdx === 3) {
    return { sector: 3, name: 'CRIMSON NEBULA', accentColor: '#f43f5e', secondaryColor: '#ec4899' };
  }
  if (sectorIdx === 4) {
    return { sector: 4, name: 'QUANTUM RIFT', accentColor: '#a855f7', secondaryColor: '#818cf8' };
  }
  return { sector: 5, name: 'VOID CITADEL', accentColor: '#22c55e', secondaryColor: '#f43f5e' };
}

export function createPowerUpDrop(x: number, y: number, chosenType: PowerUpType, vy = 90): PowerUp {
  let color = '#38bdf8';
  let label = 'TRIPLE';
  if (chosenType === 'rapid') {
    color = '#fbbf24';
    label = 'RAPID';
  } else if (chosenType === 'speed') {
    color = '#2dd4bf';
    label = 'SPD';
  } else if (chosenType === 'shield') {
    color = '#22c55e';
    label = 'SHIELD';
  } else if (chosenType === 'emp') {
    color = '#a855f7';
    label = 'HYPER';
  } else if (chosenType === 'life') {
    color = '#f43f5e';
    label = 'LIFE';
  }

  return {
    id: `pow_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    x,
    y,
    vy,
    type: chosenType,
    color,
    label,
    bobTimer: Math.random() * 5,
  };
}

export function rollWeightedPowerUp(lives: number, maxLives: number): PowerUpType {
  // Tiered probability weights:
  // triple: 26%, rapid: 24%, speed: 18%, shield: 16% (+6% at max lives), hyper laser (emp): 10%, life: 6%
  const lifeWeight = lives >= maxLives ? 0 : 6;
  const shieldWeight = lives >= maxLives ? 22 : 16;
  const table: Array<{ type: PowerUpType; weight: number }> = [
    { type: 'triple', weight: 26 },
    { type: 'rapid', weight: 24 },
    { type: 'speed', weight: 18 },
    { type: 'shield', weight: shieldWeight },
    { type: 'emp', weight: 10 },
    { type: 'life', weight: lifeWeight },
  ];

  let roll = Math.random() * 100;
  for (const entry of table) {
    roll -= entry.weight;
    if (roll <= 0) return entry.type;
  }
  return 'triple';
}

function getEnemyStats(type: EnemyType, sector: number, loop: number): { hp: number; points: number; color: string } {
  const sectorColors = ['#22d3ee', '#fbbf24', '#f43f5e', '#a855f7', '#22c55e'];
  const baseAccent = sectorColors[Math.min(4, Math.max(0, sector - 1))];
  const loopHpBonus = Math.max(0, loop - 1);

  switch (type) {
    case 'scout':
      return {
        hp: (sector >= 5 ? 3 : sector >= 3 ? 2 : 1) + loopHpBonus,
        points: 120 + (sector - 1) * 25 + loopHpBonus * 40,
        color: sector === 1 ? '#22d3ee' : baseAccent,
      };
    case 'cruiser':
      return {
        hp: (sector >= 5 ? 4 : sector >= 4 ? 3 : sector >= 2 ? 2 : 1) + loopHpBonus,
        points: 150 + (sector - 1) * 35 + loopHpBonus * 50,
        color: '#fbbf24',
      };
    case 'bastion':
      return {
        hp: 3 + sector + loopHpBonus * 2,
        points: 260 + (sector - 1) * 50 + loopHpBonus * 80,
        color: '#3b82f6',
      };
    case 'bomber':
      return {
        hp: 2 + Math.floor(sector / 2) + loopHpBonus,
        points: 220 + (sector - 1) * 45 + loopHpBonus * 65,
        color: '#f97316',
      };
    case 'sniper':
      return {
        hp: 2 + Math.floor(sector / 2) + loopHpBonus,
        points: 240 + (sector - 1) * 50 + loopHpBonus * 75,
        color: '#c084fc',
      };
    case 'dreadnought':
    default:
      return {
        hp: 1 + sector + loopHpBonus * 2,
        points: 200 + (sector - 1) * 45 + loopHpBonus * 70,
        color: '#ec4899',
      };
  }
}

function buildFormationEnemies(waveNum: number, waveType: WaveType, sector: SectorInfo, loop: number): Enemy[] {
  const slots: Array<{
    x: number;
    y: number;
    row: number;
    col: number;
    type: EnemyType;
    sinePhase?: number;
    orbitRadius?: number;
    orbitAngle?: number;
    orbitSpeed?: number;
  }> = [];
  const s = sector.sector;

  const pickBackliner = (idx: number): EnemyType => {
    if (s >= 4 && idx % 3 === 0) return 'sniper';
    if (s >= 3 && idx % 2 === 0) return 'bomber';
    if (s >= 2 && idx % 4 === 1) return 'bastion';
    return idx % 2 === 0 ? 'dreadnought' : 'cruiser';
  };

  if (waveType === 'ring_vortex') {
    // Two concentric rotating orbital rings (outer + inner counter-rotating)
    const outerCount = 14;
    const innerCount = 8;
    for (let i = 0; i < outerCount; i++) {
      const ang = (Math.PI * 2 * i) / outerCount;
      const r = 175;
      const type: EnemyType = i % 3 === 0 ? (s >= 2 ? 'bastion' : 'dreadnought') : 'scout';
      slots.push({
        x: CANVAS_WIDTH / 2 + Math.cos(ang) * r,
        y: 215 + Math.sin(ang) * (r * 0.52),
        row: 0,
        col: i,
        type,
        orbitRadius: r,
        orbitAngle: ang,
        orbitSpeed: 0.72 + s * 0.08,
      });
    }
    for (let i = 0; i < innerCount; i++) {
      const ang = (Math.PI * 2 * i) / innerCount;
      const r = 92;
      const type: EnemyType = i % 2 === 0 ? (s >= 3 ? 'bomber' : 'cruiser') : s >= 2 ? 'sniper' : 'cruiser';
      slots.push({
        x: CANVAS_WIDTH / 2 + Math.cos(ang) * r,
        y: 215 + Math.sin(ang) * (r * 0.52),
        row: 1,
        col: i,
        type,
        orbitRadius: r,
        orbitAngle: ang,
        orbitSpeed: -(0.95 + s * 0.1),
      });
    }
  } else if (waveType === 'sniper_corridor') {
    // Snipers along high perimeter + Bastion shield blocks
    for (let c = 0; c < 7; c++) {
      slots.push({ x: 96 + c * 68, y: 78, row: 0, col: c, type: c % 2 === 0 ? 'sniper' : 'cruiser' });
    }
    for (let c = 0; c < 5; c++) {
      slots.push({ x: 132 + c * 84, y: 136, row: 1, col: c, type: c % 2 === 0 ? 'bastion' : 'bomber' });
    }
    for (let r = 2; r < 4; r++) {
      [76, 130, CANVAS_WIDTH - 130, CANVAS_WIDTH - 76].forEach((x, idx) => {
        slots.push({ x, y: 140 + (r - 1) * 52, row: r, col: idx, type: r === 2 ? 'sniper' : 'scout' });
      });
    }
  } else if (waveType === 'fortress_wall') {
    // Heavy frontline shield wall guarding artillery backline
    const cols = 8;
    const cellW = 56;
    const startX = (CANVAS_WIDTH - (cols - 1) * cellW) / 2;
    for (let c = 0; c < cols; c++) {
      slots.push({ x: startX + c * cellW, y: 80, row: 0, col: c, type: c % 2 === 0 ? 'sniper' : 'dreadnought' });
      slots.push({ x: startX + c * cellW, y: 126, row: 1, col: c, type: c % 3 === 1 ? 'bomber' : 'cruiser' });
      slots.push({ x: startX + c * cellW, y: 174, row: 2, col: c, type: c % 2 === 0 ? 'bastion' : 'cruiser' });
    }
  } else if (waveType === 'splitter_hive') {
    // Dense bomber & scout hive
    const rows = 4;
    const cols = 7;
    const cellW = 62;
    const cellH = 44;
    const startX = (CANVAS_WIDTH - (cols - 1) * cellW) / 2;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const type: EnemyType = r <= 1 ? 'bomber' : (r + c) % 2 === 0 ? 'scout' : 'cruiser';
        slots.push({ x: startX + c * cellW, y: 80 + r * cellH, row: r, col: c, type });
      }
    }
  } else if (waveType === 'meteor_crossfire') {
    // Fast raider escort paired with diagonal asteroid storm (asteroids added in spawnWave)
    for (let i = 0; i < 12; i++) {
      const col = i % 6;
      const row = Math.floor(i / 6);
      slots.push({
        x: 115 + col * 74,
        y: 84 + row * 48,
        row,
        col,
        type: row === 0 ? (col % 2 === 0 ? 'sniper' : 'cruiser') : 'scout',
      });
    }
  } else if (waveType === 'v_wedge') {
    // Classic Chicken Invaders / Galaga chevron V-formation
    const cols = 9;
    const cellW = 52;
    const startX = (CANVAS_WIDTH - (cols - 1) * cellW) / 2;
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < cols; c++) {
        const distFromCenter = Math.abs(c - 4);
        if (distFromCenter < r - 1) continue;
        if (r === 4 && distFromCenter < 3) continue;
        const x = startX + c * cellW;
        const y = 78 + r * 38 + (4 - distFromCenter) * 18;
        let type: EnemyType = 'scout';
        if (distFromCenter === 0 && r === 0) type = s >= 2 ? 'bastion' : 'dreadnought';
        else if (r <= 1) type = pickBackliner(c + r);
        else if (r === 2) type = 'cruiser';
        slots.push({ x, y, row: r, col: c, type });
      }
    }
  } else if (waveType === 'diamond_fortress') {
    // Armored perimeter around elite core
    const rows = [1, 3, 5, 7, 5, 3];
    const cellW = 52;
    const cellH = 38;
    rows.forEach((count, r) => {
      const rowStartX = CANVAS_WIDTH / 2 - ((count - 1) * cellW) / 2;
      for (let c = 0; c < count; c++) {
        const isEdge = c === 0 || c === count - 1 || r === 0 || r === rows.length - 1;
        let type: EnemyType = 'cruiser';
        if (r === rows.length - 1 || (isEdge && s >= 2)) {
          type = s >= 2 ? 'bastion' : 'dreadnought';
        } else if (!isEdge) {
          type = pickBackliner(r * 3 + c);
        } else {
          type = 'scout';
        }
        slots.push({
          x: rowStartX + c * cellW,
          y: 74 + r * cellH,
          row: r,
          col: c,
          type,
        });
      }
    });
  } else if (waveType === 'twin_columns') {
    // Two flanking battle wings leaving an open center lane
    const cellW = 48;
    const cellH = 44;
    for (let side = 0; side < 2; side++) {
      const baseX = side === 0 ? 78 : CANVAS_WIDTH - 78 - 2 * cellW;
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 3; c++) {
          let type: EnemyType = 'scout';
          if (r === 0) type = pickBackliner(side + c);
          else if (r <= 2) type = c === 1 ? 'bomber' : 'cruiser';
          else if (r === 4) type = s >= 2 ? 'bastion' : 'dreadnought';
          if (s === 1 && type === 'bomber') type = 'cruiser';
          slots.push({
            x: baseX + c * cellW,
            y: 80 + r * cellH,
            row: r,
            col: side * 3 + c,
            type,
          });
        }
      }
    }
  } else if (waveType === 'sine_serpent') {
    // Winding S-curve convoy across the upper combat arena
    const total = 24;
    for (let i = 0; i < total; i++) {
      const row = Math.floor(i / 8);
      const col = i % 8;
      const x = 90 + col * 60;
      const y = 92 + row * 56 + Math.sin(col * 0.85 + row) * 20;
      let type: EnemyType = row === 0 ? pickBackliner(i) : row === 1 ? 'cruiser' : 'scout';
      if (s === 1 && (type === 'bomber' || type === 'sniper' || type === 'bastion')) {
        type = row === 0 ? 'dreadnought' : 'cruiser';
      }
      slots.push({ x, y, row, col, type, sinePhase: col * 0.7 + row * 1.1 });
    }
  } else if (waveType === 'swarm_ambush') {
    // High-density staggered interceptor swarm
    const rows = 4;
    const cols = 9;
    const cellW = 52;
    const cellH = 42;
    const startX = (CANVAS_WIDTH - (cols - 1) * cellW) / 2;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const staggerX = r % 2 === 1 ? 14 : -14;
        const type: EnemyType =
          r === 0
            ? pickBackliner(c)
            : r === 1 && s >= 3 && c % 3 === 1
            ? 'bomber'
            : r <= 2
            ? 'scout'
            : 'cruiser';
        slots.push({
          x: startX + c * cellW + staggerX,
          y: 78 + r * cellH,
          row: r,
          col: c,
          type,
        });
      }
    }
  } else {
    // classic_grid, convoy_sweep, dive_squadron
    const rows = 5;
    const cols = 8;
    const cellWidth = 54;
    const cellHeight = 44;
    const startX = (CANVAS_WIDTH - cols * cellWidth) / 2 + cellWidth / 2;
    const startY = 82;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        let type: EnemyType = 'scout';
        if (r === 0) {
          type = s >= 4 && c % 3 === 1 ? 'sniper' : 'scout';
        } else if (r === 1 || r === 2) {
          type = s >= 3 && (r + c) % 4 === 0 ? 'bomber' : 'cruiser';
        } else {
          type = s >= 2 && r === 4 && c % 3 === 1 ? 'bastion' : 'dreadnought';
        }
        slots.push({
          x: startX + c * cellWidth,
          y: startY + r * cellHeight,
          row: r,
          col: c,
          type,
        });
      }
    }
  }

  return slots.map((slot, idx) => {
    const stats = getEnemyStats(slot.type, s, loop);
    return {
      id: `inv_${waveNum}_${idx}_${Date.now()}`,
      type: slot.type,
      x: slot.x,
      y: slot.y,
      width: slot.type === 'bastion' ? 40 : 36,
      height: slot.type === 'bastion' ? 32 : 30,
      hp: stats.hp,
      maxHp: stats.hp,
      points: stats.points,
      color: stats.color,
      gridRow: slot.row,
      gridCol: slot.col,
      formationOffsetX: slot.x - CANVAS_WIDTH / 2,
      formationOffsetY: slot.y,
      state: 'in_formation',
      swoopProgress: 0,
      swoopDuration: Math.max(1.3, (waveType === 'dive_squadron' || waveType === 'swarm_ambush' ? 1.85 : 2.2) - (loop - 1) * 0.12),
      shootTimer: 0.5 + Math.random() * 2.5,
      shootInterval: Math.max(1.25, 4.6 - waveNum * 0.04 + Math.random() * 1.6),
      angle: 0,
      hitFlashTimer: 0,
      sniperCharge: 0,
      sinePhase: slot.sinePhase,
      orbitRadius: slot.orbitRadius,
      orbitAngle: slot.orbitAngle,
      orbitSpeed: slot.orbitSpeed,
    };
  });
}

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
  const divergenceDeg = parent.tier === 'large' ? 32 : 40;
  const divergenceRad = (divergenceDeg * Math.PI) / 180;

  const currentSpeed = Math.max(90, Math.hypot(parent.vx, parent.vy));
  // Anchor base angle to downwards vector (vy >= 80) so fragments always travel toward the combat zone
  const safeVy = Math.max(80, Math.abs(parent.vy) || 90);
  const currentAngle = Math.atan2(safeVy, parent.vx);
  const speedBoost = 1.15;

  const angle1 = currentAngle + divergenceRad;
  const angle2 = currentAngle - divergenceRad;

  const vx1 = Math.cos(angle1) * currentSpeed * speedBoost;
  // Strictly enforce positive downwards velocity (fragments must never fly away into outer space)
  const vy1 = Math.max(70, Math.abs(Math.sin(angle1)) * currentSpeed * speedBoost);
  const vx2 = Math.cos(angle2) * currentSpeed * speedBoost;
  const vy2 = Math.max(70, Math.abs(Math.sin(angle2)) * currentSpeed * speedBoost);

  const safeX = Number.isFinite(parent.x) ? Math.max(30, Math.min(CANVAS_WIDTH - 30, parent.x)) : CANVAS_WIDTH / 2;
  const safeY = Number.isFinite(parent.y) ? parent.y : 100;

  const child1 = createAsteroid(nextTier, safeX, safeY, Number.isFinite(vx1) ? vx1 : 40, vy1);
  const child2 = createAsteroid(nextTier, safeX, safeY, Number.isFinite(vx2) ? vx2 : -40, vy2);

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

export function useSpaceInvadersEngine(initialHighScore = 0, translateText?: (text: string) => string) {
  // Call-outs are stored in English and shown in the player's language when drawn.
  const translateTextRef = useRef(translateText);
  useEffect(() => {
    translateTextRef.current = translateText;
  }, [translateText]);
  // The server cannot read the stored choice, core count or reduced motion, so the first
  // render always starts with HQ graphics; the client value is applied after mount.
  const initialEco = false;
  const [hudState, setHudState] = useState<SpaceInvadersState>(() => ({
    status: 'IDLE',
    score: 0,
    highScore: initialHighScore,
    wave: 1,
    loop: 1,
    sector: 1,
    sectorName: 'ORBITAL FRONTIER',
    stageLabel: 'VANGUARD FORMATION',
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
    weaponLevel: 1,
    activePowerups: {
      rapidFire: false,
      rapidFireTimer: 0,
      tripleShot: false,
      tripleShotTimer: 0,
      speedBoost: false,
      speedBoostTimer: 0,
      hyperLaser: false,
      hyperLaserTimer: 0,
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

  // Apply the client-only Eco Mode default on the first frame (no SSR mismatch).
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const eco = getInitialEcoMode();
      isEcoModeRef.current = eco;
      if (eco) setHudState((prev) => ({ ...prev, isEcoMode: true }));
    });
    return () => cancelAnimationFrame(id);
  }, []);

  // Hot-path mutable state
  const isPlayingRef = useRef<boolean>(false);
  const isPausedRef = useRef<boolean>(false);
  const isMutedRef = useRef<boolean>(false);
  const scoreRef = useRef<number>(0);
  const waveRef = useRef<number>(1);
  const currentWaveTypeRef = useRef<WaveType>('classic_grid');
  const stageLabelRef = useRef<string>('VANGUARD FORMATION');
  const comboRef = useRef<number>(0);
  const comboTimerRef = useRef<number>(0);
  const killsRef = useRef<number>(0);
  const screenShakeRef = useRef<number>(0);
  const empFlashRef = useRef<number>(0);
  const hyperLaserTickRef = useRef<number>(0);
  const levelsSinceLifeLossRef = useRef<number>(0);
  const waveDropsCountRef = useRef<number>(0);

  // Entities
  const playerRef = useRef<PlayerShip>({
    x: CANVAS_WIDTH / 2,
    y: CANVAS_HEIGHT - 65,
    width: 48,
    height: 42,
    speed: 400,
    lives: 3,
    maxLives: 3,
    shield: 100,
    maxShield: 100,
    invulnerableTimer: 0,
    rapidFireTimer: 0,
    tripleShotTimer: 0,
    speedBoostTimer: 0,
    hyperLaserTimer: 0,
    weaponLevel: 1,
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
  const asteroidDestroyedCountRef = useRef<number>(0);
  const asteroidTargetQuotaRef = useRef<number>(0);
  const squadronEliminatedNoticeRef = useRef<boolean>(false);
  const waveWatchdogTimerRef = useRef<number>(0);
  const emptyScreenWatchdogTimerRef = useRef<number>(0);
  const bossRef = useRef<BossData>({
    active: false,
    bossTier: 'main',
    sectorVariant: 1,
    name: 'IRON LEVIATHAN',
    x: CANVAS_WIDTH / 2,
    y: 125,
    vx: 130,
    width: 220,
    height: 105,
    hp: 3200,
    maxHp: 3200,
    attackTimer: 0,
    skillTimer: 0,
    pattern: 0,
    aimWarningTimer: 0,
    phase: 1,
    phaseTimer: 0,
    beamActive: false,
    beamAngle: 0,
    beamWarning: false,
    beamActive2: false,
    beamAngle2: 0,
    beamWarning2: false,
    specialTimer: 0,
    diveTimer: 0,
    orbitalStrikeActive: false,
    orbitalStrikeWarn: false,
  });

  // Fleet oscillation
  const fleetDirectionRef = useRef<number>(1); // 1 = right, -1 = left
  const fleetVerticalDirRef = useRef<number>(1); // 1 = step down, -1 = step up
  const fleetOffsetXRef = useRef<number>(0);
  const fleetOffsetYRef = useRef<number>(0);
  const fleetStepDownTimerRef = useRef<number>(0);
  const swoopTimerRef = useRef<number>(0);
  const ufoTimerRef = useRef<number>(16);
  const shootCooldownRef = useRef<number>(0);
  const missileCooldownRef = useRef<number>(2.5);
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

  // Upgrade default weapon tier after surviving 5 levels without losing a life
  const advanceWeaponProgress = useCallback(() => {
    const p = playerRef.current;
    if (p.weaponLevel >= 3) return;
    levelsSinceLifeLossRef.current += 1;
    if (levelsSinceLifeLossRef.current >= 5) {
      levelsSinceLifeLossRef.current = 0;
      p.weaponLevel = (p.weaponLevel + 1) as 1 | 2 | 3;
      hudStateDirtyRef.current = true;
      Sounds.playPowerup(isMutedRef.current);
      addFloatingText(
        `WEAPON UPGRADE: LV.${p.weaponLevel}!`,
        CANVAS_WIDTH / 2,
        CANVAS_HEIGHT / 2 - 42,
        '#38bdf8',
        1.35
      );
    }
  }, [addFloatingText]);

  // Spawn Fleet, Special Event, Mini-Boss, or Colossal Main Boss (Endless Loop Progression)
  const spawnWave = useCallback((waveNum: number) => {
    if (waveTransitionTimeoutRef.current) {
      clearTimeout(waveTransitionTimeoutRef.current);
      waveTransitionTimeoutRef.current = null;
    }
    isWaveTransitioningRef.current = false;
    waveWatchdogTimerRef.current = 0;
    emptyScreenWatchdogTimerRef.current = 0;

    const loop = getLoopNumber(waveNum);
    const loopMult = 1 + (loop - 1) * 0.55;
    const sector = getSectorInfo(waveNum);
    waveRef.current = waveNum;
    waveDropsCountRef.current = 0;
    asteroidDestroyedCountRef.current = 0;
    asteroidTargetQuotaRef.current = 10 + sector.sector * 2 + (loop - 1) * 2;
    squadronEliminatedNoticeRef.current = false;
    ufoTimerRef.current = 18 + Math.random() * 12;
    fleetOffsetXRef.current = 0;
    fleetOffsetYRef.current = 0;
    fleetDirectionRef.current = 1;
    fleetVerticalDirRef.current = 1;
    projectilesRef.current = [];
    powerUpsRef.current = [];
    asteroidsRef.current = [];
    waveWatchdogTimerRef.current = 0;
    emptyScreenWatchdogTimerRef.current = 0;
    hudStateDirtyRef.current = true;

    if (waveNum > 1 && (waveNum - 1) % LEVELS_PER_LOOP === 0) {
      addFloatingText(`LOOP ${loop} ENGAGED! ENEMY FLEET OVERCLOCKED`, CANVAS_WIDTH / 2, 115, '#f43f5e', 1.35);
    }

    // 1. EVERY 10 LEVELS (10, 20, 30, 40, 50, 60...) -> COLOSSAL MAIN BOSS
    if (waveNum % 10 === 0) {
      const variant = sector.sector;
      const bossNames = [
        'IRON LEVIATHAN',
        'SOLAR HYDRA',
        'CRIMSON OVERLORD',
        'QUANTUM CHIMERA',
        'OMEGA VOID EMPEROR',
      ];
      const mainSkillTitles = [
        'KINETIC RAILGUNS',
        'HYDRA FAN VOLLEYS',
        'SPIRAL DANMAKU',
        'QUANTUM BLINK',
        'GRAVITATIONAL SINGULARITY',
      ];
      const bossHpTable = [2400, 5200, 7500, 10000, 14000];
      const bossSizes = [
        { w: 220, h: 105 },
        { w: 230, h: 110 },
        { w: 240, h: 115 },
        { w: 248, h: 120 },
        { w: 260, h: 128 },
      ];
      const baseName = bossNames[variant - 1];
      const bossName = loop > 1 ? `${baseName} [L${loop}]` : baseName;
      const bossHp = Math.round(bossHpTable[variant - 1] * loopMult);
      const size = bossSizes[variant - 1];

      currentWaveTypeRef.current = 'boss_dreadnought';
      stageLabelRef.current = `SECTOR ${variant} OVERLORD`;
      bossRef.current = {
        active: true,
        bossTier: 'main',
        sectorVariant: variant,
        name: bossName,
        x: CANVAS_WIDTH / 2,
        y: 128,
        vx: 118 + variant * 14 + (loop - 1) * 18,
        width: size.w,
        height: size.h,
        hp: bossHp,
        maxHp: bossHp,
        attackTimer: 0,
        skillTimer: 0,
        pattern: 0,
        aimWarningTimer: 0,
        phase: 1,
        phaseTimer: 0,
        beamActive: false,
        beamAngle: 0,
        beamWarning: false,
        beamActive2: false,
        beamAngle2: 0,
        beamWarning2: false,
        specialTimer: 0,
        diveTimer: 0,
        orbitalStrikeActive: false,
        orbitalStrikeWarn: false,
        shieldActive: variant === 1,
        singularityActive: variant === 5,
        subNodes:
          variant === 5
            ? [
                { id: 'v_pylon_0', x: CANVAS_WIDTH / 2 - 120, y: 128, offsetX: -120, offsetY: 0, hp: 450, maxHp: 450, color: '#10b981', active: true, angle: 0 },
                { id: 'v_pylon_1', x: CANVAS_WIDTH / 2 + 120, y: 128, offsetX: 120, offsetY: 0, hp: 450, maxHp: 450, color: '#10b981', active: true, angle: Math.PI },
                { id: 'v_pylon_2', x: CANVAS_WIDTH / 2, y: 128 - 70, offsetX: 0, offsetY: -70, hp: 450, maxHp: 450, color: '#10b981', active: true, angle: Math.PI / 2 },
                { id: 'v_pylon_3', x: CANVAS_WIDTH / 2, y: 128 + 70, offsetX: 0, offsetY: 70, hp: 450, maxHp: 450, color: '#10b981', active: true, angle: (3 * Math.PI) / 2 },
              ]
            : undefined,
        skillTitle: mainSkillTitles[variant - 1],
      };
      enemiesRef.current = [];
      Sounds.playBossSiren(isMutedRef.current);
      addFloatingText(`MAIN BOSS: ${bossName}`, CANVAS_WIDTH / 2, 185, '#f59e0b', 1.45);
      return;
    }

    // 2. EVERY 5 LEVELS (5, 15, 25, 35, 45...) -> 60% MINI-BOSS / 40% RANDOM SPECIAL CHALLENGE
    if (waveNum % 5 === 0) {
      const rollMiniBoss = Math.random() < 0.6;
      if (rollMiniBoss) {
        const s = sector.sector;
        const miniNames = [
          'VULTURE INTERCEPTOR',
          'SUNFLARE CORVETTE',
          'BLOODHAWK FRIGATE',
          'VOID STALKER',
          'ABYSSAL WARDEN',
        ];
        const miniSkillTitles = [
          'TWIN NEEDLE STRAFE',
          'FLAK BURST',
          'ZIGZAG STRAFE',
          'OPTICAL CLOAK',
          'ORBITAL BARRIER',
        ];
        const miniName = loop > 1 ? `${miniNames[s - 1]} [L${loop}]` : miniNames[s - 1];
        const miniHp = Math.round((1200 + (s - 1) * 650) * loopMult);

        currentWaveTypeRef.current = 'mini_boss';
        stageLabelRef.current = `MINI-BOSS: ${miniName}`;
        bossRef.current = {
          active: true,
          bossTier: 'mini',
          sectorVariant: s,
          name: miniName,
          x: CANVAS_WIDTH / 2,
          y: 115,
          vx: 155 + s * 14 + (loop - 1) * 16,
          width: 132,
          height: 64,
          hp: miniHp,
          maxHp: miniHp,
          attackTimer: 0,
          skillTimer: 0,
          pattern: 0,
          aimWarningTimer: 0,
          phase: 1,
          phaseTimer: 0,
          beamActive: false,
          beamAngle: 0,
          beamWarning: false,
          isCloaked: false,
          cloakTimer: s === 4 ? 2.5 : 0,
          subNodes:
            s === 5
              ? [
                  { id: 'w_shield_1', x: CANVAS_WIDTH / 2 - 40, y: 115, offsetX: -40, offsetY: 0, hp: 400, maxHp: 400, color: '#10b981', active: true, angle: 0 },
                  { id: 'w_shield_2', x: CANVAS_WIDTH / 2 + 40, y: 115, offsetX: 40, offsetY: 0, hp: 400, maxHp: 400, color: '#10b981', active: true, angle: Math.PI },
                ]
              : undefined,
          skillTitle: miniSkillTitles[s - 1],
        };
        enemiesRef.current = [];
        Sounds.playBossSiren(isMutedRef.current);
        addFloatingText(`MINI-BOSS: ${miniName}`, CANVAS_WIDTH / 2, 175, '#fbbf24', 1.35);
        return;
      }

      // 40% Random Special Challenge Wave: UFO Treasure Rush, Comet Storm, or Meteor Crossfire
      bossRef.current.active = false;
      const eventRoll = Math.random();
      if (eventRoll < 0.36) {
        currentWaveTypeRef.current = 'ufo_rush';
        stageLabelRef.current = 'SPECIAL: UFO TREASURE RUSH';
        const ufoCount = 7 + sector.sector * 2;
        const specialEnemies: Enemy[] = [];
        for (let i = 0; i < ufoCount; i++) {
          const dir = i % 2 === 0 ? 1 : -1;
          specialEnemies.push({
            id: `ufo_rush_${waveNum}_${i}_${Date.now()}`,
            type: 'mothership',
            x: 70 + ((i * 68) % (CANVAS_WIDTH - 140)),
            y: 68 + (i % 4) * 44,
            vx: dir * (140 + sector.sector * 18 + (loop - 1) * 20),
            width: 52,
            height: 26,
            hp: 2 + Math.floor(sector.sector / 2) + (loop - 1),
            maxHp: 2 + Math.floor(sector.sector / 2) + (loop - 1),
            points: 650 + sector.sector * 150,
            color: '#c084fc',
            gridRow: 99,
            gridCol: i,
            formationOffsetX: 0,
            formationOffsetY: 0,
            state: 'in_formation',
            swoopProgress: 0,
            swoopDuration: 0,
            shootTimer: 1.0 + Math.random() * 2,
            shootInterval: 2.4,
            angle: 0,
            hitFlashTimer: 0,
          });
        }
        enemiesRef.current = specialEnemies;
        Sounds.playWaveClear(isMutedRef.current);
        addFloatingText('BONUS EVENT: UFO TREASURE RUSH!', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, '#c084fc', 1.35);
        return;
      }

      if (eventRoll < 0.7) {
        currentWaveTypeRef.current = 'meteor_crossfire';
        stageLabelRef.current = 'SPECIAL: METEOR CROSSFIRE';
        enemiesRef.current = buildFormationEnemies(waveNum, 'meteor_crossfire', sector, loop);
        const crossAsteroids: Asteroid[] = [];
        for (let i = 0; i < 8 + sector.sector * 2; i++) {
          const fromLeft = i % 2 === 0;
          const x = fromLeft ? 45 + Math.random() * 90 : CANVAS_WIDTH - 45 - Math.random() * 90;
          const y = -40 - i * 70;
          const vx = (fromLeft ? 1 : -1) * (85 + Math.random() * 55);
          const vy = 120 + sector.sector * 12 + Math.random() * 45;
          crossAsteroids.push(createAsteroid(i % 3 === 0 ? 'large' : 'medium', x, y, vx, vy));
        }
        asteroidsRef.current = crossAsteroids;
        Sounds.playWaveClear(isMutedRef.current);
        addFloatingText('SPECIAL EVENT: METEOR CROSSFIRE!', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, '#f97316', 1.35);
        return;
      }

      currentWaveTypeRef.current = 'asteroid_belt';
      stageLabelRef.current = 'SPECIAL: COMET STORM GAUNTLET';
      enemiesRef.current = [];
      const stormCount = 12 + sector.sector * 3 + (loop - 1) * 3;
      asteroidTargetQuotaRef.current = stormCount * 2 + 4;
      const newAsteroids: Asteroid[] = [];
      for (let i = 0; i < stormCount; i++) {
        const x = 50 + Math.random() * (CANVAS_WIDTH - 100);
        const y = -40 - i * 52 - Math.random() * 25;
        const vx = (Math.random() - 0.5) * 130;
        const vy = 125 + sector.sector * 14 + Math.random() * 75;
        newAsteroids.push(createAsteroid('large', x, y, vx, vy));
      }
      asteroidsRef.current = newAsteroids;
      Sounds.playWaveClear(isMutedRef.current);
      addFloatingText('SPECIAL EVENT: COMET STORM!', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, '#fbbf24', 1.35);
      return;
    }

    bossRef.current.active = false;

    // 3. STANDARD CAMPAIGN LEVELS (13 Distinct Formations & Special Mechanics)
    const mod10 = waveNum % 10;
    let waveType: WaveType = 'classic_grid';
    let label = 'ORBITAL VANGUARD';

    if (waveNum === 1) {
      waveType = 'classic_grid';
      label = 'ORBITAL VANGUARD';
    } else if (mod10 === 4 || (mod10 === 8 && sector.sector % 2 === 0)) {
      waveType = Math.random() < 0.5 ? 'asteroid_belt' : 'meteor_crossfire';
      label = waveType === 'asteroid_belt' ? 'ASTEROID BELT' : 'METEOR CROSSFIRE';
    } else {
      const formationPool: Array<{ type: WaveType; label: string }> = [
        { type: 'v_wedge', label: 'CHEVRON WEDGE' },
        { type: 'ring_vortex', label: 'ORBITAL VORTEX' },
        { type: 'twin_columns', label: 'TWIN FLANK WINGS' },
        { type: 'sine_serpent', label: 'SERPENT CONVOY' },
        { type: 'diamond_fortress', label: 'DIAMOND FORTRESS' },
        { type: 'sniper_corridor', label: 'SNIPER MATRIX' },
        { type: 'fortress_wall', label: 'BASTION SHIELD WALL' },
        { type: 'splitter_hive', label: 'BOMBER HIVE' },
        { type: 'convoy_sweep', label: 'PINCER SWEEP' },
        { type: 'dive_squadron', label: 'DIVE SQUADRON' },
        { type: 'swarm_ambush', label: 'INTERCEPTOR SWARM' },
        { type: 'classic_grid', label: 'TACTICAL PHALANX' },
      ];
      const pickIdx = (waveNum * 5 + Math.floor(Math.random() * 3)) % formationPool.length;
      waveType = formationPool[pickIdx].type;
      label = formationPool[pickIdx].label;
    }

    currentWaveTypeRef.current = waveType;
    stageLabelRef.current = label;

    if (waveType === 'asteroid_belt') {
      enemiesRef.current = [];
      const asteroidCount = 8 + sector.sector * 2 + (loop - 1) * 3;
      asteroidTargetQuotaRef.current = asteroidCount * 2 + 2;
      const newAsteroids: Asteroid[] = [];
      for (let i = 0; i < asteroidCount; i++) {
        const x = 50 + Math.random() * (CANVAS_WIDTH - 100);
        const y = -40 - i * 62 - Math.random() * 30;
        const vx = (Math.random() - 0.5) * 100;
        const vy = 100 + sector.sector * 12 + Math.random() * 75;
        newAsteroids.push(createAsteroid('large', x, y, vx, vy));
      }
      asteroidsRef.current = newAsteroids;
      Sounds.playWaveClear(isMutedRef.current);
      addFloatingText(`LEVEL ${waveNum}: ASTEROID BELT!`, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, sector.accentColor, 1.35);
      return;
    }

    if (waveType === 'meteor_crossfire') {
      enemiesRef.current = buildFormationEnemies(waveNum, 'meteor_crossfire', sector, loop);
      const crossAsteroids: Asteroid[] = [];
      for (let i = 0; i < 6 + sector.sector * 2; i++) {
        const fromLeft = i % 2 === 0;
        const x = fromLeft ? 45 + Math.random() * 80 : CANVAS_WIDTH - 45 - Math.random() * 80;
        const y = -40 - i * 75;
        const vx = (fromLeft ? 1 : -1) * (80 + Math.random() * 50);
        const vy = 115 + sector.sector * 10 + Math.random() * 45;
        crossAsteroids.push(createAsteroid(i % 2 === 0 ? 'large' : 'medium', x, y, vx, vy));
      }
      asteroidsRef.current = crossAsteroids;
      addFloatingText(`LEVEL ${waveNum}: METEOR CROSSFIRE!`, CANVAS_WIDTH / 2, 70, '#f97316', 1.25);
      return;
    }

    enemiesRef.current = buildFormationEnemies(waveNum, waveType, sector, loop);
    addFloatingText(`LEVEL ${waveNum}: ${label}`, CANVAS_WIDTH / 2, 70, sector.accentColor, 1.2);
  }, [addFloatingText]);

  // Dreadnought Boss / Mini-Boss Defeat Sequence
  const handleBossDefeat = useCallback(() => {
    const boss = bossRef.current;
    if (!boss.active) return;
    boss.active = false;
    boss.beamActive = false;
    boss.beamWarning = false;
    boss.beamActive2 = false;
    boss.beamWarning2 = false;
    boss.orbitalStrikeActive = false;
    boss.orbitalStrikeWarn = false;
    boss.orbitalStrikeX = undefined;
    boss.shieldActive = false;
    boss.singularityActive = false;
    boss.isCloaked = false;
    boss.mirageX1 = undefined;
    boss.mirageX2 = undefined;
    boss.subNodes = undefined;

    // Immediately neutralize all escort drones and minions
    enemiesRef.current.forEach((drone) => {
      spawnExplosion(drone.x, drone.y, drone.color, 16);
      scoreRef.current += drone.points;
      killsRef.current += 1;
    });
    enemiesRef.current = [];

    // Vaporize all hostile enemy projectiles into spark dust safely without in-loop splice
    for (let pi = 0; pi < projectilesRef.current.length; pi++) {
      const pr = projectilesRef.current[pi];
      if (pr && !pr.isPlayer) {
        spawnExplosion(pr.x, pr.y, '#f59e0b', 3);
        pr.y = CANVAS_HEIGHT + 999; // Move cleanly out of bounds so the main projectile loop cleans them up without array index shifting
      }
    }

    const isMainBoss = boss.bossTier === 'main';
    const sectorNum = boss.sectorVariant;
    const loop = getLoopNumber(waveRef.current);
    const bossBonus = (isMainBoss ? 4000 + sectorNum * 1500 : 1800 + sectorNum * 600) * loop;
    scoreRef.current += bossBonus;
    killsRef.current += 1;
    screenShakeRef.current = isMainBoss ? 32 : 20;

    Sounds.playBossDefeat(isMutedRef.current);
    Sounds.playWaveClear(isMutedRef.current);

    // Multi-stage explosion fireworks across the warship footprint
    const explosionColors = ['#f59e0b', '#ef4444', '#38bdf8', '#ec4899', '#a855f7', '#fbbf24'];
    const burstCount = isMainBoss ? 14 : 8;
    for (let k = 0; k < burstCount; k++) {
      const offX = (Math.random() - 0.5) * (boss.width * 0.95);
      const offY = (Math.random() - 0.5) * (boss.height * 0.85);
      spawnExplosion(boss.x + offX, boss.y + offY, explosionColors[k % explosionColors.length], 24 + Math.random() * 18);
    }

    addFloatingText(`${isMainBoss ? 'OVERLORD' : 'MINI-BOSS'} DESTROYED! +${bossBonus}`, boss.x, boss.y, '#f59e0b', 1.45);

    // Tighter Boss Drops (Main Boss: 2 drops, Mini-Boss: 1 drop)
    const p = playerRef.current;
    if (isMainBoss) {
      const drop1: PowerUpType = p.lives < p.maxLives && Math.random() < 0.45 ? 'life' : 'shield';
      const drop2 = rollWeightedPowerUp(p.lives, p.maxLives);
      powerUpsRef.current.push(
        createPowerUpDrop(boss.x - 32, boss.y, drop1, 95),
        createPowerUpDrop(boss.x + 32, boss.y, drop2, 95)
      );
    } else {
      const drop = rollWeightedPowerUp(p.lives, p.maxLives);
      powerUpsRef.current.push(createPowerUpDrop(boss.x, boss.y, drop, 95));
    }

    // Clean endless transition to next level with guard
    advanceWeaponProgress();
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
  }, [addFloatingText, spawnExplosion, spawnWave, advanceWeaponProgress]);

  // Toggle Eco Mode for ultra-low latency & 60 FPS on potato devices
  const toggleEcoMode = useCallback(() => {
    const next = !isEcoModeRef.current;
    isEcoModeRef.current = next;
    hudStateDirtyRef.current = true;
    try {
      localStorage.setItem('spaceinvaders-eco', String(next));
    } catch {}
    setHudState((prev) => ({ ...prev, isEcoMode: next }));
    addFloatingText(next ? 'ECO MODE (60 FPS)' : 'HQ GRAPHICS', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, next ? '#22c55e' : '#38bdf8', 1.2);
  }, [addFloatingText]);

  // Trigger Purple [E] Hyper Plasma Laser Beam (3.0s piercing beam)
  const triggerEmp = useCallback(() => {
    const p = playerRef.current;
    if (p.empCharges <= 0 || p.hyperLaserTimer > 0 || !isPlayingRef.current || isPausedRef.current) return;

    p.empCharges -= 1;
    p.hyperLaserTimer = 3.0;
    hyperLaserTickRef.current = 0.09; // Immediate first damage tick
    empFlashRef.current = 0.45;
    screenShakeRef.current = 10;
    hudStateDirtyRef.current = true;
    Sounds.playHyperLaser(isMutedRef.current);

    actionLogRef.current.push({
      t: Date.now(),
      type: 'emp',
      score: scoreRef.current,
      wave: waveRef.current,
    });

    addFloatingText('HYPER PLASMA LASER! (3.0s)', p.x, p.y - 36, '#c084fc', 1.3);
  }, [addFloatingText]);

  // Launch Galaga-style swoop attack with parametric Bézier curves & wave archetypes
  const launchSwoop = useCallback(() => {
    const available = enemiesRef.current.filter((e) => e.state === 'in_formation' && e.type !== 'mothership');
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

  // Primary firing action (supports Weapon Levels 1-3 + Golden Triple Overdrive)
  const firePlayerLaser = useCallback(() => {
    if (!isPlayingRef.current || isPausedRef.current) return;

    const p = playerRef.current;
    const isRapid = p.rapidFireTimer > 0;
    const isTriple = p.tripleShotTimer > 0;
    const bulletColor = isRapid ? '#fbbf24' : '#38bdf8';
    const baseDamage = p.weaponLevel === 3 ? 1.25 : 1;
    const now = Date.now();

    p.muzzleFlashTimer = 0.08;
    Sounds.playAutoShoot(isMutedRef.current, {
      isRapid,
      isTriple: isTriple || p.weaponLevel >= 2,
    });

    const spawnLaser = (idSuffix: string, ox: number, oy: number, vx: number, vy: number, ang: number) => {
      projectilesRef.current.push({
        id: `p_${now}_${idSuffix}`,
        x: p.x + ox,
        y: p.y + oy,
        vx,
        vy,
        radius: isRapid ? 3.6 : 3.3,
        color: bulletColor,
        isPlayer: true,
        damage: baseDamage,
        angle: ang,
      });
    };

    if (isTriple) {
      if (p.weaponLevel >= 2) {
        // Upgraded 5-way fan spread (Golden 5-way if Rapid is also active!)
        spawnLaser('c', 0, -20, 0, -730, 0);
        spawnLaser('l1', -10, -16, -95, -705, -0.13);
        spawnLaser('r1', 10, -16, 95, -705, 0.13);
        spawnLaser('l2', -18, -12, -205, -660, -0.28);
        spawnLaser('r2', 18, -12, 205, -660, 0.28);
      } else {
        // Standard 3-way spread (Golden Triple if Rapid is also active!)
        spawnLaser('0', 0, -20, 0, -720, 0);
        spawnLaser('1', -14, -14, -140, -680, -0.2);
        spawnLaser('2', 14, -14, 140, -680, 0.2);
      }
    } else if (p.weaponLevel === 3) {
      // Weapon Lv 3: Twin inner cannons + twin angled wingtip cannons
      spawnLaser('il', -9, -18, 0, -730, 0);
      spawnLaser('ir', 9, -18, 0, -730, 0);
      spawnLaser('ol', -18, -12, -105, -695, -0.15);
      spawnLaser('or', 18, -12, 105, -695, 0.15);
    } else if (p.weaponLevel === 2) {
      // Weapon Lv 2: 3-beam default formation
      spawnLaser('c', 0, -20, 0, -725, 0);
      spawnLaser('l', -14, -14, -85, -700, -0.12);
      spawnLaser('r', 14, -14, 85, -700, 0.12);
    } else {
      // Weapon Lv 1 (Default / Post-damage reset): Twin wingtip lasers
      spawnLaser('l', -12, -16, 0, -720, 0);
      spawnLaser('r', 12, -16, 0, -720, 0);
    }

    if (actionLogRef.current.length < 150) {
      actionLogRef.current.push({
        t: now,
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
        p.tripleShotTimer = 8.5;
        addFloatingText(
          p.rapidFireTimer > 0 ? 'GOLDEN TRIPLE OVERDRIVE!' : 'TRIPLE LASER (8.5s)',
          p.x,
          p.y - 20,
          p.rapidFireTimer > 0 ? '#fbbf24' : '#38bdf8',
          1.25
        );
        break;
      case 'rapid':
        p.rapidFireTimer = 7.5;
        addFloatingText(
          p.tripleShotTimer > 0 ? 'GOLDEN TRIPLE OVERDRIVE!' : 'RAPID OVERDRIVE (7.5s)',
          p.x,
          p.y - 20,
          '#fbbf24',
          1.25
        );
        break;
      case 'speed':
        p.speedBoostTimer = 9;
        addFloatingText('TURBO SPEED +30% (9s)', p.x, p.y - 20, '#2dd4bf', 1.2);
        break;
      case 'shield':
        p.shield = Math.min(p.maxShield, p.shield + 30);
        addFloatingText('+30 SHIELD', p.x, p.y - 20, '#22c55e', 1.1);
        break;
      case 'emp':
        p.empCharges = Math.min(3, p.empCharges + 1);
        addFloatingText('+1 HYPER LASER', p.x, p.y - 20, '#a855f7', 1.2);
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

  // Shared player damage handler (resets Weapon Level to Lv 1 on life loss)
  const applyPlayerDamage = useCallback((shieldDmg: number, hitLabel?: string) => {
    const player = playerRef.current;
    if (player.invulnerableTimer > 0) return;

    screenShakeRef.current = Math.max(screenShakeRef.current, 14);
    Sounds.playPlayerHit(isMutedRef.current);
    spawnExplosion(player.x, player.y, '#ef4444', 18);
    hudStateDirtyRef.current = true;

    if (player.shield > 0) {
      player.shield = Math.max(0, player.shield - shieldDmg);
      player.invulnerableTimer = 0.6;
      addFloatingText(hitLabel || `SHIELD -${shieldDmg}`, player.x, player.y - 30, '#ef4444', 1.15);
      return;
    }

    player.lives -= 1;
    player.shield = 50;
    player.invulnerableTimer = 2.0;
    levelsSinceLifeLossRef.current = 0;

    if (player.weaponLevel > 1) {
      player.weaponLevel = 1;
      addFloatingText('SHIP DAMAGED! WEAPON RESET', player.x, player.y - 30, '#f43f5e', 1.3);
    } else {
      addFloatingText('SHIP DAMAGED!', player.x, player.y - 30, '#f43f5e', 1.3);
    }

    if (player.lives <= 0) {
      isPlayingRef.current = false;
      Sounds.playGameOver(isMutedRef.current);
      setHudState((prev) => ({ ...prev, status: 'GAME_OVER' }));
    }
  }, [addFloatingText, spawnExplosion]);

  // Shared enemy destruction handler (used by both projectiles and Hyper Plasma Laser)
  const handleEnemyDestroyed = useCallback((enemy: Enemy) => {
    killsRef.current += 1;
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

    // Bomber units release 2 slow dodgeable plasma shards on death in Sector 3+
    if (enemy.type === 'bomber' && getSectorInfo(waveRef.current).sector >= 3) {
      [-95, 95].forEach((vx, idx) => {
        projectilesRef.current.push({
          id: `bomb_death_${Date.now()}_${idx}_${Math.random()}`,
          x: enemy.x,
          y: enemy.y,
          vx,
          vy: 195,
          radius: 4.5,
          color: '#f97316',
          isPlayer: false,
          damage: 20,
          angle: 0,
        });
      });
    }

    // Tightened power-up drop roll (hard-capped at 2 drops per non-boss wave)
    const isHeavy =
      enemy.type === 'bastion' ||
      enemy.type === 'bomber' ||
      enemy.type === 'sniper' ||
      enemy.type === 'dreadnought';
    const dropChance =
      enemy.type === 'mothership'
        ? currentWaveTypeRef.current === 'ufo_rush'
          ? 0.08
          : 0.45
        : isHeavy
        ? 0.045
        : currentWaveTypeRef.current === 'swarm_ambush'
        ? 0.018
        : 0.025;

    if (waveDropsCountRef.current < 2 && Math.random() < dropChance) {
      waveDropsCountRef.current += 1;
      const chosenType = rollWeightedPowerUp(playerRef.current.lives, playerRef.current.maxLives);
      powerUpsRef.current.push(createPowerUpDrop(enemy.x, enemy.y, chosenType, 90));
    }

    if (actionLogRef.current.length < 200) {
      actionLogRef.current.push({
        t: Date.now(),
        type: 'kill',
        score: scoreRef.current,
      });
    }
  }, [addFloatingText, spawnExplosion]);

  // Shared asteroid destruction handler
  const handleAsteroidDestroyed = useCallback((ast: Asteroid) => {
    const splits = splitAsteroid(ast);
    if (splits.length > 0) {
      asteroidsRef.current.push(...splits);
    }

    killsRef.current += 1;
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

    // Asteroid Belt Quota Progress (No abrupt auto-purge; player clears active hazards naturally)
    if (currentWaveTypeRef.current === 'asteroid_belt') {
      asteroidDestroyedCountRef.current += 1;
      hudStateDirtyRef.current = true;
      if (
        asteroidTargetQuotaRef.current > 0 &&
        asteroidDestroyedCountRef.current === asteroidTargetQuotaRef.current
      ) {
        addFloatingText('QUOTA MET! CLEAR REMAINING HAZARDS', CANVAS_WIDTH / 2, 85, '#22c55e', 1.25);
        Sounds.playWaveClear(isMutedRef.current);
      }
    }

    if (waveDropsCountRef.current < 2 && Math.random() < 0.03) {
      waveDropsCountRef.current += 1;
      const chosenType = rollWeightedPowerUp(playerRef.current.lives, playerRef.current.maxLives);
      powerUpsRef.current.push(createPowerUpDrop(ast.x, ast.y, chosenType, 90));
    }

    if (actionLogRef.current.length < 200) {
      actionLogRef.current.push({
        t: Date.now(),
        type: 'kill',
        score: scoreRef.current,
      });
    }
  }, [addFloatingText, spawnExplosion]);

  // Main game tick & render loop
  useEffect(() => {
    initStars();

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const gameLoop = (timestamp: number) => {
      animFrameRef.current = requestAnimationFrame(gameLoop);
      try {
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
            addFloatingText('ECO MODE (60 FPS)', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, '#22c55e', 1.3);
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

          const activeSpeed = player.speedBoostTimer > 0 ? player.speed * 1.3 : player.speed;
          player.x += dx * activeSpeed * dt;
          player.y += dy * activeSpeed * dt;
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

        // Continuous automatic weapon firing (paused briefly while Hyper Plasma Laser fires)
        shootCooldownRef.current -= dt;
        if (shootCooldownRef.current <= 0) {
          if (!isWaveTransitioningRef.current && player.hyperLaserTimer <= 0) {
            firePlayerLaser();
          }
          const nextCooldown = player.rapidFireTimer > 0 ? 0.12 : 0.22;
          shootCooldownRef.current = nextCooldown;
        }

        // Auto Homing Missiles (launches 2 mini-missiles every 4.2s when targets exist)
        missileCooldownRef.current -= dt;
        if (missileCooldownRef.current <= 0) {
          const hasTargets =
            bossRef.current.active || enemiesRef.current.length > 0 || asteroidsRef.current.length > 0;
          if (!isWaveTransitioningRef.current && hasTargets) {
            missileCooldownRef.current = 4.2;
            Sounds.playMissileLaunch(isMutedRef.current);
            const mNow = Date.now();
            [-1, 1].forEach((side, idx) => {
              projectilesRef.current.push({
                id: `homing_${mNow}_${idx}`,
                x: player.x + side * 18,
                y: player.y - 6,
                vx: side * 110,
                vy: -240,
                radius: 4.5,
                color: '#2dd4bf',
                isPlayer: true,
                damage: 1.5,
                angle: side * 0.35,
                isHoming: true,
              });
            });
          } else {
            missileCooldownRef.current = 0.5;
          }
        }

        // Powerup timers and screen effects
        if (player.muzzleFlashTimer > 0) player.muzzleFlashTimer -= dt;
        if (player.invulnerableTimer > 0) player.invulnerableTimer -= dt;
        if (player.rapidFireTimer > 0) player.rapidFireTimer -= dt;
        if (player.tripleShotTimer > 0) player.tripleShotTimer -= dt;
        if (player.speedBoostTimer > 0) player.speedBoostTimer = Math.max(0, player.speedBoostTimer - dt);
        if (player.hyperLaserTimer > 0) player.hyperLaserTimer = Math.max(0, player.hyperLaserTimer - dt);
        if (screenShakeRef.current > 0) screenShakeRef.current -= dt * 32;
        if (empFlashRef.current > 0) empFlashRef.current -= dt * 2.5;

        // Active Purple [E] Hyper Plasma Laser Beam Corridor Logic (3.0s piercing beam)
        if (player.hyperLaserTimer > 0) {
          const beamHalfW = 19;
          const beamBottomY = player.y - 18;

          // Vaporize enemy projectiles caught in the beam corridor
          for (let i = projectilesRef.current.length - 1; i >= 0; i--) {
            const proj = projectilesRef.current[i];
            if (!proj.isPlayer && proj.y <= beamBottomY && Math.abs(proj.x - player.x) <= beamHalfW + proj.radius) {
              projectilesRef.current.splice(i, 1);
              if (Math.random() < 0.35) {
                spawnExplosion(proj.x, proj.y, '#c084fc', 3);
              }
            }
          }

          // Apply deterministic 0.09s damage ticks to enemies, asteroids, and boss inside beam
          hyperLaserTickRef.current += dt;
          if (hyperLaserTickRef.current >= 0.09) {
            hyperLaserTickRef.current -= 0.09;

            // 1. Enemies inside beam corridor
            for (let i = enemiesRef.current.length - 1; i >= 0; i--) {
              const enemy = enemiesRef.current[i];
              if (enemy.y <= beamBottomY && Math.abs(enemy.x - player.x) <= beamHalfW + enemy.width / 2) {
                enemy.hp -= 1;
                enemy.hitFlashTimer = 0.08;
                spawnExplosion(enemy.x, enemy.y, '#c084fc', 4);
                if (enemy.hp <= 0) {
                  enemiesRef.current.splice(i, 1);
                  handleEnemyDestroyed(enemy);
                }
              }
            }

            // 2. Asteroids inside beam corridor
            for (let i = asteroidsRef.current.length - 1; i >= 0; i--) {
              const ast = asteroidsRef.current[i];
              if (ast.y <= beamBottomY && Math.abs(ast.x - player.x) <= beamHalfW + ast.radius) {
                ast.hp -= 1;
                spawnExplosion(ast.x, ast.y, '#c084fc', 5);
                if (ast.hp <= 0) {
                  asteroidsRef.current.splice(i, 1);
                  handleAsteroidDestroyed(ast);
                }
              }
            }

            // 3. Boss inside beam corridor
            if (bossRef.current.active) {
              const b = bossRef.current;
              if (b.y - b.height / 2 <= beamBottomY && Math.abs(b.x - player.x) <= beamHalfW + b.width / 2) {
                b.hp -= 18;
                spawnExplosion(player.x, b.y + b.height * 0.3, '#c084fc', 5);
                if (b.hp <= 0) {
                  handleBossDefeat();
                }
              }
            }
          }
        }

        // Thruster exhaust particle emission (budgeted for frame stability)
        thrusterParticleTimerRef.current += dt;
        const thrusterInterval = isEcoModeRef.current ? 0.08 : 0.04;
        if (thrusterParticleTimerRef.current > thrusterInterval) {
          thrusterParticleTimerRef.current = 0;
          const plumeColor =
            player.hyperLaserTimer > 0
              ? '#c084fc'
              : player.speedBoostTimer > 0
              ? '#2dd4bf'
              : player.rapidFireTimer > 0
              ? '#fbbf24'
              : '#38bdf8';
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

        // Fleet horizontal oscillation & bounded vertical breathing (only active during fleet waves)
        if (
          currentWaveTypeRef.current !== 'asteroid_belt' &&
          currentWaveTypeRef.current !== 'ufo_rush' &&
          !bossRef.current.active
        ) {
          fleetStepDownTimerRef.current += dt;
          const sectorSpeedBonus = Math.min(85, waveRef.current * 2.5);
          const speedMultiplier =
            currentWaveTypeRef.current === 'convoy_sweep' || currentWaveTypeRef.current === 'swarm_ambush'
              ? 1.28
              : 1.0;
          const fleetSpeed = (50 + sectorSpeedBonus) * speedMultiplier * fleetDirectionRef.current;
          fleetOffsetXRef.current += fleetSpeed * dt;

          // Horizontal bounds + gentle bounded vertical oscillation (0px .. 110px)
          if (fleetDirectionRef.current > 0 && fleetOffsetXRef.current >= 78) {
            fleetDirectionRef.current = -1;
            fleetOffsetXRef.current = 78;
            fleetOffsetYRef.current += 12 * fleetVerticalDirRef.current;
            if (fleetOffsetYRef.current >= 108) {
              fleetOffsetYRef.current = 108;
              fleetVerticalDirRef.current = -1;
            } else if (fleetOffsetYRef.current <= 0) {
              fleetOffsetYRef.current = 0;
              fleetVerticalDirRef.current = 1;
            }
          } else if (fleetDirectionRef.current < 0 && fleetOffsetXRef.current <= -78) {
            fleetDirectionRef.current = 1;
            fleetOffsetXRef.current = -78;
            fleetOffsetYRef.current += 12 * fleetVerticalDirRef.current;
            if (fleetOffsetYRef.current >= 108) {
              fleetOffsetYRef.current = 108;
              fleetVerticalDirRef.current = -1;
            } else if (fleetOffsetYRef.current <= 0) {
              fleetOffsetYRef.current = 0;
              fleetVerticalDirRef.current = 1;
            }
          }

          // Swoop attack timer tailored to wave archetype
          swoopTimerRef.current += dt;
          let swoopInterval = Math.max(1.4, 4.4 - waveRef.current * 0.06);
          if (currentWaveTypeRef.current === 'convoy_sweep') {
            swoopInterval = Math.max(1.2, 2.6 - waveRef.current * 0.03);
          } else if (currentWaveTypeRef.current === 'dive_squadron' || currentWaveTypeRef.current === 'swarm_ambush') {
            swoopInterval = Math.max(0.95, 2.0 - waveRef.current * 0.025);
          }

          if (swoopTimerRef.current > swoopInterval) {
            swoopTimerRef.current = 0;
            launchSwoop();
          }

          // UFO Mystery Ship spawn (only when active fleet remains, no existing UFO, and not transitioning)
          const hasFormationEnemies = enemiesRef.current.some((e) => e.type !== 'mothership');
          const hasExistingUfo = enemiesRef.current.some((e) => e.type === 'mothership');
          if (hasFormationEnemies && !hasExistingUfo && !isWaveTransitioningRef.current) {
            ufoTimerRef.current -= dt;
            if (ufoTimerRef.current <= 0) {
              ufoTimerRef.current = 22 + Math.random() * 14;
              const ufoDir = Math.random() > 0.5 ? 1 : -1;
              enemiesRef.current.push({
                id: `ufo_${Date.now()}`,
                type: 'mothership',
                x: ufoDir === 1 ? -45 : CANVAS_WIDTH + 45,
                y: 45,
                vx: ufoDir * 160,
                width: 52,
                height: 26,
                hp: 2 + Math.floor(getSectorInfo(waveRef.current).sector / 2),
                maxHp: 2 + Math.floor(getSectorInfo(waveRef.current).sector / 2),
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
                hitFlashTimer: 0,
              });
              Sounds.playUfoSiren(isMutedRef.current);
              addFloatingText('MYSTERY SHIP DETECTED!', CANVAS_WIDTH / 2, 60, '#c084fc', 1.25);
            }
          }
        }

        // Update Mini-Boss & Colossal Main Boss
        const boss = bossRef.current;
        if (boss.active) {
          boss.phaseTimer += dt;

          // Lateral strafe movement
          boss.x += boss.vx * dt;
          if (boss.x - boss.width / 2 < 18) {
            boss.x = 18 + boss.width / 2;
            boss.vx = Math.abs(boss.vx);
          } else if (boss.x + boss.width / 2 > CANVAS_WIDTH - 18) {
            boss.x = CANVAS_WIDTH - 18 - boss.width / 2;
            boss.vx = -Math.abs(boss.vx);
          }

          if (boss.bossTier === 'mini') {
            const s = boss.sectorVariant;
            // Phase transition for mini-boss (50% HP threshold)
            if (boss.phase === 1 && boss.hp <= boss.maxHp * 0.5) {
              boss.phase = 2;
              boss.phaseTimer = 0;
              boss.attackTimer = 0;
              boss.vx = (boss.vx > 0 ? 1 : -1) * Math.abs(boss.vx) * 1.35;
              Sounds.playBossSiren(isMutedRef.current);
              screenShakeRef.current = 18;
              spawnExplosion(boss.x, boss.y, '#fbbf24', 24);
              addFloatingText('OVERDRIVE ENGAGED!', boss.x, boss.y + 36, '#fbbf24', 1.3);

              if (s === 1) boss.skillTitle = 'RAPTOR OVERDRIVE';
              else if (s === 2) boss.skillTitle = 'SOLAR DETONATION';
              else if (s === 3) boss.skillTitle = 'SEEKER TORPEDOES';
              else if (s === 4) boss.skillTitle = 'SNIPER AMBUSH';
              else if (s === 5) boss.skillTitle = 'ABYSSAL PULSE';
            }

            boss.attackTimer += dt;
            boss.skillTimer += dt;

            // 1. VULTURE INTERCEPTOR (Sector 1 Mini-Boss)
            if (s === 1) {
              boss.aimWarningTimer = Math.max(0, 0.75 - boss.attackTimer);
              const interval = boss.phase === 1 ? 0.75 : 0.48;
              if (boss.attackTimer >= interval) {
                boss.attackTimer = 0;
                const ang = Math.atan2(player.y - (boss.y + 28), player.x - boss.x);
                [-0.12, 0.12].forEach((offset, idx) => {
                  const a = ang + offset;
                  const spd = boss.phase === 1 ? 330 : 380;
                  projectilesRef.current.push({
                    id: `vulture_${Date.now()}_${idx}`,
                    x: boss.x + (idx === 0 ? -22 : 22),
                    y: boss.y + 26,
                    vx: Math.cos(a) * spd,
                    vy: Math.sin(a) * spd,
                    radius: 3.8,
                    color: '#38bdf8',
                    isPlayer: false,
                    damage: 20,
                    angle: a - Math.PI / 2,
                  });
                });
              }
            }
            // 2. SUNFLARE CORVETTE (Sector 2 Mini-Boss)
            else if (s === 2) {
              const interval = boss.phase === 1 ? 0.95 : 0.65;
              if (boss.attackTimer >= interval) {
                boss.attackTimer = 0;
                // Flak shell burst
                [-0.2, 0.2].forEach((angOff, fIdx) => {
                  const spd = 250;
                  projectilesRef.current.push({
                    id: `sunflare_${Date.now()}_${fIdx}`,
                    x: boss.x + (fIdx === 0 ? -18 : 18),
                    y: boss.y + 24,
                    vx: Math.sin(angOff) * spd,
                    vy: Math.cos(angOff) * spd,
                    radius: 4.8,
                    color: '#fbbf24',
                    isPlayer: false,
                    damage: 22,
                    angle: angOff,
                  });
                });
                if (boss.phase === 2) {
                  // 6-way solar flare pulse
                  const baseAngle = boss.phaseTimer * 1.6;
                  for (let k = 0; k < 6; k++) {
                    const ang = baseAngle + (k * Math.PI * 2) / 6;
                    const spd = 220;
                    projectilesRef.current.push({
                      id: `sunflare_ring_${Date.now()}_${k}`,
                      x: boss.x,
                      y: boss.y + 24,
                      vx: Math.cos(ang) * spd,
                      vy: Math.sin(ang) * spd,
                      radius: 3.8,
                      color: '#f97316',
                      isPlayer: false,
                      damage: 18,
                      angle: ang - Math.PI / 2,
                    });
                  }
                }
              }
            }
            // 3. BLOODHAWK FRIGATE (Sector 3 Mini-Boss)
            else if (s === 3) {
              const interval = boss.phase === 1 ? 0.72 : 0.52;
              if (boss.attackTimer >= interval) {
                boss.attackTimer = 0;
                const ang = Math.atan2(player.y - (boss.y + 26), player.x - boss.x);
                projectilesRef.current.push({
                  id: `bloodhawk_laser_${Date.now()}`,
                  x: boss.x,
                  y: boss.y + 28,
                  vx: Math.cos(ang) * 350,
                  vy: Math.sin(ang) * 350,
                  radius: 4.2,
                  color: '#f43f5e',
                  isPlayer: false,
                  damage: 24,
                  angle: ang - Math.PI / 2,
                });
                if (boss.phase === 2 && boss.skillTimer >= 1.8) {
                  boss.skillTimer = 0;
                  // Seeker micro-torpedo
                  projectilesRef.current.push({
                    id: `bloodhawk_torp_${Date.now()}`,
                    x: boss.x,
                    y: boss.y + 24,
                    vx: (Math.random() - 0.5) * 80,
                    vy: 200,
                    radius: 5.0,
                    color: '#ef4444',
                    isPlayer: false,
                    damage: 25,
                    angle: 0,
                    isHoming: true,
                  });
                }
              }
            }
            // 4. VOID STALKER (Sector 4 Mini-Boss)
            else if (s === 4) {
              boss.cloakTimer = (boss.cloakTimer ?? 2.5) - dt;
              if (boss.cloakTimer <= 0) {
                boss.isCloaked = !boss.isCloaked;
                boss.cloakTimer = boss.isCloaked ? 2.4 : 3.2;
                if (boss.isCloaked) {
                  Sounds.playBossTeleport(isMutedRef.current);
                  addFloatingText('CLOAK ENGAGED', boss.x, boss.y + 28, '#c084fc', 1.1);
                  // Drop 2 warp mines
                  [-30, 30].forEach((ox, mIdx) => {
                    projectilesRef.current.push({
                      id: `stalker_mine_${Date.now()}_${mIdx}`,
                      x: boss.x + ox,
                      y: boss.y + 20,
                      vx: 0,
                      vy: 70,
                      radius: 6.0,
                      color: '#a855f7',
                      isPlayer: false,
                      damage: 30,
                      angle: 0,
                    });
                  });
                } else {
                  Sounds.playBossCharge(isMutedRef.current);
                  addFloatingText('SNIPER AMBUSH!', boss.x, boss.y + 28, '#ef4444', 1.2);
                  const ang = Math.atan2(player.y - (boss.y + 28), player.x - boss.x);
                  projectilesRef.current.push({
                    id: `stalker_snipe_${Date.now()}`,
                    x: boss.x,
                    y: boss.y + 28,
                    vx: Math.cos(ang) * 460,
                    vy: Math.sin(ang) * 460,
                    radius: 5.0,
                    color: '#c084fc',
                    isPlayer: false,
                    damage: 35,
                    angle: ang - Math.PI / 2,
                  });
                }
              }
              if (!boss.isCloaked && boss.attackTimer >= 0.8) {
                boss.attackTimer = 0;
                const ang = Math.atan2(player.y - (boss.y + 26), player.x - boss.x);
                projectilesRef.current.push({
                  id: `stalker_pulse_${Date.now()}`,
                  x: boss.x,
                  y: boss.y + 26,
                  vx: Math.cos(ang) * 310,
                  vy: Math.sin(ang) * 310,
                  radius: 4.0,
                  color: '#a855f7',
                  isPlayer: false,
                  damage: 20,
                  angle: ang - Math.PI / 2,
                });
              }
            }
            // 5. ABYSSAL WARDEN (Sector 5 Mini-Boss)
            else if (s === 5) {
              // Update orbiting barrier shield orbs
              const orbRadius = boss.phase === 2 ? 55 : 40;
              const orbRot = timestamp * 0.003;
              if (boss.subNodes) {
                boss.subNodes.forEach((node, nIdx) => {
                  node.x = boss.x + Math.cos(orbRot + nIdx * Math.PI) * orbRadius;
                  node.y = boss.y + Math.sin(orbRot + nIdx * Math.PI) * (orbRadius * 0.6);
                });
              }
              const interval = boss.phase === 1 ? 0.75 : 0.5;
              if (boss.attackTimer >= interval) {
                boss.attackTimer = 0;
                [-0.18, 0, 0.18].forEach((angOff, pIdx) => {
                  const spd = 270;
                  projectilesRef.current.push({
                    id: `warden_${Date.now()}_${pIdx}`,
                    x: boss.x,
                    y: boss.y + 28,
                    vx: Math.sin(angOff) * spd,
                    vy: Math.cos(angOff) * spd,
                    radius: 4.2,
                    color: '#22c55e',
                    isPlayer: false,
                    damage: 20,
                    angle: angOff,
                  });
                });
              }
            }
          } else {
            // COLOSSAL MAIN BOSS (3 Phases with Sector-Specific Mechanics)
            const v = boss.sectorVariant;
            // Main Boss Phase Transitions
            if (boss.phase === 1 && boss.hp <= boss.maxHp * 0.66) {
              boss.phase = 2;
              boss.phaseTimer = 0;
              boss.attackTimer = 0;
              boss.skillTimer = 0;
              boss.specialTimer = 0;
              Sounds.playBossSiren(isMutedRef.current);
              screenShakeRef.current = 22;
              spawnExplosion(boss.x - 55, boss.y, '#f59e0b', 25);
              spawnExplosion(boss.x + 55, boss.y, '#f59e0b', 25);

              if (v === 1) {
                boss.skillTitle = 'CLUSTER MORTARS & WINGMEN';
                addFloatingText('PHASE 2: CLUSTER MORTARS & WINGMEN!', boss.x, boss.y + 48, '#38bdf8', 1.4);
                // Deploy 1 escort interceptor (balanced for Sector 1 early game)
                enemiesRef.current.push(
                  createBossEscortDrone(boss.x + (Math.random() < 0.5 ? -70 : 70), boss.y, player.x, player.y, 1)
                );
                Sounds.playMissileLaunch(isMutedRef.current);
              } else if (v === 2) {
                boss.skillTitle = 'SOLAR FLARE BEAM SWEEP';
                addFloatingText('PHASE 2: SOLAR FLARE BEAM SWEEP!', boss.x, boss.y + 48, '#fbbf24', 1.4);
              } else if (v === 3) {
                boss.skillTitle = 'BLOODSEEKER SWARM';
                addFloatingText('PHASE 2: BLOODSEEKER SWARM!', boss.x, boss.y + 48, '#f43f5e', 1.4);
              } else if (v === 4) {
                boss.skillTitle = 'SCISSOR MATRIX & BLINK';
                addFloatingText('PHASE 2: SCISSOR MATRIX & BLINK!', boss.x, boss.y + 48, '#a855f7', 1.4);
              } else if (v === 5) {
                boss.skillTitle = 'QUAD DEATH BEAMS & VORTEX';
                addFloatingText('PHASE 2: QUAD DEATH BEAMS & VORTEX!', boss.x, boss.y + 48, '#ef4444', 1.4);
              }
            } else if (boss.phase === 2 && boss.hp <= boss.maxHp * 0.33) {
              boss.phase = 3;
              boss.phaseTimer = 0;
              boss.attackTimer = 0;
              boss.skillTimer = 0;
              boss.specialTimer = 0;
              boss.shieldActive = false; // Armor shatters on Phase 3!
              boss.vx = (boss.vx > 0 ? 1 : -1) * (Math.abs(boss.vx) * (v === 1 ? 1.15 : 1.45));
              Sounds.playBossSiren(isMutedRef.current);
              screenShakeRef.current = 30;
              spawnExplosion(boss.x, boss.y, '#ef4444', 35);

              if (v === 1) {
                boss.skillTitle = 'SIEGE OVERDRIVE BARRAGE';
                addFloatingText('PHASE 3: SIEGE OVERDRIVE BARRAGE!', boss.x, boss.y + 48, '#ef4444', 1.5);
                // Level 10 Phase 3: Pure 1v1 enrage duel without extra escort spam
              } else if (v === 2) {
                boss.skillTitle = 'SUPERNOVA INFERNO';
                addFloatingText('PHASE 3: SUPERNOVA INFERNO!', boss.x, boss.y + 48, '#f97316', 1.5);
              } else if (v === 3) {
                boss.skillTitle = 'SUPERSONIC DIVE BLITZ';
                addFloatingText('PHASE 3: SUPERSONIC DIVE BLITZ!', boss.x, boss.y + 48, '#e11d48', 1.5);
              } else if (v === 4) {
                boss.skillTitle = 'DIMENSIONAL TEMPEST';
                addFloatingText('PHASE 3: DIMENSIONAL TEMPEST!', boss.x, boss.y + 48, '#c084fc', 1.5);
              } else if (v === 5) {
                boss.skillTitle = 'VOID CITADEL COLLAPSE';
                addFloatingText('PHASE 3: VOID CITADEL COLLAPSE!', boss.x, boss.y + 48, '#ef4444', 1.5);
                enemiesRef.current.push(
                  createBossEscortDrone(boss.x - 85, boss.y, player.x, player.y, -1),
                  createBossEscortDrone(boss.x + 85, boss.y, player.x, player.y, 1)
                );
              }
            }

            boss.attackTimer += dt;
            boss.skillTimer += dt;
            boss.specialTimer = (boss.specialTimer ?? 0) + dt;

            // VARIANT 1: IRON LEVIATHAN (Heavy Kinetic Railguns + Aegis Blast Shield + Cluster Mortars + Escort Drone)
            if (v === 1) {
              if (boss.phase === 1) {
                boss.shieldActive = true;
                boss.aimWarningTimer = Math.max(0, 0.95 - boss.attackTimer);
                if (boss.attackTimer >= 0.95) {
                  boss.attackTimer = 0;
                  const turretOff = boss.width * 0.35;
                  [-turretOff, turretOff].forEach((offX, rIdx) => {
                    const ang = Math.atan2(player.y - (boss.y + 36), player.x - (boss.x + offX));
                    projectilesRef.current.push({
                      id: `leviathan_rail_${Date.now()}_${rIdx}`,
                      x: boss.x + offX,
                      y: boss.y + 36,
                      vx: Math.cos(ang) * 310,
                      vy: Math.sin(ang) * 310,
                      radius: 4.8,
                      color: '#38bdf8',
                      isPlayer: false,
                      damage: 20,
                      angle: ang - Math.PI / 2,
                    });
                  });
                }
              } else if (boss.phase === 2) {
                // Phase 2: Front Shield + 1 Escort Wingman + Alternating Railguns + Detonating Cluster Mortar
                boss.shieldActive = true;
                boss.aimWarningTimer = Math.max(0, 0.85 - boss.attackTimer);

                // Alternating twin railgun volleys (slower, predictable dodging window)
                if (boss.attackTimer >= 0.85) {
                  boss.attackTimer = 0;
                  const fromLeft = boss.phaseTimer % 1.7 < 0.85;
                  const offX = fromLeft ? -boss.width * 0.35 : boss.width * 0.35;
                  const ang = Math.atan2(player.y - (boss.y + 36), player.x - (boss.x + offX));
                  projectilesRef.current.push({
                    id: `leviathan_p2_${Date.now()}`,
                    x: boss.x + offX,
                    y: boss.y + 36,
                    vx: Math.cos(ang) * 305,
                    vy: Math.sin(ang) * 305,
                    radius: 4.6,
                    color: '#38bdf8',
                    isPlayer: false,
                    damage: 20,
                    angle: ang - Math.PI / 2,
                  });
                }

                // Detonating High-Explosive Cluster Mortar (1 shell at a time, 5 shrapnels)
                if (boss.skillTimer >= 3.2) {
                  boss.skillTimer = 0;
                  Sounds.playMissileLaunch(isMutedRef.current);
                  const offX = (Math.random() - 0.5) * 60;
                  projectilesRef.current.push({
                    id: `cluster_mortar_${Date.now()}`,
                    x: boss.x + offX,
                    y: boss.y + 38,
                    vx: (player.x - (boss.x + offX)) * 0.22,
                    vy: 145,
                    radius: 6.0,
                    color: '#f59e0b',
                    isPlayer: false,
                    damage: 20,
                    angle: 0,
                    clusterTimer: 1.05,
                    clusterCount: 5,
                    clusterColor: '#f59e0b',
                  });
                }

                // Escort Drone Reinforcement only after 12s if none active
                if (enemiesRef.current.length === 0 && (boss.specialTimer ?? 0) >= 12.0) {
                  boss.specialTimer = 0;
                  enemiesRef.current.push(
                    createBossEscortDrone(boss.x + (Math.random() < 0.5 ? -70 : 70), boss.y, player.x, player.y, 1)
                  );
                  Sounds.playMissileLaunch(isMutedRef.current);
                  addFloatingText('ESCORT DRONE REINFORCEMENT', boss.x, boss.y + 40, '#f59e0b', 1.15);
                }
              } else {
                // Phase 3: Siege Overdrive (Gatling Sweep + Occasional Mortar + Minor EMP Shockwave)
                boss.shieldActive = false;

                // Sweeping Gatling Railgun Barrage (fired every 0.25s, moderate speed)
                if (boss.attackTimer >= 0.25) {
                  boss.attackTimer = 0;
                  const sweepAngle = Math.sin(boss.phaseTimer * 3.2) * 0.24;
                  const baseAng = Math.atan2(player.y - (boss.y + 36), player.x - boss.x) + sweepAngle;
                  const turretOff = (Math.random() - 0.5) * (boss.width * 0.65);
                  projectilesRef.current.push({
                    id: `siege_gatling_${Date.now()}`,
                    x: boss.x + turretOff,
                    y: boss.y + 36,
                    vx: Math.cos(baseAng) * 330,
                    vy: Math.sin(baseAng) * 330,
                    radius: 4.8,
                    color: '#ef4444',
                    isPlayer: false,
                    damage: 22,
                    angle: baseAng - Math.PI / 2,
                  });
                }

                // Defensive EMP Shockwave Pulse & Radial Kinetic Ring (every 4.5s, 6 bullets, no player bullet wipe)
                if (boss.skillTimer >= 4.5) {
                  boss.skillTimer = 0;
                  Sounds.playEmpBomb(isMutedRef.current);
                  screenShakeRef.current = 12;
                  spawnExplosion(boss.x, boss.y + 30, '#ef4444', 22);
                  addFloatingText('EMP PULSE!', boss.x, boss.y + 45, '#ef4444', 1.25);

                  // 6-way kinetic bullet ring (fair to weave between)
                  for (let k = 0; k < 6; k++) {
                    const a = (k * Math.PI * 2) / 6;
                    projectilesRef.current.push({
                      id: `emp_shrapnel_${Date.now()}_${k}`,
                      x: boss.x,
                      y: boss.y + 35,
                      vx: Math.cos(a) * 230,
                      vy: Math.sin(a) * 230,
                      radius: 4.2,
                      color: '#ef4444',
                      isPlayer: false,
                      damage: 20,
                      angle: a - Math.PI / 2,
                    });
                  }
                }

                // Mortar Bombing (1 shell every 3.8s)
                if ((boss.specialTimer ?? 0) >= 3.8) {
                  boss.specialTimer = 0;
                  const ox = (Math.random() - 0.5) * 80;
                  projectilesRef.current.push({
                    id: `carpet_mortar_${Date.now()}`,
                    x: boss.x + ox,
                    y: boss.y + 38,
                    vx: (player.x - (boss.x + ox)) * 0.2,
                    vy: 160,
                    radius: 6.0,
                    color: '#f97316',
                    isPlayer: false,
                    damage: 22,
                    angle: 0,
                    clusterTimer: 0.95,
                    clusterCount: 5,
                    clusterColor: '#f97316',
                  });
                }
              }
            }
            // VARIANT 2: SOLAR HYDRA (Dynamic Sweeping Solar Prominence Beam + Twin Scissor Lasers + Pinwheel Danmaku)
            else if (v === 2) {
              if (boss.phase === 1) {
                // Alternating left and right head 3-way fan spreads
                if (boss.attackTimer >= 0.7) {
                  boss.attackTimer = 0;
                  const fromLeft = boss.phaseTimer % 1.4 < 0.7;
                  const headX = boss.x + (fromLeft ? -boss.width * 0.35 : boss.width * 0.35);
                  const baseAng = Math.atan2(player.y - (boss.y + 32), player.x - headX);
                  [-0.2, 0, 0.2].forEach((offA, hIdx) => {
                    const a = baseAng + offA;
                    projectilesRef.current.push({
                      id: `hydra_fan_${Date.now()}_${hIdx}`,
                      x: headX,
                      y: boss.y + 32,
                      vx: Math.cos(a) * 290,
                      vy: Math.sin(a) * 290,
                      radius: 4.5,
                      color: '#fbbf24',
                      isPlayer: false,
                      damage: 22,
                      angle: a - Math.PI / 2,
                    });
                  });
                }
              } else if (boss.phase === 2) {
                // Phase 2: Dynamic Sweeping Solar Prominence Beam + Side Heads Crossfire + Pulsing Solar Bomb
                const beamCycle = boss.phaseTimer % 4.2;
                const dynamicSweep = Math.sin(boss.phaseTimer * 2.8) * 0.46;

                if (beamCycle < 1.0) {
                  boss.beamWarning = true;
                  boss.beamActive = false;
                  boss.beamAngle = dynamicSweep;
                } else if (beamCycle >= 1.0 && beamCycle < 2.6) {
                  boss.beamWarning = false;
                  boss.beamActive = true;
                  boss.beamAngle = dynamicSweep;

                  // Sweeping beam hit detection against player
                  if (player.y > boss.y + 35) {
                    const targetXAtPlayerY = boss.x + (player.y - (boss.y + 42)) * Math.tan(boss.beamAngle);
                    if (Math.abs(player.x - targetXAtPlayerY) < 26 + player.width / 2) {
                      applyPlayerDamage(45, 'SOLAR FLARE BEAM! -45 SHIELD');
                    }
                  }
                } else {
                  boss.beamWarning = false;
                  boss.beamActive = false;
                }

                // Crossfire Plasma Volleys from left & right serpent heads
                if (boss.attackTimer >= 0.52) {
                  boss.attackTimer = 0;
                  [-boss.width * 0.35, boss.width * 0.35].forEach((hx, hIdx) => {
                    const ang = Math.atan2(player.y - (boss.y + 32), player.x - (boss.x + hx));
                    [-0.15, 0.15].forEach((offA, aIdx) => {
                      const a = ang + offA;
                      projectilesRef.current.push({
                        id: `hydra_side_${Date.now()}_${hIdx}_${aIdx}`,
                        x: boss.x + hx,
                        y: boss.y + 32,
                        vx: Math.cos(a) * 320,
                        vy: Math.sin(a) * 320,
                        radius: 4.4,
                        color: '#f97316',
                        isPlayer: false,
                        damage: 22,
                        angle: a - Math.PI / 2,
                      });
                    });
                  });
                }

                // Pulsing Solar Flare Core Bomb (drifts slowly, detonates into 12-way solar ring)
                if (boss.skillTimer >= 2.8) {
                  boss.skillTimer = 0;
                  Sounds.playBossCharge(isMutedRef.current);
                  projectilesRef.current.push({
                    id: `solar_core_bomb_${Date.now()}`,
                    x: boss.x,
                    y: boss.y + 35,
                    vx: (player.x - boss.x) * 0.25,
                    vy: 110,
                    radius: 7.5,
                    color: '#fbbf24',
                    isPlayer: false,
                    damage: 28,
                    angle: 0,
                    clusterTimer: 1.4,
                    clusterCount: 12,
                    clusterColor: '#fbbf24',
                  });
                }
              } else {
                // Phase 3: Supernova Inferno (Twin Solar Scissor Lasers + 4-Arm Pinwheel Danmaku + Plasma Eruptions)
                const scissorCycle = boss.phaseTimer % 3.6;
                const leftSweep = -0.34 + Math.sin(boss.phaseTimer * 2.4) * 0.32;
                const rightSweep = 0.34 - Math.sin(boss.phaseTimer * 2.4) * 0.32;

                if (scissorCycle < 0.9) {
                  boss.beamWarning = true;
                  boss.beamWarning2 = true;
                  boss.beamActive = false;
                  boss.beamActive2 = false;
                  boss.beamAngle = leftSweep;
                  boss.beamAngle2 = rightSweep;
                } else if (scissorCycle >= 0.9 && scissorCycle < 2.3) {
                  boss.beamWarning = false;
                  boss.beamWarning2 = false;
                  boss.beamActive = true;
                  boss.beamActive2 = true;
                  boss.beamAngle = leftSweep;
                  boss.beamAngle2 = rightSweep;

                  // Twin Scissor laser collision
                  if (player.y > boss.y + 35) {
                    const leftBeamX = boss.x - boss.width * 0.35 + (player.y - (boss.y + 42)) * Math.tan(boss.beamAngle);
                    const rightBeamX = boss.x + boss.width * 0.35 + (player.y - (boss.y + 42)) * Math.tan(boss.beamAngle2 ?? 0);
                    if (
                      Math.abs(player.x - leftBeamX) < 24 + player.width / 2 ||
                      Math.abs(player.x - rightBeamX) < 24 + player.width / 2
                    ) {
                      applyPlayerDamage(45, 'SCISSOR SOLAR BEAM! -45 SHIELD');
                    }
                  }
                } else {
                  boss.beamWarning = false;
                  boss.beamWarning2 = false;
                  boss.beamActive = false;
                  boss.beamActive2 = false;
                }

                // 4-Arm Rotating Solar Pinwheel Danmaku (swirling fire vortex)
                if (boss.attackTimer >= 0.26) {
                  boss.attackTimer = 0;
                  const baseRot = boss.phaseTimer * 3.2;
                  for (let k = 0; k < 4; k++) {
                    const rotA = baseRot + (k * Math.PI) / 2;
                    projectilesRef.current.push({
                      id: `hydra_pinwheel_${Date.now()}_${k}`,
                      x: boss.x,
                      y: boss.y + 35,
                      vx: Math.cos(rotA) * 270,
                      vy: Math.sin(rotA) * 270,
                      radius: 4.6,
                      color: '#f97316',
                      isPlayer: false,
                      damage: 22,
                      angle: rotA - Math.PI / 2,
                    });
                  }
                }

                // Downward 5-Way Plasma Eruptions
                if (boss.skillTimer >= 0.75) {
                  boss.skillTimer = 0;
                  const baseAng = Math.atan2(player.y - (boss.y + 35), player.x - boss.x);
                  [-0.24, -0.12, 0, 0.12, 0.24].forEach((offA, pIdx) => {
                    const a = baseAng + offA;
                    projectilesRef.current.push({
                      id: `solar_eruption_${Date.now()}_${pIdx}`,
                      x: boss.x,
                      y: boss.y + 35,
                      vx: Math.cos(a) * 360,
                      vy: Math.sin(a) * 360,
                      radius: 4.8,
                      color: '#ef4444',
                      isPlayer: false,
                      damage: 24,
                      angle: a - Math.PI / 2,
                    });
                  });
                }
              }
            }
            // VARIANT 3: CRIMSON OVERLORD (Bloodseeker Homing Salvos + Interleaving Danmaku + Supersonic Dive Blitz)
            else if (v === 3) {
              if (boss.phase === 1) {
                // Dual counter-rotating spiral danmaku curtains
                if (boss.attackTimer >= 0.72) {
                  boss.attackTimer = 0;
                  const baseA = boss.phaseTimer * 2.2;
                  for (let k = 0; k < 6; k++) {
                    const a1 = baseA + (k * Math.PI * 2) / 6;
                    const a2 = -baseA + (k * Math.PI * 2) / 6;
                    projectilesRef.current.push(
                      {
                        id: `crimson_danmaku_1_${Date.now()}_${k}`,
                        x: boss.x - 20,
                        y: boss.y + 36,
                        vx: Math.cos(a1) * 230,
                        vy: Math.sin(a1) * 230,
                        radius: 4.2,
                        color: '#f43f5e',
                        isPlayer: false,
                        damage: 20,
                        angle: a1 - Math.PI / 2,
                      },
                      {
                        id: `crimson_danmaku_2_${Date.now()}_${k}`,
                        x: boss.x + 20,
                        y: boss.y + 36,
                        vx: Math.cos(a2) * 230,
                        vy: Math.sin(a2) * 230,
                        radius: 4.2,
                        color: '#fb7185',
                        isPlayer: false,
                        damage: 20,
                        angle: a2 - Math.PI / 2,
                      }
                    );
                  }
                }
              } else if (boss.phase === 2) {
                // Phase 2: Dual Interleaving Danmaku + Homing Bloodseeker Salvo + Zigzag Mines
                if (boss.attackTimer >= 0.46) {
                  boss.attackTimer = 0;
                  const baseA = boss.phaseTimer * 2.6;
                  for (let k = 0; k < 5; k++) {
                    const a1 = baseA + (k * Math.PI * 2) / 5;
                    const a2 = -baseA + (k * Math.PI * 2) / 5;
                    projectilesRef.current.push(
                      {
                        id: `crimson_p2_1_${Date.now()}_${k}`,
                        x: boss.x - 30,
                        y: boss.y + 36,
                        vx: Math.cos(a1) * 250,
                        vy: Math.sin(a1) * 250,
                        radius: 4.2,
                        color: '#f43f5e',
                        isPlayer: false,
                        damage: 22,
                        angle: a1 - Math.PI / 2,
                      },
                      {
                        id: `crimson_p2_2_${Date.now()}_${k}`,
                        x: boss.x + 30,
                        y: boss.y + 36,
                        vx: Math.cos(a2) * 250,
                        vy: Math.sin(a2) * 250,
                        radius: 4.2,
                        color: '#fb7185',
                        isPlayer: false,
                        damage: 22,
                        angle: a2 - Math.PI / 2,
                      }
                    );
                  }
                }

                // 4 Homing Bloodseeker Tracking Torpedoes
                if (boss.skillTimer >= 2.0) {
                  boss.skillTimer = 0;
                  Sounds.playMissileLaunch(isMutedRef.current);
                  [-50, -18, 18, 50].forEach((ox, sIdx) => {
                    projectilesRef.current.push({
                      id: `bloodseeker_${Date.now()}_${sIdx}`,
                      x: boss.x + ox,
                      y: boss.y + 36,
                      vx: (Math.random() - 0.5) * 80,
                      vy: 180,
                      radius: 5.5,
                      color: '#e11d48',
                      isPlayer: false,
                      damage: 25,
                      angle: 0,
                      isHoming: true,
                    });
                  });
                }

                // Zigzag wingtip proximity warp mines
                if ((boss.specialTimer ?? 0) >= 1.6) {
                  boss.specialTimer = 0;
                  [-boss.width * 0.45, boss.width * 0.45].forEach((ox, mIdx) => {
                    projectilesRef.current.push({
                      id: `crimson_mine_${Date.now()}_${mIdx}`,
                      x: boss.x + ox,
                      y: boss.y + 38,
                      vx: 0,
                      vy: 75,
                      radius: 6.0,
                      color: '#be123c',
                      isPlayer: false,
                      damage: 28,
                      angle: 0,
                    });
                  });
                }
              } else {
                // Phase 3: Supersonic Dive Blitz (Deep swoop + Apex 12-way Detonation + Blade Rain + Phantasms)
                const diveCycle = boss.phaseTimer % 4.2;

                if (diveCycle < 1.5) {
                  // Swoop dive down deep toward player ship (reaching y ~ 390!)
                  const prog = Math.sin((diveCycle / 1.5) * Math.PI);
                  boss.y = 128 + prog * 265;

                  // Play alarm at start of dive
                  if (diveCycle < 0.1 && (boss.diveTimer ?? 0) === 0) {
                    Sounds.playSwoopAlarm(isMutedRef.current);
                    screenShakeRef.current = 10;
                  }

                  // Apex Ring Detonation at the lowest point of the swoop dive
                  if (prog > 0.95 && (boss.diveTimer ?? 0) === 0) {
                    boss.diveTimer = 1;
                    Sounds.playEnemyExplode(isMutedRef.current);
                    screenShakeRef.current = 24;
                    spawnExplosion(boss.x, boss.y, '#ef4444', 28);
                    addFloatingText('APEX DETONATION!', boss.x, boss.y - 25, '#ef4444', 1.35);

                    // 12-way razor shrapnel ring point-blank!
                    for (let k = 0; k < 12; k++) {
                      const a = (k * Math.PI * 2) / 12;
                      projectilesRef.current.push({
                        id: `apex_shrapnel_${Date.now()}_${k}`,
                        x: boss.x,
                        y: boss.y,
                        vx: Math.cos(a) * 310,
                        vy: Math.sin(a) * 310,
                        radius: 4.8,
                        color: '#ef4444',
                        isPlayer: false,
                        damage: 26,
                        angle: a - Math.PI / 2,
                      });
                    }
                  }
                } else {
                  boss.y = 128;
                  boss.diveTimer = 0;
                }

                // Staggered Crimson Blade Rain (downward fan barrages every 0.28s)
                if (boss.attackTimer >= 0.28) {
                  boss.attackTimer = 0;
                  const baseAng = Math.atan2(player.y - (boss.y + 36), player.x - boss.x);
                  [-0.45, -0.3, -0.15, 0, 0.15, 0.3, 0.45].forEach((offA, bIdx) => {
                    const a = baseAng + offA;
                    projectilesRef.current.push({
                      id: `blade_rain_${Date.now()}_${bIdx}`,
                      x: boss.x + (bIdx - 3) * 16,
                      y: boss.y + 36,
                      vx: Math.cos(a) * 390,
                      vy: Math.sin(a) * 390,
                      radius: 4.6,
                      color: '#ef4444',
                      isPlayer: false,
                      damage: 25,
                      angle: a - Math.PI / 2,
                    });
                  });
                }

                // Shadow Phantasm Afterimages firing targeted needles
                boss.mirageX1 = boss.x - 75;
                boss.mirageX2 = boss.x + 75;
                if (boss.skillTimer >= 0.85) {
                  boss.skillTimer = 0;
                  [boss.mirageX1, boss.mirageX2].forEach((mx, mIdx) => {
                    const ang = Math.atan2(player.y - (boss.y + 30), player.x - mx);
                    projectilesRef.current.push({
                      id: `phantasm_needle_${Date.now()}_${mIdx}`,
                      x: mx,
                      y: boss.y + 30,
                      vx: Math.cos(ang) * 370,
                      vy: Math.sin(ang) * 370,
                      radius: 4.0,
                      color: '#f43f5e',
                      isPlayer: false,
                      damage: 20,
                      angle: ang - Math.PI / 2,
                    });
                  });
                }
              }
            }
            // VARIANT 4: QUANTUM CHIMERA (Quantum Phase Blink + Scissor Laser Matrix + Dimensional Mirage Clones)
            else if (v === 4) {
              if (boss.phase === 1) {
                // Quantum Phase Blink every 3.0s
                if (boss.skillTimer >= 3.0) {
                  boss.skillTimer = 0;
                  Sounds.playBossTeleport(isMutedRef.current);
                  const decoyX = boss.x;
                  const decoyY = boss.y;
                  spawnExplosion(decoyX, decoyY, '#a855f7', 20);
                  boss.x = 100 + Math.random() * (CANVAS_WIDTH - 200);
                  addFloatingText('QUANTUM BLINK!', boss.x, boss.y + 36, '#c084fc', 1.2);
                  setTimeout(() => {
                    if (isPlayingRef.current && bossRef.current.active) {
                      for (let k = 0; k < 6; k++) {
                        const a = (k * Math.PI * 2) / 6;
                        projectilesRef.current.push({
                          id: `decoy_shrap_${Date.now()}_${k}`,
                          x: decoyX,
                          y: decoyY,
                          vx: Math.cos(a) * 250,
                          vy: Math.sin(a) * 250,
                          radius: 4.0,
                          color: '#a855f7',
                          isPlayer: false,
                          damage: 20,
                          angle: a - Math.PI / 2,
                        });
                      }
                    }
                  }, 700);
                }

                if (boss.attackTimer >= 0.68) {
                  boss.attackTimer = 0;
                  const ang = Math.atan2(player.y - (boss.y + 36), player.x - boss.x);
                  projectilesRef.current.push({
                    id: `quantum_pulse_${Date.now()}`,
                    x: boss.x,
                    y: boss.y + 36,
                    vx: Math.cos(ang) * 340,
                    vy: Math.sin(ang) * 340,
                    radius: 4.4,
                    color: '#c084fc',
                    isPlayer: false,
                    damage: 22,
                    angle: ang - Math.PI / 2,
                  });
                }
              } else if (boss.phase === 2) {
                // Phase 2: Quantum Blink Ambush + Dual Sweeping Scissor Lasers + Tachyon Spreads
                if (boss.skillTimer >= 2.6) {
                  boss.skillTimer = 0;
                  Sounds.playBossTeleport(isMutedRef.current);
                  const decoyX = boss.x;
                  const decoyY = boss.y;
                  spawnExplosion(decoyX, decoyY, '#c084fc', 22);
                  boss.x = 80 + Math.random() * (CANVAS_WIDTH - 160);
                  addFloatingText('QUANTUM BLINK AMBUSH!', boss.x, boss.y + 36, '#c084fc', 1.3);

                  // Decoy detonates into 8-way tachyon ring
                  setTimeout(() => {
                    if (isPlayingRef.current && bossRef.current.active) {
                      Sounds.playEnemyExplode(isMutedRef.current);
                      spawnExplosion(decoyX, decoyY, '#a855f7', 16);
                      for (let k = 0; k < 8; k++) {
                        const a = (k * Math.PI * 2) / 8;
                        projectilesRef.current.push({
                          id: `decoy_shrap2_${Date.now()}_${k}`,
                          x: decoyX,
                          y: decoyY,
                          vx: Math.cos(a) * 270,
                          vy: Math.sin(a) * 270,
                          radius: 4.2,
                          color: '#a855f7',
                          isPlayer: false,
                          damage: 22,
                          angle: a - Math.PI / 2,
                        });
                      }
                    }
                  }, 650);
                }

                // Dual Sweeping Scissor Lasers
                const beamCycle = boss.phaseTimer % 3.6;
                const sweepA = Math.sin(boss.phaseTimer * 2.2) * 0.44;

                if (beamCycle < 0.9) {
                  boss.beamWarning = true;
                  boss.beamWarning2 = true;
                  boss.beamActive = false;
                  boss.beamActive2 = false;
                  boss.beamAngle = sweepA;
                  boss.beamAngle2 = -sweepA;
                } else if (beamCycle >= 0.9 && beamCycle < 2.3) {
                  boss.beamWarning = false;
                  boss.beamWarning2 = false;
                  boss.beamActive = true;
                  boss.beamActive2 = true;
                  boss.beamAngle = sweepA;
                  boss.beamAngle2 = -sweepA;

                  if (player.y > boss.y + 40) {
                    const beamX1 = boss.x - 50 + (player.y - (boss.y + 40)) * Math.tan(boss.beamAngle);
                    const beamX2 = boss.x + 50 + (player.y - (boss.y + 40)) * Math.tan(boss.beamAngle2 ?? 0);
                    if (
                      Math.abs(player.x - beamX1) < 22 + player.width / 2 ||
                      Math.abs(player.x - beamX2) < 22 + player.width / 2
                    ) {
                      applyPlayerDamage(45, 'SCISSOR LASER HIT! -45 SHIELD');
                    }
                  }
                } else {
                  boss.beamWarning = false;
                  boss.beamWarning2 = false;
                  boss.beamActive = false;
                  boss.beamActive2 = false;
                }

                // 5-way tachyon shard spreads
                if (boss.attackTimer >= 0.48) {
                  boss.attackTimer = 0;
                  const baseAng = Math.atan2(player.y - (boss.y + 36), player.x - boss.x);
                  [-0.24, -0.12, 0, 0.12, 0.24].forEach((offA, qIdx) => {
                    const ang = baseAng + offA;
                    projectilesRef.current.push({
                      id: `quantum_q2_${Date.now()}_${qIdx}`,
                      x: boss.x,
                      y: boss.y + 36,
                      vx: Math.cos(ang) * 340,
                      vy: Math.sin(ang) * 340,
                      radius: 4.4,
                      color: '#a855f7',
                      isPlayer: false,
                      damage: 22,
                      angle: ang - Math.PI / 2,
                    });
                  });
                }
              } else {
                // Phase 3: Dimensional Collapse (Rapid Hyper-Space Blink + Holographic Mirages + Tachyon Tempest)
                boss.beamActive = false;
                boss.beamActive2 = false;
                boss.beamWarning = false;
                boss.beamWarning2 = false;

                // Rapid Hyper-Space Blink (every 1.6s) with point-blank 10-way shockwave ring!
                if (boss.skillTimer >= 1.6) {
                  boss.skillTimer = 0;
                  Sounds.playBossTeleport(isMutedRef.current);
                  screenShakeRef.current = 14;
                  spawnExplosion(boss.x, boss.y, '#c084fc', 25);
                  boss.x = 80 + Math.random() * (CANVAS_WIDTH - 160);
                  addFloatingText('WARP SHIFT!', boss.x, boss.y + 36, '#c084fc', 1.25);

                  // Instant Point-Blank Tachyon Shockwave Ring
                  for (let k = 0; k < 10; k++) {
                    const a = (k * Math.PI * 2) / 10;
                    projectilesRef.current.push({
                      id: `warp_ring_${Date.now()}_${k}`,
                      x: boss.x,
                      y: boss.y + 36,
                      vx: Math.cos(a) * 280,
                      vy: Math.sin(a) * 280,
                      radius: 4.5,
                      color: '#c084fc',
                      isPlayer: false,
                      damage: 24,
                      angle: a - Math.PI / 2,
                    });
                  }
                }

                // Dual Holographic Mirage Projections
                boss.mirageX1 = Math.max(60, boss.x - 115);
                boss.mirageX2 = Math.min(CANVAS_WIDTH - 60, boss.x + 115);
                if ((boss.specialTimer ?? 0) >= 0.65) {
                  boss.specialTimer = 0;
                  [boss.mirageX1, boss.mirageX2].forEach((mx, mIdx) => {
                    const ang = Math.atan2(player.y - (boss.y + 30), player.x - mx);
                    projectilesRef.current.push({
                      id: `mirage_laser_${Date.now()}_${mIdx}`,
                      x: mx,
                      y: boss.y + 30,
                      vx: Math.cos(ang) * 360,
                      vy: Math.sin(ang) * 360,
                      radius: 4.0,
                      color: '#a855f7',
                      isPlayer: false,
                      damage: 20,
                      angle: ang - Math.PI / 2,
                    });
                  });
                }

                // Continuous Tachyon Tempest (5-way spread every 0.28s)
                if (boss.attackTimer >= 0.28) {
                  boss.attackTimer = 0;
                  const baseAng = Math.atan2(player.y - (boss.y + 36), player.x - boss.x);
                  [-0.32, -0.16, 0, 0.16, 0.32].forEach((offA, tIdx) => {
                    const a = baseAng + offA;
                    projectilesRef.current.push({
                      id: `tachyon_tempest_${Date.now()}_${tIdx}`,
                      x: boss.x,
                      y: boss.y + 36,
                      vx: Math.cos(a) * 390,
                      vy: Math.sin(a) * 390,
                      radius: 4.6,
                      color: '#c084fc',
                      isPlayer: false,
                      damage: 24,
                      angle: a - Math.PI / 2,
                    });
                  });
                }
              }
            }
            // VARIANT 5: OMEGA VOID EMPEROR (Gravitational Singularity + Dual Sweeping Death Beams + Orbiting Pylons + Orbital Strikes)
            else if (v === 5) {
              // Update orbiting barrier satellite pylons positions
              if (boss.subNodes) {
                const rotPylons = timestamp * 0.0018;
                const orbRadius = boss.phase === 3 ? 135 : 115;
                boss.subNodes.forEach((node, pIdx) => {
                  node.x = boss.x + Math.cos(rotPylons + (pIdx * Math.PI) / 2) * orbRadius;
                  node.y = boss.y + Math.sin(rotPylons + (pIdx * Math.PI) / 2) * (orbRadius * 0.65);
                });
              }

              // Event Horizon Gravitational Singularity Pull: pulls player ship toward center-top
              if (boss.phase >= 1 && player.y > boss.y + 50) {
                const pullPower = boss.phase === 3 ? 55 : 42;
                player.y = Math.max(player.height / 2 + 50, player.y - pullPower * dt);
                player.x += (boss.x - player.x) * (boss.phase === 3 ? 0.75 : 0.55) * dt;
              }

              if (boss.phase === 1) {
                // Singularity Void Rings
                if (boss.attackTimer >= 0.8) {
                  boss.attackTimer = 0;
                  const ringCount = 10;
                  const baseA = boss.phaseTimer * 1.5;
                  for (let k = 0; k < ringCount; k++) {
                    const a = baseA + (k * Math.PI * 2) / ringCount;
                    projectilesRef.current.push({
                      id: `void_ring_${Date.now()}_${k}`,
                      x: boss.x,
                      y: boss.y + 40,
                      vx: Math.cos(a) * 230,
                      vy: Math.sin(a) * 230,
                      radius: 4.5,
                      color: '#22c55e',
                      isPlayer: false,
                      damage: 22,
                      angle: a - Math.PI / 2,
                    });
                  }
                }
              } else if (boss.phase === 2) {
                // Phase 2: Dual Sweeping Death Beams + Orbiting Pylons + Seeker Torpedoes
                const beamCycle = boss.phaseTimer % 4.0;
                const sweepA = Math.sin(boss.phaseTimer * 2.2) * 0.48;

                if (beamCycle < 1.0) {
                  boss.beamWarning = true;
                  boss.beamWarning2 = true;
                  boss.beamActive = false;
                  boss.beamActive2 = false;
                  boss.beamAngle = sweepA;
                  boss.beamAngle2 = -sweepA;
                } else if (beamCycle >= 1.0 && beamCycle < 2.5) {
                  boss.beamWarning = false;
                  boss.beamWarning2 = false;
                  boss.beamActive = true;
                  boss.beamActive2 = true;
                  boss.beamAngle = sweepA;
                  boss.beamAngle2 = -sweepA;

                  if (player.y > boss.y + 40) {
                    const beamX1 = boss.x + (player.y - (boss.y + 42)) * Math.tan(boss.beamAngle);
                    const beamX2 = boss.x + (player.y - (boss.y + 42)) * Math.tan(boss.beamAngle2 ?? 0);
                    if (
                      Math.abs(player.x - beamX1) < 24 + player.width / 2 ||
                      Math.abs(player.x - beamX2) < 24 + player.width / 2
                    ) {
                      applyPlayerDamage(50, 'VOID MEGA-BEAM HIT! -50 SHIELD');
                    }
                  }
                } else {
                  boss.beamWarning = false;
                  boss.beamWarning2 = false;
                  boss.beamActive = false;
                  boss.beamActive2 = false;
                }

                // 3 Homing Dark-Matter Seeker Torpedoes
                if (boss.skillTimer >= 2.2) {
                  boss.skillTimer = 0;
                  Sounds.playMissileLaunch(isMutedRef.current);
                  [-45, 0, 45].forEach((ox, sIdx) => {
                    projectilesRef.current.push({
                      id: `void_torp_${Date.now()}_${sIdx}`,
                      x: boss.x + ox,
                      y: boss.y + 42,
                      vx: (Math.random() - 0.5) * 80,
                      vy: 175,
                      radius: 5.5,
                      color: '#10b981',
                      isPlayer: false,
                      damage: 26,
                      angle: 0,
                      isHoming: true,
                    });
                  });
                }

                // Pylons fire alternating emerald plasma bolts
                if (boss.attackTimer >= 0.45) {
                  boss.attackTimer = 0;
                  const ang = Math.atan2(player.y - (boss.y + 42), player.x - boss.x);
                  projectilesRef.current.push({
                    id: `void_p2_${Date.now()}`,
                    x: boss.x,
                    y: boss.y + 42,
                    vx: Math.cos(ang) * 360,
                    vy: Math.sin(ang) * 360,
                    radius: 5.0,
                    color: '#ef4444',
                    isPlayer: false,
                    damage: 26,
                    angle: ang - Math.PI / 2,
                  });
                }
              } else {
                // Phase 3: Void Citadel Collapse (Supermassive Black Hole Pulse + Counter-Rotating Danmaku + Apocalyptic Orbital Strikes)
                boss.beamActive = false;
                boss.beamActive2 = false;
                boss.beamWarning = false;
                boss.beamWarning2 = false;

                // Supermassive Singularity Shockwave Pulse (16-way vortex ring every 2.4s)
                if (boss.skillTimer >= 2.4) {
                  boss.skillTimer = 0;
                  Sounds.playBossSiren(isMutedRef.current);
                  screenShakeRef.current = 26;
                  spawnExplosion(boss.x, boss.y + 40, '#ef4444', 35);
                  addFloatingText('SUPERMASSIVE SINGULARITY COLLAPSE!', boss.x, boss.y + 48, '#ef4444', 1.45);

                  const count = 16;
                  const baseA = boss.phaseTimer * 2.8;
                  for (let k = 0; k < count; k++) {
                    const a = baseA + (k * Math.PI * 2) / count;
                    projectilesRef.current.push({
                      id: `singularity_vortex_${Date.now()}_${k}`,
                      x: boss.x,
                      y: boss.y + 40,
                      vx: Math.cos(a) * 270,
                      vy: Math.sin(a) * 270,
                      radius: 4.8,
                      color: '#ef4444',
                      isPlayer: false,
                      damage: 26,
                      angle: a - Math.PI / 2,
                    });
                  }
                }

                // Dual-Vortex Counter-Rotating Danmaku (every 0.28s)
                if (boss.attackTimer >= 0.28) {
                  boss.attackTimer = 0;
                  const baseA = boss.phaseTimer * 3.0;
                  for (let k = 0; k < 6; k++) {
                    const a1 = baseA + (k * Math.PI * 2) / 6;
                    const a2 = -baseA + (k * Math.PI * 2) / 6;
                    projectilesRef.current.push(
                      {
                        id: `void_cw_${Date.now()}_${k}`,
                        x: boss.x - 20,
                        y: boss.y + 40,
                        vx: Math.cos(a1) * 255,
                        vy: Math.sin(a1) * 255,
                        radius: 4.5,
                        color: '#ef4444',
                        isPlayer: false,
                        damage: 24,
                        angle: a1 - Math.PI / 2,
                      },
                      {
                        id: `void_ccw_${Date.now()}_${k}`,
                        x: boss.x + 20,
                        y: boss.y + 40,
                        vx: Math.cos(a2) * 255,
                        vy: Math.sin(a2) * 255,
                        radius: 4.5,
                        color: '#10b981',
                        isPlayer: false,
                        damage: 24,
                        angle: a2 - Math.PI / 2,
                      }
                    );
                  }
                }

                // Apocalyptic Orbital Strikes (Marks vertical columns, strikes with lightning beams!)
                const orbitalCycle = boss.phaseTimer % 3.4;
                if (orbitalCycle < 0.7) {
                  // Warning phase: lock-on columns
                  if (!boss.orbitalStrikeActive) {
                    boss.orbitalStrikeActive = true;
                    boss.orbitalStrikeWarn = true;
                    const lane1 = Math.max(45, Math.min(CANVAS_WIDTH - 45, player.x - 75 + (Math.random() - 0.5) * 40));
                    const lane2 = Math.max(45, Math.min(CANVAS_WIDTH - 45, player.x + 75 + (Math.random() - 0.5) * 40));
                    boss.orbitalStrikeX = [lane1, lane2];
                    Sounds.playBossCharge(isMutedRef.current);
                  }
                } else if (orbitalCycle >= 0.7 && orbitalCycle < 1.3) {
                  // Blast strike phase: high-voltage lightning columns!
                  boss.orbitalStrikeWarn = false;
                  if (boss.orbitalStrikeX) {
                    boss.orbitalStrikeX.forEach((laneX) => {
                      if (Math.abs(player.x - laneX) < 24) {
                        applyPlayerDamage(48, 'ORBITAL STRIKE HIT! -48 SHIELD');
                      }
                    });
                  }
                } else {
                  boss.orbitalStrikeActive = false;
                  boss.orbitalStrikeWarn = false;
                }

                // Escort Void Interceptors Reinforcement
                if (enemiesRef.current.length === 0 && (boss.specialTimer ?? 0) >= 5.5) {
                  boss.specialTimer = 0;
                  enemiesRef.current.push(
                    createBossEscortDrone(boss.x - 85, boss.y, player.x, player.y, -1),
                    createBossEscortDrone(boss.x + 85, boss.y, player.x, player.y, 1)
                  );
                }
              }
            }
          }
        }

        // Update Enemies
        for (let i = enemiesRef.current.length - 1; i >= 0; i--) {
          const enemy = enemiesRef.current[i];
          if (enemy.hitFlashTimer && enemy.hitFlashTimer > 0) {
            enemy.hitFlashTimer = Math.max(0, enemy.hitFlashTimer - dt);
          }

          // UFO MotherShip trajectory (bounces inside viewport during UFO Rush, or crosses once otherwise)
          if (enemy.type === 'mothership') {
            const vx = enemy.vx || 160;
            enemy.x += vx * dt;
            if (enemy.gridRow === 99) {
              // UFO Treasure Rush: bounce cleanly off side boundaries
              if (enemy.x < 36 && vx < 0) {
                enemy.x = 36;
                enemy.vx = Math.abs(vx);
              } else if (enemy.x > CANVAS_WIDTH - 36 && vx > 0) {
                enemy.x = CANVAS_WIDTH - 36;
                enemy.vx = -Math.abs(vx);
              }
              enemy.shootTimer -= dt;
              if (enemy.shootTimer <= 0) {
                enemy.shootTimer = enemy.shootInterval;
                if (Math.random() < 0.3) {
                  projectilesRef.current.push({
                    id: `uforush_${Date.now()}_${i}`,
                    x: enemy.x,
                    y: enemy.y + 12,
                    vx: 0,
                    vy: 240,
                    radius: 3.5,
                    color: '#e879f9',
                    isPlayer: false,
                    damage: 18,
                    angle: 0,
                  });
                }
              }
            } else if (enemy.x < -60 || enemy.x > CANVAS_WIDTH + 60) {
              enemiesRef.current.splice(i, 1);
              continue;
            }
          } else if (enemy.state === 'in_formation') {
            if (enemy.orbitRadius !== undefined) {
              enemy.orbitAngle = (enemy.orbitAngle ?? 0) + (enemy.orbitSpeed ?? 0.8) * dt;
              enemy.x = CANVAS_WIDTH / 2 + fleetOffsetXRef.current * 0.35 + Math.cos(enemy.orbitAngle) * enemy.orbitRadius;
              enemy.y = 215 + fleetOffsetYRef.current * 0.35 + Math.sin(enemy.orbitAngle) * (enemy.orbitRadius * 0.52);
              enemy.angle = enemy.orbitAngle + Math.PI / 2;
            } else {
              const serpentWaveY =
                enemy.sinePhase !== undefined ? Math.sin(timestamp * 0.003 + enemy.sinePhase) * 14 : 0;
              enemy.x = CANVAS_WIDTH / 2 + enemy.formationOffsetX + fleetOffsetXRef.current;
              enemy.y = enemy.formationOffsetY + fleetOffsetYRef.current + serpentWaveY;
              enemy.angle = 0;
            }

            // Sniper telegraph lock-on behavior
            if (enemy.type === 'sniper' && enemy.sniperCharge && enemy.sniperCharge > 0) {
              enemy.sniperCharge -= dt;
              if (enemy.sniperCharge <= 0) {
                enemy.sniperCharge = 0;
                const tx = enemy.sniperTargetX ?? player.x;
                const ty = enemy.sniperTargetY ?? player.y;
                const ang = Math.atan2(ty - (enemy.y + 14), tx - enemy.x);
                const spd = 430;
                projectilesRef.current.push({
                  id: `sniper_${Date.now()}_${i}`,
                  x: enemy.x,
                  y: enemy.y + 14,
                  vx: Math.cos(ang) * spd,
                  vy: Math.sin(ang) * spd,
                  radius: 4.0,
                  color: '#c084fc',
                  isPlayer: false,
                  damage: 25,
                  angle: ang - Math.PI / 2,
                });
              }
            } else {
              // Standard / archetype firing
              enemy.shootTimer -= dt;
              if (enemy.shootTimer <= 0) {
                enemy.shootTimer = enemy.shootInterval;
                if (enemy.type === 'sniper' && Math.random() < 0.45) {
                  enemy.sniperCharge = 0.95;
                  enemy.sniperTargetX = player.x;
                  enemy.sniperTargetY = player.y;
                } else if (enemy.type === 'bomber' && Math.random() < 0.35) {
                  // 3-way spread shot
                  [-0.25, 0, 0.25].forEach((angOff, bIdx) => {
                    const spd = 250 + Math.min(80, waveRef.current * 2);
                    projectilesRef.current.push({
                      id: `bomber_${Date.now()}_${i}_${bIdx}`,
                      x: enemy.x,
                      y: enemy.y + enemy.height / 2,
                      vx: Math.sin(angOff) * spd,
                      vy: Math.cos(angOff) * spd,
                      radius: 3.8,
                      color: '#f97316',
                      isPlayer: false,
                      damage: 20,
                      angle: angOff,
                    });
                  });
                } else if (Math.random() < 0.26) {
                  projectilesRef.current.push({
                    id: `ep_${Date.now()}_${i}`,
                    x: enemy.x,
                    y: enemy.y + enemy.height / 2,
                    vx: (Math.random() - 0.5) * 45,
                    vy: 245 + Math.min(140, waveRef.current * 3.2),
                    radius: 3.5,
                    color: enemy.color,
                    isPlayer: false,
                    damage: 20,
                    angle: 0,
                  });
                }
              }
            }
          } else if (enemy.state === 'swooping') {
            const duration = enemy.swoopDuration && Number.isFinite(enemy.swoopDuration) ? enemy.swoopDuration : 2.0;
            enemy.swoopProgress += dt / duration;

            if (enemy.swoopCurve) {
              const t = Math.min(1, Math.max(0, enemy.swoopProgress));
              const c = enemy.swoopCurve;
              enemy.x = sampleBezier(c.p0.x, c.p1.x, c.p2.x, c.p3.x, t);
              enemy.y = sampleBezier(c.p0.y, c.p1.y, c.p2.y, c.p3.y, t);

              const vx = sampleBezierTangent(c.p0.x, c.p1.x, c.p2.x, c.p3.x, t);
              const vy = sampleBezierTangent(c.p0.y, c.p1.y, c.p2.y, c.p3.y, t);
              enemy.angle = Math.atan2(vy, vx) - Math.PI / 2;
            }

            if (enemy.swoopProgress > 0.4 && enemy.swoopProgress < 0.7 && Math.random() < 0.045) {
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

            if (!Number.isFinite(enemy.swoopProgress) || enemy.swoopProgress >= 1 || enemy.y > CANVAS_HEIGHT + 35) {
              enemy.state = 'returning';
              enemy.y = -35;
              enemy.x = Math.max(30, Math.min(CANVAS_WIDTH - 30, enemy.x));
              enemy.swoopProgress = 0;
            }
          } else if (enemy.state === 'returning') {
            let targetX = CANVAS_WIDTH / 2 + enemy.formationOffsetX + fleetOffsetXRef.current;
            let targetY = enemy.formationOffsetY + fleetOffsetYRef.current;

            if (enemy.orbitRadius !== undefined) {
              enemy.orbitAngle = (enemy.orbitAngle ?? 0) + (enemy.orbitSpeed ?? 0.8) * dt;
              targetX = CANVAS_WIDTH / 2 + fleetOffsetXRef.current * 0.35 + Math.cos(enemy.orbitAngle) * enemy.orbitRadius;
              targetY = 215 + fleetOffsetYRef.current * 0.35 + Math.sin(enemy.orbitAngle) * (enemy.orbitRadius * 0.52);
            }

            if (bossRef.current.active) {
              targetX = bossRef.current.x + enemy.formationOffsetX;
              targetY = bossRef.current.y + enemy.formationOffsetY;
            }

            if (!Number.isFinite(targetX) || !Number.isFinite(targetY) || !Number.isFinite(enemy.x) || !Number.isFinite(enemy.y)) {
              enemy.x = CANVAS_WIDTH / 2 + (enemy.formationOffsetX || 0);
              enemy.y = enemy.formationOffsetY || 80;
              enemy.state = 'in_formation';
              enemy.angle = 0;
              continue;
            }

            const dx = targetX - enemy.x;
            const dy = targetY - enemy.y;
            const dist = Math.hypot(dx, dy);
            const speed = Math.min(380, 140 + dist * 3.2);
            const step = speed * dt;

            if (dist > 12 && step < dist) {
              enemy.x += (dx / dist) * step;
              enemy.y += (dy / dist) * step;
              enemy.angle = Math.atan2(dy, dx) - Math.PI / 2;
            } else {
              if (bossRef.current.active) {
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
                enemy.x = targetX;
                enemy.y = targetY;
                enemy.angle = 0;
                enemy.state = 'in_formation';
              }
            }
          }

          // Physical collision between any enemy ship and player ship (full-screen 2D contact safety)
          const distToPlayer = Math.hypot(enemy.x - player.x, enemy.y - player.y);
          if (distToPlayer < (player.width + enemy.width) / 2.6) {
            spawnExplosion(enemy.x, enemy.y, enemy.color, 18);
            enemiesRef.current.splice(i, 1);
            killsRef.current += 1;

            applyPlayerDamage(40, 'SHIELD -40');
            if (!isPlayingRef.current) break;
          }
        }

        // Announce when alien squadron in meteor_crossfire is eliminated, letting player clear remaining meteors
        if (
          currentWaveTypeRef.current === 'meteor_crossfire' &&
          enemiesRef.current.length === 0 &&
          asteroidsRef.current.length > 0 &&
          !squadronEliminatedNoticeRef.current
        ) {
          squadronEliminatedNoticeRef.current = true;
          addFloatingText('SQUADRON ELIMINATED! CLEAR REMAINING METEORS', CANVAS_WIDTH / 2, 85, '#38bdf8', 1.25);
        }

        // Update Asteroid Hazards & Player-Asteroid Collisions
        for (let i = asteroidsRef.current.length - 1; i >= 0; i--) {
          const ast = asteroidsRef.current[i];
          if (!ast || !Number.isFinite(ast.x) || !Number.isFinite(ast.y)) {
            asteroidsRef.current.splice(i, 1);
            continue;
          }

          // Enforce positive downwards descent: meteors must always descend toward the player
          if (!Number.isFinite(ast.vy) || ast.vy <= 30) {
            ast.vy = Math.max(70, Math.abs(ast.vy) || 90);
          }
          if (!Number.isFinite(ast.vx)) {
            ast.vx = (Math.random() - 0.5) * 80;
          }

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

          // Ceiling bounce safety: if an asteroid somehow goes above the screen, force downwards
          if (ast.y < -80) {
            ast.y = -60;
            ast.vy = Math.max(80, Math.abs(ast.vy));
          }

          // Screen bottom wrap: re-enters from top until quota or wave condition is met
          if (ast.y > CANVAS_HEIGHT + ast.radius + 25) {
            if (
              (currentWaveTypeRef.current === 'asteroid_belt' &&
                asteroidDestroyedCountRef.current >= asteroidTargetQuotaRef.current) ||
              (currentWaveTypeRef.current === 'meteor_crossfire' && enemiesRef.current.length === 0)
            ) {
              asteroidsRef.current.splice(i, 1);
              continue;
            }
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
              applyPlayerDamage(dmg, `SHIELD -${dmg}`);
              if (!isPlayingRef.current) break;
            }
            continue;
          }
        }

        // Update Projectiles & Collisions
        for (let i = projectilesRef.current.length - 1; i >= 0; i--) {
          const p = projectilesRef.current[i];
          if (!p) continue;

          // Homing mini-missile target tracking (both player homing missiles and boss seeker torpedoes)
          if (p.isHoming) {
            let targetX: number | null = null;
            let targetY: number | null = null;

            if (p.isPlayer) {
              let minDist = Infinity;
              if (boss.active) {
                minDist = Math.hypot(boss.x - p.x, boss.y - p.y);
                targetX = boss.x;
                targetY = boss.y;
              }
              for (const e of enemiesRef.current) {
                const d = Math.hypot(e.x - p.x, e.y - p.y);
                if (d < minDist) {
                  minDist = d;
                  targetX = e.x;
                  targetY = e.y;
                }
              }
              if (targetX === null) {
                for (const a of asteroidsRef.current) {
                  const d = Math.hypot(a.x - p.x, a.y - p.y);
                  if (d < minDist) {
                    minDist = d;
                    targetX = a.x;
                    targetY = a.y;
                  }
                }
              }
            } else {
              // Enemy/Boss seeker torpedo tracking player ship
              targetX = player.x;
              targetY = player.y;
            }

            if (targetX !== null && targetY !== null && Number.isFinite(targetX) && Number.isFinite(targetY)) {
              const desired = Math.atan2(targetY - p.y, targetX - p.x);
              const current = Math.atan2(p.vy, p.vx);
              // Robust O(1) angle normalization in [-PI, PI] (strictly zero infinite while loops)
              let diff = Math.atan2(Math.sin(desired - current), Math.cos(desired - current));
              if (!Number.isFinite(diff)) diff = 0;
              const maxTurn = (p.isPlayer ? 6.2 : 3.5) * dt;
              const nextAng = current + Math.max(-maxTurn, Math.min(maxTurn, diff));
              const spd = p.isPlayer ? 400 : 220;
              p.vx = Math.cos(nextAng) * spd;
              p.vy = Math.sin(nextAng) * spd;
              p.angle = nextAng + Math.PI / 2;
            }
          }

          p.x += p.vx * dt;
          p.y += p.vy * dt;

          // Cluster Mortar Shell mid-air detonation
          if (p.clusterTimer !== undefined) {
            p.clusterTimer -= dt;
            if (p.clusterTimer <= 0) {
              const count = p.clusterCount || 8;
              const clr = p.clusterColor || p.color;
              for (let k = 0; k < count; k++) {
                const a = (k * Math.PI * 2) / count;
                const spd = 260;
                projectilesRef.current.push({
                  id: `shrapnel_${Date.now()}_${k}_${Math.random().toString(36).substring(2, 5)}`,
                  x: p.x,
                  y: p.y,
                  vx: Math.cos(a) * spd,
                  vy: Math.sin(a) * spd,
                  radius: 3.8,
                  color: clr,
                  isPlayer: false,
                  damage: 20,
                  angle: a - Math.PI / 2,
                });
              }
              spawnExplosion(p.x, p.y, clr, 18);
              Sounds.playEnemyExplode(isMutedRef.current);
              projectilesRef.current.splice(i, 1);
              continue;
            }
          }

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
              // Check Abyssal Warden orbiting shield subNodes
              if (boss.subNodes && boss.subNodes.length > 0) {
                for (const node of boss.subNodes) {
                  if (node.active && Math.hypot(p.x - node.x, p.y - node.y) < 18) {
                    node.hp -= p.damage * 10;
                    hit = true;
                    Sounds.playBossShieldHit(isMutedRef.current);
                    spawnExplosion(p.x, p.y, node.color, 6);
                    if (node.hp <= 0) {
                      node.active = false;
                      spawnExplosion(node.x, node.y, '#ffffff', 16);
                      addFloatingText('SHIELD DESTROYED!', node.x, node.y, '#10b981', 1.2);
                    }
                    break;
                  }
                }
              }

              if (
                !hit &&
                p.x >= boss.x - boss.width / 2 &&
                p.x <= boss.x + boss.width / 2 &&
                p.y >= boss.y - boss.height / 2 &&
                p.y <= boss.y + boss.height / 2
              ) {
                // Phase-scaled boss defense mitigation so Phase 2 & 3 aren't instantly melted in 2.5s
                let dmgMult = boss.phase === 3 ? 4.0 : boss.phase === 2 ? 5.2 : 7.5;
                if (boss.bossTier === 'mini') {
                  dmgMult = boss.phase === 2 ? 6.0 : 8.5;
                }
                // For Sector 1 (Iron Leviathan), keep damage responsive because player only has early weapons (Lv1/2)
                if (boss.sectorVariant === 1 && boss.bossTier === 'main') {
                  dmgMult = boss.phase === 3 ? 7.0 : boss.phase === 2 ? 7.5 : 8.5;
                }
                // Iron Leviathan front kinetic barrier deflection
                if (boss.shieldActive && p.y >= boss.y + 6 && Math.abs(p.x - boss.x) < boss.width * 0.35) {
                  dmgMult = boss.sectorVariant === 1 ? dmgMult * 0.7 : 2.5; // Moderate 30% reduction for Sector 1, not an 85% brick wall!
                  Sounds.playBossShieldHit(isMutedRef.current);
                } else {
                  Sounds.playEnemyHit(isMutedRef.current);
                }

                boss.hp -= p.damage * dmgMult;
                hit = true;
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
                  enemy.hitFlashTimer = 0.08;
                  hit = true;
                  Sounds.playEnemyHit(isMutedRef.current);
                  spawnExplosion(p.x, p.y, enemy.color, 5);

                  if (enemy.hp <= 0) {
                    enemiesRef.current.splice(j, 1);
                    handleEnemyDestroyed(enemy);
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
                    asteroidsRef.current.splice(j, 1);
                    handleAsteroidDestroyed(ast);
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
                applyPlayerDamage(p.damage, `SHIELD -${p.damage}`);
                continue;
              }
            }
          }
        }

        // Update Powerups (with Passive Magnetic Pull within 145px)
        for (let i = powerUpsRef.current.length - 1; i >= 0; i--) {
          const power = powerUpsRef.current[i];
          const dx = player.x - power.x;
          const dy = player.y - power.y;
          const dist = Math.hypot(dx, dy);

          if (dist < 145 && dist > 1) {
            const pullSpeed = 370;
            power.x += (dx / dist) * pullSpeed * dt;
            power.y += (dy / dist) * pullSpeed * dt;
          } else {
            power.y += power.vy * dt;
          }
          power.bobTimer += dt * 4;

          if (power.y > CANVAS_HEIGHT + 30) {
            powerUpsRef.current.splice(i, 1);
            continue;
          }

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
          advanceWeaponProgress();
          Sounds.playWaveClear(isMutedRef.current);
          addFloatingText(`LEVEL ${waveRef.current} CLEARED!`, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, '#22c55e', 1.5);

          if (waveTransitionTimeoutRef.current) {
            clearTimeout(waveTransitionTimeoutRef.current);
          }
          waveTransitionTimeoutRef.current = setTimeout(() => {
            if (isPlayingRef.current) {
              spawnWave(waveRef.current + 1);
            }
          }, 1350);
        }

        // Wave Transition Watchdog: Failsafe recovery if transitioning is stuck > 3.2s
        if (isWaveTransitioningRef.current) {
          waveWatchdogTimerRef.current += dt;
          if (waveWatchdogTimerRef.current > 3.2) {
            waveWatchdogTimerRef.current = 0;
            if (isPlayingRef.current) {
              spawnWave(waveRef.current + 1);
            }
          }
        } else {
          waveWatchdogTimerRef.current = 0;
        }

        // Empty-screen Failsafe Watchdog: if no targets exist on-screen for > 3.0s, purge any off-screen stragglers and advance cleanly
        if (!boss.active && !isWaveTransitioningRef.current && isPlayingRef.current && !isPausedRef.current) {
          const hasVisibleEnemy = enemiesRef.current.some(
            (e) => Number.isFinite(e.y) && e.y >= -20 && e.y <= CANVAS_HEIGHT + 25
          );
          const hasVisibleAsteroid = asteroidsRef.current.some(
            (a) => Number.isFinite(a.y) && a.y >= -30 && a.y <= CANVAS_HEIGHT + 30
          );

          if (!hasVisibleEnemy && !hasVisibleAsteroid) {
            emptyScreenWatchdogTimerRef.current += dt;
            if (emptyScreenWatchdogTimerRef.current > 3.0) {
              emptyScreenWatchdogTimerRef.current = 0;
              enemiesRef.current = [];
              asteroidsRef.current = [];
              isWaveTransitioningRef.current = true;
              advanceWeaponProgress();
              Sounds.playWaveClear(isMutedRef.current);
              addFloatingText(`LEVEL ${waveRef.current} CLEARED!`, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, '#22c55e', 1.5);
              if (waveTransitionTimeoutRef.current) {
                clearTimeout(waveTransitionTimeoutRef.current);
              }
              waveTransitionTimeoutRef.current = setTimeout(() => {
                if (isPlayingRef.current) {
                  spawnWave(waveRef.current + 1);
                }
              }, 1350);
            }
          } else {
            emptyScreenWatchdogTimerRef.current = 0;
          }
        } else {
          emptyScreenWatchdogTimerRef.current = 0;
        }

        // Throttled sync to React HUD (~12 FPS) to eliminate frame stutter & high CPU on weak machines
        hudUpdateTimerRef.current += dt;
        if (hudUpdateTimerRef.current >= 0.08 || hudStateDirtyRef.current) {
          hudUpdateTimerRef.current = 0;
          hudStateDirtyRef.current = false;
          const activeSector = getSectorInfo(waveRef.current);
          setHudState((prev) => ({
            ...prev,
            score: scoreRef.current,
            wave: waveRef.current,
            loop: getLoopNumber(waveRef.current),
            sector: activeSector.sector,
            sectorName: activeSector.name,
            stageLabel: stageLabelRef.current,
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
            weaponLevel: player.weaponLevel,
            empAvailable: player.empCharges,
            asteroidQuota:
              currentWaveTypeRef.current === 'asteroid_belt'
                ? {
                    current: asteroidDestroyedCountRef.current,
                    target: asteroidTargetQuotaRef.current,
                  }
                : null,
            activePowerups: {
              rapidFire: player.rapidFireTimer > 0,
              rapidFireTimer: Math.max(0, Math.round(player.rapidFireTimer * 10) / 10),
              tripleShot: player.tripleShotTimer > 0,
              tripleShotTimer: Math.max(0, Math.round(player.tripleShotTimer * 10) / 10),
              speedBoost: player.speedBoostTimer > 0,
              speedBoostTimer: Math.max(0, Math.round(player.speedBoostTimer * 10) / 10),
              hyperLaser: player.hyperLaserTimer > 0,
              hyperLaserTimer: Math.max(0, Math.round(player.hyperLaserTimer * 10) / 10),
            },
            bossHealth: bossRef.current.active
              ? {
                  visible: true,
                  hp: Math.max(0, bossRef.current.hp),
                  maxHp: bossRef.current.maxHp,
                  phase: bossRef.current.phase,
                  name: bossRef.current.name,
                  bossTier: bossRef.current.bossTier,
                  skillTitle: bossRef.current.skillTitle,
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

      // Hyper Laser Activation Flash overlay
      if (empFlashRef.current > 0) {
        ctx.fillStyle = `rgba(168, 85, 247, ${Math.min(0.35, empFlashRef.current)})`;
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      }

      // Active Purple [E] Hyper Plasma Laser Beam (Piercing vertical corridor)
      if (isPlayingRef.current && playerRef.current.hyperLaserTimer > 0) {
        const px = playerRef.current.x;
        const py = playerRef.current.y - 18;
        const pulse = 1 + Math.sin(timestamp * 0.04) * 0.14;
        ctx.save();
        // Outer violet plasma sheath
        ctx.fillStyle = 'rgba(168, 85, 247, 0.35)';
        ctx.fillRect(px - 21 * pulse, 0, 42 * pulse, py);
        // Mid electric purple beam
        ctx.fillStyle = '#c084fc';
        ctx.fillRect(px - 11 * pulse, 0, 22 * pulse, py);
        // White-hot piercing core
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px - 4.5, 0, 9, py);
        // Muzzle flare cone
        ctx.fillStyle = '#e879f9';
        ctx.beginPath();
        ctx.arc(px, py, 14 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Draw Enemies with authentic sci-fi mechanical details (zero blur on stationary fleet for 60fps)
      enemiesRef.current.forEach((enemy) => {
        // Draw sniper telegraph lock-on sightline before rotation transform
        if (enemy.type === 'sniper' && enemy.sniperCharge && enemy.sniperCharge > 0) {
          ctx.save();
          ctx.strokeStyle = 'rgba(192, 132, 252, 0.75)';
          ctx.lineWidth = 1.4;
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.moveTo(enemy.x, enemy.y + 14);
          ctx.lineTo(enemy.sniperTargetX ?? playerRef.current.x, enemy.sniperTargetY ?? playerRef.current.y);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }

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
        const isFlashing = Boolean(enemy.hitFlashTimer && enemy.hitFlashTimer > 0);

        if (enemy.type === 'scout') {
          // --- VIPER INTERCEPTOR (Swept-forward fighter) ---
          ctx.fillStyle = isFlashing ? '#ffffff' : '#083344';
          ctx.strokeStyle = isFlashing ? '#ffffff' : enemy.color;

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

          ctx.fillStyle = '#67e8f9';
          ctx.fillRect(-17, -9, 3, 6);
          ctx.fillRect(14, -9, 3, 6);

          ctx.fillStyle = enemy.color;
          ctx.beginPath();
          ctx.arc(0, -2, 3, 0, Math.PI * 2);
          ctx.fill();
        } else if (enemy.type === 'cruiser') {
          // --- WRAITH CORVETTE (Heavy armored assault gunship) ---
          ctx.fillStyle = isFlashing ? '#ffffff' : '#451a03';
          ctx.strokeStyle = isFlashing ? '#ffffff' : '#fbbf24';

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

          ctx.strokeStyle = '#fef08a';
          ctx.strokeRect(-16, -6, 4, 8);
          ctx.strokeRect(12, -6, 4, 8);

          ctx.fillStyle = '#f59e0b';
          ctx.beginPath();
          ctx.arc(0, 0, 4, 0, Math.PI * 2);
          ctx.fill();
        } else if (enemy.type === 'bastion') {
          // --- ARMORED BASTION (Heavy Cobalt Shieldbearer) ---
          ctx.fillStyle = isFlashing ? '#ffffff' : '#0f172a';
          ctx.strokeStyle = isFlashing ? '#ffffff' : '#3b82f6';
          ctx.lineWidth = 2;

          ctx.beginPath();
          ctx.moveTo(-20, -10);
          ctx.lineTo(20, -10);
          ctx.lineTo(16, 12);
          ctx.lineTo(-16, 12);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Frontal energy barrier arc
          ctx.strokeStyle = '#60a5fa';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(0, 8, 20, 0.25, Math.PI - 0.25);
          ctx.stroke();

          ctx.fillStyle = '#3b82f6';
          ctx.fillRect(-8, -4, 16, 6);
        } else if (enemy.type === 'bomber') {
          // --- CLUSTER BOMBER (Heavy Orange Tri-Spread Raider) ---
          ctx.fillStyle = isFlashing ? '#ffffff' : '#431407';
          ctx.strokeStyle = isFlashing ? '#ffffff' : '#f97316';

          ctx.beginPath();
          ctx.moveTo(0, -14);
          ctx.lineTo(18, -2);
          ctx.lineTo(12, 14);
          ctx.lineTo(-12, 14);
          ctx.lineTo(-18, -2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#fb923c';
          ctx.beginPath();
          ctx.arc(-8, 4, 3, 0, Math.PI * 2);
          ctx.arc(8, 4, 3, 0, Math.PI * 2);
          ctx.fill();
        } else if (enemy.type === 'sniper') {
          // --- PHANTOM SNIPER (Sleek Violet Marksman) ---
          ctx.fillStyle = isFlashing ? '#ffffff' : '#2e1065';
          ctx.strokeStyle = isFlashing ? '#ffffff' : '#c084fc';

          ctx.beginPath();
          ctx.moveTo(0, 17);
          ctx.lineTo(-14, -12);
          ctx.lineTo(0, -6);
          ctx.lineTo(14, -12);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = enemy.sniperCharge && enemy.sniperCharge > 0 ? '#ffffff' : '#e879f9';
          ctx.beginPath();
          ctx.arc(0, 2, 3.2, 0, Math.PI * 2);
          ctx.fill();
        } else if (enemy.type === 'mothership') {
          // --- NEXUS HARVESTER (Rotating alien saucer) ---
          ctx.fillStyle = isFlashing ? '#ffffff' : 'rgba(88, 28, 135, 0.7)';
          ctx.strokeStyle = '#c084fc';
          ctx.beginPath();
          ctx.ellipse(0, 0, 26, 11, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#e879f9';
          ctx.beginPath();
          ctx.arc(0, -4, 9, Math.PI, 0);
          ctx.fill();

          const ufoPulse = 0.5 + Math.sin(timestamp * 0.01) * 0.5;
          ctx.fillStyle = `rgba(232, 121, 249, ${ufoPulse})`;
          ctx.beginPath();
          ctx.arc(0, 4, 3, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // --- GOLIATH DREADNOUGHT (Heavy Crimson Battlecruiser) ---
          ctx.fillStyle = isFlashing ? '#ffffff' : '#4c0519';
          ctx.strokeStyle = isFlashing ? '#ffffff' : '#f43f5e';

          ctx.beginPath();
          ctx.moveTo(-19, -13);
          ctx.lineTo(19, -13);
          ctx.lineTo(15, 13);
          ctx.lineTo(0, 7);
          ctx.lineTo(-15, 13);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.strokeStyle = '#fda4af';
          ctx.beginPath();
          ctx.moveTo(-10, -13);
          ctx.lineTo(-10, -17);
          ctx.moveTo(10, -13);
          ctx.lineTo(10, -17);
          ctx.stroke();

          ctx.fillStyle = '#f43f5e';
          ctx.beginPath();
          ctx.ellipse(0, 0, 5, 2.5, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        // Compact HP indicator bar for damaged multi-HP enemies
        if (enemy.maxHp > 1 && enemy.hp < enemy.maxHp) {
          const barW = 24;
          const pct = Math.max(0, enemy.hp / enemy.maxHp);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(-barW / 2, -enemy.height / 2 - 7, barW, 3);
          ctx.fillStyle = enemy.color;
          ctx.fillRect(-barW / 2, -enemy.height / 2 - 7, barW * pct, 3);
        }

        ctx.restore();
      });

      // Draw Mini-Boss or Colossal Sector Overlord Boss
      const boss = bossRef.current;
      if (boss.active) {
        // Helper to render high-energy sweeping lasers (both warning telegraph and active fire)
        const renderBeam = (
          originX: number,
          originY: number,
          angle: number,
          isWarning: boolean,
          isActive: boolean,
          primaryColor = '#ef4444'
        ) => {
          if (!Number.isFinite(angle)) angle = 0;
          const targetX = originX + (CANVAS_HEIGHT - originY) * Math.tan(angle);
          if (!Number.isFinite(targetX)) return;

          if (isWarning) {
            ctx.save();
            ctx.strokeStyle = primaryColor === '#f97316' ? 'rgba(249, 115, 22, 0.75)' : 'rgba(239, 68, 68, 0.75)';
            ctx.lineWidth = 2.0;
            ctx.setLineDash([8, 6]);
            ctx.beginPath();
            ctx.moveTo(originX, originY);
            ctx.lineTo(targetX, CANVAS_HEIGHT);
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.strokeStyle = primaryColor;
            ctx.beginPath();
            ctx.arc(targetX, CANVAS_HEIGHT - 25, 14, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          if (isActive) {
            ctx.save();
            const beamWidth = 26;

            ctx.strokeStyle = primaryColor === '#f97316' ? 'rgba(249, 115, 22, 0.45)' : 'rgba(239, 68, 68, 0.45)';
            ctx.lineWidth = beamWidth + 14;
            ctx.beginPath();
            ctx.moveTo(originX, originY);
            ctx.lineTo(targetX, CANVAS_HEIGHT);
            ctx.stroke();

            ctx.strokeStyle = primaryColor;
            ctx.lineWidth = beamWidth;
            ctx.beginPath();
            ctx.moveTo(originX, originY);
            ctx.lineTo(targetX, CANVAS_HEIGHT);
            ctx.stroke();

            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 8;
            ctx.beginPath();
            ctx.moveTo(originX, originY);
            ctx.lineTo(targetX, CANVAS_HEIGHT);
            ctx.stroke();
            ctx.restore();
          }
        };

        // 1. Render Primary Sweeping Laser (Center or Left Head)
        const primaryBeamColor = boss.sectorVariant === 2 ? '#f97316' : '#ef4444';
        const beam1OriginX = boss.sectorVariant === 2 && boss.phase === 3 ? boss.x - boss.width * 0.35 : boss.x;
        renderBeam(beam1OriginX, boss.y + 42, boss.beamAngle, boss.beamWarning, boss.beamActive, primaryBeamColor);

        // 2. Render Secondary Sweeping Laser (Right Head or Scissor Wing)
        if (boss.beamActive2 || boss.beamWarning2) {
          const beam2OriginX = boss.sectorVariant === 2 && boss.phase === 3 ? boss.x + boss.width * 0.35 : boss.x;
          renderBeam(
            beam2OriginX,
            boss.y + 42,
            boss.beamAngle2 ?? 0,
            !!boss.beamWarning2,
            !!boss.beamActive2,
            primaryBeamColor
          );
        }

        // 3. Render Apocalyptic Orbital Strike Warning Columns (Void Emperor Phase 3)
        if (boss.orbitalStrikeActive && boss.orbitalStrikeX) {
          ctx.save();
          boss.orbitalStrikeX.forEach((laneX) => {
            if (boss.orbitalStrikeWarn) {
              // Warning phase: translucent column + dashed borders + target beacon
              ctx.fillStyle = 'rgba(239, 68, 68, 0.16)';
              ctx.fillRect(laneX - 22, 0, 44, CANVAS_HEIGHT);
              ctx.strokeStyle = 'rgba(239, 68, 68, 0.8)';
              ctx.lineWidth = 1.5;
              ctx.setLineDash([6, 4]);
              ctx.strokeRect(laneX - 22, 0, 44, CANVAS_HEIGHT);
              ctx.setLineDash([]);
              ctx.strokeStyle = '#ef4444';
              ctx.beginPath();
              ctx.arc(laneX, CANVAS_HEIGHT - 35, 18, 0, Math.PI * 2);
              ctx.stroke();
            } else {
              // Lightning strike blast phase: high-voltage lightning column!
              ctx.fillStyle = 'rgba(239, 68, 68, 0.55)';
              ctx.fillRect(laneX - 26, 0, 52, CANVAS_HEIGHT);
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(laneX - 8, 0, 16, CANVAS_HEIGHT);
            }
          });
          ctx.restore();
        }

        // 4. Boss Aim Warning Sightlines for kinetic cannons (Leviathan across Phase 1, 2, 3)
        const hasKineticSightlines =
          (boss.bossTier === 'mini' && boss.sectorVariant === 1) ||
          (boss.bossTier === 'main' && boss.sectorVariant === 1);
        if (hasKineticSightlines && boss.aimWarningTimer > 0 && boss.aimWarningTimer < 0.35) {
          const turretOff = boss.bossTier === 'mini' ? 24 : boss.width * 0.28;
          const turretY = boss.bossTier === 'mini' ? boss.y + 26 : boss.y + 40;
          ctx.save();
          ctx.strokeStyle = boss.phase === 3 ? 'rgba(239, 68, 68, 0.75)' : 'rgba(245, 158, 11, 0.6)';
          ctx.lineWidth = 1.4;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(boss.x - turretOff, turretY);
          ctx.lineTo(playerRef.current.x, playerRef.current.y);
          ctx.moveTo(boss.x + turretOff, turretY);
          ctx.lineTo(playerRef.current.x, playerRef.current.y);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }

        // 5. Render Holographic Mirage Clones / Phantasms (Quantum Chimera & Crimson Overlord)
        if (boss.mirageX1 !== undefined && boss.mirageX2 !== undefined) {
          [boss.mirageX1, boss.mirageX2].forEach((mx) => {
            ctx.save();
            ctx.translate(mx, boss.y);
            ctx.globalAlpha = 0.35;
            ctx.strokeStyle = boss.sectorVariant === 4 ? '#c084fc' : '#ef4444';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(-boss.width * 0.35, -boss.height * 0.35, boss.width * 0.7, boss.height * 0.7);
            ctx.restore();
          });
        }

        // 3. Render Mini-Boss or Colossal Main Boss Hull
        ctx.save();
        ctx.translate(boss.x, boss.y);
        const isEnraged = boss.phase === 3;
        const sectorPalette = ['#38bdf8', '#fbbf24', '#f43f5e', '#a855f7', '#22c55e'];
        const variantColor = sectorPalette[boss.sectorVariant - 1] || '#f59e0b';
        const mainColor = isEnraged ? '#ef4444' : boss.bossTier === 'mini' ? '#fbbf24' : variantColor;

        if (!isEco) {
          ctx.shadowColor = mainColor;
          ctx.shadowBlur = isEnraged ? 22 : boss.bossTier === 'main' ? 18 : 12;
        }

        ctx.fillStyle = isEnraged ? '#2a0a0a' : '#0f172a';
        ctx.strokeStyle = mainColor;
        ctx.lineWidth = isEnraged ? 3 : 2.5;

        if (boss.bossTier === 'mini') {
          const s = boss.sectorVariant;
          const hw = boss.width / 2;
          const hh = boss.height / 2;

          // 1. VULTURE INTERCEPTOR (Sector 1 Mini-Boss)
          if (s === 1) {
            ctx.beginPath();
            ctx.moveTo(0, hh + 14);
            ctx.lineTo(hw, 0);
            ctx.lineTo(hw - 12, -hh);
            ctx.lineTo(14, -hh + 8);
            ctx.lineTo(-14, -hh + 8);
            ctx.lineTo(-hw + 12, -hh);
            ctx.lineTo(-hw, 0);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Twin needle barrels
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(-22, hh - 10, 4, 18);
            ctx.fillRect(18, hh - 10, 4, 18);

            // Raptor eye
            ctx.fillStyle = boss.phase === 2 ? '#ef4444' : '#38bdf8';
            ctx.beginPath();
            ctx.arc(0, 0, 7, 0, Math.PI * 2);
            ctx.fill();
          }
          // 2. SUNFLARE CORVETTE (Sector 2 Mini-Boss)
          else if (s === 2) {
            ctx.beginPath();
            ctx.moveTo(0, hh + 6);
            ctx.lineTo(hw - 10, hh * 0.4);
            ctx.lineTo(hw, -hh * 0.4);
            ctx.lineTo(hw * 0.5, -hh);
            ctx.lineTo(-hw * 0.5, -hh);
            ctx.lineTo(-hw, -hh * 0.4);
            ctx.lineTo(-hw + 10, hh * 0.4);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Radiator solar fins
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(-hw - 8, -hh * 0.2, 8, hh * 0.6);
            ctx.strokeRect(hw, -hh * 0.2, 8, hh * 0.6);

            // Center glowing solar core
            ctx.fillStyle = boss.phase === 2 ? '#f97316' : '#fbbf24';
            ctx.beginPath();
            ctx.arc(0, 0, 10, 0, Math.PI * 2);
            ctx.fill();
          }
          // 3. BLOODHAWK FRIGATE (Sector 3 Mini-Boss)
          else if (s === 3) {
            ctx.beginPath();
            ctx.moveTo(0, hh + 12);
            ctx.lineTo(hw * 0.35, hh * 0.3);
            ctx.lineTo(hw, hh + 14);
            ctx.lineTo(hw - 8, -hh);
            ctx.lineTo(0, -hh * 0.4);
            ctx.lineTo(-hw + 8, -hh);
            ctx.lineTo(-hw, hh + 14);
            ctx.lineTo(-hw * 0.35, hh * 0.3);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Bloodhawk ruby reactor
            ctx.fillStyle = boss.phase === 2 ? '#ef4444' : '#f43f5e';
            ctx.beginPath();
            ctx.arc(0, -4, 8, 0, Math.PI * 2);
            ctx.fill();
          }
          // 4. VOID STALKER (Sector 4 Mini-Boss)
          else if (s === 4) {
            if (boss.isCloaked) {
              ctx.globalAlpha = 0.28;
            }
            ctx.beginPath();
            ctx.moveTo(0, hh + 10);
            ctx.lineTo(hw, 0);
            ctx.lineTo(0, -hh);
            ctx.lineTo(-hw, 0);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Inner diamond facets
            ctx.strokeStyle = '#a855f7';
            ctx.lineWidth = 1.2;
            ctx.strokeRect(-hw * 0.35, -hh * 0.35, hw * 0.7, hh * 0.7);

            // Pulsing surveillance sensor
            ctx.fillStyle = '#c084fc';
            ctx.beginPath();
            ctx.arc(0, 0, 6, 0, Math.PI * 2);
            ctx.fill();
          }
          // 5. ABYSSAL WARDEN (Sector 5 Mini-Boss)
          else {
            ctx.beginPath();
            ctx.moveTo(-hw, -hh);
            ctx.lineTo(hw, -hh);
            ctx.lineTo(hw - 12, hh);
            ctx.lineTo(-hw + 12, hh);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Armored front plate
            ctx.strokeStyle = '#22c55e';
            ctx.lineWidth = 2;
            ctx.strokeRect(-hw * 0.6, -hh * 0.5, hw * 1.2, hh);

            // Dual rotating satellite shield orbs
            const orbRadius = boss.phase === 2 ? 55 : 40;
            const orbAngle = timestamp * 0.003;
            [-1, 1].forEach((dir, oIdx) => {
              const ox = Math.cos(orbAngle * dir + oIdx * Math.PI) * orbRadius;
              const oy = Math.sin(orbAngle * dir + oIdx * Math.PI) * (orbRadius * 0.6);
              ctx.fillStyle = '#10b981';
              ctx.strokeStyle = '#ffffff';
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.arc(ox, oy, 9, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            });
          }
        } else {
          // COLOSSAL MAIN BOSS (5 Unique Warship Silhouettes)
          const v = boss.sectorVariant;
          const hw = boss.width / 2;
          const hh = boss.height / 2;

          // VARIANT 1: IRON LEVIATHAN (Heavy Armored Trapezoidal Dreadnought)
          if (v === 1) {
            ctx.beginPath();
            ctx.moveTo(-hw, -hh + 14);
            ctx.lineTo(-hw * 0.7, -hh);
            ctx.lineTo(hw * 0.7, -hh);
            ctx.lineTo(hw, -hh + 14);
            ctx.lineTo(hw - 20, hh - 8);
            ctx.lineTo(hw * 0.35, hh + 12);
            ctx.lineTo(-hw * 0.35, hh + 12);
            ctx.lineTo(-hw + 20, hh - 8);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Bolted armor plating lines
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(-hw * 0.45, -hh * 0.3, hw * 0.9, hh * 0.6);

            // Dual heavy kinetic sponson cannons
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(-hw * 0.35 - 7, hh - 12, 14, 22);
            ctx.fillRect(hw * 0.35 - 7, hh - 12, 14, 22);

            // Front kinetic shield arc (Phase 1 & 2)
            if (boss.shieldActive) {
              ctx.strokeStyle = '#38bdf8';
              ctx.lineWidth = 2.5;
              ctx.beginPath();
              ctx.arc(0, hh + 8, hw * 0.38, 0.2, Math.PI - 0.2);
              ctx.stroke();
            }

            // Iron core
            ctx.fillStyle = isEnraged ? '#ef4444' : '#38bdf8';
            ctx.beginPath();
            ctx.arc(0, 0, 16, 0, Math.PI * 2);
            ctx.fill();
          }
          // VARIANT 2: SOLAR HYDRA (Tri-Head Serpentine Battlecarrier)
          else if (v === 2) {
            // Center main body & colossal solar core
            ctx.beginPath();
            ctx.moveTo(-hw * 0.25, -hh);
            ctx.lineTo(hw * 0.25, -hh);
            ctx.lineTo(hw * 0.28, hh + 20);
            ctx.lineTo(0, hh + 28);
            ctx.lineTo(-hw * 0.28, hh + 20);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Left articulated serpent head
            ctx.beginPath();
            ctx.moveTo(-hw, -hh * 0.4);
            ctx.lineTo(-hw * 0.45, -hh * 0.4);
            ctx.lineTo(-hw * 0.48, hh + 14);
            ctx.lineTo(-hw * 0.75, hh + 20);
            ctx.lineTo(-hw, hh);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Right articulated serpent head
            ctx.beginPath();
            ctx.moveTo(hw * 0.45, -hh * 0.4);
            ctx.lineTo(hw, -hh * 0.4);
            ctx.lineTo(hw, hh);
            ctx.lineTo(hw * 0.75, hh + 20);
            ctx.lineTo(hw * 0.48, hh + 14);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Armored neck conduits connecting heads
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(-hw * 0.6, 0);
            ctx.lineTo(0, 0);
            ctx.lineTo(hw * 0.6, 0);
            ctx.stroke();

            // Center radiant solar reactor
            const pulseH = 1 + Math.sin(timestamp * 0.01) * 0.25;
            ctx.fillStyle = '#f59e0b';
            ctx.beginPath();
            ctx.arc(0, 4, 18 * pulseH, 0, Math.PI * 2);
            ctx.fill();

            // Left and right head eyes
            ctx.fillStyle = '#fbbf24';
            ctx.beginPath();
            ctx.arc(-hw * 0.65, hh + 4, 5, 0, Math.PI * 2);
            ctx.arc(hw * 0.65, hh + 4, 5, 0, Math.PI * 2);
            ctx.fill();
          }
          // VARIANT 3: CRIMSON OVERLORD (Forward-Swept Predator Dagger Wings)
          else if (v === 3) {
            ctx.beginPath();
            ctx.moveTo(0, hh + 30); // center predator dagger prow
            ctx.lineTo(hw * 0.25, hh * 0.2);
            ctx.lineTo(hw, hh + 18); // forward-swept right wingtip
            ctx.lineTo(hw - 16, -hh);
            ctx.lineTo(hw * 0.4, -hh * 0.5);
            ctx.lineTo(0, -hh * 0.8);
            ctx.lineTo(-hw * 0.4, -hh * 0.5);
            ctx.lineTo(-hw + 16, -hh);
            ctx.lineTo(-hw, hh + 18); // forward-swept left wingtip
            ctx.lineTo(-hw * 0.25, hh * 0.2);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Glowing ruby predator wing edges
            ctx.strokeStyle = '#f43f5e';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(-hw, hh + 18);
            ctx.lineTo(0, hh + 30);
            ctx.lineTo(hw, hh + 18);
            ctx.stroke();

            // Crimson core
            ctx.fillStyle = '#e11d48';
            ctx.beginPath();
            ctx.arc(0, 0, 16, 0, Math.PI * 2);
            ctx.fill();
          }
          // VARIANT 4: QUANTUM CHIMERA (Asymmetric Crystalline Dimensional Rift Hull)
          else if (v === 4) {
            // Holographic ghost after-image
            ctx.save();
            ctx.globalAlpha = 0.3;
            ctx.strokeStyle = '#c084fc';
            ctx.strokeRect(-hw + 10, -hh + 8, boss.width - 20, boss.height);
            ctx.restore();

            // Crystalline faceted polygon
            ctx.beginPath();
            ctx.moveTo(0, hh + 22);
            ctx.lineTo(hw * 0.4, hh * 0.7);
            ctx.lineTo(hw, hh * 0.1);
            ctx.lineTo(hw - 18, -hh);
            ctx.lineTo(hw * 0.2, -hh * 0.7);
            ctx.lineTo(-hw * 0.1, -hh);
            ctx.lineTo(-hw + 14, -hh * 0.6);
            ctx.lineTo(-hw, hh * 0.2);
            ctx.lineTo(-hw * 0.35, hh * 0.6);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Dimensional rift fracture lines
            ctx.strokeStyle = '#c084fc';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(0, hh + 22);
            ctx.lineTo(0, -hh * 0.6);
            ctx.moveTo(-hw * 0.5, 0);
            ctx.lineTo(hw * 0.5, 0);
            ctx.stroke();

            // Quantum singularity core
            ctx.fillStyle = '#a855f7';
            ctx.beginPath();
            ctx.arc(0, 0, 15, 0, Math.PI * 2);
            ctx.fill();
          }
          // VARIANT 5: OMEGA VOID EMPEROR (Colossal Dark-Matter Ring Citadel)
          else {
            // Outer rotating gear ring
            const rot = timestamp * 0.0015;
            ctx.save();
            ctx.strokeStyle = isEnraged ? '#ef4444' : '#22c55e';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(0, 0, hw, hh, 0, 0, Math.PI * 2);
            ctx.stroke();

            // 4 floating perimeter satellite barrier pylons
            for (let pIdx = 0; pIdx < 4; pIdx++) {
              const node = boss.subNodes && boss.subNodes[pIdx];
              if (node && !node.active) continue; // destroyed!
              const pAng = rot + (pIdx * Math.PI) / 2;
              const px = Math.cos(pAng) * (hw + 14);
              const py = Math.sin(pAng) * (hh + 10);
              ctx.fillStyle = isEnraged ? '#ef4444' : '#10b981';
              ctx.strokeStyle = '#ffffff';
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.arc(px, py, 7.5, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();

              // Energy conduit beam connecting to citadel core
              ctx.strokeStyle = isEnraged ? 'rgba(239, 68, 68, 0.45)' : 'rgba(16, 185, 129, 0.45)';
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.moveTo(0, 0);
              ctx.lineTo(px, py);
              ctx.stroke();
            }
            ctx.restore();

            // Inner dark citadel hull
            ctx.beginPath();
            ctx.ellipse(0, 0, hw * 0.75, hh * 0.75, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Swirling black hole singularity
            const singPulse = 1 + Math.sin(timestamp * 0.008) * 0.3;
            ctx.fillStyle = '#050505';
            ctx.beginPath();
            ctx.arc(0, 0, 22 * singPulse, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = isEnraged ? '#f43f5e' : '#10b981';
            ctx.lineWidth = 2.5;
            ctx.stroke();
          }
        }

        ctx.restore();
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
        if (!proj || !Number.isFinite(proj.x) || !Number.isFinite(proj.y)) return;
        ctx.save();
        ctx.translate(proj.x, proj.y);
        const ang = Number.isFinite(proj.angle) ? proj.angle : 0;
        if (ang !== 0) ctx.rotate(ang);

        if (!isEco) {
          ctx.shadowColor = proj.color;
          ctx.shadowBlur = 8;
        }

        if (proj.isPlayer) {
          if (proj.isHoming) {
            // Sleek teal Homing Mini-Missile
            ctx.fillStyle = '#2dd4bf';
            ctx.beginPath();
            ctx.moveTo(0, -10);
            ctx.lineTo(4.5, 4);
            ctx.lineTo(0, 1);
            ctx.lineTo(-4.5, 4);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(0, -3, 1.8, 0, Math.PI * 2);
            ctx.fill();
          } else {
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
          }
        } else {
          // Menacing alien projectile
          if (proj.clusterTimer !== undefined) {
            // High-explosive cluster mortar shell (ticking pulsation)
            const pulse = 1 + Math.sin(Date.now() * 0.02) * 0.25;
            ctx.fillStyle = '#f59e0b';
            ctx.beginPath();
            ctx.arc(0, 0, proj.radius * pulse, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 1.8;
            ctx.stroke();

            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(0, 0, proj.radius * 0.4, 0, Math.PI * 2);
            ctx.fill();
          } else if (proj.isHoming) {
            // Seeker micro-torpedo
            ctx.fillStyle = proj.color;
            ctx.beginPath();
            ctx.moveTo(0, 8);
            ctx.lineTo(4, -4);
            ctx.lineTo(-4, -4);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(0, 4, 1.8, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle = proj.color;
            ctx.beginPath();
            ctx.arc(0, 0, proj.radius, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(0, 0, proj.radius * 0.45, 0, Math.PI * 2);
            ctx.fill();
          }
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
        const plumeHeight = (player.speedBoostTimer > 0 ? 18 : 12) + Math.random() * 12;
        const plumeColor =
          player.speedBoostTimer > 0
            ? '#2dd4bf'
            : player.rapidFireTimer > 0
            ? '#fbbf24'
            : '#38bdf8';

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
        ctx.fillStyle = player.hyperLaserTimer > 0 ? '#c084fc' : player.tripleShotTimer > 0 ? '#38bdf8' : '#0284c7';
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
        ctx.fillText(translateTextRef.current ? translateTextRef.current(ft.text) : ft.text, ft.x, ft.y);
        ctx.restore();
      }

      ctx.restore();
    } catch (err) {
      console.error('SpaceInvaders gameLoop error caught:', err);
    }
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
  }, [
    initStars,
    firePlayerLaser,
    launchSwoop,
    spawnWave,
    collectPowerUp,
    addFloatingText,
    spawnExplosion,
    handleBossDefeat,
    handleEnemyDestroyed,
    handleAsteroidDestroyed,
    applyPlayerDamage,
    advanceWeaponProgress,
  ]);

  // Public Actions
  const startGame = useCallback(() => {
    if (waveTransitionTimeoutRef.current) {
      clearTimeout(waveTransitionTimeoutRef.current);
      waveTransitionTimeoutRef.current = null;
    }
    isWaveTransitioningRef.current = false;
    waveWatchdogTimerRef.current = 0;
    emptyScreenWatchdogTimerRef.current = 0;

    gameStartTimeRef.current = Date.now();
    scoreRef.current = 0;
    waveRef.current = 1;
    currentWaveTypeRef.current = 'classic_grid';
    stageLabelRef.current = 'ORBITAL VANGUARD';
    asteroidsRef.current = [];
    comboRef.current = 0;
    killsRef.current = 0;
    hyperLaserTickRef.current = 0;
    levelsSinceLifeLossRef.current = 0;
    missileCooldownRef.current = 2.5;
    actionLogRef.current = [{ t: Date.now(), type: 'wave_clear', wave: 1 }];

    playerRef.current = {
      x: CANVAS_WIDTH / 2,
      y: CANVAS_HEIGHT - 65,
      width: 48,
      height: 42,
      speed: 400,
      lives: 3,
      maxLives: 3,
      shield: 100,
      maxShield: 100,
      invulnerableTimer: 0,
      rapidFireTimer: 0,
      tripleShotTimer: 0,
      speedBoostTimer: 0,
      hyperLaserTimer: 0,
      weaponLevel: 1,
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
    bossRef.current.beamActive2 = false;
    bossRef.current.beamWarning2 = false;
    bossRef.current.orbitalStrikeActive = false;
    bossRef.current.orbitalStrikeWarn = false;
    bossRef.current.orbitalStrikeX = undefined;
    bossRef.current.mirageX1 = undefined;
    bossRef.current.mirageX2 = undefined;
    bossRef.current.subNodes = undefined;
    spawnWave(1);

    setHudState((prev) => ({
      ...prev,
      status: 'PLAYING',
      score: 0,
      wave: 1,
      loop: 1,
      sector: 1,
      sectorName: 'ORBITAL FRONTIER',
      stageLabel: stageLabelRef.current,
      waveType: 'classic_grid',
      combo: 0,
      comboProgress: 0,
      kills: 0,
      lives: 3,
      shield: 100,
      weaponLevel: 1,
      empAvailable: 1,
      activePowerups: {
        rapidFire: false,
        rapidFireTimer: 0,
        tripleShot: false,
        tripleShotTimer: 0,
        speedBoost: false,
        speedBoostTimer: 0,
        hyperLaser: false,
        hyperLaserTimer: 0,
      },
      bossHealth: null,
    }));
  }, [spawnWave]);

  /** Coin continue: one more ship with a full shield and a moment of invulnerability. */
  const revive = useCallback(() => {
    if (isPlayingRef.current) return;
    const p = playerRef.current;
    if (p.lives > 0) return;
    p.lives = 1;
    p.shield = p.maxShield;
    p.invulnerableTimer = 3;
    isPlayingRef.current = true;
    isPausedRef.current = false;
    hudStateDirtyRef.current = true;
    setHudState((prev) => ({ ...prev, status: 'PLAYING', lives: 1, shield: p.maxShield }));
  }, []);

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
      if (isTypingTarget(e.target)) return; // never hijack the sign-in dialog or other text fields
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
      revive,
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
