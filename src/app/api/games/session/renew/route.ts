/**
 * POST /api/games/session/renew — a fresh token for a run in progress.
 * Body: { gameType, sessionToken }
 *
 * Keeps the run's id, start time and seed, so the server's clock covers the whole run however
 * many tokens it uses. A guest run is re-issued to the account only when this request carries a verified current sign-in; an account's run never changes hands. The caller
 * is the account of a current sign-in (one lookup) or a guest; a `userId` in the body is
 * ignored. Rate limited per IP.
 */

import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { renewGameSession, sessionOwner } from "@/lib/gameSession";
import { requireSignedIn } from "@/lib/authSession";
import dbConnect from "@/lib/mongodb";
import { isSessionGame } from "@/config/gameRules";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const gameType = typeof body?.gameType === "string" ? body.gameType : "";

    if (!isSessionGame(gameType)) {
      return NextResponse.json({ error: "Invalid or missing gameType" }, { status: 400 });
    }

    const rateCheck = await checkRateLimit(`session_renew:${getClientIp(request)}`, 60, 60_000);
    if (!rateCheck.success) {
      return NextResponse.json(
        { error: "Too many session renewals. Please slow down." },
        { status: 429, headers: { "Retry-After": String(rateCheck.retryAfter) } }
      );
    }

    await dbConnect();
    const owner = sessionOwner(await requireSignedIn(request));
    const renewed = renewGameSession(body?.sessionToken, gameType, owner);
    if (!renewed.ok) {
      return NextResponse.json({ error: renewed.error }, { status: renewed.status });
    }
    return NextResponse.json(renewed.session, { status: 201 });
  } catch (error) {
    console.error("POST /api/games/session/renew error:", error);
    return NextResponse.json({ error: "Failed to renew game session" }, { status: 500 });
  }
}
