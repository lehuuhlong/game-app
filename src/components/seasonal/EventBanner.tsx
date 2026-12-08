"use client";

/**
 * Home-page banner for the running seasonal event (or the theme being previewed with
 * ?event=<theme>): emblem art, dates, the featured-game leaderboard and a link to the
 * Event tab of /rewards.
 */

import { Link } from "@/i18n/navigation";
import { useSyncExternalStore } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { useProgressText } from "@/i18n/progressText";
import { findEventByTheme, getActiveEvent, type SeasonalEvent } from "@/config/progression/events";
import { getGameById } from "@/config/games";
import { EventEmblem } from "./EventArt";
import { useSeasonal } from "./SeasonalLayer";

function daysLeft(ev: SeasonalEvent, now: number) {
  return Math.max(0, Math.ceil((ev.end - now) / 86400000));
}

// Client clock in whole minutes (a stable snapshot), refreshed every minute.
function subscribeMinute(cb: () => void) {
  const t = setInterval(cb, 60_000);
  return () => clearInterval(t);
}
const readMinute = () => Math.floor(Date.now() / 60_000) * 60_000;

export function EventBanner() {
  const t = useTranslations("eventBanner");
  const format = useFormatter();
  const text = useProgressText();
  const fmt = (ms: number) => format.dateTime(ms, { month: "short", day: "numeric", timeZone: "Asia/Ho_Chi_Minh" });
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
      {/* A postcard from the event, taped onto the page; the event colour rides on the tape. */}
      <div
        className="sheet taped relative px-6 py-7 sm:px-10 sm:py-8"
        style={{ ["--tape-color" as string]: "color-mix(in srgb, var(--event-accent) 55%, transparent)", ["--tape-x" as string]: "22%" } as React.CSSProperties}
      >
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:gap-10">
          {/* An ink sticker: the emblem on a white paper disc with a pen outline. */}
          <div className="shrink-0 rotate-[-4deg] rounded-full border-2 border-foreground/70 bg-white p-2 shadow-[2px_3px_0_rgb(43_38_20/0.18)]">
            <EventEmblem theme={ev.theme} size={132} />
          </div>
          <div className="min-w-0 flex-1 text-center sm:text-left">
            <h2 id="event-banner-title" className="font-hand text-[clamp(1.8rem,3.2vw,2.5rem)] font-bold leading-tight text-accent">
              {text.eventName(ev)}
            </h2>
            <p className="mt-2">
              <span className="stamp h-auto w-auto rounded-[6px] border-2 px-2 py-0.5 text-[14px] tabular-nums [--stamp-rot:-3deg]">
                {live ? t("daysLeft", { count: left }) : t("starts", { date: fmt(ev.start) })}
              </span>
            </p>
            <p className="mt-2 max-w-xl text-base leading-relaxed text-foreground-secondary">{text.eventTagline(ev)}</p>
            <dl className="mt-4 flex flex-wrap justify-center gap-x-8 gap-y-3 sm:justify-start">
              <div>
                <dt className="font-hand text-sm font-semibold text-foreground-muted">{t("dates")}</dt>
                <dd className="text-sm font-semibold tabular-nums text-foreground">
                  {fmt(ev.start)} – {fmt(ev.end - 1)}
                </dd>
              </div>
              {featured && (
                <div>
                  <dt className="font-hand text-sm font-semibold text-foreground-muted">{t("featured")}</dt>
                  <dd className="text-sm font-semibold text-foreground">{featured.title}</dd>
                </div>
              )}
              <div>
                <dt className="font-hand text-sm font-semibold text-foreground-muted">{t("rewards")}</dt>
                <dd className="text-sm font-semibold text-foreground">{t("rewardsText")}</dd>
              </div>
            </dl>
            <div className="mt-6 flex flex-wrap justify-center gap-3 sm:justify-start">
              <Link href="/rewards?tab=event" className="btn-ink">
                {t("open")}
              </Link>
              {featured && (
                <Link href={featured.route} className="btn-pencil">
                  {t("play", { game: featured.title })}
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
