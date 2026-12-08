/**
 * GET  /api/chat/<friendId>?before=<ms> → { messages (oldest first), more, closed: { me, them } }
 *                                         and marks the friend's lines as read
 * POST /api/chat/<friendId> { text }    → { message } (needs a PIN; friends only)
 *
 * See src/lib/chat.ts for the rules.
 */

import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import { NEEDS_PIN_ERROR, requireSignedIn } from '@/lib/authSession';
import { isObjectId } from '@/lib/friends';
import { CHAT_PER_MINUTE, ChatError, readConversation, sendChat } from '@/lib/chat';
import { checkRateLimit } from '@/lib/rateLimit';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ userId: string }> };

async function guard(request: Request, other: string) {
  await dbConnect();
  const auth = await requireSignedIn(request);
  if (!auth.ok) return { res: NextResponse.json({ error: auth.error }, { status: auth.status }) };
  if (!isObjectId(other) || other === auth.userId) return { res: NextResponse.json({ error: 'Player not found.' }, { status: 404 }) };
  return { me: auth.userId, hasPin: auth.hasPin };
}

function fail(error: unknown, where: string) {
  if (error instanceof ChatError) return NextResponse.json({ error: error.message }, { status: error.status });
  console.error(`${where} error:`, error);
  return NextResponse.json({ error: 'Server error' }, { status: 500 });
}

export async function GET(request: Request, { params }: Ctx) {
  try {
    const { userId } = await params;
    const g = await guard(request, userId);
    if (!g.me) return g.res;
    const rate = await checkRateLimit(`chat_read:${g.me}`, 120, 60_000);
    if (!rate.success) return NextResponse.json({ error: 'Too many requests. Wait a minute.' }, { status: 429 });
    const before = Number(new URL(request.url).searchParams.get('before')) || undefined;
    const data = await readConversation(g.me, userId, before);
    return NextResponse.json(data, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return fail(error, 'GET /api/chat/[userId]');
  }
}

export async function POST(request: Request, { params }: Ctx) {
  try {
    const { userId } = await params;
    const g = await guard(request, userId);
    if (!g.me) return g.res;
    if (!g.hasPin) return NextResponse.json({ error: NEEDS_PIN_ERROR, needsPin: true }, { status: 403 });
    const rate = await checkRateLimit(`chat_send:${g.me}`, CHAT_PER_MINUTE, 60_000);
    if (!rate.success) return NextResponse.json({ error: 'You are sending messages too fast. Wait a moment.' }, { status: 429 });
    const body = await request.json().catch(() => ({}));
    const message = await sendChat(g.me, userId, body?.text);
    return NextResponse.json({ message }, { status: 201 });
  } catch (error) {
    return fail(error, 'POST /api/chat/[userId]');
  }
}
