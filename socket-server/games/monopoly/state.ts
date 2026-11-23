// Monopoly — per-room state store, constants and the initial game state.

import type {
  MonopolyGameState,
  MonopolyPlayerState,
  MonopolyTokenColor,
} from "../../types";

export const mpStates = new Map<string, MonopolyGameState>();

// ── Monopoly helpers ──────────────────────────────────────────────

export const MONOPOLY_TOKEN_COLORS: MonopolyTokenColor[] = ["red", "blue", "green", "yellow"];
export const MONOPOLY_STARTING_BALANCE = 2500;
export const MONOPOLY_MIN_PLAYERS = 2;
export const MONOPOLY_MAX_PLAYERS = 4;

export function createInitialMonopolyState(
  players: { id: string; username: string }[]
): MonopolyGameState {
  const mpPlayers: MonopolyPlayerState[] = players.map((p, i) => ({
    playerId: p.id,
    username: p.username,
    tokenColor: MONOPOLY_TOKEN_COLORS[i],
    position: 0,
    balance: MONOPOLY_STARTING_BALANCE,
    ownedProperties: [] as number[],
    houseLevels: {} as Record<number, number>,
    visitCounts: {} as Record<number, number>,
    celebratedMonopolies: [] as string[],
    inJail: false,
    jailTurns: 0,
    isActive: true,
    doublesCount: 0,
  }));

  return {
    players: mpPlayers,
    currentTurnPlayerId: players[0].id,
    turnPhase: "roll",
    lastDice: null,
    rollCount: 0,
    pendingDebt: null,
    worldCupSpaceIndex: null,
    blackoutSpaces: [] as number[],
    blackoutRemainingLaps: {} as Record<number, number>,
    shieldedSpaces: [] as number[],
    pendingChanceTarget: null,
    lastChanceEvent: null,
    winner: null,
    eventLog: [
      { message: "🎩 Monopoly game started! Good luck!", timestamp: Date.now() },
      { message: `🎲 ${players[0].username}'s turn — roll the dice!`, timestamp: Date.now() },
    ],
  };
}
