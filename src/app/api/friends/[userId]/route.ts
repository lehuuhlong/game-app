/**
 * POST   /api/friends/<userId> { action: "accept" } → accept that player's request
 * DELETE /api/friends/<userId>                      → decline their request, cancel yours, or unfriend
 *
 * Both need the signed-in account's current cookie and a PIN.
 */

import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import { NEEDS_PIN_ERROR, requireSignedIn } from '@/lib/authSession';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';
import { FriendError, acceptRequest, isObjectId, removePair } from '@/lib/friends';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ userId: string }> };

async function guard(request: Request, other: string) {
  await dbConnect();
  const auth = await requireSignedIn(request);
  if (!auth.ok) return { res: NextResponse.json({ error: auth.error }, { status: auth.status }) };
  if (!auth.hasPin) return { res: NextResponse.json({ error: NEEDS_PIN_ERROR, needsPin: true }, { status: 403 }) };
  if (!isObjectId(other) || other === auth.userId) return { res: NextResponse.json({ error: 'Player not found.' }, { status: 404 }) };
  const rate = await checkRateLimit(`friends:${auth.userId}:${getClientIp(request)}`, 30, 60_000);
  if (!rate.success) return { res: NextResponse.json({ error: 'Too many requests. Wait a minute.' }, { status: 429 }) };
  return { me: auth.userId };
}

export async function POST(request: Request, { params }: Ctx) {
  try {
    const { userId } = await params;
    const g = await guard(request, userId);
    if (!g.me) return g.res;
    const body = await request.json().catch(() => ({}));
    if (body?.action !== 'accept') return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
    const ok = await acceptRequest(g.me, userId);
    if (!ok) return NextResponse.json({ error: 'That request is no longer there.' }, { status: 404 });
    return NextResponse.json({ state: 'friends' });
  } catch (error) {
    if (error instanceof FriendError) return NextResponse.json({ error: error.message }, { status: error.status });
    console.error('POST /api/friends/[userId] error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: Ctx) {
  try {
    const { userId } = await params;
    const g = await guard(request, userId);
    if (!g.me) return g.res;
    await removePair(g.me, userId);
    return NextResponse.json({ state: 'none' });
  } catch (error) {
    console.error('DELETE /api/friends/[userId] error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
