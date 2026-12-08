/**
 * GET   /api/chat                     → { unread: { <friendId>: n }, closed } for the signed-in player
 * PATCH /api/chat { closed: boolean } → turn the player's own chat off or on (needs a PIN)
 *
 * See src/lib/chat.ts for the rules.
 */

import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';
import { NEEDS_PIN_ERROR, requireSignedIn } from '@/lib/authSession';
import { friendIdsOf } from '@/lib/friends';
import { unreadCounts } from '@/lib/chat';
import { checkRateLimit } from '@/lib/rateLimit';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    await dbConnect();
    const auth = await requireSignedIn(request);
    if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
    const [friends, me] = await Promise.all([
      friendIdsOf(auth.userId),
      User.findById(auth.userId).select('+chatClosed').lean(),
    ]);
    const unread = await unreadCounts(auth.userId, friends);
    return NextResponse.json({ unread, closed: Boolean(me?.chatClosed) }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('GET /api/chat error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    await dbConnect();
    const auth = await requireSignedIn(request);
    if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
    if (!auth.hasPin) return NextResponse.json({ error: NEEDS_PIN_ERROR, needsPin: true }, { status: 403 });
    const rate = await checkRateLimit(`chat_pref:${auth.userId}`, 10, 60_000);
    if (!rate.success) return NextResponse.json({ error: 'Too many requests. Wait a minute.' }, { status: 429 });
    const body = await request.json().catch(() => ({}));
    if (typeof body?.closed !== 'boolean') return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
    await User.updateOne({ _id: auth.userId }, body.closed ? { $set: { chatClosed: true } } : { $unset: { chatClosed: 1 } });
    return NextResponse.json({ closed: body.closed });
  } catch (error) {
    console.error('PATCH /api/chat error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
