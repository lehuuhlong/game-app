"use client";

/**
 * Home-page banner for the running seasonal event (or the theme being previewed with
 * ?event=<theme>): emblem art, dates, the featured-game leaderboard and a link to the
 * Event tab of /rewards.
 */

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { findEventByTheme, getActiveEvent, type SeasonalEvent } from "@/config/progression/events";
import { getGameById } from "@/config/games";
import { EventEmblem } from "./EventArt";
import { useSeasonal } from "./SeasonalLayer";

function daysLeft(ev: SeasonalEvent, now: number) {
  return Math.max(0, Math.ceil((ev.end - now) / 86400000));
}

const fmt = (ms: number) => new Date(ms).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "Asia/Ho_Chi_Minh" });

// Client clock in whole minutes (a stable snapshot), refreshed every minute.
function subscribeMinute(cb: () => void) {
  const t = setInterval(cb, 60_000);
  return () => clearInterval(t);
}
const readMinute = () => Math.floor(Date.now() / 60_000) * 60_000;

export function EventBanner() {
  const { theme } = useSeasonal();
  const now = useSyncExternalStore(subscribeMinute, readMinute, () => null);
  if (!theme || now === null) return null;

  const active = getActiveEvent(now);
  const ev = active?.theme === theme ? active : findEventByTheme(theme, now);
  if (!ev) return null;
  const live = active?.id === ev.id;
  const featured = getGameById(ev.featuredGame);
  const left = daysLeft(ev, now);

  return (
    <section className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8" aria-labelledby="event-banner-title">
      {/* A postcard from the event, taped onto the page; the event colour only draws its edge. */}
      <div
        className="sheet taped relative px-6 py-7 sm:px-10 sm:py-8"
        style={{ borderLeft: "6px solid var(--event-accent)", ["--tape-color" as string]: "var(--tape-pink)", ["--tape-x" as string]: "22%" } as React.CSSProperties}
      >
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:gap-10">
          <div className="screen shrink-0 rounded-full p-2">
            <EventEmblem theme={ev.theme} size={132} />
          </div>
          <div className="min-w-0 flex-1 text-center sm:text-left">
            <p className="font-hand text-base font-bold uppercase tracking-[0.12em] text-pen">
              {live ? `Seasonal event · ${left} day${left === 1 ? "" : "s"} left` : `Preview · starts ${fmt(ev.start)}`}
            </p>
            <h2 id="event-banner-title" className="mt-1 font-hand text-[clamp(1.8rem,3.2vw,2.5rem)] font-bold leading-tight text-accent">
              {ev.name}
            </h2>
            <p className="mt-2 max-w-xl text-base leading-relaxed text-foreground-secondary">{ev.tagline}</p>
            <dl className="mt-4 flex flex-wrap justify-center gap-x-8 gap-y-3 sm:justify-start">
              <div>
                <dt className="font-hand text-sm font-semibold text-foreground-muted">Dates</dt>
                <dd className="text-sm font-semibold tabular-nums text-foreground">
                  {fmt(ev.start)} – {fmt(ev.end - 1)}
                </dd>
              </div>
              {featured && (
                <div>
                  <dt className="font-hand text-sm font-semibold text-foreground-muted">Featured game</dt>
                  <dd className="text-sm font-semibold text-foreground">{featured.title}</dd>
                </div>
              )}
              <div>
                <dt className="font-hand text-sm font-semibold text-foreground-muted">Rewards</dt>
                <dd className="text-sm font-semibold text-foreground">Daily gifts · limited cosmetics</dd>
              </div>
            </dl>
            <div className="mt-6 flex flex-wrap justify-center gap-3 sm:justify-start">
              <Link href="/rewards?tab=event" className="btn-ink">
                Open the event
              </Link>
              {featured && (
                <Link href={featured.route} className="btn-pencil">
                  Play {featured.title}
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
