// Who a socket is. The web app (GET /api/auth/socket-token) signs a short-lived token for the
// signed-in account; the client hands it over in the Socket.io handshake (`auth.token`) on every
// (re)connect. Keep in sync with src/lib/socketAuth.ts (same format, same derived key).
//
// - Signed-in players play as their account: username and userId come from the token, never
//   from event payloads.
// - Guests (no token) play under a name of their choice but carry no userId, so a signed result
//   never credits an account for them. Their seat belongs to a random per-browser `clientId`.
// A seat is reclaimed only by the same identity, never by typing the same name.

import crypto from "crypto";
import type { GameSocket } from "./types";
import { MATCH_RESULT_SECRET as SECRET } from "./secret";
/** Derived so a socket token can never double as a match signature. */
const KEY = crypto.createHmac("sha256", SECRET).update("socket-auth-v1").digest();

export interface SocketAccount {
  userId: string;
  username: string;
}

export function verifySocketToken(token: unknown): SocketAccount | null {
  if (typeof token !== "string" || token.length > 512) return null;
  const parts = token.split(".");
  if (parts.length !== 5 || parts[0] !== "sa1") return null;
  const [, userId, nameB64, exp, sig] = parts;
  const expected = crypto.createHmac("sha256", KEY).update(`sa1.${userId}.${nameB64}.${exp}`).digest();
  const actual = Buffer.from(sig, "base64url");
  if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) return null;
  if (!(Number(exp) > Date.now())) return null;
  if (!/^[0-9a-f]{24}$/.test(userId)) return null;
  const username = Buffer.from(nameB64, "base64url").toString("utf8");
  return username ? { userId, username } : null;
}

/** A friend list signed by the web app (src/lib/socketAuth.ts signFriendsToken). */
const FRIENDS_KEY = crypto.createHmac("sha256", SECRET).update("friends-v1").digest();
const OBJECT_ID = /^[0-9a-f]{24}$/;

export function verifyFriendsToken(token: unknown): { userId: string; friendIds: string[] } | null {
  if (typeof token !== "string" || token.length > 8_000) return null;
  const parts = token.split(".");
  if (parts.length !== 5 || parts[0] !== "fr1") return null;
  const [, userId, exp, ids, sig] = parts;
  const expected = crypto.createHmac("sha256", FRIENDS_KEY).update(`fr1.${userId}.${exp}.${ids}`).digest();
  const actual = Buffer.from(sig, "base64url");
  if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) return null;
  if (!(Number(exp) > Date.now()) || !OBJECT_ID.test(userId)) return null;
  const friendIds = ids ? ids.split("-") : [];
  if (!friendIds.every((id) => OBJECT_ID.test(id))) return null;
  return { userId, friendIds };
}

const CLIENT_ID = /^[A-Za-z0-9_-]{16,64}$/;

/** Handshake middleware: sets socket.data.account (or null) and socket.data.identity. */
export function authenticateSocket(socket: GameSocket, next: (err?: Error) => void) {
  const auth = (socket.handshake.auth ?? {}) as { token?: unknown; clientId?: unknown; purpose?: unknown };
  const account = verifySocketToken(auth.token);
  const clientId = typeof auth.clientId === "string" && CLIENT_ID.test(auth.clientId) ? auth.clientId : null;
  socket.data.account = account;
  // Without a clientId a guest still plays; the seat is then tied to this connection only.
  socket.data.identity = account ? `u:${account.userId}` : `g:${clientId ?? `socket:${socket.id}`}`;
  // The tab's friends connection (core/presence.ts): never a seat, not counted as a player.
  socket.data.presenceSocket = auth.purpose === "presence";
  next();
}

/**
 * A guest's display name: trimmed, single spaces, at most 30 characters, without control
 * characters or the separators older signed results used (":", ",", "|").
 */
export function guestName(raw: unknown): string {
  const name =
    typeof raw === "string"
      ? raw
          .normalize("NFC")
          .replace(/[\p{Cc}\p{Cf}:,|]/gu, "")
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 30)
      : "";
  return name || "Guest";
}
