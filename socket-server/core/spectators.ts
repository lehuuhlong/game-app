// Spectators: sockets that watch a room without a seat.
//
// A spectator joins the room's Socket.io room, so it receives every broadcast the game sends to
// the players (io.to(roomId)). Only games whose room broadcasts carry no hidden information opt
// in (GameModule.spectatable). Every game event already checks the sender's seat before acting,
// so a spectator can never move, resign, claim a timeout or restart.

import type { GameIO, GameSocket } from "./types";
import type { Room } from "../types";
import { rooms } from "./rooms";
import { getGameModule } from "../games";

/** Spectators per room, by socket id. */
const watching = new Map<string, Set<string>>();

/** More than this many spectators in one room are turned away. */
export const MAX_SPECTATORS_PER_ROOM = 100;

export function spectatorCount(roomId: string): number {
  return watching.get(roomId)?.size ?? 0;
}

function announceCount(roomId: string, io: GameIO) {
  io.to(roomId).emit("spectators_count", { roomId, count: spectatorCount(roomId) });
}

/** The room as spectators see it: names and seat ids, no socket ids. */
export function publicRoom(room: Room) {
  return {
    ...room,
    players: room.players.map(({ socketId: _socketId, ...p }) => p),
  };
}

/** Start watching a room. Returns an error message, or null on success. */
export function startSpectating(socket: GameSocket, io: GameIO, roomId: string, gameType: string): string | null {
  const room = rooms.get(roomId);
  const mod = room ? getGameModule(room.gameType) : undefined;
  if (!room || room.gameType !== gameType || !mod) return "Room not found.";
  if (!mod.spectatable) return "This game cannot be watched.";
  if (room.players.some((p) => p.socketId === socket.id)) return "You are playing in this room.";

  const set = watching.get(roomId) ?? new Set<string>();
  if (!set.has(socket.id) && set.size >= MAX_SPECTATORS_PER_ROOM) return "This match has too many spectators right now.";

  if (socket.data.spectating && socket.data.spectating !== roomId) stopSpectating(socket, io);
  set.add(socket.id);
  watching.set(roomId, set);
  socket.data.spectating = roomId;
  socket.join(roomId);

  socket.emit("spectate_joined", { room: publicRoom(room), spectators: set.size });
  // The match in progress (or the last one, if the room is between rematches).
  if (room.status !== "waiting") mod.resync(room, socket, io);
  announceCount(roomId, io);
  return null;
}

export function stopSpectating(socket: GameSocket, io: GameIO) {
  const roomId = socket.data.spectating;
  if (!roomId) return;
  socket.data.spectating = null;
  const set = watching.get(roomId);
  if (set) {
    set.delete(socket.id);
    if (set.size === 0) watching.delete(roomId);
  }
  // Still seated in this room (cannot happen: joining a seat stops spectating first)? Keep the Socket.io room.
  if (socket.data.currentRoom !== roomId) socket.leave(roomId);
  if (rooms.has(roomId)) announceCount(roomId, io);
}

/** The room is gone: tell its spectators and let them go. */
export function dropSpectators(roomId: string, io: GameIO) {
  const set = watching.get(roomId);
  watching.delete(roomId);
  if (!set) return;
  for (const id of set) {
    const s = io.sockets.sockets.get(id);
    if (!s) continue;
    s.emit("spectate_ended", { roomId, reason: "closed" });
    s.leave(roomId);
    if (s.data.spectating === roomId) s.data.spectating = null;
  }
}
