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
  maxParticles: 160,

  countdownSteps: 3, // 3-2-1 chip at the start of a stage and after a lost life
  countdownStepSeconds: 0.6,
  dyingSeconds: 1.3,
  stageClearAutoSeconds: 4, // STAGE_CLEAR auto-advances after this long
  clearWaveSeconds: 1.4, // calm accent wave from the hero across the walls

  /** A queued turn that still has not fitted is dropped after this long or this many tiles. */
  queueMaxSeconds: 0.3,
  queueMaxTiles: 2,

  // Collision radius between the drone and a sentinel, in tiles
  hitRadius: 0.62,
  takedownFreezeSeconds: 0.25,

  // Sentinel activation: staggered charging on the nodes; never while the player is on top of one
  chargeDelays: [0.8, 2.4, 4.0, 5.6] as readonly number[],
  chargeSafeTiles: 3,
  reformDownSeconds: 2.2, // dissolved …
  reformChargeSeconds: 0.8, // … then charging on a far node: ~3 s in total
  /** Re-form only on nodes at least this many BFS tiles from the player (else the farthest one). */
  reformMinDistance: 10,

  // Speed factors on top of sentinelSpeed()
  patrolFactor: 0.86,
  vulnerableFactor: 0.55,
  /** Hunter locks on during a patrol when it gets this close (BFS tiles) and lets go past `huntRelease`. */
  huntNotice: 4,
  huntRelease: 8,
  /** Warden switches from guarding to intercepting when the player is this close (BFS) to its post. */
  wardenIntercept: 6,
  wardenRefreshSeconds: 1,
  /** Pincer looks at most this many tiles ahead for the player's next junction. */
  pincerLookahead: 12,

  // Weaver static fields: only slow the player, never block a corridor
  fieldSeconds: 3,
  fieldSlowFactor: 0.6,
  fieldDropPatrol: 2.6,
  fieldDropSurge: 1.5,

  // Alert surges (no fixed schedule): at these shares of the stage's pickups, or after lingering near a node
  surgeShares: [0.25, 0.5, 0.75] as readonly number[],
  lingerTiles: 2, // Chebyshev distance to a node that counts as lingering
  lingerSeconds: 2,
  lingerCooldown: 6,

  // Scoring
  bitPoints: 5,
  streakGap: 0.45, // s — a longer gap drops the multiplier one tier
  streakTiers: [15, 40] as readonly number[], // bits in a streak for ×2 / ×3
  corePoints: 25,
  takedownPoints: [150, 300, 600, 1000] as readonly number[],
  shardShares: [0.35, 0.7] as readonly number[],
  shardLifetime: 9, // s
  shardPerStage: 250,
  shardMax: 3000,
  /** A shard spawns at least this share of the farthest reachable distance away from the player. */
  shardFarShare: 0.6,
  clearBonusPerStage: 400,
  clearBonusMax: 4000,

  extraLifeEvery: 25_000,
} as const;

export function playerSpeed(stage: number): number {
  return Math.min(8.4, 7 + 0.2 * (stage - 1));
}

export function sentinelSpeed(stage: number): number {
  return Math.min(8, 6.2 + 0.25 * (stage - 1));
}

/** Overcharge length after a core; shrinks with the stage but never disappears. */
export function overchargeSeconds(stage: number): number {
  return Math.max(2.5, 7.5 - 0.5 * (stage - 1));
}

/** Length of one alert surge. */
export function surgeSeconds(stage: number): number {
  return Math.min(13, 6 + 0.8 * (stage - 1));
}

/** Seconds before sentinel `index` finishes charging at the start of a stage / life. */
export function chargeDelay(index: number, stage: number): number {
  const base = CONFIG.chargeDelays[index] ?? CONFIG.chargeDelays[CONFIG.chargeDelays.length - 1];
  return base * Math.max(0.5, 1 - 0.06 * (stage - 1));
}

export function streakMultiplier(streak: number): number {
  const [x2, x3] = CONFIG.streakTiers;
  return streak >= x3 ? 3 : streak >= x2 ? 2 : 1;
}

export function shardValue(stage: number): number {
  return Math.min(CONFIG.shardMax, CONFIG.shardPerStage * stage);
}

export function clearBonus(stage: number): number {
  return Math.min(CONFIG.clearBonusMax, CONFIG.clearBonusPerStage * stage);
}

/** Score that awards the n-th extra life (n = 0, 1, 2 …). */
export function extraLifeThreshold(n: number): number {
  return (n + 1) * CONFIG.extraLifeEvery;
}
