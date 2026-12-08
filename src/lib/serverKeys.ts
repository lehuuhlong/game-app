/**
 * Signing keys for server-issued tokens.
 *
 * Every purpose (game-session tokens, the sign-in cookie, replay seeds) gets its own key,
 * derived with HKDF from one root secret, so a token of one kind can never verify as another.
 *
 * - `GAME_SESSION_SECRET` is the root secret; `AUTH_SECRET`, when set, is the root of the
 *   sign-in cookie instead. Production refuses to sign or verify without them (the hard-coded
 *   development key is public in the repository).
 * - Rotation: move the old value to `GAME_SESSION_SECRET_PREVIOUS` (or `AUTH_SECRET_PREVIOUS`)
 *   and set the new one. Tokens signed with the old key keep verifying until they expire.
 */

import crypto from 'crypto';

const DEV_SESSION_SECRET = 'game-portal-anticheat-secret-token-key-2026-safe';
const DEV_AUTH_SECRET = 'game-portal-auth-cookie-secret-2026';

export type KeyPurpose = 'session' | 'auth' | 'seed';

export interface SigningKey {
  /** Short public id of the key, carried in tokens so verification picks the right key. */
  kid: string;
  key: Buffer;
}

const warnedDevFallback = new Set<string>();

function requireSecret(value: string | undefined, devFallback: string, name: string): string {
  if (value) return value;
  if (process.env.NODE_ENV === 'production') {
    throw new Error(`${name} must be set in production`);
  }
  if (!warnedDevFallback.has(name)) {
    warnedDevFallback.add(name);
    console.warn(`[serverKeys] ${name} is not set; using the development key`);
  }
  return devFallback;
}

/** Root secrets for a purpose, current first. */
function rootSecrets(purpose: KeyPurpose): string[] {
  if (purpose === 'auth') {
    const current = process.env.AUTH_SECRET
      ? process.env.AUTH_SECRET
      : requireSecret(process.env.GAME_SESSION_SECRET, DEV_AUTH_SECRET, 'GAME_SESSION_SECRET');
    const previous = process.env.AUTH_SECRET_PREVIOUS;
    return previous ? [current, previous] : [current];
  }
  const current = requireSecret(process.env.GAME_SESSION_SECRET, DEV_SESSION_SECRET, 'GAME_SESSION_SECRET');
  const previous = process.env.GAME_SESSION_SECRET_PREVIOUS;
  return previous ? [current, previous] : [current];
}

const cache = new Map<string, SigningKey>();

function derive(secret: string, purpose: KeyPurpose): SigningKey {
  const cacheKey = `${purpose}\u0000${secret}`;
  const hit = cache.get(cacheKey);
  if (hit) return hit;
  const key = Buffer.from(crypto.hkdfSync('sha256', secret, 'game-portal/v2', purpose, 32));
  const kid = crypto.createHash('sha256').update(key).digest('base64url').slice(0, 6);
  const derived = { kid, key };
  cache.set(cacheKey, derived);
  return derived;
}

/** The key new tokens of this purpose are signed with. */
export function currentKey(purpose: KeyPurpose): SigningKey {
  return derive(rootSecrets(purpose)[0], purpose);
}

/** Every key a token of this purpose may carry (current, then the previous one). */
export function verificationKeys(purpose: KeyPurpose): SigningKey[] {
  return rootSecrets(purpose).map((s) => derive(s, purpose));
}

/**
 * The raw (underived) secrets the first version of each token was signed with. Read only to
 * accept tokens issued before the v2 format, until they expire.
 */
export function legacyRawSecrets(purpose: 'session' | 'auth'): string[] {
  if (purpose === 'auth') {
    const raw = process.env.AUTH_SECRET || process.env.GAME_SESSION_SECRET;
    if (raw) return [raw];
    return process.env.NODE_ENV === 'production' ? [] : [DEV_AUTH_SECRET];
  }
  const raw = process.env.GAME_SESSION_SECRET;
  if (raw) return [raw];
  return process.env.NODE_ENV === 'production' ? [] : [DEV_SESSION_SECRET];
}

const DEV_MATCH_RESULT_SECRET = 'game-portal-duel-result-dev-key';

/**
 * The secret shared with the socket server (`MATCH_RESULT_SECRET`, the same value on Vercel and
 * Railway): it signs online match results and keys the socket identity and friends tokens.
 * Production refuses the public development key, like the other secrets here. Keep in sync with
 * socket-server/core/secret.ts.
 */
export function matchResultSecret(): string {
  return requireSecret(process.env.MATCH_RESULT_SECRET, DEV_MATCH_RESULT_SECRET, 'MATCH_RESULT_SECRET');
}

export function hmac(key: Buffer | string, data: string): Buffer {
  return crypto.createHmac('sha256', key).update(data).digest();
}

/** Constant-time comparison of two signatures of any encoding. */
export function safeEqual(a: Buffer, b: Buffer): boolean {
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
