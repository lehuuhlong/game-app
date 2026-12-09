// Billiards — physics runs on the clients; the server relays shots, tracks whose turn it is and settles forfeits.
// A rack is signed only when both clients agree: the shooter's final "settled" report names the winner and
// the opponent sends billiards_settled_ack with the winner its own rules evaluation found (the server cannot
// re-run the physics). Disagreement or silence ends the rack without a result.

import { guardTimer } from "../core/guardHandlers";
import type { Room } from "../types";
import type { GameIO, GameSocket } from "../core/types";
import { rooms } from "../core/rooms";
import { castRematchVote } from "../core/rematch";
import type { GameModule } from "./types";
import { beginSignedMatch, issueMatchResult } from "../core/matchSignature";

/** The opponent must confirm a winning report within this time, or nothing is signed. */
const CONFIRM_TIMEOUT_MS = 10_000;
/** Minimum gap between two rematch requests of a room. */
const RESTART_COOLDOWN_MS = 2_000;

interface PendingWin {
  /** Seat number (1 or 2) of the player who reported the final shot. */
  reporterSeat: 1 | 2;
  winner: 1 | 2;
  scores: Record<string, number>;
  timer: NodeJS.Timeout;
}

interface BilliardsState {
  /** Seat number (1 or 2) allowed to shoot next: seat 1 breaks, then the seat each settled report names. */
  turn: 1 | 2;
  /** A shot was fired and its settled report has not arrived yet. */
  shotInFlight: boolean;
  pending: PendingWin | null;
  lastRestartAt: number;
}

const billiardsStates = new Map<string, BilliardsState>();

function clearPending(st: BilliardsState) {
  if (st.pending) clearTimeout(st.pending.timer);
  st.pending = null;
}

/** The billiards room and the sender's seat (1 or 2) for a relayed event, or null for anyone else. */
function seatedIn(socket: GameSocket, data: unknown) {
  const roomId = (data as { roomId?: unknown } | null)?.roomId;
  if (typeof roomId !== "string") return null;
  const room = rooms.get(roomId);
  if (!room || room.gameType !== "billiards" || room.status !== "playing") return null;
  const index = room.players.findIndex((p) => p.socketId === socket.id);
  if (index < 0 || index > 1) return null;
  return { room, seat: (index + 1) as 1 | 2, state: billiardsStates.get(room.id) };
}

// ── Leave / disconnect: the remaining player wins ─────────────────

function handleBilliardsLeave(room: Room, socket: GameSocket, io: GameIO) {
  const roomId = room.id;
  const leavingPlayer = room.players.find((p) => p.socketId === socket.id);
  const stayingPlayer = room.players.find((p) => p.socketId !== socket.id);

  if (leavingPlayer && stayingPlayer) {
    const st = billiardsStates.get(roomId);
    if (st) clearPending(st);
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

/** No agreed winner: end the rack without a signed result, so both players can start a rematch. */
function finishUnconfirmed(roomId: string, io: GameIO) {
  const room = rooms.get(roomId);
  if (!room || room.gameType !== "billiards" || room.status !== "playing") return;
  room.status = "finished";
  io.to(roomId).emit("billiards_unconfirmed", { roomId });
}

// ── Socket events (relayed to the opponent) ───────────────────────

function registerBilliardsEvents(socket: GameSocket, io: GameIO) {
  socket.on("billiards_aim", (data) => {
    const ctx = seatedIn(socket, data);
    if (!ctx) return;
    socket.to(ctx.room.id).emit("billiards_remote_aim", data);
  });

  socket.on("billiards_shoot", (data) => {
    const ctx = seatedIn(socket, data);
    if (!ctx || !ctx.state) return;
    // Only the player on turn shoots, and not while a winning report waits for confirmation
    if (ctx.seat !== ctx.state.turn || ctx.state.pending) return;
    ctx.state.shotInFlight = true;
    socket.to(ctx.room.id).emit("billiards_remote_shoot", data);
  });

  socket.on("billiards_settled", (data) => {
    const ctx = seatedIn(socket, data);
    if (!ctx || !ctx.state) return;
    const { room, seat, state } = ctx;
    // Only the shooter of the shot in flight reports its outcome
    if (seat !== state.turn || !state.shotInFlight || state.pending) return;
    if (data.currentPlayer !== 1 && data.currentPlayer !== 2) return;
    state.shotInFlight = false;
    state.turn = data.currentPlayer;
    socket.to(room.id).emit("billiards_remote_settled", data);

    if (data.winner !== 1 && data.winner !== 2) return;
    if (room.players.length < 2) return;
    // The rack ended: wait for the opponent's confirmation before signing anything
    const potted = data.pottedHistory ?? { 1: [], 2: [] };
    const scores: Record<string, number> = {};
    room.players.slice(0, 2).forEach((p, i) => {
      const list = potted[(i + 1) as 1 | 2];
      scores[p.username] = Array.isArray(list) ? Math.min(list.length, 15) : 0;
    });
    const roomId = room.id;
    const timer = setTimeout(guardTimer("billiards result confirmation", () => {
      const st = billiardsStates.get(roomId);
      if (st?.pending?.timer !== timer) return;
      st.pending = null;
      console.log(`⚠️ Billiards [${roomId}]: the winning report was not confirmed in time`);
      finishUnconfirmed(roomId, io);
    }, roomId), CONFIRM_TIMEOUT_MS);
    state.pending = { reporterSeat: seat, winner: data.winner, scores, timer };
  });

  // The opponent of the shooter confirms the winner it was told about
  socket.on("billiards_settled_ack", (data) => {
    const ctx = seatedIn(socket, data);
    if (!ctx?.state?.pending || (data.winner !== null && data.winner !== 1 && data.winner !== 2)) return;
    const { room, seat, state } = ctx;
    const pending = state.pending!;
    if (seat === pending.reporterSeat) return;
    if ((data.winner ?? null) !== pending.winner) {
      // The two clients disagree: sign nothing
      clearPending(state);
      console.log(`⚠️ Billiards [${room.id}]: clients disagree on the winner`);
      finishUnconfirmed(room.id, io);
      return;
    }
    const winner = room.players[pending.winner - 1];
    const scores = pending.scores;
    clearPending(state);
    if (!winner || room.players.length < 2) return;
    room.status = "finished";
    const result = issueMatchResult(room, winner.username, "win", scores);
    if (result) io.to(room.id).emit("billiards_match_result", { result });
    console.log(`🎱 Billiards game over in room ${room.id}: ${winner.username} wins`);
  });

  socket.on("billiards_ball_in_hand_move", (data) => {
    const ctx = seatedIn(socket, data);
    if (!ctx) return;
    socket.to(ctx.room.id).emit("billiards_remote_ball_in_hand_move", data);
  });

  socket.on("billiards_ball_in_hand_confirm", (data) => {
    const ctx = seatedIn(socket, data);
    if (!ctx) return;
    socket.to(ctx.room.id).emit("billiards_remote_ball_in_hand_confirm", data);
  });

  // Rematch sent by the Billiards client (keeps player order, unlike the shared restart_game)
  socket.on("billiards_restart", ({ roomId }) => {
    if (typeof roomId !== "string") return;
    const room = rooms.get(roomId);
    // Only a billiards room: this event must never reopen another game's finished room
    if (!room || room.gameType !== "billiards") return;
    if (room.players.length < 2) {
      socket.emit("error", { message: "Cannot restart: Opponent has left the room." });
      return;
    }
    // Rematch only from a room member after the rack ended (see restart_game in handlers.ts)
    if (!room.players.some((p) => p.socketId === socket.id) || room.status !== "finished") return;
    const st = billiardsStates.get(room.id);
    const now = Date.now();
    if (st && now - st.lastRestartAt < RESTART_COOLDOWN_MS) return;
    // Both players must ask before the rack restarts
    const voter = room.players.find((p) => p.socketId === socket.id)!;
    if (!castRematchVote(room, voter.id, io)) return;
    room.status = "playing";
    restartBilliards(room, io);
  });

  socket.on("billiards_sync_physics", (data) => {
    const ctx = seatedIn(socket, data);
    if (!ctx) return;
    socket.to(ctx.room.id).emit("billiards_remote_sync_physics", data);
  });
}

function startBilliards(room: Room, io: GameIO) {
  const previous = billiardsStates.get(room.id);
  if (previous) clearPending(previous);
  billiardsStates.set(room.id, { turn: 1, shotInFlight: false, pending: null, lastRestartAt: Date.now() });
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
  noSeatGrace: true,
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
    const st = billiardsStates.get(roomId);
    if (st) clearPending(st);
    billiardsStates.delete(roomId);
  },
  registerEvents: registerBilliardsEvents,
};
