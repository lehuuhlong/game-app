// Billiards — physics runs on the clients; the server relays shots and settles forfeits.

import type { Room } from "../types";
import type { GameIO, GameSocket } from "../core/types";
import { rooms } from "../core/rooms";
import type { GameModule } from "./types";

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
    socket.to(data.roomId).emit("billiards_remote_shoot", data);
  });

  socket.on("billiards_settled", (data) => {
    socket.to(data.roomId).emit("billiards_remote_settled", data);
  });

  socket.on("billiards_ball_in_hand_move", (data) => {
    socket.to(data.roomId).emit("billiards_remote_ball_in_hand_move", data);
  });

  socket.on("billiards_ball_in_hand_confirm", (data) => {
    socket.to(data.roomId).emit("billiards_remote_ball_in_hand_confirm", data);
  });

  socket.on("billiards_restart", ({ roomId }) => {
    const room = rooms.get(roomId);
    if (!room || room.players.length < 2) {
      socket.emit("error", { message: "Cannot restart: Opponent has left the room." });
      return;
    }
    room.status = "playing";
    io.to(roomId).emit("billiards_game_restarted");
    io.to(roomId).emit("billiards_game_started", {
      room,
      player1Id: room.players[0].id,
      player2Id: room.players[1].id,
    });
  });

  socket.on("billiards_sync_physics", (data) => {
    socket.to(data.roomId).emit("billiards_remote_sync_physics", data);
  });
}

function startBilliards(room: Room, io: GameIO) {
  const p1 = room.players[0];
  const p2 = room.players[1];
  io.to(room.id).emit("billiards_game_started", {
    room,
    player1Id: p1.id,
    player2Id: p2.id,
  });
}

export const billiardsModule: GameModule = {
  // No lobby title: the lobby list falls back to the raw game id ("billiards")
  maxPlayers: 2,
  autoStart: true,
  start: startBilliards,
  restart(room, io) {
    io.to(room.id).emit("billiards_game_restarted");
    startBilliards(room, io);
  },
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
  cleanup() {
    // No server-side state
  },
  registerEvents: registerBilliardsEvents,
};
