/**
 * GET  /api/friends                  → the signed-in account's friends, requests in and out, and a
 *                                      signed friend list for the presence socket (`presenceToken`)
 * POST /api/friends { username }     → send a friend request (accepts theirs if they already asked)
 *
 * Answering and removing: /api/friends/[userId]. Reads need a sign-in; actions also need a PIN.
 */

import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import { NEEDS_PIN_ERROR, requireSignedIn } from '@/lib/authSession';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';
import { signFriendsToken } from '@/lib/socketAuth';
import { FriendError, MAX_FRIENDS, findPlayerByName, friendLists, requestFriend } from '@/lib/friends';

export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'no-store' };

export async function GET(request: Request) {
  try {
    await dbConnect();
    const auth = await requireSignedIn(request);
    if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status, headers: NO_STORE });
    const lists = await friendLists(auth.userId);
    return NextResponse.json(
      {
        ...lists,
        maxFriends: MAX_FRIENDS,
        // Accounts without a PIN connect to the socket server as guests, so no presence for them.
        presenceToken: auth.hasPin ? signFriendsToken(auth.userId, lists.friends.map((f) => f.userId)) : null,
      },
      { headers: NO_STORE },
    );
  } catch (error) {
    console.error('GET /api/friends error:', error);
    return NextResponse.json({ error: 'Failed to load friends' }, { status: 500, headers: NO_STORE });
  }
}

export async function POST(request: Request) {
  try {
    await dbConnect();
    const auth = await requireSignedIn(request);
    if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
    if (!auth.hasPin) return NextResponse.json({ error: NEEDS_PIN_ERROR, needsPin: true }, { status: 403 });
    const rate = await checkRateLimit(`friends:${auth.userId}:${getClientIp(request)}`, 30, 60_000);
    if (!rate.success) return NextResponse.json({ error: 'Too many requests. Wait a minute.' }, { status: 429 });

    const body = await request.json().catch(() => ({}));
    const target = await findPlayerByName(body?.username);
    if (!target) return NextResponse.json({ error: 'No player with that name.' }, { status: 404 });

    const state = await requestFriend(auth.userId, String(target._id));
    return NextResponse.json({ state, userId: String(target._id), username: target.username });
  } catch (error) {
    if (error instanceof FriendError) return NextResponse.json({ error: error.message }, { status: error.status });
    console.error('POST /api/friends error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
