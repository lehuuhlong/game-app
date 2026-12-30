"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { useProgressText } from "@/i18n/progressText";
import { Glyph, type GlyphName } from "@/components/notebook/Glyph";
import { SegmentPill } from "@/components/wall/Segment";
import { FOCUS, SEGMENTS, segment } from "@/components/wall/ui";
import { gameTitle } from "@/config/progression/quests";
import { ACHIEVEMENT_REWARDS } from "@/config/progression/rewards";
import type { ClientProgress } from "@/lib/progression/serialize";
import { Bar, CARD, Coins, Section, TIER_COLOR } from "./ui";
import { SeasonDeadline } from "./SeasonQuests";

type Badge = ClientProgress["achievements"][number];
const FILTERS = ["all", "season", "secret", "games", "milestones"] as const;
const ICONS: Record<Badge["tier"], GlyphName> = { bronze: "flag", silver: "medal", gold: "trophy", secret: "gem" };

function emblems(items: Badge[]) {
  return items.map((a) => (
    <span key={a.id} className="flex size-8 items-center justify-center rounded-full border-2 border-current"
      style={{ color: a.unlockedAt ? TIER_COLOR[a.tier] : "var(--foreground-muted)", borderStyle: a.unlockedAt ? "solid" : "dashed" }}>
      <Glyph name={a.tier === "secret" && !a.unlockedAt ? "question" : ICONS[a.tier]} size={17} />
    </span>
  ));
}

export function SeasonBadgeLink({ p }: { p: ClientProgress }) {
  const t = useTranslations("rewards.achievements");
  const current = p.achievements.filter((a) => a.season === p.season.number);
  return (
    <Link href="/rewards?tab=achievements&filter=season"
      className={`${CARD} ${FOCUS} mt-5 flex flex-wrap items-center justify-between gap-3 p-4 text-accent hover:border-accent`}>
      <span className="inline-flex items-center gap-3 font-hand text-lg font-bold">
        {t("seasonTitle")}
        <span className="font-mono text-sm text-pen">{current.filter((a) => a.unlockedAt).length}/{current.length}</span>
      </span>
      <span aria-hidden="true" className="inline-flex items-center gap-2">
        {emblems(current)}
        <svg viewBox="0 0 20 20" className="ml-1 size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M3 10h14m-6-6 6 6-6 6" /></svg>
      </span>
    </Link>
  );
}

function BadgeCard({ a }: { a: Badge }) {
  const text = useProgressText();
  const t = useTranslations("rewards.achievements");
  const format = useFormatter();
  const hidden = a.tier === "secret" && !a.unlockedAt;
  const color = TIER_COLOR[a.tier];
  const reward = ACHIEVEMENT_REWARDS[a.tier];
  return (
    <li className={`${CARD} flex items-start gap-3 p-4`}>
      <span aria-hidden="true"
        className={`flex size-11 shrink-0 items-center justify-center rounded-full border-2 ${a.unlockedAt ? "border-paper text-paper shadow-surface-sm" : "border-dashed"}`}
        style={a.unlockedAt ? { backgroundColor: color, outline: `1.5px solid ${color}`, rotate: "-7deg" } : { color }}>
        <Glyph name={hidden ? "question" : ICONS[a.tier]} size={22} />
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="font-hand text-base font-bold leading-snug text-accent">
          {hidden && a.season && <>{text.season(a.season)} · </>}{a.name}
        </h3>
        <p className="mt-1 text-[13px] leading-snug text-foreground-secondary">{a.description}</p>
        {a.unlockedAt ? (
          <p className="mt-2 font-hand text-[13px] font-bold tabular-nums text-pen">
            {t("gotIt", { date: format.dateTime(a.unlockedAt, { month: "short", day: "numeric", year: "numeric", timeZone: "Asia/Ho_Chi_Minh" }) })}
          </p>
        ) : !hidden ? <Bar value={a.progress} max={1} className="mt-3" /> : null}
        {!hidden && (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
            <span className="font-hand" style={{ color }}>{text.tier(a.tier)}</span>
            {a.season && !a.unlockedAt && (
              <span className="inline-flex items-center gap-2 font-mono tabular-nums text-foreground-secondary">
                <Coins n={reward.coins} /> +{reward.xp} XP
              </span>
            )}
          </div>
        )}
      </div>
    </li>
  );
}

export function AchievementsTab({ p }: { p: ClientProgress }) {
  const router = useRouter();
  const param = useSearchParams().get("filter");
  const filter = FILTERS.find((key) => key === param) ?? "all";
  const [game, setGame] = useState("");
  const t = useTranslations("rewards.achievements");
  const all = p.achievements;
  const games = Array.from(new Set(all.flatMap((a) => a.game && a.tier !== "secret" ? [a.game] : [])));
  const groups = {
    all,
    season: all.filter((a) => a.season !== null),
    secret: all.filter((a) => a.tier === "secret"),
    games: all.filter((a) => a.game && a.tier !== "secret" && (!game || a.game === game)),
    milestones: all.filter((a) => !a.season && !a.game && a.tier !== "secret"),
  };
  const list = [...groups[filter]].sort((a, b) =>
    Number(b.season === p.season.number) - Number(a.season === p.season.number) ||
    Number(Boolean(b.unlockedAt)) - Number(Boolean(a.unlockedAt)) || b.progress - a.progress,
  );
  const unlocked = list.filter((a) => a.unlockedAt).length;
  const archived = filter === "season" ? list.filter((a) => a.season !== p.season.number) : [];
  const cards = (items: Badge[]) => (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((a) => <BadgeCard key={a.id} a={a} />)}
    </ul>
  );
  return (
    <Section title={t("title")} aside={
      <span className="font-hand text-sm text-foreground-muted" aria-live="polite">
        {t.rich("unlocked", { done: unlocked, total: list.length, b: (c) => <b className="font-mono tabular-nums text-pen">{c}</b> })}
      </span>
    }>
      <Bar value={unlocked} max={list.length} className="mb-5" />
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <div className={`${SEGMENTS} max-w-full flex-wrap`} role="group" aria-label={t("filter")}>
          {FILTERS.map((key) => (
            <button key={key} type="button" aria-pressed={filter === key}
              onClick={() => router.replace(`/rewards?tab=achievements&filter=${key}`, { scroll: false })}
              className={`${segment(filter === key)} min-h-11 gap-1.5`}>
              {filter === key && <SegmentPill id="achievements-filter" />}
              <span className="relative">{t(`filters.${key}`)}</span>
              {(key === "secret" || key === "season") && (
                <span className="relative font-mono text-xs tabular-nums text-pen">
                  {groups[key].filter((a) => a.unlockedAt).length}/{groups[key].length}
                </span>
              )}
            </button>
          ))}
        </div>
        {filter === "games" && (
          <select value={game} onChange={(e) => setGame(e.target.value)} aria-label={t("game")}
            className={`h-11 max-w-full cursor-pointer rounded-[10px] border border-border bg-surface px-3.5 text-[13px] font-semibold text-foreground-secondary shadow-surface-sm ${FOCUS}`}>
            <option value="">{t("everyGame")}</option>
            {games.map((g) => <option key={g} value={g}>{gameTitle(g)}</option>)}
          </select>
        )}
      </div>
      {filter === "season" && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-sm text-foreground-secondary">
          <p>{t("seasonNote")}</p>
          <SeasonDeadline end={p.season.end} automatic />
        </div>
      )}
      {filter === "secret" && <p className="mb-4 text-sm text-foreground-secondary">{t("hintNote")}</p>}
      {cards(filter === "season" ? list.filter((a) => a.season === p.season.number) : list)}
      {archived.length > 0 && (
        <>
          <h3 className="mb-4 mt-7 font-hand text-xl font-bold text-accent">{t("archive")}</h3>
          {cards(archived)}
        </>
      )}
    </Section>
  );
}
