// Friends: presence and room invitations.
//
// Every signed-in tab opens one extra "presence" socket (handshake `purpose: "presence"`) and
// sends `presence_watch` with the friend list the web app signed (GET /api/friends →
// core/socketAuth.ts verifyFriendsToken). The server then pushes what each friend is doing:
// online or not, and the room they sit in (read from the room store, so nothing is reported by
// clients). Only accounts on that signed list are shown or can be invited.

import { guardTimer } from "./guardHandlers";
import crypto from "crypto";
import type { GameIO, GameSocket } from "./types";
import type { FriendPresence } from "../types";
import { rooms } from "./rooms";
import { verifyFriendsToken } from "./socketAuth";
import { getGameModule, getMaxPlayers } from "../games";

/** Connected sockets of each signed-in account (game sockets and presence sockets). */
const accountSockets = new Map<string, Set<string>>();
/** Presence sockets watching each account. */
const watchers = new Map<string, Set<string>>();
/** The presence last pushed for each watched account, to send changes only. */
const lastSent = new Map<string, string>();
/** Presence sockets connected, left out of the "players online" count. */
let presenceSockets = 0;

/** Invitations that can still be declined, by id. */
const invites = new Map<string, { from: string; to: string; roomId: string; expiresAt: number }>();
const INVITE_TTL_MS = 60_000;
const INVITES_PER_MINUTE = 10;
const invitesSent = new Map<string, number[]>();

/** Sockets that count as players (the landing page's "online" figure). */
export function playerSocketCount(io: GameIO): number {
  return Math.max(0, io.engine.clientsCount - presenceSockets);
}

export function trackConnect(socket: GameSocket, io: GameIO) {
  if (socket.data.presenceSocket) presenceSockets++;
  const userId = socket.data.account?.userId;
  if (!userId) return;
  const set = accountSockets.get(userId) ?? new Set<string>();
  set.add(socket.id);
  accountSockets.set(userId, set);
  schedulePresence(io);
}

export function trackDisconnect(socket: GameSocket, io: GameIO) {
  if (socket.data.presenceSocket) presenceSockets = Math.max(0, presenceSockets - 1);
  unwatch(socket);
  const userId = socket.data.account?.userId;
  if (!userId) return;
  const set = accountSockets.get(userId);
  if (set) {
    set.delete(socket.id);
    if (set.size === 0) accountSockets.delete(userId);
  }
  schedulePresence(io);
}

type RoomPresence = NonNullable<FriendPresence["room"]>;

/** The room each signed-in player sits in right now (a match in progress wins over a lobby). */
function roomsByAccount(io: GameIO): Map<string, RoomPresence> {
  const rank = { playing: 2, waiting: 1, finished: 0 } as const;
  const out = new Map<string, RoomPresence>();
  for (const room of rooms.values()) {
    for (const p of room.players) {
      if (!p.userId || !io.sockets.sockets.has(p.socketId)) continue;
      const prev = out.get(p.userId);
      if (prev && rank[prev.status] >= rank[room.status]) continue;
      out.set(p.userId, {
        id: room.id,
        gameType: room.gameType,
        status: room.status,
        spectatable: Boolean(getGameModule(room.gameType)?.spectatable),
        players: room.players.length,
        maxPlayers: getMaxPlayers(room.gameType),
      });
    }
  }
  return out;
}

function presenceOf(userId: string, byAccount: Map<string, RoomPresence>): FriendPresence {
  const online = accountSockets.has(userId);
  return { online, room: online ? (byAccount.get(userId) ?? null) : null };
}

function unwatch(socket: GameSocket) {
  const watched = socket.data.presenceFriends;
  if (!watched) return;
  const self = socket.data.account?.userId;
  for (const id of self ? [...watched, self] : watched) {
    const set = watchers.get(id);
    if (!set) continue;
    set.delete(socket.id);
    if (set.size === 0) {
      watchers.delete(id);
      lastSent.delete(id);
    }
  }
  socket.data.presenceFriends = null;
}

/** presence_watch: start (or refresh) watching the signed friend list. */
export function watchFriends(socket: GameSocket, io: GameIO, token: unknown) {
  const account = socket.data.account;
  const list = verifyFriendsToken(token);
  if (!account || !list || list.userId !== account.userId) {
    // An old token is the usual reason: the client fetches a new list and tries again.
    socket.emit("presence_error", { message: "Could not load your friends.", expired: true });
    return;
  }
  unwatch(socket);
  socket.data.presenceFriends = list.friendIds;
  for (const id of [...list.friendIds, account.userId]) {
    const set = watchers.get(id) ?? new Set<string>();
    set.add(socket.id);
    watchers.set(id, set);
  }
  const byAccount = roomsByAccount(io);
  const friends: Record<string, FriendPresence> = {};
  for (const id of list.friendIds) friends[id] = presenceOf(id, byAccount);
  socket.emit("presence_snapshot", { self: presenceOf(account.userId, byAccount), friends });
}

let flushTimer: ReturnType<typeof setTimeout> | null = null;

/** Push presence changes soon (several room events in a row make one push). */
export function schedulePresence(io: GameIO) {
  if (flushTimer) return;
  flushTimer = setTimeout(guardTimer("presence flush", () => {
    flushTimer = null;
    flushPresence(io);
  }), 250);
}

function flushPresence(io: GameIO) {
  if (watchers.size === 0) return;
  const byAccount = roomsByAccount(io);
  for (const [userId, set] of watchers) {
    const presence = presenceOf(userId, byAccount);
    const json = JSON.stringify(presence);
    if (lastSent.get(userId) === json) continue;
    lastSent.set(userId, json);
    for (const sid of set) io.to(sid).emit("presence_update", { userId, presence });
  }
}

function presenceSocketsOf(userId: string, io: GameIO): GameSocket[] {
  const out: GameSocket[] = [];
  for (const sid of accountSockets.get(userId) ?? []) {
    const s = io.sockets.sockets.get(sid);
    if (s?.data.presenceSocket && s.data.presenceFriends) out.push(s);
  }
  return out;
}

/** room_invite: returns an error message, or null once the friend's tabs got the invitation. */
export function sendInvite(socket: GameSocket, io: GameIO, toUserId: unknown, roomId: unknown): string | null {
  const me = socket.data.account;
  if (!me) return "Sign in to invite friends.";
  if (typeof toUserId !== "string" || !socket.data.presenceFriends?.includes(toUserId)) return "You can only invite friends.";
  const room = typeof roomId === "string" ? rooms.get(roomId) : undefined;
  if (!room || room.status !== "waiting" || !room.players.some((p) => p.userId === me.userId)) {
    return "Open a room first, then invite friends into it.";
  }
  if (room.players.length >= getMaxPlayers(room.gameType)) return "Your room is full.";
  if (room.players.some((p) => p.userId === toUserId)) return "Your friend is already in the room.";

  const now = Date.now();
  for (const [id, inv] of invites) if (inv.expiresAt <= now) invites.delete(id);
  for (const inv of invites.values()) {
    if (inv.from === me.userId && inv.to === toUserId && inv.roomId === room.id) return "Invitation already sent.";
  }
  const sent = (invitesSent.get(me.userId) ?? []).filter((t) => now - t < 60_000);
  if (sent.length >= INVITES_PER_MINUTE) return "Too many invitations. Wait a minute.";

  const targets = presenceSocketsOf(toUserId, io);
  if (targets.length === 0) return "Your friend is offline.";

  sent.push(now);
  invitesSent.set(me.userId, sent);
  const inviteId = crypto.randomBytes(9).toString("base64url");
  const expiresAt = now + INVITE_TTL_MS;
  invites.set(inviteId, { from: me.userId, to: toUserId, roomId: room.id, expiresAt });
  for (const s of targets) {
    s.emit("room_invite_received", {
      inviteId,
      from: { userId: me.userId, username: me.username },
      roomId: room.id,
      gameType: room.gameType,
      expiresAt,
    });
  }
  return null;
}

/** room_invite_decline: tell the friend who sent it. */
export function declineInvite(socket: GameSocket, io: GameIO, inviteId: unknown) {
  const me = socket.data.account;
  const inv = typeof inviteId === "string" ? invites.get(inviteId) : undefined;
  if (!me || !inv || inv.to !== me.userId) return;
  invites.delete(inviteId as string);
  for (const s of presenceSocketsOf(inv.from, io)) {
    s.emit("room_invite_declined", { username: me.username, roomId: inv.roomId });
  }
}

const CHAT_PINGS_PER_MINUTE = 40;
const chatPingsSent = new Map<string, number[]>();

/**
 * chat_ping: a friend chat message was saved by the web app (POST /api/chat/<userId>); wake the
 * friend's tabs and the sender's other tabs so they fetch it. The ping carries no text: the
 * messages are only ever read from the web app, which checks the friendship again.
 */
export function chatPing(socket: GameSocket, io: GameIO, toUserId: unknown) {
  const me = socket.data.account;
  if (!me || typeof toUserId !== "string" || !socket.data.presenceFriends?.includes(toUserId)) return;
  const now = Date.now();
  const sent = (chatPingsSent.get(me.userId) ?? []).filter((t) => now - t < 60_000);
  if (sent.length >= CHAT_PINGS_PER_MINUTE) return;
  sent.push(now);
  chatPingsSent.set(me.userId, sent);
  for (const s of presenceSocketsOf(toUserId, io)) s.emit("chat_pinged", { peerId: me.userId, fromSelf: false });
  for (const s of presenceSocketsOf(me.userId, io)) {
    if (s.id !== socket.id) s.emit("chat_pinged", { peerId: toUserId, fromSelf: true });
  }
}

/** Forget the chat ping counts of an account that has no sockets left. */
export function forgetChatPings(userId: string) {
  if (!accountSockets.has(userId)) chatPingsSent.delete(userId);
}
