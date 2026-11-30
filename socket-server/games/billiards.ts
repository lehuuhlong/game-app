// Billiards — physics runs on the clients; the server relays shots and settles forfeits.
// The result is signed from the final "settled" report of the player who took the last shot
// (the server cannot re-run the physics, so it only checks that the reporter is the shooter).

import type { Room } from "../types";
import type { GameIO, GameSocket } from "../core/types";
import { rooms } from "../core/rooms";
import type { GameModule } from "./types";
import { beginSignedMatch, issueMatchResult } from "../core/matchSignature";

/** Username of the player who took the last shot, per room (survives a reconnect mid-shot). */
const lastShooter = new Map<string, string>();

// ── Leave / disconnect: the remaining player wins ─────────────────

function handleBilliardsLeave(room: Room, socket: GameSocket, io: GameIO) {
  const roomId = room.id;
  const leavingPlayer = room.players.find((p) => p.socketId === socket.id);
  const stayingPlayer = room.players.find((p) => p.socketId !== socket.id);

  if (leavingPlayer && stayingPlayer) {
    room.status = "finished";
    const winnerNum: 1 | 2 = room.players.indexOf(stayingPlayer) === 0 ? 1 : 2;

    io.to(roomId).emit("billiards_game_over", {
      winner: winnerNum,
      reason: "disconnect",
      result: issueMatchResult(room, stayingPlayer.username, "disconnect"),
    });
    console.log(`🎱 Billiards game over in room ${roomId}: ${stayingPlayer.username} wins by disconnect of ${leavingPlayer.username}`);
  }
}

// ── Socket events (relayed to the opponent) ───────────────────────

function registerBilliardsEvents(socket: GameSocket, io: GameIO) {
  socket.on("billiards_aim", (data) => {
    socket.to(data.roomId).emit("billiards_remote_aim", data);
  });

  socket.on("billiards_shoot", (data) => {
    const room = rooms.get(data?.roomId);
    const shooter = room?.gameType === "billiards" ? room.players.find((p) => p.socketId === socket.id) : undefined;
    if (room && shooter) lastShooter.set(room.id, shooter.username);
    socket.to(data.roomId).emit("billiards_remote_shoot", data);
  });

  socket.on("billiards_settled", (data) => {
    socket.to(data.roomId).emit("billiards_remote_settled", data);

    // The shot that ended the rack: sign the result once
    const room = rooms.get(data?.roomId);
    if (!room || room.gameType !== "billiards" || room.status !== "playing") return;
    if (data.winner !== 1 && data.winner !== 2) return;
    const reporter = room.players.find((p) => p.socketId === socket.id);
    if (!reporter || lastShooter.get(room.id) !== reporter.username) return;
    const winner = room.players[data.winner - 1];
    if (!winner || room.players.length < 2) return;
    room.status = "finished";
    const potted = data.pottedHistory ?? { 1: [], 2: [] };
    const scores: Record<string, number> = {};
    room.players.slice(0, 2).forEach((p, i) => {
      const list = potted[(i + 1) as 1 | 2];
      scores[p.username] = Array.isArray(list) ? Math.min(list.length, 15) : 0;
    });
    const result = issueMatchResult(room, winner.username, "win", scores);
    if (result) io.to(room.id).emit("billiards_match_result", { result });
    console.log(`🎱 Billiards game over in room ${room.id}: ${winner.username} wins`);
  });

  socket.on("billiards_ball_in_hand_move", (data) => {
    socket.to(data.roomId).emit("billiards_remote_ball_in_hand_move", data);
  });

  socket.on("billiards_ball_in_hand_confirm", (data) => {
    socket.to(data.roomId).emit("billiards_remote_ball_in_hand_confirm", data);
  });

  // Rematch sent by the Billiards client (keeps player order, unlike the shared restart_game)
  socket.on("billiards_restart", ({ roomId }) => {
    const room = rooms.get(roomId);
    if (!room || room.players.length < 2) {
      socket.emit("error", { message: "Cannot restart: Opponent has left the room." });
      return;
    }
    // Rematch only from a room member after the rack ended (see restart_game in handlers.ts)
    if (!room.players.some((p) => p.socketId === socket.id) || room.status !== "finished") return;
    room.status = "playing";
    restartBilliards(room, io);
  });

  socket.on("billiards_sync_physics", (data) => {
    socket.to(data.roomId).emit("billiards_remote_sync_physics", data);
  });
}

function startBilliards(room: Room, io: GameIO) {
  lastShooter.delete(room.id);
  beginSignedMatch(room);
  const p1 = room.players[0];
  const p2 = room.players[1];
  io.to(room.id).emit("billiards_game_started", {
    room,
    player1Id: p1.id,
    player2Id: p2.id,
  });
}

function restartBilliards(room: Room, io: GameIO) {
  io.to(room.id).emit("billiards_game_restarted");
  startBilliards(room, io);
}

export const billiardsModule: GameModule = {
  title: "Billiards",
  maxPlayers: 2,
  autoStart: true,
  start: startBilliards,
  restart: restartBilliards,
  resync(room, socket) {
    const p1 = room.players[0];
    const p2 = room.players[1];
    if (p1 && p2) {
      socket.emit("billiards_game_started", {
        room,
        player1Id: p1.id,
        player2Id: p2.id,
      });
    }
  },
  onPlayerLeave: handleBilliardsLeave,
  cleanup(roomId) {
    lastShooter.delete(roomId);
  },
  registerEvents: registerBilliardsEvents,
};
