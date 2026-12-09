import { guardTimer } from "./guardHandlers";
import type { Player, Room } from "../types";

// ── In-memory room store ──────────────────────────────────────────
export const rooms = new Map<string, Room>();

/**
 * The identity (core/socketAuth.ts) that owns each seat. Kept outside the Player objects so it
 * is never serialized into the room snapshots sent to clients.
 */
export const seatOwners = new WeakMap<Player, string>();

// Timers for rooms waiting to start (auto-delete after 3 minutes if not started)
export const ROOM_START_TIMEOUT_MS = 3 * 60 * 1000; // 3 minutes
const roomStartTimers = new Map<string, ReturnType<typeof setTimeout>>();

export function startRoomStartTimer(roomId: string, onExpire: () => void) {
  clearRoomStartTimer(roomId);
  const timer = setTimeout(guardTimer("room start expiry", onExpire, roomId), ROOM_START_TIMEOUT_MS);
  roomStartTimers.set(roomId, timer);
}

export function clearRoomStartTimer(roomId: string) {
  const existing = roomStartTimers.get(roomId);
  if (existing) {
    clearTimeout(existing);
    roomStartTimers.delete(roomId);
  }
}
