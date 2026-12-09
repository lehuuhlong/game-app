// Caro (5-in-a-row) — server-authoritative room logic.

import { guardTimer } from "../core/guardHandlers";
import type { CaroGameState, ChessMove, Room } from "../types";
import type { GameIO, GameSocket } from "../core/types";
import { rooms } from "../core/rooms";
import type { GameModule } from "./types";
import { handleChessMove } from "./chess";
import { beginSignedMatch, issueMatchResult } from "../core/matchSignature";

const CARO_GRID_SIZE = 25;
const WIN_LENGTH = 5;
/** Client turn clock (src/games/caro/GameCaro.tsx TURN_SECONDS = 30) minus network slack. */
const TURN_TIMEOUT_MS = 28_000;

const caroStates = new Map<string, CaroGameState>();
/** When the current turn began (server clock), for checking timeout claims. */
const caroTurnStartedAt = new Map<string, number>();
/** Server-side turn timers: a turn runs out even if no client reports it. */
const caroTurnTimers = new Map<string, NodeJS.Timeout>();
/** Client turn clock + network slack: the server settles a turn the clients did not report. */
const TURN_HARD_LIMIT_MS = 32_000;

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

/**
 * Five in a row wins; exactly five blocked at both ends does not.
 * Keep in sync with src/games/caro/winDetection.ts.
 */
function isCaroWin(board: (string | null)[][], row: number, col: number, player: string): boolean {
  const size = board.length;
  for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
    let count = 1;
    let blockedEnds = 0;
    for (const sign of [1, -1]) {
      let r = row + dr * sign;
      let c = col + dc * sign;
      while (r >= 0 && r < size && c >= 0 && c < size && board[r][c] === player) {
        count++;
        r += dr * sign;
        c += dc * sign;
      }
      if (r < 0 || r >= size || c < 0 || c >= size) blockedEnds++;
      else if (board[r][c] !== null && board[r][c] !== player) blockedEnds++;
    }
    if (count > WIN_LENGTH || (count === WIN_LENGTH && blockedEnds < 2)) return true;
  }
  return false;
}

/** X is the first player in the room, O the second (the client uses the same order). */
function caroUsername(room: Room, symbol: "X" | "O"): string | null {
  return room.players[symbol === "X" ? 0 : 1]?.username ?? null;
}

function clearCaroTimer(roomId: string) {
  const t = caroTurnTimers.get(roomId);
  if (t) clearTimeout(t);
  caroTurnTimers.delete(roomId);
}

/** The player on turn ran out of time: the other one wins. */
function finishCaroOnTime(room: Room, gameState: CaroGameState, losingPlayer: "X" | "O", io: GameIO) {
  clearCaroTimer(room.id);
  // Never sign a second result for a game that already has one
  if (gameState.winner !== null) return;
  room.status = "finished";
  const winner = losingPlayer === "X" ? "O" : "X";
  gameState.winner = winner;
  io.to(room.id).emit("game_over", {
    winner,
    reason: "timeout",
    gameState: { ...gameState },
    result: issueMatchResult(room, caroUsername(room, winner), "timeout"),
  });
  console.log(`⏱ Timeout in room ${room.id}: ${losingPlayer} loses`);
}

function armCaroTimer(room: Room, gameState: CaroGameState, io: GameIO) {
  clearCaroTimer(room.id);
  const turn = gameState.currentTurn;
  const moves = gameState.moveHistory.length;
  caroTurnTimers.set(
    room.id,
    setTimeout(guardTimer("caro turn clock", () => {
      caroTurnTimers.delete(room.id);
      // Same match, still running, nobody moved since
      if (caroStates.get(room.id) !== gameState || room.status !== "playing") return;
      if (gameState.currentTurn !== turn || gameState.moveHistory.length !== moves) return;
      finishCaroOnTime(room, gameState, turn, io);
    }, room.id), TURN_HARD_LIMIT_MS),
  );
}

// ── Leave / disconnect: the remaining player wins ─────────────────

function handleCaroLeave(room: Room, socket: GameSocket, io: GameIO) {
  const roomId = room.id;
  const state = caroStates.get(roomId);
  const leavingPlayer = room.players.find((p) => p.socketId === socket.id);
  const stayingPlayer = room.players.find((p) => p.socketId !== socket.id);

  if (leavingPlayer && stayingPlayer && (!state || state.winner === null)) {
    clearCaroTimer(roomId);
    room.status = "finished";
    const winnerSymbol = room.players.indexOf(stayingPlayer) === 0 ? "X" : "O";
    if (state) {
      state.winner = winnerSymbol;
    }
    io.to(roomId).emit("game_over", {
      winner: winnerSymbol,
      reason: "disconnect",
      gameState: state ? { ...state } : undefined,
      result: issueMatchResult(room, stayingPlayer.username, "disconnect"),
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

    // The symbol comes from the socket's seat, never from the payload alone
    const seat = room.players.findIndex((p) => p.socketId === socket.id);
    const seatSymbol = seat === 0 ? "X" : seat === 1 ? "O" : null;
    if (!seatSymbol || move.player !== seatSymbol || move.player !== gameState.currentTurn) {
      socket.emit("error", { message: "Not your turn" });
      return;
    }

    const { x, y } = move;
    if (
      !Number.isInteger(x) || !Number.isInteger(y) ||
      x < 0 || x >= CARO_GRID_SIZE ||
      y < 0 || y >= CARO_GRID_SIZE ||
      gameState.board[x][y] !== null
    ) {
      socket.emit("error", { message: "Invalid move" });
      return;
    }

    gameState.board[x][y] = move.player;
    gameState.moveHistory.push({ roomId: room.id, x, y, player: move.player });
    gameState.currentTurn = move.player === "X" ? "O" : "X";

    caroTurnStartedAt.set(move.roomId, Date.now());

    io.to(move.roomId).emit("move_made", {
      move: { roomId: move.roomId, x, y, player: move.player },
      gameState: { ...gameState },
    });

    // The server decides the result (the clients only highlight the winning line)
    const won = isCaroWin(gameState.board, x, y, move.player);
    const full = !won && gameState.moveHistory.length >= CARO_GRID_SIZE * CARO_GRID_SIZE;
    if (won || full) {
      clearCaroTimer(move.roomId);
      room.status = "finished";
      gameState.winner = won ? move.player : "draw";
      io.to(move.roomId).emit("game_over", {
        winner: gameState.winner,
        reason: "win",
        gameState: { ...gameState },
        result: issueMatchResult(room, won ? caroUsername(room, move.player) : null, won ? "win" : "draw"),
      });
    } else {
      armCaroTimer(room, gameState, io);
    }
  });

  socket.on("timeout_turn", ({ roomId, losingPlayer }) => {
    const room = rooms.get(roomId);
    if (!room || room.status !== "playing") return;

    const gameState = caroStates.get(roomId);
    if (!gameState) return;

    // Only a real timeout counts: the claimed loser must be on turn and their clock must have run out
    // (the clock runs from the game start, first move included)
    const turnStartedAt = caroTurnStartedAt.get(roomId);
    const isPlayer = room.players.some((p) => p.socketId === socket.id);
    if (
      !isPlayer ||
      losingPlayer !== gameState.currentTurn ||
      turnStartedAt === undefined ||
      Date.now() - turnStartedAt < TURN_TIMEOUT_MS
    ) {
      return;
    }

    finishCaroOnTime(room, gameState, losingPlayer, io);
  });
}

export const caroModule: GameModule = {
  title: "Caro 5-in-a-Row",
  maxPlayers: 2,
  autoStart: true,
  spectatable: true,
  start(room, io) {
    const gameState = createInitialCaroState();
    caroStates.set(room.id, gameState);
    caroTurnStartedAt.set(room.id, Date.now());
    clearCaroTimer(room.id);
    beginSignedMatch(room);
    // The first player's turn clock runs from the start, so stalling before move one loses
    armCaroTimer(room, gameState, io);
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
    caroTurnStartedAt.delete(roomId);
    clearCaroTimer(roomId);
  },
  registerEvents: registerCaroEvents,
};
