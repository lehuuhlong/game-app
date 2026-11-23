import type { Room } from "../types";

// ── In-memory room store ──────────────────────────────────────────
export const rooms = new Map<string, Room>();

// Timers for rooms waiting to start (auto-delete after 3 minutes if not started)
export const ROOM_START_TIMEOUT_MS = 3 * 60 * 1000; // 3 minutes
const roomStartTimers = new Map<string, ReturnType<typeof setTimeout>>();

export function startRoomStartTimer(roomId: string, onExpire: () => void) {
  clearRoomStartTimer(roomId);
  const timer = setTimeout(onExpire, ROOM_START_TIMEOUT_MS);
  roomStartTimers.set(roomId, timer);
}

export function clearRoomStartTimer(roomId: string) {
  const existing = roomStartTimers.get(roomId);
  if (existing) {
    clearTimeout(existing);
    roomStartTimers.delete(roomId);
  }
}
