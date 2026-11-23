/**
 * Cyber Tank — every balance number in one place (see .claude/skills/balance-gameplay/SKILL.md).
 * When scoring changes, recalibrate the `tankbattle` rule in src/lib/gameSecurity.ts in the same change.
 */

import type { BossKind, BossStep, EnemyKind, PowerUpKind } from './types';

export const TILE_SIZE = 32;
export const COLS = 15;
export const ROWS = 17;

// Fixed logical resolution. The component CSS-scales the canvas; physics never depends on screen size.
export const V_WIDTH = COLS * TILE_SIZE; // 480
export const V_HEIGHT = ROWS * TILE_SIZE; // 544

export const CONFIG = {
  maxDt: 0.05, // s — clamps tab-switch / GC spikes
  hudSyncInterval: 0.12, // s between throttled HUD syncs while playing
  restartCooldownMs: 750, // ignore restart input right after game over (protects the score save)
  maxParticles: 220,
  maxShells: 140,
  maxEnemies: 14, // hard cap incl. boss adds and Splitter shards (roster units are capped by maxAlive)
  maxMines: 10,
  maxStrikes: 24,
  pathBudgetPerFrame: 2, // BFS searches per frame across all units

  // Player hover tank
  startLives: 3,
  maxHull: 4,
  playerRadius: 12,
  playerSpeed: 125, // px/s
  slowFieldFactor: 0.5,
  turretTurnRate: 16, // rad/s (near-instant, but never teleports)
  hitInvuln: 0.7,
  respawnDelay: 1.2,
  respawnInvuln: 2.2,
  gameOverDelay: 1.1,

  // Cannon + heat
  fireCooldown: 0.22,
  overclockFireCooldown: 0.12,
  heatPerShot: 13,
  overclockHeatFactor: 0.5,
  heatDecay: 34, // heat/s
  overheatRecover: 30, // after overheating, firing unlocks again below this heat
  shellSpeed: 380,
  shellRadius: 3,
  heavyShellRadius: 4.5, // boss rounds
  shellLife: 2.4,
  baseBounces: 1,
  maxBounces: 3,

  // Enemy shells
  enemyShellSpeed: 210,
  hunterShellSpeed: 290,
  hunterChargeTime: 0.45,
  mortarFlightTime: 1.3,
  mortarBlastRadius: 30,
  warpTime: 0.8,
  bulwarkShieldArc: 0.96, // rad either side of facing (~55°)

  // Ram (kamikaze charger)
  ramLockTime: 0.75, // telegraph: chevrons + lane line
  ramTrackTime: 0.35, // the lane follows the player during the first part of the lock, then freezes
  ramDashSpeed: 330,
  ramDashTime: 1.1,
  ramCrashStun: 1.5, // slamming a wall leaves it dazed and exposed
  ramBlastRadius: 34,
  ramLockRange: 280,

  // Sapper (mine-layer) + mines
  mineArmTime: 0.9,
  mineTriggerRadius: 30,
  mineFuse: 0.5,
  mineBlastRadius: 38,
  mineRadius: 6,
  mineMinPlayerDist: 70, // never dropped right next to the player

  // Splitter
  splitterShards: 2,
  splitterSpread: 0.22,

  // Warden (shield projector)
  wardRadius: 140,
  wardLinks: 3,
  wardBreak: 2.5, // s a unit stays unshielded after its ward absorbed a shell
  wardenKeepAway: 150,

  // Phantom (phasing sniper)
  phantomVisibleTime: 2.2,
  phantomPhaseTime: 0.7, // ghost marker at the destination before it re-materializes
  phantomAimTime: 0.75,
  phantomShellSpeed: 340,

  // Firewall gates
  gateOpenTime: 3.6,
  gateClosedTime: 3.0,
  gateWarnTime: 0.9, // gates flash before closing

  // Capacitors
  capacitorFuse: 0.4,
  capacitorChainDelay: 0.2,
  capacitorBlastRadius: 54,
  capacitorEnemyDamage: 3,
  capacitorBossDamage: 3,

  // Bosses
  bossIntroTime: 2.6,
  bossShiftTime: 1.4,
  bossDeathTime: 1.6,
  bossShellSpeed: 190,
  bossLanceSpeed: 330,
  bossSpiralSpeed: 135,
  bossSpiralTime: 2.4,
  bossSpiralInterval: 0.17,
  bossBeamTime: 0.45,
  bossBeamHalfWidth: 9,
  bossShardOrbit: 18, // px outside the boss hull
  bossShardRadius: 9,
  bossHpPerLoop: 0.3, // +30% HP per completed 12-sector cycle
  bossCooldownPerLoop: 0.1,
  bossCooldownMin: 0.7,
  bossMaxAdds: 5, // a summon is skipped if it would push alive + warping units past this

  // Sector ramp
  speedRampPerSector: 0.04,
  speedRampMax: 1.4,
  fireRampPerSector: 0.04,
  fireRampMin: 0.6,
  loopHpBonusMax: 2, // non-Skitter units gain +1 HP per completed cycle (capped)
  sectorsPerCycle: 12,
  bossEvery: 4,

  // Scoring
  blockHp: 2,
  blockPoints: 10,
  nodePoints: 500,
  repairOverflowPoints: 250,
  comboWindow: 2.5, // s between kills to keep the chain
  comboStep: 0.25, // +0.25x per chained kill
  comboMaxMult: 3,
  sectorMultStep: 0.1, // kill value +10% per sector
  sectorMultMax: 2,
  minionPointsFactor: 0.5,
  clearBonusPerSector: 500,
  clearBonusMax: 10_000,
  timeBonusPerSecond: 10,
  timeBonusMax: 900,
  parSecondsBase: 60,
  parSecondsPerSector: 6,
  noDamageBonus: 500,

  // Uplink nodes
  nodeCaptureTime: 2.4, // s standing on it
  nodeRadius: 18,
  nodeDrainRate: 0.25, // progress/s lost while nobody stands on it
  nodeContestRadius: 44,

  // Power-ups
  powerUpLife: 10,
  maxPowerUps: 3,
  pickupRadius: 20,
  overclockDuration: 8,
  ricochetDuration: 12,
  barrierDuration: 6,
  scatterDuration: 8,
  scatterSpread: 0.2, // rad between the three shells
  scatterHeatFactor: 1.35,
  empRadius: 170,
  empStun: 3,
  empBossStun: 1,
  dropChanceKill: 0.14,
  dropChanceHeavyKill: 0.22,
  dropChanceBlock: 0.03,
} as const;

export interface EnemyStats {
  hp: number;
  radius: number;
  speed: number;
  fireCooldown: number;
  points: number;
  heavy: boolean; // higher power-up drop chance
}

export const ENEMY_STATS: Record<EnemyKind, EnemyStats> = {
  skitter: { hp: 1, radius: 10, speed: 105, fireCooldown: 3.0, points: 100, heavy: false },
  bulwark: { hp: 4, radius: 14, speed: 42, fireCooldown: 2.4, points: 250, heavy: true },
  mortar: { hp: 2, radius: 12, speed: 52, fireCooldown: 3.2, points: 200, heavy: false },
  hunter: { hp: 3, radius: 12, speed: 82, fireCooldown: 2.0, points: 300, heavy: true },
  ram: { hp: 2, radius: 11, speed: 72, fireCooldown: 2.6, points: 150, heavy: false },
  sapper: { hp: 2, radius: 12, speed: 58, fireCooldown: 3.2, points: 200, heavy: false },
  splitter: { hp: 3, radius: 13, speed: 60, fireCooldown: 2.6, points: 250, heavy: true },
  warden: { hp: 3, radius: 12, speed: 55, fireCooldown: 1, points: 300, heavy: true },
  phantom: { hp: 2, radius: 11, speed: 48, fireCooldown: 1, points: 350, heavy: true },
};

/** Display names (canvas briefings, HUD). */
export const ENEMY_LABEL: Record<EnemyKind, string> = {
  skitter: 'Skitter',
  bulwark: 'Bulwark',
  mortar: 'Mortar',
  hunter: 'Hunter',
  ram: 'Ram',
  sapper: 'Sapper',
  splitter: 'Splitter',
  warden: 'Warden',
  phantom: 'Phantom',
};

export interface BossDef {
  name: string;
  subtitle: string;
  hp: number;
  radius: number;
  points: number; // x sector multiplier (no combo)
  speeds: number[]; // per phase, px/s
  thresholds: number[]; // HP fractions that start phase 2, 3, ...
  cooldowns: number[]; // s between attacks, per phase
  shards: number[]; // orbiting shield shards per phase (Prism only)
  scripts: BossStep[][]; // attack rotation per phase
}

export const BOSS_DEFS: Record<BossKind, BossDef> = {
  bastion: {
    name: 'BASTION-9',
    subtitle: 'Siege Platform',
    hp: 36,
    radius: 22,
    points: 5_000,
    speeds: [40, 58],
    thresholds: [0.5],
    cooldowns: [1.5, 1.15],
    shards: [0, 0],
    scripts: [
      [{ attack: 'fan', n: 5 }, { attack: 'barrage', n: 3 }, { attack: 'fan', n: 5 }, { attack: 'lance' }],
      [
        { attack: 'fan', n: 7 },
        { attack: 'summon', kinds: ['skitter', 'ram'] },
        { attack: 'barrage', n: 4 },
        { attack: 'beam' },
      ],
    ],
  },
  prism: {
    name: 'PRISM LATTICE',
    subtitle: 'Fractal Defense Core',
    hp: 48,
    radius: 20,
    points: 6_500,
    speeds: [0, 0, 22],
    thresholds: [0.66, 0.33],
    cooldowns: [1.6, 1.3, 1.1],
    shards: [2, 2, 1],
    scripts: [
      [{ attack: 'spiral', n: 2 }, { attack: 'lance' }, { attack: 'fan', n: 4 }],
      [
        { attack: 'spiral', n: 3 },
        { attack: 'summon', kinds: ['warden', 'skitter'] },
        { attack: 'lance' },
        { attack: 'fan', n: 6 },
      ],
      [{ attack: 'beam' }, { attack: 'spiral', n: 3 }, { attack: 'summon', kinds: ['splitter'] }, { attack: 'lance' }],
    ],
  },
  archivist: {
    name: 'THE ARCHIVIST',
    subtitle: 'Rogue Memory Kernel',
    hp: 70,
    radius: 20,
    points: 8_000,
    speeds: [0, 0, 0],
    thresholds: [0.66, 0.33],
    cooldowns: [1.5, 1.25, 1.0],
    shards: [0, 0, 0],
    scripts: [
      [{ attack: 'lance' }, { attack: 'mines', n: 4 }, { attack: 'blink' }, { attack: 'fan', n: 5 }],
      [
        { attack: 'summon', kinds: ['phantom', 'ram'] },
        { attack: 'barrage', n: 4 },
        { attack: 'blink' },
        { attack: 'lance' },
        { attack: 'mines', n: 5 },
      ],
      [
        { attack: 'beam' },
        { attack: 'spiral', n: 3 },
        { attack: 'blink' },
        { attack: 'summon', kinds: ['sapper', 'ram'] },
        { attack: 'fan', n: 7 },
      ],
    ],
  },
};

/** Boss telegraph (wind-up) durations per attack, in seconds. */
export const BOSS_WINDUP: Record<BossStep['attack'], number> = {
  fan: 0.75,
  barrage: 0.45,
  spiral: 0.8,
  lance: 0.9,
  beam: 1.15,
  summon: 0.6,
  mines: 0.6,
  blink: 0.8,
};

export const POWERUP_LABEL: Record<PowerUpKind, string> = {
  overclock: 'OVERCLOCK',
  ricochet: 'RICOCHET+',
  repair: 'REPAIR',
  emp: 'EMP PULSE',
  barrier: 'BARRIER',
  scatter: 'SCATTER',
};

/** Kill value multiplier for a sector (flat per sector, capped). */
export function sectorMultiplier(sector: number): number {
  return Math.min(CONFIG.sectorMultMax, 1 + (sector - 1) * CONFIG.sectorMultStep);
}

/** Combo multiplier for the n-th chained kill (n >= 1). */
export function comboMultiplier(combo: number): number {
  return Math.min(CONFIG.comboMaxMult, 1 + Math.max(0, combo - 1) * CONFIG.comboStep);
}

/** Fire-cooldown factor for the sector (lower = faster). */
export function fireRamp(sector: number): number {
  return Math.max(CONFIG.fireRampMin, 1 - (sector - 1) * CONFIG.fireRampPerSector);
}

export function speedRamp(sector: number): number {
  return Math.min(CONFIG.speedRampMax, 1 + (sector - 1) * CONFIG.speedRampPerSector);
}

/** Completed 12-sector cycles (0 during the first pass through the authored sectors). */
export function cycleOf(sector: number): number {
  return Math.floor((sector - 1) / CONFIG.sectorsPerCycle);
}

export function isBossSector(sector: number): boolean {
  return sector > 0 && sector % CONFIG.bossEvery === 0;
}

const BOSS_ORDER: readonly BossKind[] = ['bastion', 'prism', 'archivist'];

export function bossForSector(sector: number): BossKind {
  const n = Math.max(1, Math.floor(sector / CONFIG.bossEvery));
  return BOSS_ORDER[(n - 1) % BOSS_ORDER.length];
}
