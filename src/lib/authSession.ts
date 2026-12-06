/**
 * Account protection: 4-digit PINs and the signed sign-in cookie.
 *
 * - A PIN is stored as a salted scrypt hash (never the digits). Five wrong guesses lock
 *   the account's PIN check for 15 minutes, stored on the user so every server instance
 *   sees the same counter.
 * - Signing in (or refreshing an account that has no PIN yet) sets an httpOnly cookie
 *   `gp_auth` = userId.pinVersion.expiresAt.hmac. Changing the PIN bumps pinVersion, which
 *   signs out every other device.
 * - Accounts created before PINs existed keep working without one (they are offered a
 *   PIN); once a PIN is set, writes for that account need the cookie.
 */

import crypto from 'crypto';
import type { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import User from '@/models/User';
import { currentKey, legacyRawSecrets, verificationKeys } from '@/lib/serverKeys';

export const AUTH_COOKIE = 'gp_auth';
const COOKIE_MAX_AGE_S = 180 * 24 * 60 * 60; // 180 days
export const PIN_MAX_ATTEMPTS = 5;
export const PIN_LOCK_MS = 15 * 60 * 1000;


export function isValidPin(pin: unknown): pin is string {
  return typeof pin === 'string' && /^\d{4}$/.test(pin);
}

export function hashPin(pin: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(pin, salt, 32).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPinHash(pin: string, stored: string | null | undefined): boolean {
  if (!stored || !stored.includes(':')) return false;
  const [salt, hash] = stored.split(':');
  const expected = Buffer.from(hash, 'hex');
  const actual = crypto.scryptSync(pin, salt, expected.length);
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

function sign(payload: string, key: Buffer | string = currentKey('auth').key): string {
  return crypto.createHmac('sha256', key).update(payload).digest('base64url');
}

/**
 * Cookies are signed with the derived auth key; ones signed before it existed (with the raw
 * secret) still verify, so nobody is signed out by the key change. Rotated keys verify too.
 */
function verifySignature(payload: string, sig: string): boolean {
  const actual = Buffer.from(sig);
  const keys: (Buffer | string)[] = [
    ...verificationKeys('auth').map((k) => k.key),
    ...legacyRawSecrets('auth'),
  ];
  for (const key of keys) {
    const expected = Buffer.from(sign(payload, key));
    if (actual.length === expected.length && crypto.timingSafeEqual(actual, expected)) return true;
  }
  return false;
}

export function createAuthToken(userId: string, pinVersion: number): string {
  const exp = Date.now() + COOKIE_MAX_AGE_S * 1000;
  const payload = `${userId}.${pinVersion}.${exp}`;
  return `${payload}.${sign(payload)}`;
}

export interface AuthClaims {
  userId: string;
  pinVersion: number;
}

export function readAuthToken(token: string | null | undefined): AuthClaims | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 4) return null;
  const [userId, pv, exp, sig] = parts;
  if (!sig || !verifySignature(`${userId}.${pv}.${exp}`, sig)) return null;
  if (!mongoose.Types.ObjectId.isValid(userId)) return null;
  if (!(Number(exp) > Date.now())) return null;
  return { userId, pinVersion: Number(pv) || 0 };
}

function readCookie(request: Request, name: string): string | null {
  const header = request.headers.get('cookie');
  if (!header) return null;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    if (part.slice(0, idx).trim() === name) return decodeURIComponent(part.slice(idx + 1).trim());
  }
  return null;
}

/** Claims from the request's sign-in cookie (signature and expiry checked, not the DB). */
export function getAuthClaims(request: Request): AuthClaims | null {
  return readAuthToken(readCookie(request, AUTH_COOKIE));
}

export function setAuthCookie(res: NextResponse, userId: string, pinVersion: number) {
  res.cookies.set(AUTH_COOKIE, createAuthToken(userId, pinVersion), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: COOKIE_MAX_AGE_S,
  });
}

export function clearAuthCookie(res: NextResponse) {
  res.cookies.set(AUTH_COOKIE, '', { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 0 });
}

export type AuthCheck =
  | { ok: true; userId: string; hasPin: boolean }
  | { ok: false; status: number; error: string };

/**
 * Strict check: the request carries a valid cookie for `userId` whose pinVersion is current.
 * Used for everything that spends or claims rewards.
 */
export async function requireSignedIn(request: Request, userId?: string | null): Promise<AuthCheck> {
  const claims = getAuthClaims(request);
  if (!claims) return { ok: false, status: 401, error: 'Please sign in again' };
  if (userId && claims.userId !== userId) return { ok: false, status: 403, error: 'Signed in as a different player' };
  const user = await User.findById(claims.userId).select('+pinHash pinVersion').lean();
  if (!user) return { ok: false, status: 401, error: 'Account not found' };
  if ((user.pinVersion ?? 0) !== claims.pinVersion) {
    return { ok: false, status: 401, error: 'Your PIN changed. Please sign in again' };
  }
  return { ok: true, userId: claims.userId, hasPin: Boolean(user.pinHash) };
}

/**
 * Lenient check for legacy writes (scores, avatar, username): accounts without a PIN stay
 * open as before; a PIN-protected account needs a current cookie for itself.
 */
export async function requireOwnerIfProtected(request: Request, userId: string): Promise<AuthCheck> {
  if (!mongoose.Types.ObjectId.isValid(userId)) return { ok: false, status: 404, error: 'User not found' };
  const user = await User.findById(userId).select('+pinHash pinVersion').lean();
  if (!user) return { ok: false, status: 404, error: 'User not found' };
  if (!user.pinHash) return { ok: true, userId, hasPin: false };
  const claims = getAuthClaims(request);
  if (!claims || claims.userId !== userId || claims.pinVersion !== (user.pinVersion ?? 0)) {
    return { ok: false, status: 401, error: 'This account is protected by a PIN. Please sign in again' };
  }
  return { ok: true, userId, hasPin: true };
}
