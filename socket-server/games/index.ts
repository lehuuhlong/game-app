import type { GameType } from "../types";
import type { GameModule } from "./types";
import { caroModule } from "./caro";
import { billiardsModule } from "./billiards";
import { chessModule } from "./chess";
import { wordChainModule } from "./wordchain";
import { battleshipModule } from "./battleship";
import { monopolyModule } from "./monopoly";
import { typeCometModule } from "./typecomet";

/** Every multiplayer game the socket server hosts, keyed by Room.gameType. */
export const GAME_MODULES: Partial<Record<GameType, GameModule>> = {
  caro: caroModule,
  chess: chessModule,
  wordchain: wordChainModule,
  battleship: battleshipModule,
  monopoly: monopolyModule,
  billiards: billiardsModule,
  typecomet: typeCometModule,
};

export const ALL_GAME_MODULES: GameModule[] = Object.values(GAME_MODULES);

export function getGameModule(gameType: unknown): GameModule | undefined {
  // The argument comes straight from a socket payload: only a plain own key may index the registry
  // (an object payload would throw while being turned into a key, "constructor" would hit the prototype).
  if (typeof gameType !== "string" || !Object.prototype.hasOwnProperty.call(GAME_MODULES, gameType)) return undefined;
  return GAME_MODULES[gameType as GameType];
}

/** Rooms for game types without a module still hold 2 players. */
export function getMaxPlayers(gameType: unknown): number {
  return getGameModule(gameType)?.maxPlayers ?? 2;
}
