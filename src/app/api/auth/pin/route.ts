/**
 * POST /api/auth/pin — set or change the 4-digit PIN of the signed-in account.
 * Body: { newPin, currentPin? } (currentPin is required when the account already has one).
 * Bumps pinVersion, which signs out every other device, and re-issues this device's cookie.
 */

import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';
import { checkPinAttempt, getAuthClaims, hashPin, isValidPin, isWeakPin, setAuthCookie } from '@/lib/authSession';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';
import { recordOpsEvent } from '@/lib/opsLog';

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rate = await checkRateLimit(`pin:${ip}`, 10, 60_000);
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
    const user = await User.findById(claims.userId).select('+pinHash pinVersion username');
    if (!user) return NextResponse.json({ error: 'Account not found' }, { status: 404 });
    if ((user.pinVersion ?? 0) !== claims.pinVersion) {
      return NextResponse.json({ error: 'Please sign in again' }, { status: 401 });
    }
    if (user.pinHash) {
      // Counted like a sign-in: a stolen cookie cannot try every PIN to take the account over.
      if (!isValidPin(currentPin)) return NextResponse.json({ error: 'Current PIN is wrong' }, { status: 401 });
      const attempt = await checkPinAttempt(user._id.toString(), currentPin, user.pinHash, ip);
      if (!attempt.ok) {
        return NextResponse.json(
          { error: attempt.status === 401 ? 'Current PIN is wrong' : attempt.error },
          { status: attempt.status, headers: attempt.retryAfter ? { 'Retry-After': String(attempt.retryAfter) } : undefined },
        );
      }
    }

    const pinVersion = (user.pinVersion ?? 0) + 1;
    await User.updateOne(
      { _id: user._id },
      { $set: { pinHash: await hashPin(newPin), pinVersion, pinFailCount: 0, pinLockedUntil: null } },
    );
    if (!user.pinHash) {
      // An account from before PINs was claimed (anyone may open one by name until
      // LEGACY_CLAIM_UNTIL): logged so a disputed claim can be traced on the admin page.
      recordOpsEvent({
        kind: 'account_claim',
        userId: user._id.toString(),
        reason: `First PIN set on ${user.username}`,
        where: 'pin',
      });
    }
    const res = NextResponse.json({ ok: true, hasPin: true });
    setAuthCookie(res, user._id.toString(), pinVersion);
    return res;
  } catch (err) {
    console.error('POST /api/auth/pin error:', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
