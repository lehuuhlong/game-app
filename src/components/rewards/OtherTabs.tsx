"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { ClientProgress } from "@/lib/progression/serialize";
import { useProgress, CheckIcon, FramedAvatar, GiftIcon, LockIcon, StarIcon, TrophyIcon } from "@/components/progress";
import { useAuth } from "@/components/auth";
import { EventEmblem } from "@/components/seasonal";
import { getNextEvent } from "@/config/progression/events";
import { gameTitle } from "@/config/progression/quests";
import { getGameById } from "@/config/games";
import type { CosmeticDef } from "@/config/progression/cosmetics";
import { SegmentPill } from "@/components/wall/Segment";
import { FOCUS, SEGMENTS, segment } from "@/components/wall/ui";
import { BTN, BTN_GHOST, Bar, CARD, Coins, Countdown, ErrorNote, LABEL, Section, TIER_COLOR, useAction } from "./ui";

// ── Achievements ────────────────────────────────────────────────────

type Filter = "all" | "games" | "milestones" | "secret";

export function AchievementsTab({ p }: { p: ClientProgress }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [game, setGame] = useState<string>("");
  const unlocked = p.achievements.filter((a) => a.unlockedAt).length;
  const games = useMemo(() => Array.from(new Set(p.achievements.map((a) => a.game).filter(Boolean))) as string[], [p.achievements]);
  const list = p.achievements
    .filter((a) => (filter === "games" ? a.game && a.tier !== "secret" : filter === "milestones" ? !a.game && a.tier !== "secret" : filter === "secret" ? a.tier === "secret" : true))
    .filter((a) => (filter === "games" && game ? a.game === game : true))
    .sort((a, b) => Number(Boolean(b.unlockedAt)) - Number(Boolean(a.unlockedAt)) || b.progress - a.progress);

  return (
    <Section title="Achievements" aside={<span className="font-mono text-xs tabular-nums text-chalk-3">{unlocked}/{p.achievements.length} unlocked</span>}>
      <Bar value={unlocked} max={p.achievements.length} className="mb-5" />
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <div className={`${SEGMENTS} max-w-full overflow-x-auto`} role="group" aria-label="Filter achievements">
          {(["all", "games", "milestones", "secret"] as Filter[]).map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className={`${segment(filter === f)} shrink-0 capitalize`}
            >
              {/* The ink pill slides between filters (DESIGN.md "Sliding indicators") */}
              {filter === f && <SegmentPill id="achievements-filter" />}
              <span className="relative">{f}</span>
            </button>
          ))}
        </div>
        {filter === "games" && (
          <select
            value={game}
            onChange={(e) => setGame(e.target.value)}
            aria-label="Game"
            className={`wall-glass h-11 cursor-pointer rounded-xl border px-3.5 text-[13px] font-semibold text-chalk-2 transition-colors duration-200 hover:border-wall-line-strong [&>option]:bg-wall-card ${FOCUS}`}
          >
            <option value="">Every game</option>
            {games.map((g) => (
              <option key={g} value={g}>
                {gameTitle(g)}
              </option>
            ))}
          </select>
        )}
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((a) => (
          <li key={a.id} className={`${CARD} flex gap-3 p-4 ${a.unlockedAt ? "" : "opacity-75"}`}>
            <span
              className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border"
              style={{ borderColor: a.unlockedAt ? TIER_COLOR[a.tier] : "rgba(255,255,255,0.12)", color: a.unlockedAt ? TIER_COLOR[a.tier] : "#64748b" }}
            >
              {a.unlockedAt ? <StarIcon size={16} /> : <LockIcon size={15} />}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-sm font-semibold text-chalk">{a.name}</p>
                <span className="font-mono text-[10px] uppercase tracking-[0.16em]" style={{ color: TIER_COLOR[a.tier] }}>
                  {a.tier}
                </span>
              </div>
              <p className="mt-0.5 text-xs leading-snug text-chalk-3">{a.description}</p>
              {a.unlockedAt ? (
                <p className="mt-2 font-mono text-[11px] tabular-nums text-chalk-3">
                  {new Date(a.unlockedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                </p>
              ) : (
                <Bar value={a.progress} max={1} className="mt-2.5" />
              )}
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}

// ── Leaderboard (season / event) ────────────────────────────────────

interface Row {
  rank: number;
  userId: string;
  username: string;
  avatarUrl: string | null;
  value: number;
}

function Leaderboard({ board, unit }: { board: "season" | "event"; unit: string }) {
  const { user } = useAuth();
  const [rows, setRows] = useState<Row[] | null>(null);
  useEffect(() => {
    let cancelled = false;
    fetch(`/api/progress/leaderboard?board=${board}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => !cancelled && setRows(d.rows ?? []))
      .catch(() => !cancelled && setRows([]));
    return () => {
      cancelled = true;
    };
  }, [board]);

  if (rows === null) return <div className={`${CARD} h-40 animate-pulse motion-reduce:animate-none`} />;
  if (!rows.length) return <p className={`${CARD} px-4 py-6 text-center text-sm text-chalk-3`}>No one on the board yet. Be the first.</p>;
  return (
    <ol className={`${CARD} divide-y divide-wall-line`}>
      {rows.slice(0, 20).map((r) => (
        <li key={r.userId} className={`flex items-center gap-3 px-4 py-2.5 ${r.userId === user?.id ? "bg-cta/10" : ""}`}>
          <span className="w-7 font-mono text-sm tabular-nums" style={{ color: r.rank === 1 ? "#c9a44c" : r.rank === 2 ? "#aab4c3" : r.rank === 3 ? "#a8774f" : "#94a3b8" }}>
            {r.rank}
          </span>
          <FramedAvatar avatarUrl={r.avatarUrl} username={r.username} size={28} />
          <Link href={`/players/${encodeURIComponent(r.username)}`} className="min-w-0 flex-1 truncate text-sm text-chalk-2 hover:text-chalk">
            {r.username}
          </Link>
          <span className="font-mono text-sm tabular-nums text-chalk-2">
            {r.value.toLocaleString("en-US")} <span className="text-xs text-chalk-3">{unit}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

// ── Season ──────────────────────────────────────────────────────────

export function SeasonTab({ p }: { p: ClientProgress }) {
  const { act } = useProgress();
  const { busy, error, run } = useAction();
  const s = p.season;
  const claimable = s.tiers.filter((t) => t.tier <= s.tier && !t.claimed).length;
  const into = s.tier >= s.tiers.length ? s.xpPerTier : s.xp - s.tier * s.xpPerTier;
  return (
    <>
      <Section title={s.name} aside={<Countdown to={s.end} prefix="Ends in" />}>
        <div className={`${CARD} p-5 sm:p-6`}>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className={LABEL}>Season pass · free</p>
              <p className="mt-2 font-mono text-3xl tabular-nums text-chalk">
                Tier {s.tier}
                <span className="text-base text-chalk-3">/{s.tiers.length}</span>
              </p>
              <p className="mt-1 font-mono text-xs tabular-nums text-chalk-3">{s.xp.toLocaleString("en-US")} season XP · every XP you earn counts</p>
            </div>
            <button type="button" className={BTN} disabled={!claimable || busy !== null} onClick={() => run("all", () => act({ action: "claimSeason" }))}>
              {claimable ? `Claim ${claimable} tier${claimable > 1 ? "s" : ""}` : "Nothing to claim"}
            </button>
          </div>
          <div className="mt-4 flex items-center gap-3">
            <Bar value={into} max={s.xpPerTier} />
            <span className="shrink-0 font-mono text-xs tabular-nums text-chalk-3">
              {into}/{s.xpPerTier}
            </span>
          </div>
          <ErrorNote error={error} />
          <ol className="mt-6 grid grid-cols-5 gap-2 sm:grid-cols-10" aria-label="Season pass tiers">
            {s.tiers.map((t) => {
              const reached = t.tier <= s.tier;
              const special = Boolean(t.cosmetic);
              return (
                <li
                  key={t.tier}
                  title={`Tier ${t.tier}: ${t.coins} coins${t.cosmetic ? ` + ${t.cosmetic}` : ""}`}
                  className={`flex flex-col items-center gap-1 rounded-xl border px-1 py-2 text-center ${
                    t.claimed ? "border-wall-line opacity-50" : reached ? "border-cta bg-cta/10" : "border-wall-line"
                  } ${special ? "ring-1 ring-tape-gold/30" : ""}`}
                >
                  <span className="font-mono text-[10px] tabular-nums text-chalk-3">{t.tier}</span>
                  {special ? <GiftIcon size={14} className="text-tape-gold" /> : <span className="font-mono text-[11px] tabular-nums text-tape-gold">{t.coins}</span>}
                  {t.claimed && <CheckIcon size={11} className="text-chalk-2" />}
                </li>
              );
            })}
          </ol>
          <p className="mt-3 text-xs text-chalk-3">Tier 15: season ring. Tier 30: season title. Top 3 on the season board win a trophy, #1 the champion title.</p>
        </div>
      </Section>
      <Section title="Season leaderboard">
        <Leaderboard board="season" unit="XP" />
      </Section>
    </>
  );
}

// ── Event ───────────────────────────────────────────────────────────

function CosmeticPreview({ c, size = 44 }: { c: CosmeticDef; size?: number }) {
  const { user } = useAuth();
  if (c.kind === "frame") return <FramedAvatar frameId={c.id} avatarUrl={user?.avatarUrl} username={user?.username ?? "?"} size={size} />;
  return (
    <span className="flex items-center justify-center rounded-full border border-wall-line-strong px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-chalk-2" style={{ minHeight: size * 0.6 }}>
      {c.name}
    </span>
  );
}

function ShopItem({ item, coins }: { item: ClientProgress["shop"][number]; coins: number }) {
  const { act } = useProgress();
  const { busy, error, run } = useAction();
  return (
    <li className={`${CARD} flex flex-col items-center gap-3 p-4 text-center`}>
      <div className="flex h-14 items-center">
        <CosmeticPreview c={item} size={52} />
      </div>
      <div>
        <p className="text-sm font-semibold text-chalk">{item.name}</p>
        <p className="mt-0.5 text-[11px] uppercase tracking-[0.16em] text-chalk-3">
          {item.kind}
          {item.theme ? " · limited" : ""}
        </p>
      </div>
      {item.owned ? (
        <span className="inline-flex min-h-10 items-center gap-1.5 text-xs text-chalk-2">
          <CheckIcon size={14} /> Owned
        </span>
      ) : (
        <button type="button" className={BTN} disabled={busy !== null || coins < (item.price ?? 0)} onClick={() => run("buy", () => act({ action: "buy", id: item.id }))}>
          {busy ? "Buying..." : <>Buy · <Coins n={item.price ?? 0} className="text-chalk" /></>}
        </button>
      )}
      <ErrorNote error={error} />
    </li>
  );
}

export function EventTab({ p }: { p: ClientProgress }) {
  const { act } = useProgress();
  const gift = useAction();
  const quest = useAction();
  const ev = p.event;
  if (!ev) {
    const next = getNextEvent();
    return (
      <Section title="Seasonal events">
        <div className={`${CARD} flex flex-col items-center gap-4 p-8 text-center`}>
          {next && <EventEmblem theme={next.theme} size={120} />}
          <p className="text-sm text-chalk-2">No event is running right now.</p>
          {next && (
            <p className="text-sm text-chalk-3">
              Next up: <span className="text-chalk">{next.name}</span> · <Countdown to={next.start} prefix="starts in" />
            </p>
          )}
        </div>
      </Section>
    );
  }
  const featured = getGameById(ev.featuredGame);
  const opened = ev.giftsOpened.includes(ev.day);
  const limited = p.shop.filter((s) => s.theme === ev.theme);
  return (
    <>
      <Section title={ev.name} aside={<Countdown to={ev.end} prefix="Ends in" />}>
        <div className="rounded-2xl border p-5 sm:p-6" style={{ borderColor: "color-mix(in srgb, var(--event-accent, #8fb3d9) 35%, transparent)", backgroundColor: "var(--event-accent-soft, rgba(143,179,217,0.08))" }}>
          <div className="flex flex-col items-center gap-5 sm:flex-row">
            <EventEmblem theme={ev.theme} size={120} />
            <div className="flex-1 text-center sm:text-left">
              <p className="text-sm text-chalk-2">{ev.tagline}</p>
              <p className="mt-2 font-mono text-xs tabular-nums text-chalk-3">
                Day {ev.day} of {ev.length}
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">
                <button type="button" className={BTN} disabled={opened || gift.busy !== null} onClick={() => gift.run("gift", () => act({ action: "claimEventGift" }))}>
                  <GiftIcon size={14} />
                  {opened ? "Today's gift opened" : `Open today's gift · ${ev.giftToday} coins`}
                </button>
                {featured && (
                  <Link href={featured.route} className={BTN_GHOST}>
                    Play {featured.title}
                  </Link>
                )}
              </div>
              <ErrorNote error={gift.error} />
            </div>
          </div>
          <ol className="mt-6 grid grid-cols-7 gap-1.5 sm:grid-cols-[repeat(14,minmax(0,1fr))]" aria-label="Event gift calendar">
            {Array.from({ length: ev.length }, (_, i) => {
              const d = i + 1;
              const got = ev.giftsOpened.includes(d);
              const isToday = d === ev.day;
              const special = ev.giftFrameDay === d;
              return (
                <li
                  key={d}
                  title={special && ev.giftFrame ? `Day ${d}: ${ev.giftFrame}` : `Day ${d}`}
                  className={`flex aspect-square flex-col items-center justify-center rounded-lg border font-mono text-[11px] tabular-nums ${
                    got ? "border-transparent bg-wall-raised/70 text-chalk-3" : isToday ? "border-cta text-chalk" : d < ev.day ? "border-wall-line/60 text-chalk-3/50" : "border-wall-line text-chalk-2"
                  } ${special ? "ring-1 ring-tape-gold/45" : ""}`}
                >
                  {got ? <CheckIcon size={12} /> : special ? <GiftIcon size={13} className="text-tape-gold" /> : d}
                </li>
              );
            })}
          </ol>
          {ev.giftFrame && ev.giftFrameDay && <p className="mt-3 text-xs text-chalk-3">Open the day {ev.giftFrameDay} gift to get the {ev.giftFrame}.</p>}
        </div>
      </Section>

      <Section title="Event quests" aside={ev.questTitle ? <span className="text-xs text-chalk-3">Finish all four for the “{ev.questTitle}” title</span> : undefined}>
        <ul className="grid gap-3 sm:grid-cols-2">
          {ev.quests.map((q) => {
            const done = q.progress >= q.target;
            return (
              <li key={q.id} className={`${CARD} p-4 ${q.claimed ? "opacity-60" : ""}`}>
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm text-chalk">{q.description}</p>
                  <Coins n={q.coins} className="shrink-0 text-xs" />
                </div>
                <div className="mt-3 flex items-center gap-3">
                  <Bar value={q.progress} max={q.target} />
                  <span className="shrink-0 font-mono text-xs tabular-nums text-chalk-3">
                    {q.progress.toLocaleString("en-US")}/{q.target.toLocaleString("en-US")}
                  </span>
                </div>
                <div className="mt-3">
                  {q.claimed ? (
                    <span className="inline-flex items-center gap-1.5 text-xs text-chalk-2">
                      <CheckIcon size={14} /> Claimed
                    </span>
                  ) : (
                    <button type="button" className={BTN} disabled={!done || quest.busy !== null} onClick={() => quest.run(q.id, () => act({ action: "claimEventQuest", id: q.id }))}>
                      {done ? "Claim" : "In progress"}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        <ErrorNote error={quest.error} />
      </Section>

      <Section title={`Leaderboard · ${ev.featuredTitle}`} aside={<span className="font-mono text-xs tabular-nums text-chalk-3">Your best: {ev.best.toLocaleString("en-US")}</span>}>
        <p className="mb-3 text-xs text-chalk-3">Best single run in {ev.featuredTitle} during the event. Top 3 win a trophy and coins when the event ends.</p>
        <Leaderboard board="event" unit="pts" />
      </Section>

      {limited.length > 0 && (
        <Section title="Limited items">
          <ul className="grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {limited.map((item) => (
              <ShopItem key={item.id} item={item} coins={p.coins} />
            ))}
          </ul>
        </Section>
      )}
    </>
  );
}

// ── Shop & collection ───────────────────────────────────────────────

export function ShopTab({ p }: { p: ClientProgress }) {
  const { act } = useProgress();
  const { busy, error, run } = useAction();
  const owned = p.cosmetics.owned.filter((c): c is NonNullable<typeof c> => Boolean(c));
  const frames = owned.filter((c) => c.kind === "frame");
  const titles = owned.filter((c) => c.kind === "title");
  return (
    <>
      <Section title="Shop" aside={<Coins n={p.coins} className="text-sm" />}>
        <ul className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {p.shop.map((item) => (
            <ShopItem key={item.id} item={item} coins={p.coins} />
          ))}
        </ul>
      </Section>

      <Section title="Your collection">
        <div className="grid gap-4 lg:grid-cols-2">
          <div className={`${CARD} p-4`}>
            <p className={LABEL}>Avatar frame</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                aria-pressed={!p.cosmetics.frame}
                onClick={() => run("f", () => act({ action: "equip", slot: "frame", id: null }))}
                className={`min-h-11 rounded-xl border px-3 text-xs ${!p.cosmetics.frame ? "border-cta bg-cta/15 text-chalk" : "border-wall-line-strong text-chalk-3"}`}
              >
                None
              </button>
              {frames.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={p.cosmetics.frame === f.id}
                  title={f.name}
                  disabled={busy !== null}
                  onClick={() => run("f", () => act({ action: "equip", slot: "frame", id: f.id }))}
                  className={`flex min-h-11 items-center gap-2 rounded-xl border px-2.5 py-1.5 text-xs ${p.cosmetics.frame === f.id ? "border-cta bg-cta/15 text-chalk" : "border-wall-line-strong text-chalk-2"}`}
                >
                  <CosmeticPreview c={f} size={32} />
                  {f.name}
                </button>
              ))}
              {!frames.length && <p className="text-xs text-chalk-3">No frames yet: buy one, or earn them from events and the season pass.</p>}
            </div>
          </div>
          <div className={`${CARD} p-4`}>
            <p className={LABEL}>Profile title</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                aria-pressed={!p.cosmetics.title}
                onClick={() => run("t", () => act({ action: "equip", slot: "title", id: null }))}
                className={`min-h-11 rounded-xl border px-3 text-xs ${!p.cosmetics.title ? "border-cta bg-cta/15 text-chalk" : "border-wall-line-strong text-chalk-3"}`}
              >
                None
              </button>
              {titles.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={p.cosmetics.title === t.id}
                  disabled={busy !== null}
                  onClick={() => run("t", () => act({ action: "equip", slot: "title", id: t.id }))}
                  className={`min-h-11 rounded-xl border px-3 text-xs ${p.cosmetics.title === t.id ? "border-cta bg-cta/15 text-chalk" : "border-wall-line-strong text-chalk-2"}`}
                >
                  {t.name}
                </button>
              ))}
            </div>
          </div>
        </div>
        <ErrorNote error={error} />
      </Section>

      <Section title="Trophies">
        {p.trophies.length ? (
          <ul className="grid gap-3 sm:grid-cols-3">
            {p.trophies.map((t) => (
              <li key={`${t.board}`} className={`${CARD} flex items-center gap-3 p-4`}>
                <TrophyIcon size={22} className={t.rank === 1 ? "text-[#c9a44c]" : t.rank === 2 ? "text-[#aab4c3]" : "text-[#a8774f]"} />
                <div>
                  <p className="text-sm text-chalk">{t.label}</p>
                  <p className="font-mono text-xs tabular-nums text-chalk-3">Rank #{t.rank}</p>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-chalk-3">Finish in the top 3 of a season or event leaderboard to win a trophy.</p>
        )}
      </Section>
    </>
  );
}
