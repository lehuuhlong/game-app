/**
 * Verifies online match results signed by the socket server (every multiplayer game and the
 * Keystroke Comet duel). Keep in sync with socket-server/core/matchSignature.ts
 * (same payload string, same secret).
 */

import crypto from 'crypto';
import { matchResultSecret } from '@/lib/serverKeys';

/** A signed result must be posted within this window. */
export const DUEL_RESULT_MAX_AGE_MS = 15 * 60 * 1000;

/**
 * Results signed in the v1 format still verify until this moment (2026-12-22 00:00 UTC+7), so
 * matches finished while the web app and the socket server are deployed one after the other
 * still count. Deploy the web app first. Remove the v1 path after this date.
 */
export const LEGACY_SIGNATURE_UNTIL = Date.UTC(2026, 11, 21, 17, 0, 0);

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

function sortedPlayers(r: MatchResultFields) {
  return [...r.players].sort((a, b) => (a.username < b.username ? -1 : a.username > b.username ? 1 : 0));
}

/**
 * The signed string (v2): a JSON array, so no name, id or reason can spill into another field
 * (the v1 string below joined `name:userId:score` with ",", so a guest named "X:<id>:0,Y" could
 * make one signed player read as two and pin a loss on any account).
 */
export function matchResultPayload(r: MatchResultFields): string {
  const players = sortedPlayers(r).map((p) => [p.username, p.userId ?? null, p.score]);
  return JSON.stringify(['match-v2', r.gameType, r.roomId, r.round, r.winner, r.reason, r.issuedAt, players]);
}

/** The v1 string, accepted only until LEGACY_SIGNATURE_UNTIL. */
function legacyMatchResultPayload(r: MatchResultFields): string {
  const tag = r.gameType === 'typecomet' ? 'typecomet-duel' : `${r.gameType}-match`;
  const players = sortedPlayers(r)
    .map((p) => `${p.username}:${p.userId ?? ''}:${p.score}`)
    .join(',');
  return `${tag}|${r.roomId}|${r.round}|${r.winner ?? ''}|${r.reason}|${r.issuedAt}|${players}`;
}

/**
 * A v1 string can be re-read with an extra player (that is the forgery), never as the same
 * number of different ones, so v1 results are accepted only for two-player matches.
 */
function legacyAllowed(r: MatchResultFields): boolean {
  return Date.now() < LEGACY_SIGNATURE_UNTIL && r.players.length === 2;
}

export function verifyMatchResult(r: MatchResultFields, signature: unknown): boolean {
  if (typeof signature !== 'string' || !/^[0-9a-f]{64}$/.test(signature)) return false;
  const age = Date.now() - r.issuedAt;
  if (!Number.isFinite(age) || age < -60_000 || age > DUEL_RESULT_MAX_AGE_MS) return false;
  const actual = Buffer.from(signature, 'hex');
  const secret = matchResultSecret();
  const matches = (payload: string) =>
    crypto.timingSafeEqual(crypto.createHmac('sha256', secret).update(payload).digest(), actual);
  if (matches(matchResultPayload(r))) return true;
  return legacyAllowed(r) && matches(legacyMatchResultPayload(r));
}

/** Keystroke Comet duels. */
export function verifyDuelResult(r: DuelResultFields, signature: unknown): boolean {
  return verifyMatchResult({ ...r, gameType: 'typecomet' }, signature);
}
