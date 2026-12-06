---
name: multiplayer-socket
description: Real-time multiplayer for the Game Portal — the standalone Express + Socket.io server in socket-server/ (rooms, per-game state maps, turn validation, timers, reconnects, disconnect rules, lobby list) and the client socket pattern used by Caro/Chess/Battleship/Word Chain/Monopoly/Billiards, plus match recording and win/total stats. Use when building or fixing an online/1v1/room-code game, desync, reconnect, duplicate match or "phòng chơi", "chơi online", "socket" issues.
argument-hint: <game-id> [feature or bug]
---

# Multiplayer with Socket.io

Request: $ARGUMENTS

## Topology

- `socket-server/` — Express + Socket.io (port `4000`, CORS `CLIENT_ORIGIN`, `GET /health`, `/stats`, `/lobbies`). Dev: `cd socket-server && npm run dev` (tsx watch). Type-check: `cd socket-server && npx tsc --noEmit`. Deployed separately (Railway). Layout: `handlers.ts` = room lifecycle core (`join_room`, `restart_game`, leave/disconnect, expiry, 60 s sweep); `core/` = `rooms` store + start timers (`rooms.ts`), `GameIO`/`GameSocket` types (`types.ts`), `getActiveLobbies` (`lobbies.ts`); `games/<id>.ts` (Monopoly: `games/monopoly/`) = one `GameModule` per game (state `Map`, helpers, events, hooks), registered in `games/index.ts`; contract in `games/types.ts`; board/dictionary data in `src/data/`.
- Next game clients connect with `connectGameSocket()` from `src/lib/gameSocket.ts` (never a bare `io()`): the handshake carries a fresh identity token (`GET /api/auth/socket-token`) and a per-tab `clientId`, checked by `socket-server/core/socketAuth.ts` (`io.use(authenticateSocket)`). Read-only lobby watchers (landing) may use a plain `io()`.
- Types are **duplicated**: `socket-server/types.ts` ⇄ `src/types/socket.ts`. Change both in the same edit.
- State is in memory (`rooms` + one module-private `Map` per game). A server restart drops every room.

## Room lifecycle (server, `registerSocketHandlers`)

1. `join_room { roomId, gameType, username, userId, action: 'create' | 'join', language? }`
   - `join` on a missing room → `error: "Room not found."`; mismatched `gameType` → same error.
   - The server ignores the payload's `userId`, and its `username` for signed-in players: both come from the handshake token (`socket.data.account`); guests keep their chosen name but never get a userId.
   - Same socket, or a new socket of the same identity (`seatOwners`: `u:<userId>` / `g:<clientId>`), re-joining = **reconnect**: update `socketId`, then re-emit the current game state (`*_game_started`) to that socket only. A different identity with a name already in the room is refused — a name never reclaims a seat.
   - Capacity 2 (Monopoly 4). Joining a started room → `"Game has already started in this room."`
   - Waiting rooms expire after 3 min (`room_expired`); empty rooms are swept every 60 s.
2. Auto-start when the 2nd player joins (`autoStart: true`; Monopoly: host sends `mp_start_game`) → `module.start(room, io)` creates state → `io.to(roomId).emit('<prefix>_game_started', …)`. Reconnect → `module.resync()`.
3. Game events validate, mutate state, then broadcast **copies** (`{ ...state }`).
4. `restart_game` rotates players then calls `module.restart ?? module.start`; `leave_room` / `disconnect` → `handleLeaveRoom()` calls `module.onPlayerLeave()` (per-game forfeit rule) while the match is `playing`. Destroying a room calls `cleanup(roomId)` on **every** module.
5. `io.emit('active_lobbies', getActiveLobbies())` after membership changes; `online_players_count` on connect/disconnect.

## Adding a multiplayer game — server checklist (`socket-server/games/`)

The core never branches on `gameType`; everything game-specific goes into one module. Copy `games/caro.ts` (2 players, small) or `games/chess.ts` (server-validated moves + clocks).

1. `games/<id>.ts`: module-private `const <id>States = new Map<string, <Pascal>GameState>()` + `createInitial<Pascal>State()` and helpers. Split into `games/<id>/` (like `monopoly/`) once a game outgrows ~800 lines.
2. Export `<id>Module: GameModule` (`games/types.ts`):
   - `title` (lobby list), `maxPlayers`, `autoStart` (false = host-triggered start), `continuesWithoutLeaver` (true = match goes on when someone leaves).
   - `start(room, io)` — create state + emit `<prefix>_game_started` (used by auto-start and `restart_game`; add `restart` only if a rematch differs).
   - `resync(room, socket, io)` — re-send the running match to the reconnecting socket only.
   - `onPlayerLeave(room, socket, io)` — runs while `playing`, before the player is removed (usually the other player wins: emit `<prefix>_game_over` with `reason: "disconnect"`).
   - `cleanup(roomId)` — delete the state and clear **every** timer the game owns.
   - `registerEvents(socket, io, ctx)` — handlers named `<prefix>_<verb>` (existing prefixes: `wc_`, `bs_`, `mp_`, `chess_`, `billiards_`); every payload carries `roomId`. Use `ctx.broadcastLobbies()` instead of importing the lobby list (avoids an import cycle).
3. Register it in `GAME_MODULES` in `games/index.ts`.
4. Types in both type files: `GameType` union, state interfaces, client→server and server→client event signatures.
5. Room-creation extras that live on `Room` (like Word Chain's `language`) are set in `join_room`.

## Server-authoritative rules (do this in new code)

- Identify the actor from the **socket**, not the payload: find the player by `socket.id` in `room.players` and check it is their turn (Caro's `make_move` checks the socket's seat).
- A client's timeout claim (`timeout_turn`, `chess_timeout`, `wc_timeout`) is honoured only once the turn really ran out on the server clock.
- Validate bounds, phase and state before mutating; reply `socket.emit('error', { message })` on rejection.
- Decide winners on the server when possible (Chess uses chess.js server-side). Turn timers belong on the server (`wcTimers` in `games/wordchain.ts`), cleared on every exit path (`cleanup` + game over).
- Hidden information is sent per socket, never broadcast (`broadcastBSGameState` sends each player only their own fleet); client-supplied setups are validated (`validateFleet` in `games/battleship.ts`).
- **Sign every result** (`socket-server/core/matchSignature.ts`): call `beginSignedMatch(room)` in `start` (and any custom start path, e.g. `mp_start_game`), and put `result: issueMatchResult(room, winnerUsername | null, reason, scores?)` on every `<prefix>_game_over` (wins, draws, timeouts, forfeits). It signs at most once per round. Billiards physics runs on the clients, so it signs the final `billiards_settled` report of the last shooter (`billiards_match_result`).

## Client pattern (see `src/games/caro/GameCaro.tsx`)

- Lazy socket in a ref (`getSocket()`); `setupSocket(socket)` first calls `.off()` for every event it registers, then `.on()` — prevents duplicate listeners on re-join.
- Socket callbacks are registered once, so read live values through refs (`userRef`, `boardRef`, `mySymbolRef`, `refreshUserRef`) updated alongside state.
- Require login before joining (`if (!user) { setShowLogin(true); return; }`); room codes: 6 uppercase chars.
- Screens: `lobby → waiting → playing → finished`; handle `room_expired`, `player_left`, `error`.
- Unmount cleanup: clear timers, `socket.disconnect()`, null the ref.
- Optimistic UI must reconcile with the server result (Battleship `localShotsRef`).

## Recording the match (exactly once)

- Post only the **server-signed result** from the game-over event: `players: signedMatchPlayers(result)`, `gameData: { roomId: result.roomId, …, signed: signedMatchData(result) }` (`src/lib/signedMatch.ts`). `POST /api/matches` rejects unsigned (400) or tampered (403) results for every `MULTIPLAYER_GAMES` id that is not a bot match; `MATCH_RESULT_SECRET` must match on Vercel and Railway.
- The winner (or the first signed player on a draw, `isSignedRecorder`) POSTs.
- The loser arms a 6 s fallback timer that submits only if no `match_saved` arrived (winner closed the tab).
- After a successful POST: `socket.emit('match_saved', { roomId, users })` (server relays to the room) and `refreshUser(updatedMe)`.
- Server-side de-dupe: a signed result counts once, ever (`gameData.signed.signature`, indexed in `Match.ts`).
- `src/app/api/matches/route.ts`: add the id to `MULTIPLAYER_GAMES`, a `STAT_FIELDS` entry (`<id>: ["<id>Wins", "<id>Total"]`, applied with `$inc`), and the fields in `sanitizeUser`. Identical usernames are rejected in production only.

## Testing locally

1. `npm run dev` + `cd socket-server && npm run dev`.
2. Two browser contexts (normal + private window) logged in with different usernames; create in one, join with the code in the other.
3. Exercise: full game to win and draw, refresh one tab mid-game (reconnect), close one tab (forfeit), let a waiting room expire, rematch/restart.
4. Watch the socket-server console logs (room created/joined/started/cleaned) and the Network tab for a single `POST /api/matches`.
5. `cd socket-server && npx tsc --noEmit`, `npx tsc --noEmit`, ESLint on changed client files.
