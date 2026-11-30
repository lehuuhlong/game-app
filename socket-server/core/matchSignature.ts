// Signed duel results (Keystroke Comet). The socket server decides a duel, so it signs the result
// and POST /api/matches only counts a duel whose signature checks out.
// Keep in sync with src/lib/duelSignature.ts (same payload string, same secret).

import crypto from "crypto";

/** Shared with the web app (Vercel). Without it both sides use the same built-in dev key. */
const SECRET = process.env.MATCH_RESULT_SECRET || "game-portal-duel-result-dev-key";

if (!process.env.MATCH_RESULT_SECRET && process.env.NODE_ENV === "production") {
  console.warn("⚠️ MATCH_RESULT_SECRET is not set: duel results are signed with the built-in dev key.");
}

export interface DuelResultFields {
  roomId: string;
  round: number;
  winner: string | null;
  reason: string;
  issuedAt: number;
  players: { username: string; userId?: string; score: number }[];
}

export function duelResultPayload(r: DuelResultFields): string {
  const players = [...r.players]
    .sort((a, b) => (a.username < b.username ? -1 : a.username > b.username ? 1 : 0))
    .map((p) => `${p.username}:${p.userId ?? ""}:${p.score}`)
    .join(",");
  return `typecomet-duel|${r.roomId}|${r.round}|${r.winner ?? ""}|${r.reason}|${r.issuedAt}|${players}`;
}

export function signDuelResult(r: DuelResultFields): string {
  return crypto.createHmac("sha256", SECRET).update(duelResultPayload(r)).digest("hex");
}
