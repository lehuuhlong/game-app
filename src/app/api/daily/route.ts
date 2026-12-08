/**
 * GET /api/daily — today's Daily Challenge: the game, its rule, the board (top 50 verified
 * results) and, for the signed-in player, their attempt, rank and streak. The day's seed is
 * included only once the player has finished (to practise the same board).
 * `?mine=1` answers only `{ day, played }` (has the signed-in player used today's attempt?),
 * without the board, for the /games banner.
 */

import { NextResponse } from 'next/server';
import { getAuthClaims } from '@/lib/authSession';
import { getDailyState, hasPlayedDaily } from '@/lib/daily';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';
import { vnDayKey } from '@/lib/vnTime';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const rate = await checkRateLimit(`daily_read:${getClientIp(request)}`, 60, 60_000);
    if (!rate.success) return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
    const userId = getAuthClaims(request)?.userId ?? null;
    if (new URL(request.url).searchParams.get('mine') === '1') {
      const day = vnDayKey();
      const played = userId ? await hasPlayedDaily(userId, day) : false;
      return NextResponse.json({ day, played }, { headers: { 'Cache-Control': 'no-store' } });
    }
    const state = await getDailyState(userId);
    return NextResponse.json(state, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    console.error('GET /api/daily error:', err);
    return NextResponse.json({ error: 'Could not load the Daily Challenge' }, { status: 500 });
  }
}
