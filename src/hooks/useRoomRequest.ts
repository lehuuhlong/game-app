"use client";

/**
 * One room request (create or join) at a time for an online game's lobby.
 *
 * Socket.io queues emits while the connection is still opening, so every click on "Create room"
 * during a slow connect used to reach the server later as its own room. A game calls `begin(socket)`
 * right before it emits `join_room` (after any `socket.off(...)` reset of its listeners, which
 * would drop the hook's own) and gives up when it returns false; the request ends with the
 * server's answer (`room_joined` or `error`), when the connection fails or drops (`disconnect` or the
 * manager's `reconnect_failed`; a `connect_error` is ignored because socket.io keeps retrying: the optional
 * `onNetworkError` callback gets "Network error", mapped in errorText.ts),
 * or after `ROOM_REQUEST_TIMEOUT_MS` without one.
 * `pending` disables the lobby buttons meanwhile. The socket server also moves a socket out of
 * its old room when it asks for another (socket-server/handlers.ts), so a late request never
 * leaves a ghost room.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Socket } from "socket.io-client";
import type { ClientToServerEvents, ServerToClientEvents } from "@/types/socket";

/** How long the buttons stay locked without an answer (a cold socket server can take a while). */
export const ROOM_REQUEST_TIMEOUT_MS = 15_000;

type AnySocket = Socket | Socket<ServerToClientEvents, ClientToServerEvents>;

export function useRoomRequest() {
  const [pending, setPending] = useState(false);
  const active = useRef<(() => void) | null>(null);

  const begin = useCallback((socket: AnySocket, onNetworkError?: (message: string) => void): boolean => {
    if (active.current) return false;
    const s = socket as Socket;
    const done = () => {
      if (active.current !== done) return;
      active.current = null;
      clearTimeout(timer);
      s.off("room_joined", done);
      s.off("error", done);
      s.io.off("reconnect_failed", failed);
      s.off("disconnect", failed);
      setPending(false);
    };
    const failed = () => {
      if (active.current !== done) return;
      done();
      onNetworkError?.("Network error");
    };
    const timer = setTimeout(done, ROOM_REQUEST_TIMEOUT_MS);
    s.on("room_joined", done);
    s.on("error", done);
    // socket.io keeps retrying after a connect_error (a buffered join may still go through), so
    // only a lost connection, the manager giving up, or the timeout ends the request
    s.io.on("reconnect_failed", failed);
    s.on("disconnect", failed);
    active.current = done;
    setPending(true);
    return true;
  }, []);

  /** A request is waiting for its answer (read before resetting the socket's listeners). */
  const busy = useCallback(() => active.current !== null, []);

  useEffect(() => () => active.current?.(), []);

  return useMemo(() => ({ pending, begin, busy }), [pending, begin, busy]);
}

/**
 * Opens the game's socket while a signed-in player looks at the online lobby. Connecting costs a
 * token request to the web app plus the WebSocket handshake, several round trips to a distant
 * server in production (2–3 s); done ahead, "Create room" only waits for the room itself.
 * `open` is the game's lazy `getSocket` (it creates the socket once and returns it after).
 */
export function useWarmSocket(active: boolean, open: () => unknown) {
  useEffect(() => {
    if (active) open();
  }, [active, open]);
}
