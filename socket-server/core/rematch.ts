import type { Room } from "../types";
import type { GameIO } from "./types";

// Rematch votes per room: a finished match restarts only once every seated player has asked.
const rematchVotes = new Map<string, Set<string>>();

/**
 * Record a vote from a seated player and tell the room who has voted.
 * Returns true when every seated player has voted (the votes are cleared; the caller restarts).
 */
export function castRematchVote(room: Room, playerId: string, io: GameIO): boolean {
  const votes = rematchVotes.get(room.id) ?? new Set<string>();
  votes.add(playerId);
  const everyone = room.players.length >= 2 && room.players.every((p) => votes.has(p.id));
  if (everyone) {
    rematchVotes.delete(room.id);
    return true;
  }
  rematchVotes.set(room.id, votes);
  io.to(room.id).emit("rematch_status", {
    roomId: room.id,
    votes: room.players.filter((p) => votes.has(p.id)).map((p) => p.username),
  });
  return false;
}

export function clearRematchVotes(roomId: string) {
  rematchVotes.delete(roomId);
}
