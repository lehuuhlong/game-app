// Battleship — server-authoritative room logic.

import { guardTimer } from "../core/guardHandlers";
import type { BattleshipGameState, ShipPlacement, ShipType, Room } from "../types";
import type { GameIO, GameSocket } from "../core/types";
import { rooms } from "../core/rooms";
import type { GameModule } from "./types";
import { beginSignedMatch, issueMatchResult } from "../core/matchSignature";

/** Mirrors src/games/battleship/types.ts (GRID_SIZE, SHIPS_CONFIG). */
const GRID_SIZE = 10;
const FLEET: Record<ShipType, number> = { carrier: 5, battleship: 4, cruiser: 3, submarine: 3, destroyer: 2 };

/** Both players must submit a fleet within this long, or the one who did not loses. */
const BS_PLACEMENT_MS = 120_000;
/** The player on turn must fire within this long, or loses. */
const BS_SHOT_MS = 60_000;

const bsStates = new Map<string, BattleshipGameState>();
/** Server-side placement / shot deadline per room (one timer at a time). */
const bsTimers = new Map<string, NodeJS.Timeout>();
/** Epoch ms when the current deadline expires (sent to the clients). */
const bsDeadlines = new Map<string, number>();

function clearBSTimer(roomId: string) {
  const t = bsTimers.get(roomId);
  if (t) clearTimeout(t);
  bsTimers.delete(roomId);
  bsDeadlines.delete(roomId);
}

/** Starts the deadline for the current phase; on expiry the staller loses through the normal end path. */
function armBSTimer(room: Room, state: BattleshipGameState, io: GameIO) {
  clearBSTimer(room.id);
  if (state.phase === "finished") return;
  const phase = state.phase;
  const turn = state.currentTurnPlayerId;
  const ms = phase === "placement" ? BS_PLACEMENT_MS : BS_SHOT_MS;
  bsDeadlines.set(room.id, Date.now() + ms);
  bsTimers.set(
    room.id,
    setTimeout(guardTimer("battleship turn clock", () => {
      bsTimers.delete(room.id);
      bsDeadlines.delete(room.id);
      // Same match, still running, same phase and turn
      if (bsStates.get(room.id) !== state || room.status !== "playing") return;
      if (state.phase !== phase || state.currentTurnPlayerId !== turn) return;
      finishBSOnTime(room, state, io);
    }, room.id), ms),
  );
}

/** Ends the game by timeout: whoever has not submitted a fleet (placement) or is on turn (battle) loses. */
function finishBSOnTime(room: Room, state: BattleshipGameState, io: GameIO) {
  clearBSTimer(room.id);
  // Never sign a second result for a game that already has one
  if (state.phase === "finished") return;
  const stallers =
    state.phase === "placement"
      ? room.players.filter((p) => !state.players[p.id]?.ready)
      : room.players.filter((p) => p.id === state.currentTurnPlayerId);
  const winner = stallers.length === 1 ? room.players.find((p) => p.id !== stallers[0].id) : undefined;
  room.status = "finished";
  state.phase = "finished";
  state.winner = winner ? winner.id : null;
  state.currentTurnPlayerId = null;
  // Nobody wins when both players stalled the placement (no result is recorded)
  const result = winner ? issueMatchResult(room, winner.username, "timeout") : undefined;
  room.players.forEach((p) => {
    const other = room.players.find((x) => x.id !== p.id);
    io.to(p.socketId).emit("bs_game_over", {
      winnerId: winner ? winner.id : "",
      winnerName: winner ? winner.username : "",
      reason: "timeout",
      enemyShips: other ? state.players[other.id].ships : undefined,
      result,
    });
  });
  console.log(`⏱ Battleship timeout in room ${room.id}`);
}

// ── Battleship helpers ────────────────────────────────────────────

function createInitialBSState(p1Id: string, p2Id: string): BattleshipGameState {
  return {
    phase: "placement",
    players: {
      [p1Id]: { playerId: p1Id, ready: false, ships: [], shots: [] },
      [p2Id]: { playerId: p2Id, ready: false, ships: [], shots: [] },
    },
    currentTurnPlayerId: null,
    winner: null,
  };
}

function broadcastBSGameState(roomId: string, io: GameIO) {
  const room = rooms.get(roomId);
  const state = bsStates.get(roomId);
  if (!room || !state) return;

  room.players.forEach((p) => {
    const other = room.players.find((x) => x.id !== p.id);
    if (!other) return;
    io.to(p.socketId).emit("bs_game_state", {
      room,
      phase: state.phase,
      currentTurnPlayerId: state.currentTurnPlayerId,
      myState: state.players[p.id],
      enemyShots: state.players[other.id].shots,
      winner: state.winner,
      turnDeadline: bsDeadlines.get(roomId),
    });
  });
}

/**
 * A fleet the server accepts: exactly one of each ship, real lengths, inside the grid, no overlaps.
 * Returns clean copies (hits reset) or null. Without this a tampered client could hide its ships.
 */
function validateFleet(raw: unknown): ShipPlacement[] | null {
  if (!Array.isArray(raw) || raw.length !== Object.keys(FLEET).length) return null;
  const occupied = new Set<string>();
  const seen = new Set<ShipType>();
  const fleet: ShipPlacement[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") return null;
    const { type, x, y, vertical } = item as Record<string, unknown>;
    if (typeof type !== "string" || !(type in FLEET) || seen.has(type as ShipType)) return null;
    if (!Number.isInteger(x) || !Number.isInteger(y) || typeof vertical !== "boolean") return null;
    const length = FLEET[type as ShipType];
    const sx = x as number;
    const sy = y as number;
    if (sx < 0 || sy < 0 || (vertical ? sy + length : sx + length) > GRID_SIZE || sx >= GRID_SIZE || sy >= GRID_SIZE) return null;
    for (let i = 0; i < length; i++) {
      const key = vertical ? `${sx},${sy + i}` : `${sx + i},${sy}`;
      if (occupied.has(key)) return null;
      occupied.add(key);
    }
    seen.add(type as ShipType);
    fleet.push({ type: type as ShipType, x: sx, y: sy, vertical, length, hits: 0 });
  }
  return fleet;
}

// ── Leave / disconnect: the remaining player wins ─────────────────

function handleBattleshipLeave(room: Room, socket: GameSocket, io: GameIO) {
  const roomId = room.id;
  const state = bsStates.get(roomId);
  const leavingPlayer = room.players.find((p) => p.socketId === socket.id);
  const stayingPlayer = room.players.find((p) => p.socketId !== socket.id);

  if (state && state.phase !== "finished" && leavingPlayer && stayingPlayer) {
    clearBSTimer(roomId);
    room.status = "finished";
    state.phase = "finished";
    state.winner = stayingPlayer.id;
    const result = issueMatchResult(room, stayingPlayer.username, "disconnect");

    room.players.forEach((p) => {
      const other = room.players.find((x) => x.id !== p.id);
      io.to(p.socketId).emit("bs_game_over", {
        winnerId: stayingPlayer.id,
        winnerName: stayingPlayer.username,
        reason: "disconnect",
        enemyShips: other ? state.players[other.id].ships : undefined,
        result,
      });
    });
  }
}

// ── Socket events ─────────────────────────────────────────────────

function registerBattleshipEvents(socket: GameSocket, io: GameIO) {
  socket.on("bs_ready", ({ roomId, ships }) => {
    const room = rooms.get(roomId);
    const state = bsStates.get(roomId);
    if (!room || !state || room.status !== "playing" || state.phase !== "placement") return;

    const player = room.players.find((p) => p.socketId === socket.id);
    if (!player) return;

    const pState = state.players[player.id];
    if (pState.ready) return;

    const fleet = validateFleet(ships);
    if (!fleet) {
      socket.emit("error", { message: "Invalid fleet placement." });
      return;
    }
    pState.ships = fleet;
    pState.ready = true;

    const allReady = Object.values(state.players).every((ps) => ps.ready);
    if (allReady) {
      state.phase = "battle";
      // Randomly decide who goes first
      state.currentTurnPlayerId = room.players[Math.random() > 0.5 ? 0 : 1].id;
      armBSTimer(room, state, io);
    }

    broadcastBSGameState(roomId, io);
  });

  socket.on("bs_fire", ({ roomId, x, y }) => {
    const room = rooms.get(roomId);
    const state = bsStates.get(roomId);
    if (!room || !state || room.status !== "playing" || state.phase !== "battle") return;

    const player = room.players.find((p) => p.socketId === socket.id);
    if (!player) return;

    if (player.id !== state.currentTurnPlayerId) {
      socket.emit("error", { message: "Not your turn" });
      return;
    }

    const enemy = room.players.find((p) => p.id !== player.id);
    if (!enemy) return;

    const pState = state.players[player.id];
    const eState = state.players[enemy.id];

    if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x >= GRID_SIZE || y >= GRID_SIZE) return;

    // Check if already fired here
    if (pState.shots.find((s) => s.x === x && s.y === y)) return;

    let result: "hit" | "miss" | "sunk" = "miss";
    let hitShipType: ShipType | undefined = undefined;

    // Check hits against enemy ships
    for (const ship of eState.ships) {
      let isHit = false;
      if (ship.vertical) {
        if (x === ship.x && y >= ship.y && y < ship.y + ship.length) isHit = true;
      } else {
        if (y === ship.y && x >= ship.x && x < ship.x + ship.length) isHit = true;
      }

      if (isHit) {
        ship.hits++;
        if (ship.hits >= ship.length) {
          result = "sunk";
          hitShipType = ship.type;
        } else {
          result = "hit";
        }
        break;
      }
    }

    pState.shots.push({ x, y, result });

    // Check win condition
    const allSunk = eState.ships.every((s) => s.hits >= s.length);
    if (allSunk) {
      state.phase = "finished";
      state.winner = player.id;
      state.currentTurnPlayerId = null;
      room.status = "finished";
      clearBSTimer(roomId);

      io.to(roomId).emit("bs_fire_result", {
        x,
        y,
        result,
        shipType: hitShipType,
        nextTurnPlayerId: player.id, // Game over, but field required
        firedBy: player.id,
      });

      const signed = issueMatchResult(room, player.username, "win");
      room.players.forEach((p) => {
        const other = room.players.find((x) => x.id !== p.id);
        io.to(p.socketId).emit("bs_game_over", {
          winnerId: player.id,
          winnerName: player.username,
          reason: "win",
          enemyShips: other ? state.players[other.id].ships : undefined,
          result: signed,
        });
      });
    } else {
      // Change turn if missed, or stay turn if hit? Classic rules usually allow firing again if hit.
      // Let's implement classic rules: if hit, same player fires again.
      const nextTurnId = (result === "hit" || result === "sunk") ? player.id : enemy.id;
      state.currentTurnPlayerId = nextTurnId;
      armBSTimer(room, state, io);

      io.to(roomId).emit("bs_fire_result", {
        x,
        y,
        result,
        shipType: hitShipType,
        nextTurnPlayerId: nextTurnId,
        firedBy: player.id,
        turnDeadline: bsDeadlines.get(roomId),
      });
    }
  });
}

export const battleshipModule: GameModule = {
  title: "Battleship",
  maxPlayers: 2,
  autoStart: true,
  start(room, io) {
    const p1Id = room.players[0].id;
    const p2Id = room.players[1].id;
    const state = createInitialBSState(p1Id, p2Id);
    bsStates.set(room.id, state);
    beginSignedMatch(room);
    armBSTimer(room, state, io);
    broadcastBSGameState(room.id, io);
  },
  resync(room, _socket, io) {
    // Each player gets a personalised view, so re-broadcast to both
    broadcastBSGameState(room.id, io);
  },
  onPlayerLeave: handleBattleshipLeave,
  cleanup(roomId) {
    bsStates.delete(roomId);
    clearBSTimer(roomId);
  },
  registerEvents: registerBattleshipEvents,
};
