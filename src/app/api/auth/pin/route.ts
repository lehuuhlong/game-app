/**
 * POST /api/auth/pin — set or change the 4-digit PIN of the signed-in account.
 * Body: { newPin, currentPin? } (currentPin is required when the account already has one).
 * Bumps pinVersion, which signs out every other device, and re-issues this device's cookie.
 */

import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';
import { getAuthClaims, hashPin, isValidPin, isWeakPin, setAuthCookie, verifyPinHash } from '@/lib/authSession';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';

export async function POST(request: Request) {
  try {
    const rate = await checkRateLimit(`pin:${getClientIp(request)}`, 10, 60_000);
    if (!rate.success) return NextResponse.json({ error: 'Too many attempts. Please wait a minute.' }, { status: 429 });

    const { newPin, currentPin, userId } = await request.json().catch(() => ({}));
    if (!isValidPin(newPin)) return NextResponse.json({ error: 'PIN must be exactly 4 digits' }, { status: 400 });
    if (isWeakPin(newPin)) {
      return NextResponse.json({ error: 'That PIN is too easy to guess. Please choose another.' }, { status: 400 });
    }

    await dbConnect();
    const claims = getAuthClaims(request);
    if (!claims || (userId && claims.userId !== userId)) {
      return NextResponse.json({ error: 'Please sign in again' }, { status: 401 });
    }
    const user = await User.findById(claims.userId).select('+pinHash pinVersion');
    if (!user) return NextResponse.json({ error: 'Account not found' }, { status: 404 });
    if ((user.pinVersion ?? 0) !== claims.pinVersion) {
      return NextResponse.json({ error: 'Please sign in again' }, { status: 401 });
    }
    if (user.pinHash && !(isValidPin(currentPin) && (await verifyPinHash(currentPin, user.pinHash)))) {
      return NextResponse.json({ error: 'Current PIN is wrong' }, { status: 401 });
    }

    const pinVersion = (user.pinVersion ?? 0) + 1;
    await User.updateOne(
      { _id: user._id },
      { $set: { pinHash: await hashPin(newPin), pinVersion, pinFailCount: 0, pinLockedUntil: null } },
    );
    const res = NextResponse.json({ ok: true, hasPin: true });
    setAuthCookie(res, user._id.toString(), pinVersion);
    return res;
  } catch (err) {
    console.error('POST /api/auth/pin error:', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
