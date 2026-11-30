/**
 * Verifies online match results signed by the socket server (every multiplayer game and the
 * Keystroke Comet duel). Keep in sync with socket-server/core/matchSignature.ts
 * (same payload string, same secret).
 */

import crypto from 'crypto';

const SECRET = process.env.MATCH_RESULT_SECRET || 'game-portal-duel-result-dev-key';

/** A signed result must be posted within this window. */
export const DUEL_RESULT_MAX_AGE_MS = 15 * 60 * 1000;

export interface MatchResultFields {
  gameType: string;
  roomId: string;
  round: number;
  winner: string | null;
  reason: string;
  issuedAt: number;
  players: { username: string; userId?: string; score: number }[];
}

export type DuelResultFields = Omit<MatchResultFields, 'gameType'>;

export function matchResultPayload(r: MatchResultFields): string {
  const tag = r.gameType === 'typecomet' ? 'typecomet-duel' : `${r.gameType}-match`;
  const players = [...r.players]
    .sort((a, b) => (a.username < b.username ? -1 : a.username > b.username ? 1 : 0))
    .map((p) => `${p.username}:${p.userId ?? ''}:${p.score}`)
    .join(',');
  return `${tag}|${r.roomId}|${r.round}|${r.winner ?? ''}|${r.reason}|${r.issuedAt}|${players}`;
}

export function verifyMatchResult(r: MatchResultFields, signature: unknown): boolean {
  if (typeof signature !== 'string' || !/^[0-9a-f]{64}$/.test(signature)) return false;
  const age = Date.now() - r.issuedAt;
  if (!Number.isFinite(age) || age < -60_000 || age > DUEL_RESULT_MAX_AGE_MS) return false;
  const expected = crypto.createHmac('sha256', SECRET).update(matchResultPayload(r)).digest();
  return crypto.timingSafeEqual(expected, Buffer.from(signature, 'hex'));
}

/** Keystroke Comet duels. */
export function verifyDuelResult(r: DuelResultFields, signature: unknown): boolean {
  return verifyMatchResult({ ...r, gameType: 'typecomet' }, signature);
}
