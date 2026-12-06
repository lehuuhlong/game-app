/**
 * Server-side rules for the Pikachu cloud checkpoint (`User.pikachuSavedGame`).
 *
 * The checkpoint is written only by the score route, with a verified run token, and its
 * play time is never more than the server can vouch for: the time already vouched for in the
 * previous checkpoint plus this run's server clock. That chain is what lets a resumed run
 * report more time than its own token has seen without trusting the client's clock.
 */

import type { IPikachuSavedGame } from '@/models/User';

/** Seconds of slack for latency and the client's level-clear screen. */
export const PIKACHU_DURATION_SLACK_S = 30;
/** Highest level a checkpoint may name (endless mode, far beyond any real run). */
const MAX_LEVEL = 10_000;
const MAX_HINTS = 99;

const int = (v: unknown, min: number, max: number): number | null =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.floor(v))) : null;

/** Play time (seconds) the stored checkpoint vouches for; 0 without one. */
export function carriedPikachuSeconds(saved: Partial<IPikachuSavedGame> | null | undefined): number {
  return int(saved?.accumulatedDuration, 0, 7 * 24 * 60 * 60) ?? 0;
}

/**
 * A clean checkpoint from a client payload, or null when it is malformed. `score` and
 * `maxDurationS` come from the server (validated score, vouched-for play time).
 */
export function sanitizePikachuSave(
  raw: unknown,
  { score, maxDurationS }: { score: number; maxDurationS: number }
): IPikachuSavedGame | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const nextLevelIdx = int(r.nextLevelIdx, 0, MAX_LEVEL);
  const hintsLeft = int(r.hintsLeft, 0, MAX_HINTS);
  if (nextLevelIdx === null || hintsLeft === null) return null;
  const currentLevel = int(r.currentLevel, 1, MAX_LEVEL) ?? Math.max(1, nextLevelIdx);
  const reported = int(r.accumulatedDuration, 0, Number.MAX_SAFE_INTEGER) ?? 0;
  return {
    nextLevelIdx,
    currentLevel,
    score: Math.max(0, Math.floor(score)),
    hintsLeft,
    accumulatedDuration: Math.min(reported, Math.max(0, Math.floor(maxDurationS))),
    savedAt: Date.now(),
  };
}
