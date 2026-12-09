// Chess — server-authoritative room logic.
// Moves are validated with chess.js; clocks are deducted on each move.

import { guardTimer } from "../core/guardHandlers";
import { Chess } from "chess.js";
import type {
  ChessGameState,
  ChessMove,
  ChessMoveRecord,
  ChessColor,
  Player,
  Room,
} from "../types";
import type { GameIO, GameSocket } from "../core/types";
import { rooms } from "../core/rooms";
import type { GameModule } from "./types";
import { beginSignedMatch, issueMatchResult } from "../core/matchSignature";

const chessStates = new Map<string, ChessGameState>();
/** Server-side flag timers: a clock runs out even if the player on move never reports it. */
const chessClockTimers = new Map<string, NodeJS.Timeout>();

// ── Chess helpers ─────────────────────────────────────────────────

const DEFAULT_CHESS_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const CHESS_TOTAL_TIME = 30 * 60; // 1800 seconds (30 minutes per player)

function createInitialChessState(p1: Player, p2: Player): ChessGameState {
  return {
    fen: DEFAULT_CHESS_FEN,
    currentTurn: "w",
    whitePlayer: { id: p1.id, username: p1.username, color: "w" },
    blackPlayer: { id: p2.id, username: p2.username, color: "b" },
    whiteTime: CHESS_TOTAL_TIME,
    blackTime: CHESS_TOTAL_TIME,
    lastMoveTimestamp: Date.now(),
    moveHistory: [],
    isCheck: false,
    isCheckmate: false,
    isDraw: false,
    isStalemate: false,
    isThreefoldRepetition: false,
    isInsufficientMaterial: false,
    winner: null,
    endReason: null,
  };
}

export function handleChessMove(
  socket: GameSocket,
  io: GameIO,
  move: ChessMove
) {
  const room = rooms.get(move.roomId);
  if (!room || room.status !== "playing" || room.gameType !== "chess") return;

  const gameState = chessStates.get(move.roomId);
  if (!gameState) return;

  // A seat moves to a new socket only through join_room (by its owner identity, see
  // core/rooms.ts seatOwners): matching by name here would let any socket using a player's
  // name, a spectator included, take that seat.
  const player = room.players.find((p) => p.socketId === socket.id);
  if (!player) return;

  // Verify it is this player's turn
  const expectedPlayer =
    gameState.currentTurn === "w"
      ? gameState.whitePlayer
      : gameState.blackPlayer;

  if (player.id !== expectedPlayer.id && player.username !== expectedPlayer.username) {
    socket.emit("error", { message: "Not your turn." });
    return;
  }

  // Deduct elapsed time from current turn player's clock
  const now = Date.now();
  const elapsed = Math.max(
    0,
    Math.floor((now - (gameState.lastMoveTimestamp || now)) / 1000)
  );

  const remaining =
    (gameState.currentTurn === "w" ? gameState.whiteTime : gameState.blackTime) - elapsed;
  if (remaining <= 0) {
    finishChessOnTime(room, gameState, gameState.currentTurn, io);
    return;
  }

  try {
    const chess = new Chess(gameState.fen);
    const result = chess.move({
      from: move.from,
      to: move.to,
      promotion: move.promotion || "q",
    });

    if (!result) {
      socket.emit("error", { message: "Invalid move." });
      return;
    }

    const newFen = chess.fen();
    const isCheck = chess.isCheck();
    const isCheckmate = chess.isCheckmate();
    const isStalemate = chess.isStalemate();
    const isThreefold = chess.isThreefoldRepetition();
    const isInsufficient = chess.isInsufficientMaterial();
    const isDraw = chess.isDraw();

    const moveRecord: ChessMoveRecord = {
      from: result.from,
      to: result.to,
      san: result.san,
      color: result.color as ChessColor,
      captured: result.captured,
      promotion: result.promotion,
      fen: newFen,
    };

    if (gameState.currentTurn === "w") gameState.whiteTime = remaining;
    else gameState.blackTime = remaining;
    gameState.fen = newFen;
    gameState.currentTurn = chess.turn() as ChessColor;
    gameState.lastMoveTimestamp = now;
    gameState.moveHistory.push(moveRecord);
    gameState.isCheck = isCheck;
    gameState.isCheckmate = isCheckmate;
    gameState.isStalemate = isStalemate;
    gameState.isThreefoldRepetition = isThreefold;
    gameState.isInsufficientMaterial = isInsufficient;
    gameState.isDraw = isDraw;

    if (isCheckmate) {
      room.status = "finished";
      clearChessClock(room.id);
      gameState.winner = result.color as ChessColor;
      gameState.endReason = "checkmate";
      io.to(move.roomId).emit("chess_game_update", {
        gameState: { ...gameState },
        lastMove: moveRecord,
      });
      io.to(move.roomId).emit("chess_game_over", {
        winner: gameState.winner,
        reason: "checkmate",
        gameState: { ...gameState },
        result: issueMatchResult(room, chessWinnerName(gameState, gameState.winner), "checkmate"),
      });
      console.log(`♟️ Checkmate in room ${move.roomId}! Winner: ${gameState.winner}`);
    } else if (isDraw) {
      room.status = "finished";
      clearChessClock(room.id);
      gameState.winner = "draw";
      gameState.endReason = isStalemate
        ? "stalemate"
        : isThreefold
        ? "threefold"
        : isInsufficient
        ? "insufficient"
        : "draw";
      io.to(move.roomId).emit("chess_game_update", {
        gameState: { ...gameState },
        lastMove: moveRecord,
      });
      io.to(move.roomId).emit("chess_game_over", {
        winner: "draw",
        reason: gameState.endReason,
        gameState: { ...gameState },
        result: issueMatchResult(room, null, gameState.endReason),
      });
      console.log(`♟️ Draw in room ${move.roomId} (${gameState.endReason})`);
    } else {
      armChessClock(room, gameState, io);
      io.to(move.roomId).emit("chess_game_update", {
        gameState: { ...gameState },
        lastMove: moveRecord,
      });
    }
  } catch (err: any) {
    socket.emit("error", { message: err?.message || "Invalid move." });
  }
}

function clearChessClock(roomId: string) {
  const t = chessClockTimers.get(roomId);
  if (t) clearTimeout(t);
  chessClockTimers.delete(roomId);
}

/** End the match on time: losingColor's clock ran out. */
function finishChessOnTime(room: Room, gameState: ChessGameState, losingColor: ChessColor, io: GameIO) {
  clearChessClock(room.id);
  // Never sign a second result for a game that already has one
  if (gameState.winner !== null) return;
  const winnerColor: ChessColor = losingColor === "w" ? "b" : "w";
  room.status = "finished";
  if (losingColor === "w") gameState.whiteTime = 0;
  else gameState.blackTime = 0;
  gameState.winner = winnerColor;
  gameState.endReason = "timeout";
  io.to(room.id).emit("chess_game_update", { gameState: { ...gameState } });
  io.to(room.id).emit("chess_game_over", {
    winner: winnerColor,
    reason: "timeout",
    gameState: { ...gameState },
    result: issueMatchResult(room, chessWinnerName(gameState, winnerColor), "timeout"),
  });
  console.log(`⏱️ Chess timeout in room ${room.id}: ${losingColor} ran out of time, ${winnerColor} wins`);
}

/** (Re)arm the flag timer for the player on move (1 s after their clock would hit zero). */
function armChessClock(room: Room, gameState: ChessGameState, io: GameIO) {
  clearChessClock(room.id);
  const turn = gameState.currentTurn;
  const left = turn === "w" ? gameState.whiteTime : gameState.blackTime;
  const elapsedMs = Date.now() - (gameState.lastMoveTimestamp || Date.now());
  const delay = Math.max(0, left * 1000 - elapsedMs) + 1000;
  chessClockTimers.set(
    room.id,
    setTimeout(guardTimer("chess clock", () => {
      chessClockTimers.delete(room.id);
      // Same match, still running, same player on move
      if (chessStates.get(room.id) !== gameState || room.status !== "playing" || gameState.currentTurn !== turn) return;
      finishChessOnTime(room, gameState, turn, io);
    }, room.id), delay),
  );
}

/** Username behind a result color (null on a draw). */
function chessWinnerName(state: ChessGameState, winner: ChessColor | "draw"): string | null {
  if (winner === "draw") return null;
  return winner === "w" ? state.whitePlayer.username : state.blackPlayer.username;
}

// ── Leave / disconnect: the remaining player wins ─────────────────

function handleChessLeave(room: Room, socket: GameSocket, io: GameIO) {
  const roomId = room.id;
  const state = chessStates.get(roomId);
  const leavingPlayer = room.players.find((p) => p.socketId === socket.id);
  const stayingPlayer = room.players.find((p) => p.socketId !== socket.id);

  if (state && state.winner === null && leavingPlayer && stayingPlayer) {
    room.status = "finished";
    clearChessClock(room.id);
    const winnerColor: ChessColor =
      stayingPlayer.id === state.whitePlayer.id ? "w" : "b";
    state.winner = winnerColor;
    state.endReason = "disconnect";

    io.to(roomId).emit("chess_game_update", { gameState: { ...state } });
    io.to(roomId).emit("chess_game_over", {
      winner: winnerColor,
      reason: "disconnect",
      gameState: { ...state },
      result: issueMatchResult(room, chessWinnerName(state, winnerColor), "disconnect"),
    });
  }
}

// ── Socket events ─────────────────────────────────────────────────

function registerChessEvents(socket: GameSocket, io: GameIO) {
  socket.on("chess_move", (move) => {
    handleChessMove(socket, io, move);
  });

  socket.on("chess_resign", ({ roomId }) => {
    const room = rooms.get(roomId);
    if (!room || room.status !== "playing" || room.gameType !== "chess") return;

    const gameState = chessStates.get(roomId);
    if (!gameState || gameState.winner !== null) return;

    const player = room.players.find((p) => p.socketId === socket.id);
    if (!player) return;

    const resigningColor: ChessColor =
      player.id === gameState.whitePlayer.id ? "w" : "b";
    const winnerColor: ChessColor = resigningColor === "w" ? "b" : "w";

    room.status = "finished";

    clearChessClock(room.id);
    gameState.winner = winnerColor;
    gameState.endReason = "resignation";

    io.to(roomId).emit("chess_game_update", { gameState: { ...gameState } });
    io.to(roomId).emit("chess_game_over", {
      winner: winnerColor,
      reason: "resignation",
      gameState: { ...gameState },
      result: issueMatchResult(room, chessWinnerName(gameState, winnerColor), "resignation"),
    });
    console.log(`🏳️ Resignation in room ${roomId}: ${resigningColor} resigned, ${winnerColor} wins`);
  });

  socket.on("chess_timeout", ({ roomId, losingColor }) => {
    const room = rooms.get(roomId);
    if (!room || room.status !== "playing" || room.gameType !== "chess") return;

    const gameState = chessStates.get(roomId);
    if (!gameState) return;

    // Only a real timeout counts: the claimed loser must be on move with their clock run out
    // (server clock, 2 s of network slack)
    const isPlayer = room.players.some((p) => p.socketId === socket.id);
    const elapsed = (Date.now() - (gameState.lastMoveTimestamp || Date.now())) / 1000;
    const remaining = (losingColor === "w" ? gameState.whiteTime : gameState.blackTime) - elapsed;
    if (!isPlayer || losingColor !== gameState.currentTurn || remaining > 2) return;

    finishChessOnTime(room, gameState, losingColor, io);
  });
}

export const chessModule: GameModule = {
  title: "Chess",
  maxPlayers: 2,
  autoStart: true,
  spectatable: true,
  start(room, io) {
    const p1 = room.players[0];
    const p2 = room.players[1];
    const gameState = createInitialChessState(p1, p2);
    chessStates.set(room.id, gameState);
    beginSignedMatch(room);
    armChessClock(room, gameState, io);
    io.to(room.id).emit("chess_game_started", {
      room,
      gameState,
      whitePlayerId: p1.id,
      blackPlayerId: p2.id,
    });
  },
  resync(room, socket) {
    const gs = chessStates.get(room.id);
    if (gs) {
      socket.emit("chess_game_started", {
        room,
        gameState: gs,
        whitePlayerId: gs.whitePlayer.id,
        blackPlayerId: gs.blackPlayer.id,
      });
    }
  },
  onPlayerLeave: handleChessLeave,
  cleanup(roomId) {
    chessStates.delete(roomId);
    clearChessClock(roomId);
  },
  registerEvents: registerChessEvents,
};
