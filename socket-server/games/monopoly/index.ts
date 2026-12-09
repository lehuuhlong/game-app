// Monopoly (2-4 players) — server-authoritative room logic.
// state.ts: store + initial state · rules.ts: turn/rent helpers · resolveSpace.ts: landing effects · events.ts: socket events

import type { Room } from "../../types";
import type { GameIO, GameSocket } from "../../core/types";
import type { GameModule } from "../types";
import { mpStates, createInitialMonopolyState, MONOPOLY_MAX_PLAYERS } from "./state";
import { mpLog, getNextActivePlayer, checkMonopolyWinner, monopolyScores, armMonopolyTurnTimer, resetMonopolyTurnClock } from "./rules";
import { beginSignedMatch, issueMatchResult } from "../../core/matchSignature";
import { registerMonopolyEvents } from "./events";

// ── Leave / disconnect: release the leaver's properties and keep playing ────

function handleMonopolyLeave(room: Room, socket: GameSocket, io: GameIO) {
  const roomId = room.id;
  const state = mpStates.get(roomId);
  const leavingPlayer = room.players.find((p) => p.socketId === socket.id);

  if (state && !state.winner && leavingPlayer) {
    const mpPlayer = state.players.find((p) => p.playerId === leavingPlayer.id);
    if (mpPlayer) {
      // Mark as inactive and release all properties
      mpPlayer.isActive = false;
      if (state.blackoutSpaces) {
        state.blackoutSpaces = state.blackoutSpaces.filter((idx) => !mpPlayer.ownedProperties.includes(idx));
      }
      if (state.blackoutRemainingLaps) {
        mpPlayer.ownedProperties.forEach((idx) => delete state.blackoutRemainingLaps![idx]);
      }
      if (state.shieldedSpaces) {
        state.shieldedSpaces = state.shieldedSpaces.filter((idx) => !mpPlayer.ownedProperties.includes(idx));
      }
      mpPlayer.ownedProperties = [];
      mpPlayer.doublesCount = 0;
      mpLog(state, `🚪 ${mpPlayer.username} disconnected. Their properties are now available!`);

      // If it was their turn, pass to next player
      if (state.currentTurnPlayerId === leavingPlayer.id) {
        const nextPlayerId = getNextActivePlayer(state, leavingPlayer.id);
        if (nextPlayerId) {
          state.currentTurnPlayerId = nextPlayerId;
          state.turnPhase = "roll";
          const nextPlayer = state.players.find((p) => p.playerId === nextPlayerId);
          mpLog(state, `🎲 ${nextPlayer?.username || "Unknown"}'s turn — roll the dice!`);
        }
      }

      // Check if only 1 active player remains → they win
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
          reason: "disconnect",
          gameState: { ...state },
          result: winner ? issueMatchResult(room, winner.username, "disconnect", monopolyScores(state)) : undefined,
        });
      } else {
        // The turn may have passed to the next player: they get a fresh deadline
        if (state.currentTurnPlayerId !== leavingPlayer.id) armMonopolyTurnTimer(room, state, io);
        io.to(roomId).emit("mp_game_update", { gameState: { ...state } });
      }
    }
  }
}

export const monopolyModule: GameModule = {
  title: "Monopoly",
  maxPlayers: MONOPOLY_MAX_PLAYERS,
  // The host starts the match manually (mp_start_game) once 2-4 players are in
  autoStart: false,
  // A leaver's properties are released and the match continues for the others
  continuesWithoutLeaver: true,
  start(room, io) {
    const gameState = createInitialMonopolyState(
      room.players.map((p) => ({ id: p.id, username: p.username }))
    );
    mpStates.set(room.id, gameState);
    beginSignedMatch(room);
    resetMonopolyTurnClock(room.id);
    armMonopolyTurnTimer(room, gameState, io);
    io.to(room.id).emit("mp_game_started", { room, gameState });
  },
  resync(room, socket) {
    const gs = mpStates.get(room.id);
    if (gs) {
      socket.emit("mp_game_started", { room, gameState: gs });
    }
  },
  onPlayerLeave: handleMonopolyLeave,
  cleanup(roomId) {
    mpStates.delete(roomId);
    resetMonopolyTurnClock(roomId);
  },
  registerEvents: registerMonopolyEvents,
};
