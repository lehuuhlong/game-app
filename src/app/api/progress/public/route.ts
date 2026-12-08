/**
 * GET /api/progress/public?username=… — level, equipped cosmetics, achievements and
 * trophies shown on a player's public profile.
 */

import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';
import PlayerProgress from '@/models/PlayerProgress';
import { toPublicProgress } from '@/lib/progression/serialize';
import { getProgressText } from '@/i18n/serverProgressText';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const username = new URL(request.url).searchParams.get('username')?.trim();
    if (!username) return NextResponse.json({ error: 'username is required' }, { status: 400 });
    await dbConnect();
    const user = await User.findOne({ username }).select('_id').lean();
    if (!user) return NextResponse.json({ progress: null });
    const p = await PlayerProgress.findOne({ userId: user._id });
    return NextResponse.json({ progress: p ? toPublicProgress(p, await getProgressText()) : null });
  } catch (err) {
    console.error('GET /api/progress/public error:', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
