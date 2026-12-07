/**
 * POST /api/progress/continue — spend coins to keep a lost run going.
 * Body: { game, sessionToken, stage?, score?, quote?: true }
 * The session token ties the continue to a real run of this player (continues per run are
 * capped by run id, which renewed tokens keep); `quote: true` only returns the price.
 */

import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import PlayerProgress from '@/models/PlayerProgress';
import { NEEDS_PIN_ERROR, requireSignedIn } from '@/lib/authSession';
import { readGameSessionToken } from '@/lib/gameSession';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';
import { CONTINUE_RULES } from '@/config/progression/continues';
import { quoteContinue, spendContinue } from '@/lib/progression/actions';
import { ProgressError } from '@/lib/progression/core';

export const dynamic = 'force-dynamic';

const MAX_RUN_AGE_MS = 6 * 60 * 60 * 1000;

export async function POST(request: Request) {
  try {
    await dbConnect();
    const auth = await requireSignedIn(request);
    if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
    if (!auth.hasPin) return NextResponse.json({ error: NEEDS_PIN_ERROR, needsPin: true }, { status: 403 });
    const rate = await checkRateLimit(`continue:${auth.userId}:${getClientIp(request)}`, 20, 60_000);
    if (!rate.success) return NextResponse.json({ error: 'Too many requests' }, { status: 429 });

    const body = await request.json().catch(() => ({}));
    const game = String(body?.game ?? '');
    if (!CONTINUE_RULES[game]) return NextResponse.json({ error: 'This game has no continues' }, { status: 400 });
    const session = readGameSessionToken(body?.sessionToken, game);
    if (!session) return NextResponse.json({ error: 'Invalid game session' }, { status: 403 });
    if (session.userSegment !== auth.userId) return NextResponse.json({ error: 'This run belongs to another player' }, { status: 403 });
    if (session.day) return NextResponse.json({ error: 'Continues are off in the Daily Challenge' }, { status: 403 });
    if (session.week) return NextResponse.json({ error: 'Continues are off in the Weekly Tournament' }, { status: 403 });
    if (Date.now() - session.startTime > MAX_RUN_AGE_MS) return NextResponse.json({ error: 'This run has expired' }, { status: 403 });
    // The run's age (server clock) sets a floor under the client-reported stage.
    const elapsedSec = Math.max(0, (Date.now() - session.startTime) / 1000);

    if (body?.quote === true) {
      const p = await PlayerProgress.findOne({ userId: auth.userId });
      const coins = p?.coins ?? 0;
      const q = p ? quoteContinue(p, session.runId, game, body.stage, body.score, elapsedSec) : null;
      const rule = CONTINUE_RULES[game];
      return NextResponse.json({ quote: q ?? { cost: rule.base, used: 0, max: rule.max, stage: 1, stageLabel: rule.stageLabel, coins } });
    }

    const { result } = await spendContinue(auth.userId, session.runId, game, body.stage, body.score, elapsedSec);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    if (err instanceof ProgressError) return NextResponse.json({ error: err.message }, { status: err.status });
    console.error('POST /api/progress/continue error:', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
