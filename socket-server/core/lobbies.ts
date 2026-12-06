import { rooms } from "./rooms";
import { getGameModule, getMaxPlayers } from "../games";
import { spectatorCount } from "./spectators";

// ── Active lobbies (GET /lobbies + "active_lobbies" broadcasts) ──

export interface ActiveLobbyInfo {
  id: string;
  gameId: string;
  gameTitle: string;
  roomCode: string;
  hostName: string;
  currentPlayers: number;
  maxPlayers: number;
  route: string;
  status: "waiting" | "playing" | "finished";
  createdAt: string;
  /** Seated players' names, in seat order. */
  playerNames: string[];
  /** Whether the match can be watched (/watch), and by how many right now. */
  spectatable: boolean;
  spectators: number;
}

export function getActiveLobbies(): ActiveLobbyInfo[] {
  const list: ActiveLobbyInfo[] = [];

  for (const room of rooms.values()) {
    if (room.players.length > 0 && room.status !== "finished") {
      list.push({
        id: room.id,
        gameId: room.gameType,
        gameTitle: getGameModule(room.gameType)?.title || room.gameType,
        roomCode: room.id,
        hostName: room.players[0]?.username || "Host",
        currentPlayers: room.players.length,
        maxPlayers: getMaxPlayers(room.gameType),
        route: `/games/${room.gameType}`,
        status: room.status,
        createdAt: room.createdAt ? new Date(room.createdAt).toISOString() : new Date().toISOString(),
        playerNames: room.players.map((p) => p.username),
        spectatable: getGameModule(room.gameType)?.spectatable === true,
        spectators: spectatorCount(room.id),
      });
    }
  }
  return list;
}
