/**
 * "Continue" prices: after losing a run, a player can spend coins to keep going, once per run.
 * The price grows with the stage reached. Single-player runs only: online and bot 1v1 games
 * (and Keystroke Comet duels) never offer a continue, and neither does the Daily Challenge.
 */

export interface ContinueRule {
  /** Coins for the first continue at stage 1. */
  base: number;
  /** Extra coins per stage above 1. */
  perStage: number;
  /** Continues allowed per run (always 1: one second chance, never a bought win). */
  max: 1;
  /** What a "stage" is called in this game (shown in the offer). */
  stageLabel: string;
  /** Games without stages derive one from the score: one stage per `scorePerStage` points. */
  scorePerStage?: number;
  /**
   * Server-side floor: the run's age (from its session token) implies at least one stage per
   * this many seconds. About 3× a typical stage, so honest players (even with a pause) are
   * rarely affected, while claiming stage 1 deep into a run no longer buys a cheap continue.
   */
  secondsPerStage?: number;
}

export const CONTINUE_RULES: Record<string, ContinueRule> = {
  flappybird: { base: 20, perStage: 10, max: 1, stageLabel: 'Tier', scorePerStage: 10, secondsPerStage: 50 },
  trex: { base: 20, perStage: 10, max: 1, stageLabel: 'Tier', scorePerStage: 15, secondsPerStage: 60 },
  neonsnake: { base: 25, perStage: 10, max: 1, stageLabel: 'Tier', scorePerStage: 100, secondsPerStage: 120 },
  blockdrop: { base: 30, perStage: 12, max: 1, stageLabel: 'Level', secondsPerStage: 360 },
  brickbreaker: { base: 30, perStage: 15, max: 1, stageLabel: 'Stage', secondsPerStage: 270 },
  spaceinvaders: { base: 30, perStage: 15, max: 1, stageLabel: 'Wave', secondsPerStage: 180 },
  tankbattle: { base: 35, perStage: 15, max: 1, stageLabel: 'Sector', secondsPerStage: 360 },
  mazemuncher: { base: 30, perStage: 15, max: 1, stageLabel: 'Stage', secondsPerStage: 270 },
  typecomet: { base: 30, perStage: 12, max: 1, stageLabel: 'Wave', secondsPerStage: 135 },
  // Difficulty is chosen up front, not reached over time: no time floor.
  minesweeper: { base: 25, perStage: 25, max: 1, stageLabel: 'Difficulty' },
};

export const CONTINUE_GAMES = Object.keys(CONTINUE_RULES);

/** Clamp a client-reported stage to something sane. */
export function normalizeStage(rule: ContinueRule, stage: unknown, score?: unknown): number {
  let s = Number(stage);
  if ((!Number.isFinite(s) || s < 1) && rule.scorePerStage) {
    const sc = Number(score);
    s = Number.isFinite(sc) && sc > 0 ? Math.floor(sc / rule.scorePerStage) + 1 : 1;
  }
  if (!Number.isFinite(s) || s < 1) s = 1;
  return Math.min(99, Math.floor(s));
}

/** Lowest stage a run of this age can honestly be at (1 when the game has no time floor). */
export function stageFloorFromTime(rule: ContinueRule, elapsedSeconds: number): number {
  if (!rule.secondsPerStage || !(elapsedSeconds > 0)) return 1;
  return Math.min(99, Math.floor(elapsedSeconds / rule.secondsPerStage) + 1);
}

/**
 * Price of the run's continue: base + perStage × (stage − 1), rounded to 5 coins, so a deeper
 * stage costs more. Null once the run has used its continue.
 */
export function continueCost(game: string, stage: number, used: number): number | null {
  const rule = CONTINUE_RULES[game];
  if (!rule || used >= rule.max) return null;
  const raw = rule.base + rule.perStage * (Math.max(1, stage) - 1);
  return Math.round(raw / 5) * 5;
}
