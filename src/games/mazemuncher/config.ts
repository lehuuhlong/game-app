/**
 * Every balance number for Neon Maze Muncher (see .claude/skills/balance-gameplay/SKILL.md).
 * The anti-cheat rule in src/lib/gameSecurity.ts (`case 'mazemuncher'`) mirrors the scoring
 * values below — recalibrate it in the same change whenever scoring or speeds move.
 */

export const TILE_SIZE = 20; // logical px per tile
export const COLS = 21;
export const ROWS = 23;
export const V_WIDTH = COLS * TILE_SIZE; // 420
export const V_HEIGHT = ROWS * TILE_SIZE; // 460

export const CONFIG = {
  startLives: 3,
  maxLives: 5,
  maxDt: 0.05, // s — clamps tab-switch / GC spikes
  /** Movement is integrated in sub-steps of at most this many seconds (no tunnelling through sentinels). */
  subStep: 1 / 90,
  hudSyncInterval: 0.12, // s between throttled HUD syncs while playing
  restartCooldownMs: 750, // ignore restart input right after game over (protects the score save)
  maxParticles: 140,

  readySeconds: 1.6, // frozen countdown at the start of a stage and after a lost life
  dyingSeconds: 1.3,
  stageClearAutoSeconds: 4, // STAGE_CLEAR auto-advances after this long
  stageClearFlashSeconds: 1.2,

  // Collision radius between the muncher and a sentinel, in tiles
  hitRadius: 0.62,

  // Speeds in tiles per second
  eatenSpeed: 14,
  penSpeed: 3.2,
  frightenedFactor: 0.55,
  tunnelFactor: 0.5,
  /** The hunter speeds up when fewer than this share of pellets remain. */
  hunterOverdriveShare: 0.2,
  hunterOverdriveFactor: 1.06,

  // Scoring
  pelletPoints: 10,
  corePoints: 50,
  chainPoints: [200, 400, 800, 1600] as readonly number[],
  bonusPellets: [70, 170] as readonly number[], // bonus shard appears after this many pellets in a stage
  bonusLifetime: 9, // s
  bonusValues: [100, 300, 500, 700, 1000, 2000, 3000, 5000] as readonly number[], // by stage, last value repeats
  clearBonusPerStage: 500,
  clearBonusMax: 5000,

  firstExtraLife: 10_000,
  extraLifeEvery: 40_000,

  flankSwapSeconds: 6,
  /** Drifter retreats to its corner when it is closer than this (BFS tiles) to the muncher. */
  drifterShyDistance: 8,
} as const;

export function playerSpeed(stage: number): number {
  return Math.min(8.4, 7 + 0.2 * (stage - 1));
}

export function sentinelSpeed(stage: number): number {
  return Math.min(8.2, 6.3 + 0.3 * (stage - 1));
}

/** Vulnerable time after a power core; shrinks with the stage but never disappears. */
export function frightenedSeconds(stage: number): number {
  return Math.max(1.5, 7 - 0.6 * (stage - 1));
}

/** Last 2 s (or 40 % if shorter) of the vulnerable window: sentinels flash. */
export function flashSeconds(stage: number): number {
  return Math.min(2, frightenedSeconds(stage) * 0.4);
}

/** Seconds each pen sentinel waits before leaving (index = sentinel order). */
export function releaseDelay(index: number, stage: number): number {
  const base = [0, 2.5, 5.5, 8.5][index] ?? 8.5;
  return base * Math.max(0.35, 1 - 0.08 * (stage - 1));
}

/**
 * Scatter / chase schedule: alternating windows, then permanent chase.
 * Returns [scatter, chase, scatter, chase, …] durations in seconds.
 */
export function modeSchedule(stage: number): number[] {
  const scatter = Math.max(3, 7 - 0.5 * (stage - 1));
  const lateScatter = Math.max(2, scatter - 2);
  return [scatter, 20, scatter, 20, lateScatter, 20, lateScatter];
}

export function bonusValue(stage: number): number {
  const v = CONFIG.bonusValues;
  return v[Math.min(v.length - 1, Math.max(0, stage - 1))];
}

export function clearBonus(stage: number): number {
  return Math.min(CONFIG.clearBonusMax, CONFIG.clearBonusPerStage * stage);
}

/** Score that awards the n-th extra life (n = 0, 1, 2 …). */
export function extraLifeThreshold(n: number): number {
  return CONFIG.firstExtraLife + n * CONFIG.extraLifeEvery;
}
