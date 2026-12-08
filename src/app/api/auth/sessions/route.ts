/**
 * POST /api/auth/sessions { pin } — sign out every other device. Checks the current PIN (counted
 * like a sign-in), bumps pinVersion so every older cookie stops working, and re-issues this
 * device's cookie so it stays signed in.
 */

import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';
import { checkPinAttempt, getAuthClaims, isValidPin, setAuthCookie } from '@/lib/authSession';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rate = await checkRateLimit(`sessions:${ip}`, 10, 60_000);
    if (!rate.success) return NextResponse.json({ error: 'Too many attempts. Please wait a minute.' }, { status: 429 });

    const { pin } = await request.json().catch(() => ({}));
    await dbConnect();
    const claims = getAuthClaims(request);
    if (!claims) return NextResponse.json({ error: 'Please sign in again' }, { status: 401 });
    const user = await User.findById(claims.userId).select('+pinHash pinVersion');
    if (!user) return NextResponse.json({ error: 'Account not found' }, { status: 404 });
    if ((user.pinVersion ?? 0) !== claims.pinVersion) {
      return NextResponse.json({ error: 'Please sign in again' }, { status: 401 });
    }
    if (!user.pinHash) return NextResponse.json({ error: 'Set a PIN first' }, { status: 403 });
    if (!isValidPin(pin)) return NextResponse.json({ error: 'Current PIN is wrong' }, { status: 401 });
    const attempt = await checkPinAttempt(user._id.toString(), pin, user.pinHash, ip);
    if (!attempt.ok) {
      return NextResponse.json(
        { error: attempt.status === 401 ? 'Current PIN is wrong' : attempt.error },
        { status: attempt.status, headers: attempt.retryAfter ? { 'Retry-After': String(attempt.retryAfter) } : undefined },
      );
    }

    // Only moves forward from the version this device holds: two devices racing both stay valid
    // for exactly one of them.
    const version = user.pinVersion ?? 0;
    const updated = await User.findOneAndUpdate(
      // Older documents may not store the field at all (read as 0).
      { _id: user._id, pinVersion: version === 0 ? { $in: [0, null] } : version },
      { $inc: { pinVersion: 1 } },
      { new: true, projection: { pinVersion: 1 } },
    ).lean();
    if (!updated) return NextResponse.json({ error: 'Please sign in again' }, { status: 401 });

    const res = NextResponse.json({ ok: true });
    setAuthCookie(res, user._id.toString(), updated.pinVersion ?? 0);
    return res;
  } catch (err) {
    console.error('POST /api/auth/sessions error:', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
