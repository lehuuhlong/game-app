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
    <section className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8" aria-labelledby="event-banner-title">
      <div
        className="relative overflow-hidden rounded-[28px] border px-6 py-7 sm:px-10 sm:py-9"
        style={{ borderColor: "color-mix(in srgb, var(--event-accent) 35%, transparent)", backgroundColor: "var(--event-accent-soft)" }}
      >
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:gap-10">
          <div className="shrink-0">
            <EventEmblem theme={ev.theme} size={150} />
          </div>
          <div className="min-w-0 flex-1 text-center sm:text-left">
            <p className="font-mono text-[11px] uppercase tracking-[0.24em]" style={{ color: "var(--event-accent)" }}>
              {live ? `Seasonal event · ${left} day${left === 1 ? "" : "s"} left` : `Preview · starts ${fmt(ev.start)}`}
            </p>
            <h2 id="event-banner-title" className="mt-2 font-[family-name:var(--font-display)] text-[clamp(1.6rem,3vw,2.4rem)] font-light tracking-[0.06em] text-white">
              {ev.name}
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-300">{ev.tagline}</p>
            <dl className="mt-5 flex flex-wrap justify-center gap-x-8 gap-y-3 sm:justify-start">
              <div>
                <dt className="text-[11px] uppercase tracking-[0.2em] text-slate-400">Dates</dt>
                <dd className="mt-1 font-mono text-sm tabular-nums text-slate-200">
                  {fmt(ev.start)} – {fmt(ev.end - 1)}
                </dd>
              </div>
              {featured && (
                <div>
                  <dt className="text-[11px] uppercase tracking-[0.2em] text-slate-400">Featured game</dt>
                  <dd className="mt-1 text-sm text-slate-200">{featured.title}</dd>
                </div>
              )}
              <div>
                <dt className="text-[11px] uppercase tracking-[0.2em] text-slate-400">Rewards</dt>
                <dd className="mt-1 text-sm text-slate-200">Daily gifts · limited cosmetics</dd>
              </div>
            </dl>
            <div className="mt-6 flex flex-wrap justify-center gap-3 sm:justify-start">
              <Link
                href="/rewards?tab=event"
                className="inline-flex min-h-11 items-center rounded-full bg-cta px-6 text-xs font-semibold uppercase tracking-[0.18em] text-cta-foreground hover:bg-cta-hover"
              >
                Open the event
              </Link>
              {featured && (
                <Link
                  href={featured.route}
                  className="inline-flex min-h-11 items-center rounded-full border border-white/25 px-6 text-xs font-semibold uppercase tracking-[0.18em] text-slate-200 hover:border-white/50"
                >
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
