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
    const userId = getAuthClaims(request)?.userId ?? null;
    const mine = new URL(request.url).searchParams.get('mine') === '1';
    const day = vnDayKey();
    // The rate check and the read run side by side, so a page waits for the slower of the
    // two, not both: a request over the limit is still refused and its read thrown away.
    const read: Promise<unknown> = mine
      ? (userId ? hasPlayedDaily(userId, day) : Promise.resolve(false)).then((played) => ({ day, played }))
      : getDailyState(userId, day);
    read.catch(() => {}); // a refused request never awaits it
    const rate = await checkRateLimit(`daily_read:${getClientIp(request)}`, 60, 60_000);
    if (!rate.success) return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
    return NextResponse.json(await read, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    console.error('GET /api/daily error:', err);
    return NextResponse.json({ error: 'Could not load the Daily Challenge' }, { status: 500 });
  }
}
