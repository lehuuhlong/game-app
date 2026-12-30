/**
 * POST /api/games/session — start a run.
 * Body: { gameType, daily?, weekly? }
 *
 * Returns a signed run token (src/lib/gameSession.ts) bound to the player with a current
 * sign-in (the `gp_auth` cookie, checked against the account's pinVersion: one lookup) or to
 * 'guest'; a `userId` in the body is ignored. Plus the run's seed and the token's expiry.
 * Rate limited per IP.
 *
 * `daily: true` starts today's Daily Challenge run instead (src/lib/daily.ts): signed-in
 * players with a PIN only, today's game only, once a day (409 after that). The token carries
 * the day's shared seed.
 *
 * `weekly: true` starts the player's next Weekly Tournament attempt (src/lib/weekly.ts): the
 * same sign-in and PIN rules, this week's game only, WEEKLY_ATTEMPTS a week (409 after that).
 * The token carries that attempt's shared seed.
 */

import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { issueGameSession, sessionOwner } from "@/lib/gameSession";
import { NEEDS_PIN_ERROR, requireSignedIn } from "@/lib/authSession";
import { startDailyRun } from "@/lib/daily";
import { startWeeklyRun } from "@/lib/weekly";
import dbConnect from "@/lib/mongodb";
import { gameAvailable } from "@/config/tet2027";
import { isFastArcade, isSessionGame } from "@/config/gameRules";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const gameType = typeof body?.gameType === "string" ? body.gameType : "";

    if (!isSessionGame(gameType) || !gameAvailable(gameType, Date.now())) {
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

    if (body?.daily === true) {
      await dbConnect();
      const auth = await requireSignedIn(request);
      if (!auth.ok) return NextResponse.json({ error: "Sign in to play the Daily Challenge" }, { status: auth.status });
      if (!auth.hasPin) return NextResponse.json({ error: NEEDS_PIN_ERROR, needsPin: true }, { status: 403 });
      const daily = await startDailyRun(auth.userId, gameType);
      if (!daily.ok) return NextResponse.json({ error: daily.error }, { status: daily.status });
      return NextResponse.json({ ...daily.session, daily: { difficulty: daily.difficulty } }, { status: 201 });
    }

    if (body?.weekly === true) {
      await dbConnect();
      const auth = await requireSignedIn(request);
      if (!auth.ok) return NextResponse.json({ error: "Sign in to play the Weekly Tournament" }, { status: auth.status });
      if (!auth.hasPin) return NextResponse.json({ error: NEEDS_PIN_ERROR, needsPin: true }, { status: 403 });
      const weekly = await startWeeklyRun(auth.userId, gameType);
      if (!weekly.ok) return NextResponse.json({ error: weekly.error }, { status: weekly.status });
      return NextResponse.json(
        { ...weekly.session, weekly: { difficulty: weekly.difficulty, attempt: weekly.attempt } },
        { status: 201 }
      );
    }

    // The owner is the account of a current sign-in (one lookup), else a guest; `body.userId`
    // is ignored.
    await dbConnect();
    const owner = sessionOwner(await requireSignedIn(request));
    return NextResponse.json(issueGameSession(gameType, owner), { status: 201 });
  } catch (error) {
    console.error("POST /api/games/session error:", error);
    return NextResponse.json({ error: "Failed to initialize game session" }, { status: 500 });
  }
}
