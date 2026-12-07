"use client";

import Link from "next/link";
import { useArcadeLive } from "@/components/landing/observatory/useArcadeLive";
import { getGameSvgIcon } from "@/components/landing/GameIcons";

/** /watch: every online match in progress that can be watched (pushed live by the socket server). */
export function LiveMatches() {
  const live = useArcadeLive();
  const matches = live.lobbies.filter((l) => l.spectatable && l.status === "playing");

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-8 sm:py-12">
      <header>
        <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-foreground-muted">
          <span
            className={`h-1.5 w-1.5 rounded-full ${live.status === "live" ? "bg-accent" : live.status === "offline" ? "bg-foreground-muted" : "animate-pulse bg-foreground-muted"}`}
            aria-hidden="true"
          />
          {live.status === "live" ? "Live" : live.status === "offline" ? "Game server offline" : "Connecting…"}
        </p>
        <h1 className="mt-2 text-3xl font-extrabold text-foreground sm:text-4xl">Live matches</h1>
        <p className="mt-1 text-sm text-foreground-secondary">Watch Caro, Chess and Word Chain matches as they are played.</p>
      </header>

      {live.loading ? (
        <p className="text-sm text-foreground-secondary" aria-busy="true">
          Looking for matches…
        </p>
      ) : matches.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface p-6 text-sm text-foreground-secondary">
          <p className="text-foreground">{live.status === "offline" ? "The game server can’t be reached right now." : "No matches are being played right now."}</p>
          <p className="mt-2">
            Start one yourself:{" "}
            <Link href="/games/chess" className="text-accent hover:underline">
              Chess
            </Link>
            ,{" "}
            <Link href="/games/caro" className="text-accent hover:underline">
              Caro
            </Link>{" "}
            or{" "}
            <Link href="/games/wordchain" className="text-accent hover:underline">
              Word Chain
            </Link>
            .
          </p>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2" aria-live="polite">
          {matches.map((m) => {
            const names = m.playerNames ?? [m.hostName];
            return (
              <li key={m.id} className="flex items-center gap-4 rounded-2xl border border-border bg-surface p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-background-secondary text-foreground-secondary">
                  {getGameSvgIcon(m.gameId, "", 20)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-foreground">{names.length >= 2 ? `${names[0]} vs ${names[1]}` : names[0]}</p>
                  <p className="truncate text-xs text-foreground-muted">
                    {m.gameTitle} · <span className="font-mono tabular-nums">{m.spectators ?? 0}</span> watching
                  </p>
                </div>
                <Link
                  href={`/watch/${m.gameId}/${encodeURIComponent(m.roomCode)}`}
                  className="inline-flex shrink-0 items-center justify-center rounded-xl bg-cta px-4 py-2 text-sm font-semibold text-cta-foreground transition-colors duration-200 hover:bg-cta-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
                >
                  Watch
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
