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
