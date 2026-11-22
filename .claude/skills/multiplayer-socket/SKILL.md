---
name: multiplayer-socket
description: Real-time multiplayer for the Game Portal — the standalone Express + Socket.io server in socket-server/ (rooms, per-game state maps, turn validation, timers, reconnects, disconnect rules, lobby list) and the client socket pattern used by Caro/Chess/Battleship/Word Chain/Monopoly/Billiards, plus match recording and win/total stats. Use when building or fixing an online/1v1/room-code game, desync, reconnect, duplicate match or "phòng chơi", "chơi online", "socket" issues.
argument-hint: <game-id> [feature or bug]
---

# Multiplayer with Socket.io

Request: $ARGUMENTS

## Topology

- `socket-server/` — Express + Socket.io (port `4000`, CORS `CLIENT_ORIGIN`, `GET /health`, `/stats`, `/lobbies`). Dev: `cd socket-server && npm run dev` (tsx watch). Type-check: `cd socket-server && npx tsc --noEmit`. Deployed separately (Railway). All game logic is in one file, `handlers.ts` (~3.2k lines); board data in `src/data/`.
- Next client connects with `io(process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:4000', { transports: ['websocket', 'polling'] })`.
- Types are **duplicated**: `socket-server/types.ts` ⇄ `src/types/socket.ts`. Change both in the same edit.
- State is in memory (`rooms` + one `Map` per game). A server restart drops every room.

## Room lifecycle (server, `registerSocketHandlers`)

1. `join_room { roomId, gameType, username, userId, action: 'create' | 'join', language? }`
   - `join` on a missing room → `error: "Room not found."`; mismatched `gameType` → same error.
   - Same `username` (or socket) re-joining = **reconnect**: update `socketId`, then re-emit the current game state (`*_game_started`) to that socket only.
   - Capacity 2 (Monopoly 4). Joining a started room → `"Game has already started in this room."`
   - Waiting rooms expire after 3 min (`room_expired`); empty rooms are swept every 60 s.
2. Auto-start when the 2nd player joins (Monopoly: host sends `mp_start_game`) → create state → `io.to(roomId).emit('<prefix>_game_started', …)`.
3. Game events validate, mutate state, then broadcast **copies** (`{ ...state }`).
4. `restart_game` rebuilds state; `leave_room` / `disconnect` → `handleLeaveRoom()` applies the per-game forfeit rule.
5. `io.emit('active_lobbies', getActiveLobbies())` after membership changes; `online_players_count` on connect/disconnect.

## Adding a multiplayer game — server checklist (`socket-server/handlers.ts`)

1. `const <id>States = new Map<string, <Pascal>GameState>();` + `createInitial<Pascal>State()`.
2. `join_room` auto-start branch (`else if (room.gameType === "<id>")`).
3. `join_room` reconnect branch: re-send state to the reconnecting socket.
4. Event handlers named `<prefix>_<verb>` (existing prefixes: `wc_`, `bs_`, `mp_`, `chess_`, `billiards_`); every payload carries `roomId`.
5. `restart_game` branch.
6. `handleLeaveRoom`: what happens when a player leaves mid-game (usually the other player wins: emit `<prefix>_game_over` with `reason: "disconnect"`).
7. Delete `<id>States` (and clear its timers) in **both** `handleRoomExpired` and the 60 s stale-room sweep.
8. Types in both type files: `GameType` union, state interfaces, client→server and server→client event signatures.
9. If max players ≠ 2, update both `maxPlayers` expressions in `join_room`.

## Server-authoritative rules (do this in new code)

- Identify the actor from the **socket**, not the payload: find the player by `socket.id` in `room.players` and check it is their turn. (Caro's `make_move` trusts `move.player` from the client and its win check + turn timer run on the clients — known weaknesses; don't copy them.)
- Validate bounds, phase and state before mutating; reply `socket.emit('error', { message })` on rejection.
- Decide winners on the server when possible (Chess uses chess.js server-side). Turn timers belong on the server (`wcTimers` pattern), cleared on every exit path.
- Hidden information is sent per socket, never broadcast (`broadcastBSGameState` sends each player only their own fleet).

## Client pattern (see `src/games/caro/GameCaro.tsx`)

- Lazy socket in a ref (`getSocket()`); `setupSocket(socket)` first calls `.off()` for every event it registers, then `.on()` — prevents duplicate listeners on re-join.
- Socket callbacks are registered once, so read live values through refs (`userRef`, `boardRef`, `mySymbolRef`, `refreshUserRef`) updated alongside state.
- Require login before joining (`if (!user) { setShowLogin(true); return; }`); room codes: 6 uppercase chars.
- Screens: `lobby → waiting → playing → finished`; handle `room_expired`, `player_left`, `error`.
- Unmount cleanup: clear timers, `socket.disconnect()`, null the ref.
- Optimistic UI must reconcile with the server result (Battleship `localShotsRef`).

## Recording the match (exactly once)

- Winner (or the host on a draw) POSTs `/api/matches` with both players and `gameData: { roomId, moves, winner, reason }`.
- The loser arms a 6 s fallback timer that submits only if no `match_saved` arrived (winner closed the tab).
- After a successful POST: `socket.emit('match_saved', { roomId, users })` (server relays to the room) and `refreshUser(updatedMe)`.
- Server-side de-dupe: in-flight map keyed by `gameType:roomId:moves` + "same room & moves within 30 s" check. Keep `roomId` and `moves` in `gameData`.
- `src/app/api/matches/route.ts`: add the id to `MULTIPLAYER_GAMES`, a wins/total increment branch, and the fields in `sanitizeUser`. Identical usernames are rejected in production only.

## Testing locally

1. `npm run dev` + `cd socket-server && npm run dev`.
2. Two browser contexts (normal + private window) logged in with different usernames; create in one, join with the code in the other.
3. Exercise: full game to win and draw, refresh one tab mid-game (reconnect), close one tab (forfeit), let a waiting room expire, rematch/restart.
4. Watch the socket-server console logs (room created/joined/started/cleaned) and the Network tab for a single `POST /api/matches`.
5. `cd socket-server && npx tsc --noEmit`, `npx tsc --noEmit`, ESLint on changed client files.
