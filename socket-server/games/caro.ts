// Caro (5-in-a-row) — server-authoritative room logic.

import type { CaroGameState, ChessMove, Room } from "../types";
import type { GameIO, GameSocket } from "../core/types";
import { rooms } from "../core/rooms";
import type { GameModule } from "./types";
import { handleChessMove } from "./chess";

const CARO_GRID_SIZE = 25;

const caroStates = new Map<string, CaroGameState>();

// ── Caro helpers ──────────────────────────────────────────────────

function createInitialCaroState(): CaroGameState {
  return {
    board: Array.from({ length: CARO_GRID_SIZE }, () =>
      Array(CARO_GRID_SIZE).fill(null)
    ),
    currentTurn: "X",
    winner: null,
    moveHistory: [],
  };
}

// ── Leave / disconnect: the remaining player wins ─────────────────

function handleCaroLeave(room: Room, socket: GameSocket, io: GameIO) {
  const roomId = room.id;
  const state = caroStates.get(roomId);
  const leavingPlayer = room.players.find((p) => p.socketId === socket.id);
  const stayingPlayer = room.players.find((p) => p.socketId !== socket.id);

  if (leavingPlayer && stayingPlayer) {
    room.status = "finished";
    const winnerSymbol = room.players.indexOf(stayingPlayer) === 0 ? "X" : "O";
    if (state) {
      state.winner = winnerSymbol;
    }
    io.to(roomId).emit("game_over", {
      winner: winnerSymbol,
      reason: "disconnect",
      gameState: state ? { ...state } : undefined,
    });
  }
}

// ── Socket events ─────────────────────────────────────────────────

function registerCaroEvents(socket: GameSocket, io: GameIO) {
  socket.on("make_move", (move: any) => {
    const room = rooms.get(move.roomId);
    if (!room || room.status !== "playing") return;

    // Chess clients also send moves through make_move
    if (room.gameType === "chess" || move.from !== undefined) {
      handleChessMove(socket, io, move as ChessMove);
      return;
    }

    const gameState = caroStates.get(move.roomId);
    if (!gameState) return;

    if (move.player !== gameState.currentTurn) {
      socket.emit("error", { message: "Not your turn" });
      return;
    }

    const { x, y } = move;
    if (
      x < 0 || x >= CARO_GRID_SIZE ||
      y < 0 || y >= CARO_GRID_SIZE ||
      gameState.board[x][y] !== null
    ) {
      socket.emit("error", { message: "Invalid move" });
      return;
    }

    gameState.board[x][y] = move.player;
    gameState.moveHistory.push(move);
    gameState.currentTurn = move.player === "X" ? "O" : "X";

    io.to(move.roomId).emit("move_made", {
      move,
      gameState: { ...gameState },
    });
  });

  socket.on("timeout_turn", ({ roomId, losingPlayer }) => {
    const room = rooms.get(roomId);
    if (!room || room.status !== "playing") return;

    const gameState = caroStates.get(roomId);
    if (!gameState) return;

    room.status = "finished";
    const winner = losingPlayer === "X" ? "O" : "X";
    gameState.winner = winner;

    io.to(roomId).emit("game_over", {
      winner,
      reason: "timeout",
      gameState: { ...gameState },
    });
    console.log(`⏱ Timeout in room ${roomId}: ${losingPlayer} loses`);
  });
}

export const caroModule: GameModule = {
  title: "Caro 5-in-a-Row",
  maxPlayers: 2,
  autoStart: true,
  start(room, io) {
    const gameState = createInitialCaroState();
    caroStates.set(room.id, gameState);
    io.to(room.id).emit("game_started", { room, gameState });
  },
  resync(room, socket) {
    const gs = caroStates.get(room.id);
    if (gs) {
      socket.emit("game_started", { room, gameState: gs });
    }
  },
  onPlayerLeave: handleCaroLeave,
  cleanup(roomId) {
    caroStates.delete(roomId);
  },
  registerEvents: registerCaroEvents,
};
