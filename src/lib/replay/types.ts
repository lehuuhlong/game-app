import type { SessionClaims } from '@/lib/gameSession';

export interface ReplayResult {
  ok: boolean;
  /** Why the run does not replay to the reported result (English, shown to the client). */
  reason?: string;
}

/**
 * Replays a run from its seed; `data` holds the reported result and the input log.
 * `paidContinues` is how many coin continues the account bought for this run (0 when unknown).
 */
export type ReplayVerifier = (
  seed: string,
  data: Record<string, unknown>,
  claims: SessionClaims,
  paidContinues?: number
) => ReplayResult;

/**
 * Revives a replay may accept: only continues actually bought for this run. Daily and Weekly
 * runs allow none (/api/progress/continue refuses them), and guests have no coins to pay with.
 */
export function allowedContinues(claims: SessionClaims, paidContinues: number | undefined, ruleMax: number): number {
  if (claims.day || claims.week || claims.userSegment === 'guest') return 0;
  const paid = typeof paidContinues === 'number' && Number.isFinite(paidContinues) ? Math.floor(paidContinues) : 0;
  return Math.max(0, Math.min(ruleMax, paid));
}

/** A reported number, or null when absent. */
export function reportedNumber(data: Record<string, unknown>, key: string): number | null {
  const v = data[key];
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

export function fail(reason: string): ReplayResult {
  return { ok: false, reason };
}

export const PASS: ReplayResult = { ok: true };
