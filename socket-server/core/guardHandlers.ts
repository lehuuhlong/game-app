// One throwing handler must fail only its own event, not the process. guardSocketHandlers wraps
// every listener a socket registers from here on (core handlers in handlers.ts and every game
// module's registerEvents): a throw, or a rejected promise from an async listener, is logged as
// `[socket] handler <event> failed` and nothing more is emitted. server.ts treats anything that
// still escapes (timers, library code) as fatal and restarts the process.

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
