/**
 * Turns a result signed by the socket server into the POST /api/matches fields.
 * The route re-derives the HMAC from exactly these fields, so post them unchanged.
 */

import type { SignedMatchResult } from '@/types/socket';

export type MatchOutcome = 'win' | 'loss' | 'draw';

export function signedOutcome(res: SignedMatchResult, username: string): MatchOutcome {
  if (res.winner === null) return 'draw';
  return res.winner === username ? 'win' : 'loss';
}

/** `players` for the match record, in the signed order with the signed scores. */
export function signedMatchPlayers(res: SignedMatchResult) {
  return res.players.map((p) => ({
    userId: p.userId,
    username: p.username,
    score: p.score,
    result: signedOutcome(res, p.username),
  }));
}

/** `gameData.signed`: what the API verifies (plus `gameData.roomId`, which must be res.roomId). */
export function signedMatchData(res: SignedMatchResult) {
  return {
    round: res.round,
    winner: res.winner,
    reason: res.reason,
    issuedAt: res.issuedAt,
    signature: res.signature,
  };
}

/** Whether this client should post the record now (the other client posts after a fallback delay). */
export function isSignedRecorder(res: SignedMatchResult, username: string | undefined): boolean {
  if (!username) return false;
  // The winner records; on a draw the first listed player does
  return res.winner !== null ? res.winner === username : res.players[0]?.username === username;
}

/** Stat fields a `match_saved` relay may update (the online games' win/total counters). */
const RELAYED_STAT_FIELDS = [
  'caroWins', 'caroTotal', 'chessWins', 'chessTotal', 'battleshipWins', 'battleshipTotal',
  'wordchainWins', 'wordchainTotal', 'monopolyWins', 'monopolyTotal', 'billiardsWins',
  'billiardsTotal', 'typecometWins', 'typecometTotal',
] as const;

const RATING_FIELDS = ['rating', 'games', 'wins', 'losses', 'draws', 'peak'] as const;

/**
 * The signed-in player's new stats from another player's `match_saved` relay. The relay comes
 * from another browser, so only this account's entry (by id, never by name) and only its
 * numeric win/total counters and ratings are taken: never an id, name, avatar or PIN flag.
 */
export function relayedStats(users: unknown, myId: string | null | undefined): Record<string, unknown> | null {
  if (!myId || !Array.isArray(users)) return null;
  const entry = users.find((x) => x && typeof x === 'object' && (x as { id?: unknown }).id === myId) as
    | Record<string, unknown>
    | undefined;
  if (!entry) return null;
  const out: Record<string, unknown> = {};
  for (const field of RELAYED_STAT_FIELDS) {
    const v = entry[field];
    if (typeof v === 'number' && Number.isFinite(v) && v >= 0) out[field] = Math.floor(v);
  }
  const ratings = entry.ratings;
  if (ratings && typeof ratings === 'object' && !Array.isArray(ratings)) {
    const clean: Record<string, Record<string, number>> = {};
    for (const [game, r] of Object.entries(ratings as Record<string, unknown>)) {
      if (!r || typeof r !== 'object') continue;
      const row: Record<string, number> = {};
      for (const key of RATING_FIELDS) {
        const v = (r as Record<string, unknown>)[key];
        if (typeof v === 'number' && Number.isFinite(v)) row[key] = v;
      }
      if (typeof row.rating === 'number') clean[game] = row;
    }
    if (Object.keys(clean).length) out.ratings = clean;
  }
  return Object.keys(out).length ? out : null;
}
