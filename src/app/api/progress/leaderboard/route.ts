/**
 * GET /api/progress/leaderboard?board=season|event — top 50 of the current season (season
 * XP) or the running event (best score in its featured game).
 */

import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import BoardScore from '@/models/BoardScore';
import { currentSeason } from '@/config/progression/seasons';
import { getActiveEvent } from '@/config/progression/events';
import { avatarSrc } from '@/lib/avatar';
import { EMPTY_LOOK, looksOf } from '@/lib/progression/looks';
import User from '@/models/User';
import { bannedUserIds } from '@/lib/bannedUsers';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const kind = new URL(request.url).searchParams.get('board') === 'event' ? 'event' : 'season';
    const board = kind === 'event' ? (getActiveEvent() ? `event:${getActiveEvent()!.id}` : null) : `season:${currentSeason().id}`;
    if (!board) return NextResponse.json({ board: null, rows: [] });
    await dbConnect();
    // Suspended accounts (admin page) never rank: left out before the limit, so the top 50 is full.
    const banned = await bannedUserIds();
    const ranked = await BoardScore.find({ board, value: { $gt: 0 }, userId: { $nin: banned } })
      .sort({ value: -1, updatedAt: 1 })
      .limit(50)
      .lean();
    const users = await User.find({ _id: { $in: ranked.map((r) => r.userId) } })
      .select('_id username avatarVersion banned')
      .lean();
    const byId = new Map(users.map((u) => [u._id.toString(), u]));
    const rows = ranked;
    const looks = await looksOf(rows.map((r) => r.userId.toString()));
    return NextResponse.json({
      board,
      rows: rows.map((r, i) => {
        const u = byId.get(r.userId.toString());
        return { rank: i + 1, userId: r.userId.toString(), username: u?.username ?? r.username, avatarUrl: u ? avatarSrc(u) : null, look: looks.get(r.userId.toString()) ?? EMPTY_LOOK, value: r.value };
      }),
    });
  } catch (err) {
    console.error('GET /api/progress/leaderboard error:', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
