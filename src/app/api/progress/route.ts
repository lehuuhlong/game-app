/**
 * GET  /api/progress  → the signed-in player's rewards state (also unlocks retroactive
 *                       achievements and settles finished leaderboards)
 * POST /api/progress  → { action: 'checkin' | 'claimQuest' | 'reroll' | 'claimSeason' | 'claimSeasonQuest' |
 *                         'claimEventQuest' | 'claimEventGift' | 'buy' | 'equip' | 'showcase' | 'ackNotices', ... }
 * Both need the sign-in cookie (see src/lib/authSession.ts).
 */

import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import { NEEDS_PIN_ERROR, requireSignedIn } from '@/lib/authSession';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';
import { loadProgress, runAction } from '@/lib/progression/actions';
import { ProgressError } from '@/lib/progression/core';
import { toClientProgress } from '@/lib/progression/serialize';
import { getProgressText } from '@/i18n/serverProgressText';

export const dynamic = 'force-dynamic';

function fail(err: unknown, where: string) {
  if (err instanceof ProgressError) return NextResponse.json({ error: err.message }, { status: err.status });
  console.error(`${where} error:`, err);
  return NextResponse.json({ error: 'Server error' }, { status: 500 });
}

export async function GET(request: Request) {
  try {
    await dbConnect();
    const auth = await requireSignedIn(request);
    if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
    const { progress, ctx } = await loadProgress(auth.userId);
    return NextResponse.json({ progress: toClientProgress(progress, ctx, { hasPin: auth.hasPin }, await getProgressText()) });
  } catch (err) {
    return fail(err, 'GET /api/progress');
  }
}

export async function POST(request: Request) {
  try {
    await dbConnect();
    const auth = await requireSignedIn(request);
    if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
    if (!auth.hasPin) return NextResponse.json({ error: NEEDS_PIN_ERROR, needsPin: true }, { status: 403 });
    const rate = await checkRateLimit(`progress:${auth.userId}:${getClientIp(request)}`, 40, 60_000);
    if (!rate.success) return NextResponse.json({ error: 'Too many requests. Please slow down.' }, { status: 429 });
    const body = await request.json().catch(() => ({}));
    if (!body || typeof body !== 'object') return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
    const { progress, ctx } = await runAction(auth.userId, body as Record<string, unknown>);
    return NextResponse.json({ progress: toClientProgress(progress, ctx, { hasPin: auth.hasPin }, await getProgressText()) });
  } catch (err) {
    return fail(err, 'POST /api/progress');
  }
}
