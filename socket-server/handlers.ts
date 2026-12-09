// Socket.io core: room lifecycle shared by every multiplayer game.
// Game-specific state and events live in games/<id>.ts (see games/types.ts → GameModule).

import { guardSocketHandlers, guardTimer, onRoomFailure } from "./core/guardHandlers";
import type { GameType } from "./types";
import type { GameIO, GameSocket } from "./core/types";
import {
  rooms,
  seatOwners,
  ROOM_START_TIMEOUT_MS,
  startRoomStartTimer,
  clearRoomStartTimer,
} from "./core/rooms";
import { getActiveLobbies } from "./core/lobbies";
import { forgetSignedMatch } from "./core/matchSignature";
import { castRematchVote, clearRematchVotes } from "./core/rematch";
import { ALL_GAME_MODULES, getGameModule, getMaxPlayers } from "./games";
import type { GameEventContext } from "./games/types";
import { authenticateSocket, guestName } from "./core/socketAuth";
import { claimRoomCreation } from "./core/roomLimits";
import { isDraining, isClosing, DRAINING_MESSAGE } from "./core/shutdown";
import { dropSpectators, startSpectating, stopSpectating } from "./core/spectators";
import {
  chatPing,
  declineInvite,
  forgetChatPings,
  playerSocketCount,
  schedulePresence,
  sendInvite,
  trackConnect,
  trackDisconnect,
  watchFriends,
} from "./core/presence";

/** Per-socket event budget: a burst of EVENT_BURST, refilled at EVENTS_PER_SECOND. */
const EVENT_BURST = 120;
const EVENTS_PER_SECOND = 40;
/** Rooms one socket may create per minute. */
const ROOMS_PER_MINUTE = 6;
const ROOM_ID = /^[A-Za-z0-9_-]{1,64}$/;
/** How long a disconnected player's seat is held in a running match before it is forfeited. */
const RECONNECT_GRACE_MS = 20_000;

/** Seats held after a disconnect: roomId -> playerId -> forfeit timer. */
const graceTimers = new Map<string, Map<string, ReturnType<typeof setTimeout>>>();

function clearGrace(roomId: string, playerId?: string) {
  const timers = graceTimers.get(roomId);
  if (!timers) return;
  const ids = playerId ? [playerId] : [...timers.keys()];
  for (const id of ids) {
    const t = timers.get(id);
    if (t) clearTimeout(t);
    timers.delete(id);
  }
  if (timers.size === 0) graceTimers.delete(roomId);
}

/** The open-room list changed: send it to everyone, and push friends' presence changes. */
function broadcastLobbies(io: GameIO) {
  io.emit("active_lobbies" as any, getActiveLobbies());
  schedulePresence(io);
}

/** Drop a room together with every game's per-room state and timers. */
function destroyRoom(roomId: string, io: GameIO) {
  dropSpectators(roomId, io);
  rooms.delete(roomId);
  for (const mod of ALL_GAME_MODULES) mod.cleanup(roomId);
  forgetSignedMatch(roomId);
  clearRoomStartTimer(roomId);
  clearGrace(roomId);
  clearRematchVotes(roomId);
}

/** Message for a room cancelled after a server error (`errors.matchCancelledError` on the client). */
const ROOM_FAILED_MESSAGE = "This match was cancelled after a server error.";

/**
 * One of a room's timers threw (core/guardHandlers.ts guardTimer): its state may be half-updated,
 * so cancel that room alone. Nobody is awarded a result, the seats are freed and spectators leave.
 */
function cancelFailedRoom(roomId: string, io: GameIO) {
  const room = rooms.get(roomId);
  if (!room) return;
  console.log(`🧯 Room ${roomId} [${room.gameType}] cancelled after a server error.`);
  // room_expired: every online game stops its clocks and returns to the lobby with the message.
  io.to(roomId).emit("room_expired", { roomId, message: ROOM_FAILED_MESSAGE });
  const socketRoom = io.sockets.adapter.rooms.get(roomId);
  if (socketRoom) {
    for (const socketId of Array.from(socketRoom)) {
      const s = io.sockets.sockets.get(socketId);
      if (s && s.data.currentRoom === roomId) {
        s.leave(roomId);
        s.data.currentRoom = null;
      }
    }
  }
  destroyRoom(roomId, io);
  broadcastLobbies(io);
}

function handleRoomExpired(roomId: string, io: GameIO) {
  clearRoomStartTimer(roomId);
  const room = rooms.get(roomId);
  if (!room) return;

  // Only expire if room is still in waiting state
  if (room.status !== "waiting") return;

  console.log(`⏰ Room ${roomId} [${room.gameType}] expired and deleted (not started within 3 minutes).`);

  // Notify players in the room
  io.to(roomId).emit("room_expired", {
    roomId,
    message: "Room expired: Game was not started within 3 minutes.",
  });
  io.to(roomId).emit("error", {
    message: "Room expired: Game was not started within 3 minutes.",
  });

  // Make all sockets in that room leave
  const socketRoom = io.sockets.adapter.rooms.get(roomId);
  if (socketRoom) {
    for (const socketId of Array.from(socketRoom)) {
      const s = io.sockets.sockets.get(socketId);
      if (s) {
        s.leave(roomId);
        s.data.currentRoom = null;
      }
    }
  }

  // Cleanup room and game states
  destroyRoom(roomId, io);

  // Broadcast updated active lobbies
  broadcastLobbies(io);
}

// ── Main handler registration ────────────────────────────────────

export function registerSocketHandlers(io: GameIO): void {
  const ctx: GameEventContext = {
    broadcastLobbies: () => broadcastLobbies(io),
  };

  // Every socket carries its identity (signed-in account or guest) from the handshake.
  io.use(authenticateSocket);
  // A room timer that throws cancels only its own room (core/guardHandlers.ts).
  onRoomFailure((roomId) => cancelFailedRoom(roomId, io));

  io.on("connection", (socket) => {
    // Before any listener is added: every socket.on below (and in the game modules) fails locally.
    guardSocketHandlers(socket);
    console.log(`🔌 Client connected: ${socket.id}`);
    trackConnect(socket, io);
    io.emit("online_players_count", playerSocketCount(io));
    socket.emit("active_lobbies" as any, getActiveLobbies());

    // Every event except get_active_lobbies carries an object payload. Handlers destructure it, so
    // drop malformed packets here, before any game logic sees them (a throw in a listener is only
    // logged by guardSocketHandlers, but it may stop the handler half-way through a room update).
    // Token bucket per socket: a flood of events (or rooms) from one client is dropped.
    let tokens = EVENT_BURST;
    let refilledAt = Date.now();
    let warned = false;
    const roomsCreatedAt: number[] = [];
    socket.use(([event, payload], next) => {
      const now = Date.now();
      tokens = Math.min(EVENT_BURST, tokens + ((now - refilledAt) / 1000) * EVENTS_PER_SECOND);
      refilledAt = now;
      if (tokens < 1) {
        if (!warned) {
          warned = true;
          console.log(`⚠️ Rate limited ${socket.id}: too many events`);
        }
        return;
      }
      tokens -= 1;
      warned = false;
      if (event === "get_active_lobbies") return next();
      if (!payload || typeof payload !== "object") {
        console.log(`⚠️ Dropped "${event}" from ${socket.id}: missing or invalid payload`);
        return;
      }
      next();
    });

    socket.on("get_active_lobbies" as any, () => {
      socket.emit("active_lobbies" as any, getActiveLobbies());
    });

    // ── Join Room ────────────────────────────────────────────────
    socket.on("join_room", ({ roomId, gameType, username: requestedName, action, language, words }: any) => {
      if (socket.data.presenceSocket) return;
      if (typeof roomId !== "string" || !ROOM_ID.test(roomId) || typeof gameType !== "string" || !getGameModule(gameType)) {
        socket.emit("error", { message: "Room not found." });
        return;
      }
      // Signed-in players are their account (name and id from the handshake token); guests
      // choose a name but never carry a userId, so no result is ever credited to an account
      // for them. Any userId in the payload is ignored.
      // Taking a seat ends watching (a spectator who joins the room becomes a player).
      if (socket.data.spectating) stopSpectating(socket, io);
      const account = socket.data.account ?? null;
      const username = account ? account.username : guestName(requestedName);
      const userId = account?.userId;
      const identity = socket.data.identity ?? `g:socket:${socket.id}`;

      // One seat per socket: asking for another room leaves the current one first. Otherwise
      // repeated "Create room" clicks queued during a slow connect each left a ghost room behind.
      const previousRoom = socket.data.currentRoom;
      if (previousRoom && previousRoom !== roomId) handleLeaveRoom(socket, previousRoom, io);

      let room = rooms.get(roomId);

      if (!room) {
        if (action === "join") {
          socket.emit("error", { message: "Room not found." });
          console.log(`⚠️ Join failed: Room ${roomId} does not exist (user: ${username}, game: ${gameType})`);
          return;
        }
        // Shutting down: new rooms belong on the next server, which takes the next connection.
        if (isDraining()) {
          socket.emit("error", { message: DRAINING_MESSAGE });
          return;
        }
        const now = Date.now();
        while (roomsCreatedAt.length && now - roomsCreatedAt[0] > 60_000) roomsCreatedAt.shift();
        if (roomsCreatedAt.length >= ROOMS_PER_MINUTE) {
          socket.emit("error", { message: "Too many rooms created. Please wait a minute." });
          return;
        }
        const capped = claimRoomCreation(socket);
        if (capped) {
          socket.emit("error", { message: capped });
          return;
        }
        roomsCreatedAt.push(now);

        room = {
          id: roomId,
          gameType: gameType as GameType,
          players: [],
          status: "waiting",
          createdAt: new Date(),
          language: gameType === "wordchain" ? (language === "vi" ? "vi" : "en") : undefined,
        };
        getGameModule(gameType)?.configureRoom?.(room, { words });
        rooms.set(roomId, room);
        startRoomStartTimer(roomId, () => handleRoomExpired(roomId, io));
        const maxPlayers = getMaxPlayers(gameType);
        console.log(`🏠 Room created: ${roomId} [${gameType}] (max: ${maxPlayers}${room.language ? `, lang: ${room.language}` : ""})`);
      } else {
        // Validate that the requested game type matches the existing room's game type
        if (room.gameType !== gameType) {
          socket.emit("error", { message: "Room not found." });
          console.log(`⚠️ Join failed: Room ${roomId} is for '${room.gameType}', not '${gameType}' (user: ${username})`);
          return;
        }
      }

      const mod = getGameModule(room.gameType);

      // A seat is reclaimed (same socket, or a new socket of the same account / guest browser)
      // only by its owner: knowing a player's name is not enough to take their place.
      const existingPlayer = room.players.find(
        (p) => p.socketId === socket.id || seatOwners.get(p) === identity
      );

      if (!existingPlayer && room.players.some((p) => p.username === username)) {
        socket.emit("error", { message: "A player with this name is already in the room." });
        console.log(`⚠️ Join failed: name ${username} already in room ${roomId}`);
        return;
      }

      socket.data.username = username;
      socket.data.userId = userId;
      socket.data.currentRoom = roomId;

      if (existingPlayer) {
        existingPlayer.socketId = socket.id;
        socket.join(roomId);
        // Back inside the grace window: the seat is kept and the opponent is told
        const wasAway = graceTimers.get(roomId)?.has(existingPlayer.id);
        clearGrace(roomId, existingPlayer.id);
        socket.emit("room_joined", { room, playerId: existingPlayer.id });
        if (wasAway) socket.to(roomId).emit("player_reconnected", { roomId, playerId: existingPlayer.id });

        // If game is playing, re-send game state so player is synced!
        if (room.status === "playing") {
          mod?.resync(room, socket, io);
        }
        return;
      }

      const maxPlayers = getMaxPlayers(room.gameType);

      // Check if room is already full
      if (room.players.length >= maxPlayers) {
        socket.emit("error", { message: "Room is full." });
        console.log(`⚠️ Join failed: Room ${roomId} is full (${room.players.length}/${maxPlayers}) (user: ${username})`);
        return;
      }

      // Check if game has already started (cannot join midway)
      if (room.status !== "waiting") {
        socket.emit("error", { message: "Game has already started in this room." });
        console.log(`⚠️ Join failed: Room ${roomId} has already started (${room.status}) (user: ${username})`);
        return;
      }

      const player = {
        id: `player_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        username,
        userId: userId || undefined,
        socketId: socket.id,
      };

      seatOwners.set(player, identity);
      room.players.push(player);
      socket.join(roomId);

      socket.emit("room_joined", { room, playerId: player.id });
      socket.to(roomId).emit("player_joined", { player, room });

      console.log(`👤 ${username} joined room ${roomId} (${room.players.length}/${maxPlayers}) [${room.gameType}]`);

      // Auto-start when 2 players (games with a host-triggered start opt out)
      if (room.players.length === 2 && (mod?.autoStart ?? true)) {
        room.status = "playing";
        clearRematchVotes(roomId);
        clearRoomStartTimer(roomId);
        mod?.start(room, io);
        console.log(`🎮 Game started in room ${roomId}`);
      }

      broadcastLobbies(io);
    });

    // ── Spectators ───────────────────────────────────────────────
    socket.on("spectate_room", ({ roomId, gameType }) => {
      if (typeof roomId !== "string" || !ROOM_ID.test(roomId) || typeof gameType !== "string") {
        socket.emit("spectate_error", { message: "Room not found." });
        return;
      }
      // Already playing somewhere: a player's socket does not double as a spectator.
      if (socket.data.currentRoom) {
        socket.emit("spectate_error", { message: "Leave your own room to watch another match." });
        return;
      }
      const error = startSpectating(socket, io, roomId, gameType);
      if (error) socket.emit("spectate_error", { message: error });
      else broadcastLobbies(io);
    });

    socket.on("stop_spectating", () => {
      if (!socket.data.spectating) return;
      stopSpectating(socket, io);
      broadcastLobbies(io);
    });

    // ── Friends: presence and invitations ────────────────────────
    socket.on("presence_watch", ({ token }) => {
      if (!socket.data.presenceSocket) return;
      watchFriends(socket, io, token);
    });

    socket.on("room_invite", ({ toUserId, roomId }) => {
      if (!socket.data.presenceSocket) return;
      const error = sendInvite(socket, io, toUserId, roomId);
      socket.emit("room_invite_result", {
        toUserId: typeof toUserId === "string" ? toUserId : "",
        ok: !error,
        ...(error ? { message: error } : {}),
      });
    });

    socket.on("room_invite_decline", ({ inviteId }) => {
      if (!socket.data.presenceSocket) return;
      declineInvite(socket, io, inviteId);
    });

    // ── Friends: chat (the web app stores the messages; this only wakes the other tabs) ──
    socket.on("chat_ping", (data) => {
      if (!socket.data.presenceSocket) return;
      chatPing(socket, io, data?.toUserId);
    });

    // ── Per-game events ──────────────────────────────────────────
    for (const gameModule of ALL_GAME_MODULES) {
      gameModule.registerEvents(socket, io, ctx);
    }

    // ══════════════════════════════════════════════════════════════
    //  SHARED EVENTS
    // ══════════════════════════════════════════════════════════════

    socket.on("restart_game", ({ roomId }) => {
      const room = rooms.get(roomId);
      if (!room) return;

      if (room.players.length < 2) {
        socket.emit("error", { message: "Waiting for opponent to join..." });
        return;
      }

      // Rematch only from a room member after the match ended: a restart mid-match would let a
      // player about to lose wipe the game before its result is signed
      if (!room.players.some((p) => p.socketId === socket.id) || room.status !== "finished") return;

      // Prevent double restart (checked before the vote so a completing vote is never swallowed)
      const now = Date.now();
      if ((room as any).lastRestart && now - (room as any).lastRestart < 2000) {
        return;
      }

      // Every seated player must ask for the rematch; the vote is shown to the room
      const voter = room.players.find((p) => p.socketId === socket.id)!;
      if (!castRematchVote(room, voter.id, io)) return;
      (room as any).lastRestart = now;

      room.status = "playing";
      clearRematchVotes(roomId);
      clearRoomStartTimer(roomId);
      // Rotate players so they alternate who goes first
      if (room.players.length === 2) {
        room.players.reverse();
      } else if (room.players.length > 2) {
        const first = room.players.shift()!;
        room.players.push(first);
      }

      const mod = getGameModule(room.gameType);
      if (mod?.restart) {
        mod.restart(room, io);
      } else {
        mod?.start(room, io);
      }

      console.log(`🔄 Game restarted in room ${roomId}`);
    });

    socket.on("match_saved", ({ roomId, users, round }: any) => {
      // Only a seated player relays the saved stats to the others in the room (anyone else
      // could push made-up profiles into the players' pages).
      const room = typeof roomId === "string" ? rooms.get(roomId) : undefined;
      if (!room || !room.players.some((p) => p.socketId === socket.id)) return;
      socket.to(roomId).emit("match_saved", {
        users: Array.isArray(users) ? users.slice(0, 6) : [],
        round: typeof round === "number" && Number.isFinite(round) ? round : undefined,
      });
      console.log(`📊 Match stats synced for room ${roomId}`);
    });

    socket.on("leave_room", ({ roomId }) => {
      handleLeaveRoom(socket, roomId, io);
    });

    socket.on("disconnect", () => {
      console.log(`🔌 Client disconnected: ${socket.id}`);
      trackDisconnect(socket, io);
      if (socket.data.account?.userId) forgetChatPings(socket.data.account.userId);
      io.emit("online_players_count", playerSocketCount(io));
      if (socket.data.spectating) {
        stopSpectating(socket, io);
        broadcastLobbies(io);
      }
      const roomId = socket.data.currentRoom;
      // Shutting down: the server dropped the connection, the player did not leave (no forfeit).
      if (!roomId || isClosing()) return;
      const room = rooms.get(roomId);
      const seat = room?.players.find((p) => p.socketId === socket.id);
      // A running match holds the seat for a grace period (refresh, network blip). Only a seat
      // with a stable owner (account or guest clientId) can be reclaimed; otherwise leave now.
      const owner = seat ? seatOwners.get(seat) : undefined;
      if (room && seat && room.status === "playing" && owner && !owner.startsWith("g:socket:") && !getGameModule(room.gameType)?.noSeatGrace) {
        const timers = graceTimers.get(roomId) ?? new Map();
        graceTimers.set(roomId, timers);
        const existing = timers.get(seat.id);
        if (existing) clearTimeout(existing);
        timers.set(
          seat.id,
          setTimeout(guardTimer("reconnect grace", () => {
            clearGrace(roomId, seat.id);
            const current = rooms.get(roomId);
            // Reclaimed with a new socket meanwhile: nothing to forfeit
            if (!current || seat.socketId !== socket.id) return;
            handleLeaveRoom(socket, roomId, io);
          }, roomId), RECONNECT_GRACE_MS)
        );
        socket.to(roomId).emit("player_disconnected", { roomId, playerId: seat.id, graceMs: RECONNECT_GRACE_MS });
        return;
      }
      handleLeaveRoom(socket, roomId, io);
    });
  });

  // Cleanup stale empty rooms every minute
  setInterval(guardTimer("stale room sweep", () => {
    const now = Date.now();
    for (const [id, room] of rooms) {
      if (
        room.status === "waiting" &&
        now - room.createdAt.getTime() >= ROOM_START_TIMEOUT_MS
      ) {
        handleRoomExpired(id, io);
        continue;
      }

      if (
        room.players.length === 0 &&
        now - room.createdAt.getTime() > 5 * 60 * 1000
      ) {
        destroyRoom(id, io);
        console.log(`🧹 Cleaned up stale room: ${id}`);
      }
    }
    broadcastLobbies(io);
  }), 60_000);

  // Matches end inside the game modules (no lobby broadcast): catch those presence changes too.
  setInterval(guardTimer("presence tick", () => schedulePresence(io)), 5_000);
}

function handleLeaveRoom(socket: GameSocket, roomId: string, io: GameIO) {
  if (typeof roomId !== "string") return;
  socket.leave(roomId);
  if (socket.data.currentRoom === roomId) socket.data.currentRoom = null;
  const room = rooms.get(roomId);
  if (!room) return;
  // Only a seated player leaves a match: a socket without a seat here (an outsider naming the
  // room, or a player's old socket after they reconnected) must not end it.
  if (!room.players.some((p) => p.socketId === socket.id)) return;

  const mod = getGameModule(room.gameType);

  // Let the game settle a match in progress (forfeit, pass the turn, ...)
  if (room.status === "playing") {
    mod?.onPlayerLeave(room, socket, io);
  }

  const leaver = room.players.find((p) => p.socketId === socket.id);
  if (leaver) clearGrace(roomId, leaver.id);
  clearRematchVotes(roomId);
  room.players = room.players.filter((p) => p.socketId !== socket.id);
  console.log(
    `👤 ${socket.data.username || socket.id} left room ${roomId} (${room.players.length} remaining)`
  );

  if (room.players.length === 0) {
    destroyRoom(roomId, io);
  } else {
    // Only mark the room finished if a match was in progress and the game does not continue without the leaver
    if (room.status === "playing" && !mod?.continuesWithoutLeaver) {
      room.status = "finished";
    }
    socket.to(roomId).emit("player_left", { playerId: socket.id, room });
  }

  broadcastLobbies(io);
}
