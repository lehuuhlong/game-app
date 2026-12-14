import type { Room } from "../types";
import type { GameIO } from "./types";

// Rematch votes per room: a finished match restarts only once every seated player has asked.
const rematchVotes = new Map<string, Set<string>>();

/**
 * Record a vote from a seated player and tell each seated player who has voted.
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
  // Each seat gets its own copy: `youVoted` and `others` say who voted by seat, so a client never
  // has to match its own display name against the list (guest names are sanitized server-side).
  const voters = room.players.filter((p) => votes.has(p.id));
  const names = voters.map((p) => p.username);
  for (const seat of room.players) {
    io.to(seat.socketId).emit("rematch_status", {
      roomId: room.id,
      votes: names,
      youVoted: votes.has(seat.id),
      others: voters.filter((p) => p.id !== seat.id).map((p) => p.username),
    });
  }
  return false;
}

export function clearRematchVotes(roomId: string) {
  rematchVotes.delete(roomId);
}
