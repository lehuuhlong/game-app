/**
 * Account protection: 4-digit PINs and the signed sign-in cookie.
 *
 * - A PIN is stored as a salted scrypt hash (never the digits). Five wrong guesses lock
 *   the account's PIN check for 15 minutes, stored on the user so every server instance
 *   sees the same counter.
 * - Signing in (or refreshing an account that has no PIN yet) sets an httpOnly cookie
 *   `gp_auth` = userId.pinVersion.expiresAt.hmac. Changing the PIN bumps pinVersion, which
 *   signs out every other device.
 * - Accounts created before PINs existed have no proof of ownership. Until
 *   `LEGACY_CLAIM_UNTIL` they may still sign in by name, and must then set a PIN before
 *   anything is written for them; afterwards only a device that already holds their cookie
 *   can reach them. Every write needs a PIN-protected account and its current cookie.
 */

import crypto from 'crypto';
import { promisify } from 'util';
import type { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import User from '@/models/User';
import { currentKey, legacyRawSecrets, verificationKeys } from '@/lib/serverKeys';

export const AUTH_COOKIE = 'gp_auth';
const COOKIE_MAX_AGE_S = 180 * 24 * 60 * 60; // 180 days
export const PIN_MAX_ATTEMPTS = 5;
export const PIN_LOCK_MS = 15 * 60 * 1000;
/**
 * End of the 180-day grace period for accounts without a PIN (PINs launched 2026-12-06; ends
 * 2027-06-04 24:00, UTC+7). Until then anyone may sign in to one by name (and must set a PIN
 * before anything is saved); afterwards only a device that already holds the account's
 * cookie can.
 */
export const LEGACY_CLAIM_UNTIL = Date.UTC(2027, 5, 4, 17, 0, 0);

export function legacyClaimOpen(now = Date.now()): boolean {
  return now < LEGACY_CLAIM_UNTIL;
}

const scrypt = promisify(crypto.scrypt) as (pw: string, salt: string, keylen: number) => Promise<Buffer>;


export function isValidPin(pin: unknown): pin is string {
  return typeof pin === 'string' && /^\d{4}$/.test(pin);
}

const COMMON_PINS = new Set(['1212', '1004', '2000', '2580', '6969', '4321', '1122', '1313', '7777', '0007', '1010', '2020', '0101', '6789']);

/** PINs a guesser tries first: one digit repeated, runs up or down, and the most common picks. */
export function isWeakPin(pin: string): boolean {
  if (/^(\d)\1{3}$/.test(pin)) return true;
  const d = pin.split('').map(Number);
  const steps = d.slice(1).map((n, i) => n - d[i]);
  if (steps.every((s) => s === 1) || steps.every((s) => s === -1)) return true;
  return COMMON_PINS.has(pin);
}

/** Salted scrypt hash (async: hashing never blocks the event loop for other requests). */
export async function hashPin(pin: string): Promise<string> {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = (await scrypt(pin, salt, 32)).toString('hex');
  return `${salt}:${hash}`;
}

export async function verifyPinHash(pin: string, stored: string | null | undefined): Promise<boolean> {
  if (!stored || !stored.includes(':')) return false;
  const [salt, hash] = stored.split(':');
  const expected = Buffer.from(hash, 'hex');
  if (!expected.length) return false;
  const actual = await scrypt(pin, salt, expected.length);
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
  | { ok: false; status: number; error: string; needsPin?: boolean };

export const NEEDS_PIN_ERROR = 'Set a 4-digit PIN for this account before saving progress';
const NEEDS_PIN: AuthCheck = { ok: false, status: 403, error: NEEDS_PIN_ERROR, needsPin: true };

/**
 * Strict check: the request carries a valid cookie for `userId` whose pinVersion is current.
 * Used for reward reads and actions; `hasPin` tells callers that write whether the account
 * is protected yet (use `requireOwner` for writes).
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
 * Check for every write to an account (scores, saves, avatar, username, rewards): the
 * account has a PIN and the request carries its current cookie. Accounts without a PIN are
 * read-only until their owner sets one (see LEGACY_CLAIM_UNTIL).
 */
export async function requireOwner(request: Request, userId: string): Promise<AuthCheck> {
  if (!mongoose.Types.ObjectId.isValid(userId)) return { ok: false, status: 404, error: 'User not found' };
  const user = await User.findById(userId).select('+pinHash pinVersion').lean();
  if (!user) return { ok: false, status: 404, error: 'User not found' };
  const claims = getAuthClaims(request);
  if (!claims || claims.userId !== userId || claims.pinVersion !== (user.pinVersion ?? 0)) {
    return { ok: false, status: 401, error: 'Please sign in to this account again' };
  }
  if (!user.pinHash) return NEEDS_PIN;
  return { ok: true, userId, hasPin: true };
}
