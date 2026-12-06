/**
 * POST /api/games/session — start a run.
 * Body: { gameType, userId? }
 *
 * Returns a signed run token (src/lib/gameSession.ts) bound to the signed-in player (from the
 * `gp_auth` cookie; `userId` is used only when there is no cookie), plus the run's seed and
 * the token's expiry. No database access. Rate limited per IP.
 */

import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { issueGameSession, sessionOwner } from "@/lib/gameSession";
import { getAuthClaims } from "@/lib/authSession";
import { isFastArcade, isSessionGame } from "@/config/gameRules";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const gameType = typeof body?.gameType === "string" ? body.gameType : "";

    if (!isSessionGame(gameType)) {
      return NextResponse.json({ error: "Invalid or missing gameType" }, { status: 400 });
    }

    const limit = isFastArcade(gameType) ? 120 : 60;
    const rateCheck = await checkRateLimit(`session_start:${getClientIp(request)}`, limit, 60_000);
    if (!rateCheck.success) {
      return NextResponse.json(
        { error: "Too many game sessions started. Please slow down." },
        { status: 429, headers: { "Retry-After": String(rateCheck.retryAfter) } }
      );
    }

    const owner = sessionOwner(getAuthClaims(request)?.userId, body?.userId);
    return NextResponse.json(issueGameSession(gameType, owner), { status: 201 });
  } catch (error) {
    console.error("POST /api/games/session error:", error);
    return NextResponse.json({ error: "Failed to initialize game session" }, { status: 500 });
  }
}
