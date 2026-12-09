// Graceful shutdown: on SIGTERM (a Railway redeploy or restart) the server stops opening rooms,
// lets the matches in progress finish for a grace period, then tells every client and exits.
// Rooms live only in memory, so a match still running at the deadline is cancelled: nobody is
// awarded a win for the server going away.
//
// Railway sends SIGKILL RAILWAY_DEPLOYMENT_DRAINING_SECONDS after SIGTERM (default 0), so the
// grace period only exists if that is set; keep SHUTDOWN_GRACE_MS a few seconds below it.

import type { Server as HttpServer } from "http";
import type { GameIO } from "./types";
import { rooms } from "./rooms";

let draining = false;
let closing = false;

/** True once shutdown has begun: no new rooms are created. */
export function isDraining(): boolean {
  return draining;
}

/**
 * True while the server disconnects everyone to exit. A disconnect then is the server's, not
 * the player's: handlers.ts must not treat it as leaving (no forfeit, no signed result).
 */
export function isClosing(): boolean {
  return closing;
}

export const DRAINING_MESSAGE = "The server is restarting. Please try again in a moment.";
const CANCELLED_MESSAGE = "The server restarted, so this match was cancelled and not recorded.";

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

let exiting = false;
let crashExit: ((reason: string) => void) | null = null;

/**
 * Leave after an uncaught exception: the in-memory state may be corrupt, so no grace period.
 * Matches are cancelled as in a shutdown (`isClosing()`: no forfeits or signed results), clients
 * are told, and the process exits with code 1 (Railway restarts it). Exits at once when the
 * handlers are not installed yet.
 */
export function exitAfterCrash(reason: string): void {
  process.exitCode = 1;
  if (crashExit) crashExit(reason);
  else process.exit(1);
}

export function installShutdownHandlers(io: GameIO, httpServer: HttpServer): void {
  const finish = (reason: string, code = 0) => {
    if (exiting) {
      // Already leaving: a crash during the shutdown still ends with a failure code.
      if (code !== 0) process.exitCode = code;
      return;
    }
    exiting = true;
    closing = true;
    console.log(`🛑 Shutting down (${reason}): ${rooms.size} room(s) left, ${io.engine.clientsCount} client(s).`);
    for (const room of rooms.values()) {
      if (room.status === "playing") io.to(room.id).emit("error", { message: CANCELLED_MESSAGE });
    }
    io.emit("error", { message: DRAINING_MESSAGE });
    // io.close() disconnects every socket and closes the HTTP server.
    io.close(() => process.exit(process.exitCode ?? code));
    // Never hang on a stuck connection.
    setTimeout(() => process.exit(process.exitCode ?? code), 3_000).unref();
  };
  crashExit = (reason) => finish(reason, 1);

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
