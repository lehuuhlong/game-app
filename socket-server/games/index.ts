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

export function getGameModule(gameType: string): GameModule | undefined {
  return GAME_MODULES[gameType as GameType];
}

/** Rooms for game types without a module still hold 2 players. */
export function getMaxPlayers(gameType: string): number {
  return getGameModule(gameType)?.maxPlayers ?? 2;
}
