/**
 * Socket identity tokens (server only). GET /api/auth/socket-token signs one for the signed-in
 * account; the client passes it in the Socket.io handshake and the socket server plays the
 * socket as that account. Keep in sync with socket-server/core/socketAuth.ts (same format,
 * same key derived from MATCH_RESULT_SECRET).
 *
 * Format: `sa1.<userId>.<base64url username>.<expires ms>.<base64url HMAC-SHA256>`
 */

import crypto from 'crypto';

const SECRET = process.env.MATCH_RESULT_SECRET || 'game-portal-duel-result-dev-key';
const KEY = crypto.createHmac('sha256', SECRET).update('socket-auth-v1').digest();

/** Short: the client fetches a fresh token on every (re)connect. */
export const SOCKET_TOKEN_TTL_MS = 5 * 60 * 1000;

export function signSocketToken(userId: string, username: string, now = Date.now()): string {
  const payload = `sa1.${userId}.${Buffer.from(username, 'utf8').toString('base64url')}.${now + SOCKET_TOKEN_TTL_MS}`;
  const sig = crypto.createHmac('sha256', KEY).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}
