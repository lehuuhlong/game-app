// Graceful shutdown: on SIGTERM (a Railway redeploy or restart) the server stops opening rooms,
// lets the matches in progress finish for a grace period, then tells every client and exits.
// Rooms live only in memory, so whatever is still running at the deadline is lost.

import type { Server as HttpServer } from "http";
import type { GameIO } from "./types";
import { rooms } from "./rooms";

let draining = false;

/** True once shutdown has begun: no new rooms are created. */
export function isDraining(): boolean {
  return draining;
}

export const DRAINING_MESSAGE = "The server is restarting. Please try again in a moment.";

/** `SHUTDOWN_GRACE_MS`: how long matches in progress may run on after SIGTERM (default 25 s). */
function graceMs(): number {
  const raw = Number(process.env.SHUTDOWN_GRACE_MS);
  return Number.isFinite(raw) && raw >= 0 ? raw : 25_000;
}

function playingRooms(): number {
  let n = 0;
  for (const room of rooms.values()) if (room.status === "playing") n++;
  return n;
}

export function installShutdownHandlers(io: GameIO, httpServer: HttpServer): void {
  let exiting = false;

  const finish = (reason: string) => {
    if (exiting) return;
    exiting = true;
    console.log(`🛑 Shutting down (${reason}): ${rooms.size} room(s) left, ${io.engine.clientsCount} client(s).`);
    io.emit("error", { message: DRAINING_MESSAGE });
    // io.close() disconnects every socket and closes the HTTP server.
    io.close(() => process.exit(0));
    // Never hang on a stuck connection.
    setTimeout(() => process.exit(0), 3_000).unref();
  };

  const begin = (signal: NodeJS.Signals) => {
    if (draining) {
      // A second signal means "now".
      finish(`second ${signal}`);
      return;
    }
    draining = true;
    const deadline = Date.now() + graceMs();
    console.log(`🛑 ${signal}: draining, ${playingRooms()} match(es) in progress, up to ${graceMs()} ms.`);
    // Stop taking new connections; open ones keep playing.
    httpServer.close();
    const tick = setInterval(() => {
      if (playingRooms() === 0) {
        clearInterval(tick);
        finish("no match in progress");
      } else if (Date.now() >= deadline) {
        clearInterval(tick);
        finish("grace period over");
      }
    }, 500);
  };

  process.on("SIGTERM", begin);
  process.on("SIGINT", begin);
}
