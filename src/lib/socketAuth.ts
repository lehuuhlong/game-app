/**
 * Socket identity tokens (server only). GET /api/auth/socket-token signs one for the signed-in
 * account; the client passes it in the Socket.io handshake and the socket server plays the
 * socket as that account. Keep in sync with socket-server/core/socketAuth.ts (same format,
 * same key derived from MATCH_RESULT_SECRET).
 *
 * Format: `sa1.<userId>.<base64url username>.<expires ms>.<base64url HMAC-SHA256>`
 */

import crypto from 'crypto';
import { matchResultSecret } from '@/lib/serverKeys';

/** Keys derived from the shared secret, read on first use (production refuses the dev key). */
function derivedKey(purpose: 'socket-auth-v1' | 'friends-v1'): Buffer {
  return crypto.createHmac('sha256', matchResultSecret()).update(purpose).digest();
}

/** Short: the client fetches a fresh token on every (re)connect. */
export const SOCKET_TOKEN_TTL_MS = 5 * 60 * 1000;

export function signSocketToken(userId: string, username: string, now = Date.now()): string {
  const payload = `sa1.${userId}.${Buffer.from(username, 'utf8').toString('base64url')}.${now + SOCKET_TOKEN_TTL_MS}`;
  const sig = crypto.createHmac('sha256', derivedKey('socket-auth-v1')).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

// ── Friends token ─────────────────────────────────────────────────
// GET /api/friends signs the account's friend list; the presence socket hands it to the socket
// server (`presence_watch`), which then shows that socket the friends' presence and lets it
// invite them, and nobody else. Its own key, so it can never pass as an identity token.
//
// Format: `fr1.<userId>.<expires ms>.<friend ids joined by "-">.<base64url HMAC-SHA256>`

/** The client refreshes its friend list (and this token) well within this window. */
export const FRIENDS_TOKEN_TTL_MS = 30 * 60 * 1000;

export function signFriendsToken(userId: string, friendIds: string[], now = Date.now()): string {
  const payload = `fr1.${userId}.${now + FRIENDS_TOKEN_TTL_MS}.${friendIds.join('-')}`;
  const sig = crypto.createHmac('sha256', derivedKey('friends-v1')).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}
