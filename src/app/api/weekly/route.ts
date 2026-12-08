/**
 * GET /api/weekly — this week's Weekly Tournament: the game, its rule, the prizes, the board
 * (top 50 best attempts, replay-verified) and, for the signed-in player, their attempts and
 * place; plus last week's podium and the player's final place there.
 */

import { NextResponse } from 'next/server';
import { getAuthClaims } from '@/lib/authSession';
import { getWeeklyState } from '@/lib/weekly';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const rate = await checkRateLimit(`weekly_read:${getClientIp(request)}`, 60, 60_000);
    if (!rate.success) return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
    const state = await getWeeklyState(getAuthClaims(request)?.userId ?? null);
    return NextResponse.json(state, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    console.error('GET /api/weekly error:', err);
    return NextResponse.json({ error: 'Could not load the Weekly Tournament' }, { status: 500 });
  }
}
