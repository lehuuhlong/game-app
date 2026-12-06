import type { SessionClaims } from '@/lib/gameSession';

export interface ReplayResult {
  ok: boolean;
  /** Why the run does not replay to the reported result (English, shown to the client). */
  reason?: string;
}

/** Replays a run from its seed; `data` holds the reported result and the input log. */
export type ReplayVerifier = (seed: string, data: Record<string, unknown>, claims: SessionClaims) => ReplayResult;

/** A reported number, or null when absent. */
export function reportedNumber(data: Record<string, unknown>, key: string): number | null {
  const v = data[key];
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

export function fail(reason: string): ReplayResult {
  return { ok: false, reason };
}

export const PASS: ReplayResult = { ok: true };
