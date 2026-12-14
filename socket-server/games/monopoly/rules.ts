// Monopoly — turn order, rent, taxes, passing Start, win checks and the event log.

import { guardTimer } from "../../core/guardHandlers";
import type { MonopolyGameState, MonopolyPlayerState, Room } from "../../types";
import { MONOPOLY_BOARD } from "../../src/data/monopoly-board";
import type { GameIO } from "../../core/types";
import { issueMatchResult } from "../../core/matchSignature";

/** A player has this long per turn (roll, buy, upgrade, ...) before the server ends it for them. */
export const MONOPOLY_TURN_MS = 120_000;
/** This many expired turns in a row and the player forfeits. */
export const MONOPOLY_MAX_EXPIRED_TURNS = 3;

const mpTurnTimers = new Map<string, NodeJS.Timeout>();
/** Consecutive expired turns of the player on turn, per room. */
const mpExpiredTurns = new Map<string, { playerId: string; count: number }>();

export function clearMonopolyTurnTimer(roomId: string): void {
  const t = mpTurnTimers.get(roomId);
  if (t) clearTimeout(t);
  mpTurnTimers.delete(roomId);
}

/** Releases the timers and strike counts of a room (game end, rematch, room destroy). */
export function resetMonopolyTurnClock(roomId: string): void {
  clearMonopolyTurnTimer(roomId);
  mpExpiredTurns.delete(roomId);
}

/**
 * Starts a fresh turn deadline for the player now on turn (sets state.turnDeadline for the clients);
 * clears the clock when the game is over. The caller broadcasts the state afterwards.
 */
export function armMonopolyTurnTimer(room: Room, state: MonopolyGameState, io: GameIO): void {
  clearMonopolyTurnTimer(room.id);
  if (state.winner || room.status !== "playing") {
    delete state.turnDeadline;
    return;
  }
  const playerId = state.currentTurnPlayerId;
  state.turnDeadline = Date.now() + MONOPOLY_TURN_MS;
  mpTurnTimers.set(
    room.id,
    setTimeout(guardTimer("monopoly turn clock", () => {
      mpTurnTimers.delete(room.id);
      // Same match, still running, same player on turn
      if (room.status !== "playing" || state.winner || state.currentTurnPlayerId !== playerId) return;
      expireMonopolyTurn(room, state, playerId, io);
    }, room.id), MONOPOLY_TURN_MS),
  );
}

/** The player on turn ran out of time: end the turn with no purchase, or forfeit after repeated expiries. */
function expireMonopolyTurn(room: Room, state: MonopolyGameState, playerId: string, io: GameIO): void {
  const mpPlayer = state.players.find((p) => p.playerId === playerId);
  if (!mpPlayer || !mpPlayer.isActive) return;

  const prev = mpExpiredTurns.get(room.id);
  const count = prev && prev.playerId === playerId ? prev.count + 1 : 1;
  mpExpiredTurns.set(room.id, { playerId, count });

  // A debt the player neither paid nor settled can only be closed by bankruptcy
  const forfeit = count >= MONOPOLY_MAX_EXPIRED_TURNS || state.turnPhase === "debt";
  if (forfeit) {
    const debt = state.pendingDebt;
    const creditor = debt?.creditorId ? state.players.find((p) => p.playerId === debt.creditorId) : undefined;
    if (creditor) creditor.balance += mpPlayer.balance;
    if (state.worldCupSpaceIndex != null && mpPlayer.ownedProperties.includes(state.worldCupSpaceIndex)) {
      state.worldCupSpaceIndex = null;
    }
    if (state.blackoutSpaces) {
      state.blackoutSpaces = state.blackoutSpaces.filter((idx) => !mpPlayer.ownedProperties.includes(idx));
    }
    if (state.blackoutRemainingLaps) {
      mpPlayer.ownedProperties.forEach((idx) => delete state.blackoutRemainingLaps![idx]);
    }
    if (state.shieldedSpaces) {
      state.shieldedSpaces = state.shieldedSpaces.filter((idx) => !mpPlayer.ownedProperties.includes(idx));
    }
    mpPlayer.balance = 0;
    mpPlayer.isActive = false;
    mpPlayer.ownedProperties = [];
    mpPlayer.houseLevels = {};
    mpLog(state, `⏱ ${mpPlayer.username} ran out of time and forfeits.`);
  } else {
    mpLog(state, `⏱ ${mpPlayer.username} ran out of time — turn skipped.`);
  }
  state.pendingDebt = null;
  state.pendingChanceTarget = null;
  advanceMonopolyTurn(state, playerId, room, io, room.id, true);
}

/** Final balances by username: the signed per-player score of a Monopoly match. */
export function monopolyScores(state: MonopolyGameState): Record<string, number> {
  return Object.fromEntries(state.players.map((p) => [p.username, p.balance || 0]));
}

/**
 * Get the next active player after the given player.
 * Skips inactive (disconnected/bankrupt) players.
 */
export function getNextActivePlayer(
  state: MonopolyGameState,
  currentPlayerId: string
): string | null {
  const activePlayers = state.players.filter((p) => p.isActive);
  if (activePlayers.length <= 1) return null;

  const currentIndex = activePlayers.findIndex((p) => p.playerId === currentPlayerId);
  if (currentIndex === -1) {
    return activePlayers[0]?.playerId ?? null;
  }
  return activePlayers[(currentIndex + 1) % activePlayers.length].playerId;
}

/**
 * Helper to check if a color group is fully owned by a single player.
 */
export function isColorGroupMonopolized(
  colorGroup: string,
  player: MonopolyPlayerState
): boolean {
  const groupSpaces = MONOPOLY_BOARD.filter((s) => s.colorGroup === colorGroup);
  if (groupSpaces.length === 0) return false;
  return groupSpaces.every((s) => player.ownedProperties.includes(s.index));
}

/**
 * Check if the player just completed a full color set (monopoly) and broadcast celebration event.
 */
export function checkAndNotifyMonopolyCompleted(
  state: MonopolyGameState,
  mpPlayer: MonopolyPlayerState,
  spaceIndex: number,
  io: GameIO,
  roomId: string
) {
  const space = MONOPOLY_BOARD[spaceIndex];
  if (!space || !space.colorGroup) return;

  const colorGroup = space.colorGroup;
  if (!mpPlayer.celebratedMonopolies) {
    mpPlayer.celebratedMonopolies = [];
  }

  if (
    !mpPlayer.celebratedMonopolies.includes(colorGroup) &&
    isColorGroupMonopolized(colorGroup, mpPlayer)
  ) {
    mpPlayer.celebratedMonopolies.push(colorGroup);
    const groupName = colorGroup.replace("_", " ").toUpperCase();
    const propNames = MONOPOLY_BOARD
      .filter((s) => s.colorGroup === colorGroup)
      .map((s) => s.name);

    mpLog(
      state,
      `👑🌟 MONOPOLY! ${mpPlayer.username} completed the ${groupName} Color Set! Rent on all properties increased 1.5×! 🌟👑`
    );

    io.to(roomId).emit("mp_monopoly_completed", {
      playerId: mpPlayer.playerId,
      username: mpPlayer.username,
      tokenColor: mpPlayer.tokenColor,
      colorGroup,
      propertyNames: propNames,
    });
  }
}

/**
 * Calculate rent for a space, considering beaches (doubles per owned),
 * house levels, 1.5× full color monopoly bonus, and 2× World Cup host city bonus.
 */
export function calculateRent(
  spaceIndex: number,
  state: MonopolyGameState,
  diceTotal: number
): number {
  const space = MONOPOLY_BOARD[spaceIndex];
  if (!space) return 0;

  // Find the owner
  const owner = state.players.find((p) =>
    p.isActive && p.ownedProperties.includes(spaceIndex)
  );
  if (!owner) return 0;

  // Blackout rule: If property has power cut, rent is $0!
  if (state.blackoutSpaces && state.blackoutSpaces.includes(spaceIndex)) {
    return 0;
  }

  let baseRentAmount = 0;

  if (space.type === "beach") {
    // Scaling beach resort rent: 1=$50, 2=$120, 3=$250, 4=$500
    const beachIndices = MONOPOLY_BOARD
      .filter((s) => s.type === "beach")
      .map((s) => s.index);
    const ownedCount = beachIndices.filter((i) =>
      owner.ownedProperties.includes(i)
    ).length;
    const BEACH_RENT_SCALE = [50, 120, 250, 500];
    baseRentAmount = BEACH_RENT_SCALE[Math.min(ownedCount, BEACH_RENT_SCALE.length) - 1] ?? 50;
  } else {
    // Regular property — check house level for scaled rent
    const houseLevel = owner.houseLevels[spaceIndex] ?? 0;
    if (houseLevel > 0 && space.rentScale && space.rentScale.length >= houseLevel) {
      baseRentAmount = space.rentScale[houseLevel - 1];
    } else {
      baseRentAmount = space.baseRent ?? 0;
    }
  }

  let finalRent = baseRentAmount;

  // Full color group monopoly rule: Rent is increased by 1.5×
  if (space.colorGroup && isColorGroupMonopolized(space.colorGroup, owner)) {
    finalRent = Math.round(finalRent * 1.5);
  }

  // World Cup Host City rule: Rent is doubled (2×)
  if (state.worldCupSpaceIndex === spaceIndex) {
    finalRent = Math.round(finalRent * 2);
  }

  return finalRent;
}

/** Tax amounts for tax spaces. */
export const TAX_AMOUNTS: Record<number, number> = {
  30: 200, // Tax
};

/**
 * Add an event log entry to the game state (capped at 50).
 */
export function mpLog(state: MonopolyGameState, message: string): void {
  state.eventLog.push({ message, timestamp: Date.now() });
  if (state.eventLog.length > 50) {
    state.eventLog = state.eventLog.slice(-50);
  } 
}

/**
 * Check if there's a winner (only 1 active player remaining).
 */
export function checkMonopolyWinner(state: MonopolyGameState): string | null {
  const activePlayers = state.players.filter((p) => p.isActive);
  if (activePlayers.length === 1) {
    return activePlayers[0].playerId;
  }
  return null;
}

/**
 * Check if a space index is a valid target destination for World Tour.
 * Disallows 4 main corners (0, 8, 16, 24) and chance and tax spaces.
 */
export function isWorldTourTargetValid(spaceIndex: unknown): spaceIndex is number {
  // The index comes from a socket payload: only a whole number inside the board qualifies
  if (typeof spaceIndex !== "number" || !Number.isInteger(spaceIndex)) return false;
  if (spaceIndex < 0 || spaceIndex >= MONOPOLY_BOARD.length) {
    return false;
  }
  // 4 corners cannot be targeted: START (0), Lost Island (8), World Cup (16), World Tour (24)
  if (spaceIndex === 0 || spaceIndex === 8 || spaceIndex === 16 || spaceIndex === 24) {
    return false;
  }
  const space = MONOPOLY_BOARD[spaceIndex];
  if (!space) return false;
  // Chance and Tax cannot be targeted
  if (space.type === "chance" || space.type === "tax") {
    return false;
  }
  return true;
}

/**
 * Handle a player passing or landing on START.
 * Decrements the blackout countdown for any properties owned by this player.
 * If countdown reaches 0, the blackout is automatically lifted!
 */
export function handlePlayerPassedStart(
  state: MonopolyGameState,
  player: MonopolyPlayerState
): void {
  if (!state.blackoutSpaces || state.blackoutSpaces.length === 0) return;
  if (!state.blackoutRemainingLaps) state.blackoutRemainingLaps = {};

  // Find all properties owned by this player that are currently blacked out
  const ownedBlackouts = state.blackoutSpaces.filter((idx) =>
    player.ownedProperties.includes(idx)
  );

  for (const spaceIndex of ownedBlackouts) {
    const currentLaps = state.blackoutRemainingLaps[spaceIndex] ?? 3;
    const remaining = currentLaps - 1;
    const space = MONOPOLY_BOARD[spaceIndex];
    const spaceName = space?.name || `Space #${spaceIndex}`;

    if (remaining <= 0) {
      // Auto restore power after 3 laps
      state.blackoutSpaces = state.blackoutSpaces.filter((idx) => idx !== spaceIndex);
      delete state.blackoutRemainingLaps[spaceIndex];
      mpLog(
        state,
        `💡 Power automatically restored in ${spaceName}! ${player.username} completed 3 laps past START. Rent is active again.`
      );
      state.lastChanceEvent = {
        title: "POWER RESTORED!",
        description: `Power automatically restored in ${spaceName} after 3 laps past START!`,
        icon: "bulb",
        timestamp: Date.now(),
      };
    } else {
      state.blackoutRemainingLaps[spaceIndex] = remaining;
      mpLog(
        state,
        `⚡ ${spaceName} blackout countdown: ${remaining} lap${remaining > 1 ? "s" : ""} past START remaining.`
      );
    }
  }
}

/**
 * Advance Monopoly turn to the next active player.
 * Checks for game over if only 1 active player remains.
 */
export function advanceMonopolyTurn(
  state: MonopolyGameState,
  currentPlayerId: string,
  room: Room,
  io: GameIO,
  roomId: string,
  expired = false
): void {
  const player = state.players.find((p) => p.playerId === currentPlayerId);
  if (player) {
    player.doublesCount = 0;
  }
  // A turn the player ended themselves breaks their run of expired turns
  if (!expired && mpExpiredTurns.get(roomId)?.playerId === currentPlayerId) mpExpiredTurns.delete(roomId);

  // 1. Check if only 1 active player remains -> that remaining player is the winner!
  const activePlayers = state.players.filter((p) => p.isActive);
  if (activePlayers.length <= 1) {
    const winner = activePlayers[0] || state.players.reduce((prev, curr) => (curr.balance > prev.balance ? curr : prev), state.players[0]);
    if (winner) {
      room.status = "finished";
      state.winner = winner.playerId;
      state.turnPhase = "end";
      mpLog(state, `🏆 ${winner.username} wins the game!`);
      resetMonopolyTurnClock(roomId);
      delete state.turnDeadline;
      io.to(roomId).emit("mp_game_update", { gameState: { ...state } });
      io.to(roomId).emit("mp_game_over", {
        winnerId: winner.playerId,
        winnerName: winner.username,
        reason: "win",
        gameState: { ...state },
        result: issueMatchResult(room, winner.username, "win", monopolyScores(state)),
      });
      return;
    }
  }

  const nextPlayerId = getNextActivePlayer(state, currentPlayerId);
  if (!nextPlayerId) {
    const winnerId = checkMonopolyWinner(state);
    if (winnerId) {
      const winner = state.players.find((p) => p.playerId === winnerId);
      room.status = "finished";
      state.winner = winnerId;
      state.turnPhase = "end";
      mpLog(state, `🏆 ${winner?.username || "Unknown"} wins the game!`);
      resetMonopolyTurnClock(roomId);
      delete state.turnDeadline;
      io.to(roomId).emit("mp_game_update", { gameState: { ...state } });
      io.to(roomId).emit("mp_game_over", {
        winnerId,
        winnerName: winner?.username || "Unknown",
        reason: "win",
        gameState: { ...state },
        result: winner ? issueMatchResult(room, winner.username, "win", monopolyScores(state)) : undefined,
      });
    }
    return;
  }

  state.currentTurnPlayerId = nextPlayerId;
  const nextPlayer = state.players.find((p) => p.playerId === nextPlayerId);

  // If next player is at World Tour (and not in jail), start turn in 'world_tour' phase
  if (nextPlayer && nextPlayer.position === 24 && !nextPlayer.inJail) {
    state.turnPhase = "world_tour";
    mpLog(state, `✈️ ${nextPlayer.username} is at World Tour! Select any destination on the board to travel!`);
  } else {
    state.turnPhase = "roll";
    mpLog(state, `🎲 ${nextPlayer?.username || "Unknown"}'s turn — roll the dice!`);
  }

  armMonopolyTurnTimer(room, state, io);
  io.to(roomId).emit("mp_game_update", { gameState: { ...state } });
}
