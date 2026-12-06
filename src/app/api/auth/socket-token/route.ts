/**
 * GET /api/auth/socket-token — a short-lived token naming the signed-in account, for the
 * Socket.io handshake (src/lib/gameSocket.ts). `{ token: null }` for guests and for accounts
 * without a PIN (they cannot have results recorded yet), who then play as guests.
 */

import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';
import { getAuthClaims, requireSignedIn } from '@/lib/authSession';
import { signSocketToken } from '@/lib/socketAuth';

export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'no-store' };

export async function GET(request: Request) {
  try {
    if (!getAuthClaims(request)) return NextResponse.json({ token: null }, { headers: NO_STORE });
    await dbConnect();
    const auth = await requireSignedIn(request);
    if (!auth.ok || !auth.hasPin) return NextResponse.json({ token: null }, { headers: NO_STORE });
    const user = await User.findById(auth.userId).select('username').lean();
    if (!user) return NextResponse.json({ token: null }, { headers: NO_STORE });
    return NextResponse.json({ token: signSocketToken(auth.userId, user.username) }, { headers: NO_STORE });
  } catch (error) {
    console.error('GET /api/auth/socket-token error:', error);
    return NextResponse.json({ token: null }, { status: 500, headers: NO_STORE });
  }
}
