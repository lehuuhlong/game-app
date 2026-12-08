"use client";

import { Link } from "@/i18n/navigation";
import { useEffect, useMemo, useState } from "react";
import type { ClientProgress } from "@/lib/progression/serialize";
import { useProgress, CheckIcon, FramedAvatar, GiftIcon, LockIcon, StarIcon } from "@/components/progress";
import { useAuth } from "@/components/auth";
import { EventEmblem } from "@/components/seasonal";
import { getNextEvent } from "@/config/progression/events";
import { gameTitle } from "@/config/progression/quests";
import { getGameById } from "@/config/games";
import type { CosmeticDef } from "@/config/progression/cosmetics";
import { SegmentPill } from "@/components/wall/Segment";
import { FOCUS, SEGMENTS, segment } from "@/components/wall/ui";
import { PrizeDoodle } from "@/components/notebook/Prize";
import { BTN, BTN_GHOST, Bar, CARD, Coins, Countdown, ErrorNote, LABEL, Section, TIER_COLOR, useAction } from "./ui";

/** A choice chip of the collection pickers; the chosen one carries the sliding highlighter. */
const CHIP = `relative inline-flex min-h-11 items-center gap-2 rounded-[8px] border px-3 text-[13px] font-semibold transition-colors duration-200 ${FOCUS}`;
const chipTone = (on: boolean) => (on ? "border-transparent text-foreground" : "border-border bg-surface text-foreground-secondary hover:border-border-hover hover:text-foreground");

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
    <Section
      title="Achievements"
      aside={
        <span className="font-hand text-[14px] text-foreground-muted">
          <span className="font-bold tabular-nums text-pen">
            {unlocked}/{p.achievements.length}
          </span>{" "}
          unlocked
        </span>
      }
    >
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
              {/* The highlighter swipe slides between filters (DESIGN.md "Sliding indicators") */}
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
            className={`h-11 cursor-pointer rounded-[10px] border border-border bg-surface px-3.5 text-[13px] font-semibold text-foreground-secondary shadow-surface-sm transition-colors duration-200 hover:border-border-hover ${FOCUS}`}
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
        {list.map((a, i) => (
          <li key={a.id} className={`${CARD} flex gap-3.5 p-4`}>
            {/* Unlocked: a round sticker in the tier's pencil, stuck on crooked. Locked: its pencil outline. */}
            <span
              aria-hidden="true"
              className={`mt-0.5 flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${a.unlockedAt ? "border-2 text-paper shadow-surface-md" : "border-2 border-dashed text-foreground-muted"}`}
              style={
                a.unlockedAt
                  ? { backgroundColor: TIER_COLOR[a.tier], borderColor: "var(--paper)", outline: `1.5px solid ${TIER_COLOR[a.tier]}`, rotate: `${i % 2 ? 8 : -8}deg` }
                  : { borderColor: "var(--border-hover)" }
              }
            >
              {a.unlockedAt ? <StarIcon size={20} /> : <LockIcon size={16} />}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className={`truncate font-hand text-[16px] font-bold ${a.unlockedAt ? "text-accent" : "text-foreground-secondary"}`}>{a.name}</p>
                <span className="font-hand text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: TIER_COLOR[a.tier] }}>
                  {a.tier}
                </span>
              </div>
              <p className="mt-0.5 text-[13px] leading-snug text-foreground-secondary">{a.description}</p>
              {a.unlockedAt ? (
                <p className="mt-2 font-hand text-[13px] font-bold tabular-nums text-pen">
                  Got it · {new Date(a.unlockedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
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
  if (!rows.length) return <p className={`${CARD} px-4 py-6 text-center font-hand text-[17px] text-foreground-muted`}>No one on the board yet. Be the first.</p>;
  return (
    <ol className={`${CARD} overflow-hidden`}>
      {/* The red margin line, with each rank written in the margin */}
      <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-[3.1rem] w-[1.5px]" style={{ background: "var(--margin-rule)", boxShadow: "3px 0 0 rgb(224 96 122 / 0.35)" }} />
      {rows.slice(0, 20).map((r) => (
        <li
          key={r.userId}
          className={`flex items-center gap-3 border-b border-[color:var(--rule-major)] py-2.5 pr-4 last:border-b-0 ${r.userId === user?.id ? "bg-[rgb(255_219_51/0.24)]" : ""}`}
        >
          <span className="w-[2.6rem] shrink-0 pr-2 text-right font-hand text-[18px] font-bold leading-none tabular-nums text-pen">{r.rank}</span>
          <span className="ml-3 flex shrink-0">
            <FramedAvatar avatarUrl={r.avatarUrl} username={r.username} size={30} />
          </span>
          <Link href={`/players/${encodeURIComponent(r.username)}`} className={`min-w-0 flex-1 truncate rounded text-[14px] font-semibold text-foreground hover:text-accent ${FOCUS}`}>
            {r.username}
          </Link>
          <span className="font-mono text-[14px] font-bold tabular-nums text-accent">
            {r.value.toLocaleString("en-US")} <span className="text-[12px] font-semibold text-foreground-muted">{unit}</span>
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
        <div className={`${CARD} taped p-5 [--tape-rot:2deg] [--tape-w:96px] sm:p-6`}>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className={LABEL}>Season pass · free</p>
              <p className="mt-2 font-hand text-[34px] font-bold leading-none tabular-nums text-accent">
                Tier {s.tier}
                <span className="text-[19px] text-foreground-muted">/{s.tiers.length}</span>
              </p>
              <p className="mt-2 text-[13px] tabular-nums text-foreground-muted">{s.xp.toLocaleString("en-US")} season XP · every XP you earn counts</p>
            </div>
            <button type="button" className={BTN} disabled={!claimable || busy !== null} onClick={() => run("all", () => act({ action: "claimSeason" }))}>
              {claimable ? `Claim ${claimable} tier${claimable > 1 ? "s" : ""}` : "Nothing to claim"}
            </button>
          </div>
          <div className="mt-4 flex items-center gap-3">
            <Bar value={into} max={s.xpPerTier} />
            <span className="shrink-0 font-mono text-[12px] font-semibold tabular-nums text-foreground-muted">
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
                  className={`relative flex min-h-[4.25rem] flex-col items-center gap-1 rounded-[6px] border-[1.5px] px-1 py-2 text-center ${
                    t.claimed
                      ? "border-solid border-border bg-surface"
                      : reached
                        ? "border-solid border-accent bg-[rgb(255_219_51/0.35)]"
                        : special
                          ? "border-dashed border-tape-gold bg-[color-mix(in_srgb,var(--tape-gold)_10%,transparent)]"
                          : "border-dashed border-border-hover"
                  }`}
                >
                  <span className="font-hand text-[13px] font-bold tabular-nums text-foreground-muted">{t.tier}</span>
                  {special ? <GiftIcon size={16} className="text-[#a77c0d]" /> : <span className="font-mono text-[12px] font-bold tabular-nums text-foreground">{t.coins}</span>}
                  {t.claimed && (
                    <span aria-hidden="true" className="stamp absolute left-1/2 top-1/2 h-9 w-9 -translate-x-1/2 -translate-y-1/2 border-[2.5px] bg-paper/70" style={{ rotate: `${t.tier % 2 ? 12 : -12}deg` }}>
                      <CheckIcon size={15} />
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
          <p className="mt-4 font-hand text-[15px] text-foreground-secondary">Tier 15: season ring. Tier 30: season title. Top 3 on the season board win a trophy, #1 the champion title.</p>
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
    <span className="flex items-center justify-center rounded-[4px] border-[1.5px] border-accent bg-paper px-3 py-1.5 font-hand text-[13px] font-bold text-accent shadow-surface-sm" style={{ minHeight: size * 0.6 }}>
      {c.name}
    </span>
  );
}

function ShopItem({ item, coins }: { item: ClientProgress["shop"][number]; coins: number }) {
  const { act } = useProgress();
  const { busy, error, run } = useAction();
  return (
    <li className={`${CARD} flex flex-col items-center gap-3 p-4 text-center`}>
      {item.theme && (
        <span className="absolute -right-1.5 -top-2 rotate-6 rounded-[3px] bg-pen px-1.5 py-0.5 font-hand text-[11px] font-bold text-white shadow-surface-sm">Limited</span>
      )}
      <div className="flex h-14 items-center">
        <CosmeticPreview c={item} size={52} />
      </div>
      <div>
        <p className="font-hand text-[16px] font-bold text-accent">{item.name}</p>
        <p className="mt-0.5 font-hand text-[12px] font-bold uppercase tracking-[0.14em] text-foreground-muted">{item.kind}</p>
      </div>
      {item.owned ? (
        <span className="inline-flex min-h-10 items-center gap-1.5 font-hand text-[15px] font-bold text-pen">
          <CheckIcon size={15} /> Owned
        </span>
      ) : (
        <button type="button" className={BTN} disabled={busy !== null || coins < (item.price ?? 0)} onClick={() => run("buy", () => act({ action: "buy", id: item.id }))}>
          {busy ? "Buying..." : <>Buy · <Coins n={item.price ?? 0} className="text-white" /></>}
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
          <p className="font-hand text-[18px] font-bold text-foreground-secondary">No event is running right now.</p>
          {next && (
            <p className="text-[14px] text-foreground-muted">
              Next up: <span className="font-semibold text-foreground">{next.name}</span> · <Countdown to={next.start} prefix="starts in" />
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
        <div
          className={`${CARD} taped-corners border-[1.5px] p-5 sm:p-6`}
          style={{ borderColor: "color-mix(in srgb, var(--event-accent, #8fb3d9) 55%, var(--border))", backgroundColor: "color-mix(in srgb, var(--event-accent, #8fb3d9) 7%, var(--surface))" }}
        >
          <div className="flex flex-col items-center gap-5 sm:flex-row">
            <EventEmblem theme={ev.theme} size={120} />
            <div className="flex-1 text-center sm:text-left">
              <p className="font-hand text-[18px] font-bold leading-snug text-foreground">{ev.tagline}</p>
              <p className="mt-2 font-hand text-[15px] tabular-nums text-foreground-muted">
                Day <span className="font-bold text-pen">{ev.day}</span> of {ev.length}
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
                  className={`flex aspect-square flex-col items-center justify-center font-hand text-[14px] font-bold tabular-nums ${
                    got
                      ? "rounded-full border-2 border-pen text-pen"
                      : isToday
                        ? "rounded-[6px] bg-[rgb(255_219_51/0.7)] text-foreground"
                        : d < ev.day
                          ? "rounded-[6px] text-foreground-muted/45"
                          : "rounded-[6px] border-[1.5px] border-dashed border-border-hover text-foreground-secondary"
                  } ${special && !got ? "border-solid border-tape-gold" : ""}`}
                >
                  {got ? <CheckIcon size={14} /> : special ? <GiftIcon size={15} className="text-[#a77c0d]" /> : d}
                </li>
              );
            })}
          </ol>
          {ev.giftFrame && ev.giftFrameDay && <p className="mt-3 font-hand text-[15px] text-foreground-secondary">Open the day {ev.giftFrameDay} gift to get the {ev.giftFrame}.</p>}
        </div>
      </Section>

      <Section title="Event quests" aside={ev.questTitle ? <span className="font-hand text-[14px] text-foreground-muted">Finish all four for the “{ev.questTitle}” title</span> : undefined}>
        <ul className="grid gap-3 sm:grid-cols-2">
          {ev.quests.map((q) => {
            const done = q.progress >= q.target;
            return (
              <li key={q.id} className={`${CARD} p-4`}>
                <div className="flex items-start justify-between gap-3">
                  <p className={`font-hand text-[16px] font-bold text-foreground ${q.claimed ? "text-foreground-muted line-through decoration-pen/70" : ""}`}>{q.description}</p>
                  <Coins n={q.coins} className="shrink-0 text-[13px]" />
                </div>
                <div className="mt-3 flex items-center gap-3">
                  <Bar value={q.progress} max={q.target} />
                  <span className="shrink-0 font-mono text-[12px] font-semibold tabular-nums text-foreground-muted">
                    {q.progress.toLocaleString("en-US")}/{q.target.toLocaleString("en-US")}
                  </span>
                </div>
                <div className="mt-3">
                  {q.claimed ? (
                    <span className="inline-flex items-center gap-1.5 font-hand text-[15px] font-bold text-pen">
                      <CheckIcon size={15} /> Claimed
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

      <Section
        title={`Leaderboard · ${ev.featuredTitle}`}
        aside={
          <span className="font-hand text-[14px] text-foreground-muted">
            Your best: <span className="font-bold tabular-nums text-pen">{ev.best.toLocaleString("en-US")}</span>
          </span>
        }
      >
        <p className="mb-4 font-hand text-[15px] text-foreground-secondary">Best single run in {ev.featuredTitle} during the event. Top 3 win a trophy and coins when the event ends.</p>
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
                className={`${CHIP} ${chipTone(!p.cosmetics.frame)}`}
              >
                {!p.cosmetics.frame && <SegmentPill id="equip-frame" className="rounded-[8px]" />}
                <span className="relative">None</span>
              </button>
              {frames.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={p.cosmetics.frame === f.id}
                  title={f.name}
                  disabled={busy !== null}
                  onClick={() => run("f", () => act({ action: "equip", slot: "frame", id: f.id }))}
                  className={`${CHIP} py-1.5 pl-1.5 ${chipTone(p.cosmetics.frame === f.id)}`}
                >
                  {p.cosmetics.frame === f.id && <SegmentPill id="equip-frame" className="rounded-[8px]" />}
                  <span className="relative flex">
                    <CosmeticPreview c={f} size={32} />
                  </span>
                  <span className="relative">{f.name}</span>
                </button>
              ))}
              {!frames.length && <p className="font-hand text-[15px] text-foreground-muted">No frames yet: buy one, or earn them from events and the season pass.</p>}
            </div>
          </div>
          <div className={`${CARD} p-4`}>
            <p className={LABEL}>Profile title</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                aria-pressed={!p.cosmetics.title}
                onClick={() => run("t", () => act({ action: "equip", slot: "title", id: null }))}
                className={`${CHIP} ${chipTone(!p.cosmetics.title)}`}
              >
                {!p.cosmetics.title && <SegmentPill id="equip-title" className="rounded-[8px]" />}
                <span className="relative">None</span>
              </button>
              {titles.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={p.cosmetics.title === t.id}
                  disabled={busy !== null}
                  onClick={() => run("t", () => act({ action: "equip", slot: "title", id: t.id }))}
                  className={`${CHIP} ${chipTone(p.cosmetics.title === t.id)}`}
                >
                  {p.cosmetics.title === t.id && <SegmentPill id="equip-title" className="rounded-[8px]" />}
                  <span className="relative">{t.name}</span>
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
              <li key={`${t.board}`} className={`${CARD} flex items-center gap-4 p-4`}>
                <PrizeDoodle place={t.rank} className={t.rank === 1 ? "h-14 w-12" : "h-12 w-10"} />
                <div>
                  <p className="font-hand text-[16px] font-bold text-accent">{t.label}</p>
                  <p className="font-hand text-[14px] font-bold tabular-nums text-pen">Rank #{t.rank}</p>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="font-hand text-[16px] text-foreground-muted">Finish in the top 3 of a season or event leaderboard to win a trophy.</p>
        )}
      </Section>
    </>
  );
}
