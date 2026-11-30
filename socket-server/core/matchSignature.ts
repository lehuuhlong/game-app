// Signed match results. The socket server decides every online match, so it signs the result
// and POST /api/matches only counts a multiplayer match whose signature checks out.
// Keep in sync with src/lib/duelSignature.ts (same payload string, same secret).

import crypto from "crypto";
import type { Room } from "../types";

/** Shared with the web app (Vercel). Without it both sides use the same built-in dev key. */
const SECRET = process.env.MATCH_RESULT_SECRET || "game-portal-duel-result-dev-key";

if (!process.env.MATCH_RESULT_SECRET && process.env.NODE_ENV === "production") {
  console.warn("⚠️ MATCH_RESULT_SECRET is not set: match results are signed with the built-in dev key.");
}

export interface SignedPlayer {
  username: string;
  userId?: string;
  score: number;
}

export interface MatchResultFields {
  gameType: string;
  roomId: string;
  round: number;
  /** Winner's username, or null on a draw. */
  winner: string | null;
  reason: string;
  issuedAt: number;
  players: SignedPlayer[];
}

/** A result as sent to the clients, which post it unchanged to /api/matches. */
export interface SignedMatchResult extends MatchResultFields {
  /** Seconds from the match start to the result (informational, not signed). */
  duration: number;
  signature: string;
}

export type DuelResultFields = Omit<MatchResultFields, "gameType">;

export function matchResultPayload(r: MatchResultFields): string {
  // Keystroke Comet keeps its original tag so results signed before this change still verify
  const tag = r.gameType === "typecomet" ? "typecomet-duel" : `${r.gameType}-match`;
  const players = [...r.players]
    .sort((a, b) => (a.username < b.username ? -1 : a.username > b.username ? 1 : 0))
    .map((p) => `${p.username}:${p.userId ?? ""}:${p.score}`)
    .join(",");
  return `${tag}|${r.roomId}|${r.round}|${r.winner ?? ""}|${r.reason}|${r.issuedAt}|${players}`;
}

export function signMatchResult(r: MatchResultFields): string {
  return crypto.createHmac("sha256", SECRET).update(matchResultPayload(r)).digest("hex");
}

/** Keystroke Comet duels (games/typecomet.ts track their own rounds). */
export function signDuelResult(r: DuelResultFields): string {
  return signMatchResult({ ...r, gameType: "typecomet" });
}

// ── Per-room rosters for the turn-based games ─────────────────────

interface Roster {
  round: number;
  startedAt: number;
  players: { username: string; userId?: string }[];
  signed: boolean;
}

const rosters = new Map<string, Roster>();

/**
 * Call when a match starts (and on every rematch): snapshots who plays, so players who leave
 * mid-match (Monopoly) still appear in the result as losers.
 */
export function beginSignedMatch(room: Room): void {
  const prev = rosters.get(room.id);
  rosters.set(room.id, {
    round: (prev?.round ?? 0) + 1,
    startedAt: Date.now(),
    players: room.players.map((p) => ({ username: p.username, userId: p.userId || undefined })),
    signed: false,
  });
}

/**
 * Sign the result of the running match. Returns undefined when no match is running or this
 * round was already signed, so one match can never produce two countable results.
 * Scores default to 1 for the winner and 0 for everyone else.
 */
export function issueMatchResult(
  room: Room,
  winner: string | null,
  reason: string,
  scores?: Record<string, number>,
): SignedMatchResult | undefined {
  const roster = rosters.get(room.id);
  if (!roster || roster.signed) return undefined;
  roster.signed = true;
  const issuedAt = Date.now();
  const fields: MatchResultFields = {
    gameType: room.gameType,
    roomId: room.id,
    round: roster.round,
    winner,
    reason,
    issuedAt,
    players: roster.players.map((p) => {
      const raw = scores?.[p.username];
      const score = Number.isFinite(raw) ? Math.round(raw as number) : p.username === winner ? 1 : 0;
      return p.userId ? { username: p.username, userId: p.userId, score } : { username: p.username, score };
    }),
  };
  return {
    ...fields,
    duration: Math.max(0, Math.round((issuedAt - roster.startedAt) / 1000)),
    signature: signMatchResult(fields),
  };
}

export function forgetSignedMatch(roomId: string): void {
  rosters.delete(roomId);
}
