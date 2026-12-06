/**
 * GET /api/daily — today's Daily Challenge: the game, its rule, the board (top 50 verified
 * results) and, for the signed-in player, their attempt, rank and streak. The day's seed is
 * included only once the player has finished (to practise the same board).
 */

import { NextResponse } from 'next/server';
import { getAuthClaims } from '@/lib/authSession';
import { getDailyState } from '@/lib/daily';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const rate = await checkRateLimit(`daily_read:${getClientIp(request)}`, 60, 60_000);
    if (!rate.success) return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
    const state = await getDailyState(getAuthClaims(request)?.userId ?? null);
    return NextResponse.json(state, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    console.error('GET /api/daily error:', err);
    return NextResponse.json({ error: 'Could not load the Daily Challenge' }, { status: 500 });
  }
}
