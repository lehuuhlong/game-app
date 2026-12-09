// One throwing handler or timer must fail only its own event or room, not the process.
// - guardSocketHandlers wraps every listener a socket registers from here on (core handlers in
//   handlers.ts and every game module's registerEvents): a throw, or a rejected promise from an
//   async listener, is logged as `[socket] handler <event> failed` and nothing more is emitted.
// - guardTimer wraps a setTimeout/setInterval callback (turn clocks, reconnect grace, room
//   expiry, sweeps): a throw is logged as `[socket] timer <name> failed`, and when the timer
//   belongs to a room, that room alone is cancelled (its state may be half-updated) through the
//   handler handlers.ts installs with onRoomFailure.
// server.ts treats anything that still escapes (library code, truly unexpected throws) as fatal
// and restarts the process.

import type { GameSocket } from "./types";

function report(event: string, socketId: string, err: unknown) {
  console.error(`[socket] handler ${event} failed (socket ${socketId}):`, err);
}

/** Wrap `socket.on` so each listener registered afterwards fails locally. Call it first. */
export function guardSocketHandlers(socket: GameSocket): void {
  const on = socket.on.bind(socket) as (event: string, listener: (...args: unknown[]) => unknown) => GameSocket;
  const guarded = (event: string, listener: (...args: unknown[]) => unknown) =>
    on(event, function (this: unknown, ...args: unknown[]) {
      try {
        const result = listener.apply(this, args);
        if (result && typeof (result as Promise<unknown>).catch === "function") {
          (result as Promise<unknown>).catch((err) => report(event, socket.id, err));
        }
      } catch (err) {
        report(event, socket.id, err);
      }
    });
  (socket as unknown as { on: typeof guarded }).on = guarded;
}

let roomFailure: ((roomId: string) => void) | null = null;

/** handlers.ts installs how a room is cancelled after one of its timers threw. */
export function onRoomFailure(handler: (roomId: string) => void): void {
  roomFailure = handler;
}

/**
 * Wrap a timer callback so a throw stays local. `roomId`: the room the timer belongs to, which
 * is cancelled after a failure (never the process).
 */
export function guardTimer<A extends unknown[]>(name: string, fn: (...args: A) => void, roomId?: string): (...args: A) => void {
  return (...args: A) => {
    try {
      fn(...args);
    } catch (err) {
      console.error(`[socket] timer ${name} failed${roomId ? ` (room ${roomId})` : ""}:`, err);
      if (!roomId || !roomFailure) return;
      try {
        roomFailure(roomId);
      } catch (cancelErr) {
        console.error(`[socket] timer ${name}: cancelling room ${roomId} failed:`, cancelErr);
      }
    }
  };
}
