// Room creation caps across connections: a client that opens many sockets still gets only
// ROOMS_PER_NETWORK_PER_MINUTE new rooms, and the server never holds more than MAX_OPEN_ROOMS
// (each room is kept in memory until it starts or expires).

import { guardTimer } from "./guardHandlers";
import type { GameSocket } from "./types";
import { rooms } from "./rooms";

export const ROOMS_PER_NETWORK_PER_MINUTE = 20;
export const MAX_OPEN_ROOMS = 2_000;
export const SERVER_BUSY_MESSAGE = "The server is busy. Please try again in a minute.";

const createdByNetwork = new Map<string, number[]>();

/**
 * The client's network: the last X-Forwarded-For hop (the one Railway's proxy appended; the
 * first is whatever the client sent), else the socket address. An IPv6 address counts as /64.
 */
export function clientNetwork(socket: GameSocket): string {
  const forwarded = socket.handshake.headers["x-forwarded-for"];
  const raw = Array.isArray(forwarded) ? forwarded.join(",") : forwarded ?? "";
  const hops = raw.split(",").map((h) => h.trim()).filter(Boolean);
  const ip = (hops[hops.length - 1] || socket.handshake.address || "unknown").replace(/^::ffff:/i, "");
  if (!ip.includes(":")) return ip;
  const [head, tail = ""] = ip.split("%")[0].split("::");
  const left = head ? head.split(":") : [];
  const right = ip.includes("::") && tail ? tail.split(":") : [];
  const groups = ip.includes("::") ? [...left, ...Array(Math.max(0, 8 - left.length - right.length)).fill("0"), ...right] : left;
  return `${groups.slice(0, 4).join(":").toLowerCase()}::/64`;
}

/** Null when this socket may create a room now (and counts it), else the error to show. */
export function claimRoomCreation(socket: GameSocket): string | null {
  if (rooms.size >= MAX_OPEN_ROOMS) return SERVER_BUSY_MESSAGE;
  const network = clientNetwork(socket);
  const now = Date.now();
  const recent = (createdByNetwork.get(network) ?? []).filter((t) => now - t < 60_000);
  if (recent.length >= ROOMS_PER_NETWORK_PER_MINUTE) {
    createdByNetwork.set(network, recent);
    return "Too many rooms created. Please wait a minute.";
  }
  recent.push(now);
  createdByNetwork.set(network, recent);
  return null;
}

// Forget networks that created nothing in the last minute.
setInterval(guardTimer("room limit sweep", () => {
  const now = Date.now();
  for (const [network, times] of createdByNetwork) {
    if (!times.some((t) => now - t < 60_000)) createdByNetwork.delete(network);
  }
}), 60_000).unref();
