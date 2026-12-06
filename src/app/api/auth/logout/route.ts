/** POST /api/auth/logout — clears the sign-in cookie on this device. */

import { NextResponse } from 'next/server';
import { clearAuthCookie } from '@/lib/authSession';

export async function POST() {
  const res = NextResponse.json({ ok: true });
  clearAuthCookie(res);
  return res;
}
