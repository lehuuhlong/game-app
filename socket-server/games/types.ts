import type { Room, TypeCometWords } from "../types";
import type { GameIO, GameSocket } from "../core/types";

/** Services from the core that game events may need (passed in to avoid import cycles). */
export interface GameEventContext {
  /** Re-broadcast the public lobby list to every client. */
  broadcastLobbies(): void;
}

/**
 * One multiplayer game on the socket server. The core (handlers.ts) owns rooms and
 * their lifecycle and calls these hooks; each game owns its own state and events.
 * To add a game: create games/<id>.ts exporting a GameModule and add it to games/index.ts.
 */
export interface GameModule {
  /** Title shown in the active-lobbies list (falls back to the game id). */
  title?: string;
  maxPlayers: number;
  /** true: the match starts as soon as 2 players are in. false: the host starts it (Monopoly). */
  autoStart: boolean;
  /**
   * true: anyone may watch the room (core/spectators.ts). Only for games whose room broadcasts
   * carry no hidden information; resync() is what a new spectator receives.
   */
  spectatable?: boolean;
  /** true: a dropped connection forfeits the seat at once, no reconnect grace (Billiards: the table cannot be resynced). */
  noSeatGrace?: boolean;
  /** true: a player leaving mid-match does not finish the room for the others (Monopoly). */
  continuesWithoutLeaver?: boolean;
  /** Optional: read room-creation options from the host's join_room payload (e.g. a word list). */
  configureRoom?(room: Room, options: { words?: TypeCometWords }): void;
  /** Create fresh state for the room and announce the start. Used by auto-start and restart_game. */
  start(room: Room, io: GameIO): void;
  /** restart_game override; defaults to start(). */
  restart?(room: Room, io: GameIO): void;
  /** Re-send the running match to a player who reconnected with a new socket. */
  resync(room: Room, socket: GameSocket, io: GameIO): void;
  /** A player leaves or disconnects while room.status === "playing" (before they are removed). */
  onPlayerLeave(room: Room, socket: GameSocket, io: GameIO): void;
  /** Drop this game's state and timers for the room. Called on every module when a room is destroyed. */
  cleanup(roomId: string): void;
  /** Register this game's socket events on a new connection. */
  registerEvents(socket: GameSocket, io: GameIO, ctx: GameEventContext): void;
}
