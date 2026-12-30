"use client";

import { FrameGuide, FrameBadge } from "@/components/progress/FrameTier";
import { Link } from "@/i18n/navigation";
import { useEffect, useMemo, useState } from "react";
import type { ClientProgress } from "@/lib/progression/serialize";
import { useProgress, CheckIcon, FramedAvatar, GiftIcon, LockIcon, PlayerBadges, StarIcon, type PlayerLook } from "@/components/progress";
import { useAuth } from "@/components/auth";
import { EventEmblem } from "@/components/seasonal";
import { TetCalendar } from "./TetCalendar";
import { TET_ID } from "@/config/tet2027";
import { getNextEvent } from "@/config/progression/events";
import { gameTitle } from "@/config/progression/quests";
import { getGameById } from "@/config/games";
import { frameTier, FRAME_TIERS, type CosmeticDef } from "@/config/progression/cosmetics";
import { SegmentPill } from "@/components/wall/Segment";
import { FOCUS, SEGMENTS, segment } from "@/components/wall/ui";
import { PrizeDoodle } from "@/components/notebook/Prize";
import { BTN, BTN_GHOST, Bar, CARD, Coins, Countdown, ErrorNote, LABEL, Section, TIER_COLOR, useAction } from "./ui";
import { useLocale, useTranslations } from "next-intl";
import { useProgressText } from "@/i18n/progressText";

/** A choice chip of the collection pickers; the chosen one carries the sliding highlighter. */
const CHIP = `relative inline-flex min-h-11 items-center gap-2 rounded-[8px] border px-3 text-[13px] font-semibold transition-colors duration-200 ${FOCUS}`;
const chipTone = (on: boolean) => (on ? "border-transparent text-foreground" : "border-border bg-surface text-foreground-secondary hover:border-border-hover hover:text-foreground");

// ── Achievements ────────────────────────────────────────────────────

type Filter = "all" | "games" | "milestones" | "secret";

export function AchievementsTab({ p }: { p: ClientProgress }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [game, setGame] = useState<string>("");
  const t = useTranslations("rewards.achievements");
  const text = useProgressText();
  const locale = useLocale();
  const unlocked = p.achievements.filter((a) => a.unlockedAt).length;
  const games = useMemo(() => Array.from(new Set(p.achievements.map((a) => a.game).filter(Boolean))) as string[], [p.achievements]);
  const list = p.achievements
    .filter((a) => (filter === "games" ? a.game && a.tier !== "secret" : filter === "milestones" ? !a.game && a.tier !== "secret" : filter === "secret" ? a.tier === "secret" : true))
    .filter((a) => (filter === "games" && game ? a.game === game : true))
    .sort((a, b) => Number(Boolean(b.unlockedAt)) - Number(Boolean(a.unlockedAt)) || b.progress - a.progress);

  return (
    <Section
      title={t("title")}
      aside={
        <span className="font-hand text-[14px] text-foreground-muted">
          {t.rich("unlocked", { done: unlocked, total: p.achievements.length, b: (c) => <span className="font-bold tabular-nums text-pen">{c}</span> })}
        </span>
      }
    >
      <Bar value={unlocked} max={p.achievements.length} className="mb-5" />
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <div className={`${SEGMENTS} max-w-full overflow-x-auto`} role="group" aria-label={t("filter")}>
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
              <span className="relative">{t(`filters.${f}`)}</span>
            </button>
          ))}
        </div>
        {filter === "games" && (
          <select
            value={game}
            onChange={(e) => setGame(e.target.value)}
            aria-label={t("game")}
            className={`h-11 cursor-pointer rounded-[10px] border border-border bg-surface px-3.5 text-[13px] font-semibold text-foreground-secondary shadow-surface-sm transition-colors duration-200 hover:border-border-hover ${FOCUS}`}
          >
            <option value="">{t("everyGame")}</option>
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
                  {text.tier(a.tier)}
                </span>
              </div>
              <p className="mt-0.5 text-[13px] leading-snug text-foreground-secondary">{a.description}</p>
              {a.unlockedAt ? (
                <p className="mt-2 font-hand text-[13px] font-bold tabular-nums text-pen">
                  {t("gotIt", { date: new Date(a.unlockedAt).toLocaleDateString(locale, { month: "short", day: "numeric", year: "numeric" }) })}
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
  look?: PlayerLook;
}

function Leaderboard({ board }: { board: "season" | "event" }) {
  const { user } = useAuth();
  const t = useTranslations("rewards.board");
  const locale = useLocale();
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
  if (!rows.length) return <p className={`${CARD} px-4 py-6 text-center font-hand text-[17px] text-foreground-muted`}>{t("empty")}</p>;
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
            <FramedAvatar frameId={r.look?.frame} avatarUrl={r.avatarUrl} username={r.username} size={30} />
          </span>
          <span className="flex min-w-0 flex-1 items-center gap-2">
            <Link href={`/players/${encodeURIComponent(r.username)}`} className={`min-w-0 truncate rounded text-[14px] font-semibold text-foreground hover:text-accent ${FOCUS}`}>
              {r.username}
            </Link>
            <PlayerBadges ids={r.look?.badges} size={15} />
          </span>
          <span className="font-mono text-[14px] font-bold tabular-nums text-accent">
            {r.value.toLocaleString(locale)} <span className="text-[12px] font-semibold text-foreground-muted">{t(board === "season" ? "xp" : "pts")}</span>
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
  const t = useTranslations("rewards.season");
  const locale = useLocale();
  const s = p.season;
  const claimable = s.tiers.filter((x) => x.tier <= s.tier && !x.claimed).length;
  const into = s.tier >= s.tiers.length ? s.xpPerTier : s.xp - s.tier * s.xpPerTier;
  return (
    <>
      <Section title={s.name} aside={<Countdown to={s.end} kind="ends" />}>
        <div className={`${CARD} taped p-5 [--tape-rot:2deg] [--tape-w:96px] sm:p-6`}>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className={LABEL}>{t("pass")}</p>
              <p className="mt-2 font-hand text-[34px] font-bold leading-none tabular-nums text-accent">
                {t("tier", { tier: s.tier })}
                <span className="text-[19px] text-foreground-muted">/{s.tiers.length}</span>
              </p>
              <p className="mt-2 text-[13px] tabular-nums text-foreground-muted">{t("xp", { xp: s.xp.toLocaleString(locale) })}</p>
            </div>
            <button type="button" className={BTN} disabled={!claimable || busy !== null} onClick={() => run("all", () => act({ action: "claimSeason" }))}>
              {claimable ? t("claim", { count: claimable }) : t("nothing")}
            </button>
          </div>
          <div className="mt-4 flex items-center gap-3">
            <Bar value={into} max={s.xpPerTier} />
            <span className="shrink-0 font-mono text-[12px] font-semibold tabular-nums text-foreground-muted">
              {into}/{s.xpPerTier}
            </span>
          </div>
          <ErrorNote error={error} />
          <ol className="mt-6 grid grid-cols-5 gap-2 sm:grid-cols-10" aria-label={t("tiersLabel")}>
            {s.tiers.map((x) => {
              const reached = x.tier <= s.tier;
              const special = Boolean(x.cosmetic);
              return (
                <li
                  key={x.tier}
                  title={x.cosmetic ? t("tierPrizeCosmetic", { tier: x.tier, coins: x.coins, cosmetic: x.cosmetic }) : t("tierPrize", { tier: x.tier, coins: x.coins })}
                  className={`relative flex min-h-[4.25rem] flex-col items-center gap-1 rounded-[6px] border-[1.5px] px-1 py-2 text-center ${
                    x.claimed
                      ? "border-solid border-border bg-surface"
                      : reached
                        ? "border-solid border-accent bg-[rgb(255_219_51/0.35)]"
                        : special
                          ? "border-dashed border-tape-gold bg-[color-mix(in_srgb,var(--tape-gold)_10%,transparent)]"
                          : "border-dashed border-border-hover"
                  }`}
                >
                  <span className="font-hand text-[13px] font-bold tabular-nums text-foreground-muted">{x.tier}</span>
                  {special ? <GiftIcon size={16} className="text-[#a77c0d]" /> : <span className="font-mono text-[12px] font-bold tabular-nums text-foreground">{x.coins}</span>}
                  {x.claimed && (
                    <span aria-hidden="true" className="stamp absolute left-1/2 top-1/2 h-9 w-9 -translate-x-1/2 -translate-y-1/2 border-[2.5px] bg-paper/70" style={{ rotate: `${x.tier % 2 ? 12 : -12}deg` }}>
                      <CheckIcon size={15} />
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
          <p className="mt-4 font-hand text-[15px] text-foreground-secondary">{t("note")}</p>
        </div>
      </Section>
      <Section title={t("board")}>
        <Leaderboard board="season" />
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
  const t = useTranslations("rewards.shop");
  return (
    <li className={`${CARD} flex flex-col items-center gap-3 p-4 text-center`}>
      {item.theme && (
        <span className="absolute -right-1.5 -top-2 rotate-6 rounded-[3px] bg-pen px-1.5 py-0.5 font-hand text-[11px] font-bold text-white shadow-surface-sm">{t("limited")}</span>
      )}
      <div className="flex min-h-14 items-center">
        <CosmeticPreview c={item} size={item.kind === "frame" ? 92 : 52} />
      </div>
      <div>
        <p className="font-hand text-[16px] font-bold text-accent">{item.name}</p>
        {item.kind === "frame" ? <FrameBadge id={item.id} /> : <p className="mt-0.5 font-hand text-[12px] font-bold uppercase tracking-[0.14em] text-foreground-muted">{t("kinds.title")}</p>}
      </div>
      {item.owned ? (
        <span className="inline-flex min-h-10 items-center gap-1.5 font-hand text-[15px] font-bold text-pen">
          <CheckIcon size={15} /> {t("owned")}
        </span>
      ) : (
        <button type="button" className={BTN} disabled={busy !== null || coins < (item.price ?? 0)} onClick={() => run("buy", () => act({ action: "buy", id: item.id }))}>
          {busy ? t("buying") : t.rich("buy", { coins: () => <Coins n={item.price ?? 0} className="text-white" /> })}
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
  const t = useTranslations("rewards.event");
  const text = useProgressText();
  const locale = useLocale();
  const ev = p.event;
  if (!ev) {
    const next = getNextEvent();
    return (
      <>
      <TetCalendar />
      <Section title={t("title")}>
        <div className={`${CARD} flex flex-col items-center gap-4 p-8 text-center`}>
          {next && <EventEmblem theme={next.theme} size={120} />}
          <p className="font-hand text-[18px] font-bold text-foreground-secondary">{t("none")}</p>
          {next && (
            <p className="text-[14px] text-foreground-muted">
              {t.rich("next", { name: text.eventName(next), b: (c) => <span className="font-semibold text-foreground">{c}</span> })} · <Countdown to={next.start} kind="starts" />
            </p>
          )}
        </div>
      </Section>
      </>
    );
  }
  const featured = getGameById(ev.featuredGame);
  const opened = ev.giftsOpened.includes(ev.day);
  const limited = p.shop.filter((s) => s.theme === ev.theme);
  return (
    <>
      <TetCalendar />
      {ev.id !== TET_ID && <div className="mt-8 scroll-mt-24" id="new-year">
      <Section title={ev.name} aside={<Countdown to={ev.end} kind="ends" />}>
        <div
          className={`${CARD} taped-corners border-[1.5px] p-5 sm:p-6`}
          style={{ borderColor: "color-mix(in srgb, var(--event-accent, #8fb3d9) 55%, var(--border))", backgroundColor: "color-mix(in srgb, var(--event-accent, #8fb3d9) 7%, var(--surface))" }}
        >
          <div className="flex flex-col items-center gap-5 sm:flex-row">
            <EventEmblem theme={ev.theme} size={120} />
            <div className="flex-1 text-center sm:text-left">
              <p className="font-hand text-[18px] font-bold leading-snug text-foreground">{ev.tagline}</p>
              <p className="mt-2 font-hand text-[15px] tabular-nums text-foreground-muted">
                {t.rich("dayOf", { day: ev.day, length: ev.length, b: (c) => <span className="font-bold text-pen">{c}</span> })}
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">
                <button type="button" className={BTN} disabled={opened || gift.busy !== null} onClick={() => gift.run("gift", () => act({ action: "claimEventGift", eventId: ev.id, day: ev.day }))}>
                  <GiftIcon size={14} />
                  {opened ? t("giftOpened") : t("openGift", { coins: ev.giftToday })}
                </button>
                {featured && (
                  <Link href={featured.route} className={BTN_GHOST}>
                    {t("play", { game: featured.title })}
                  </Link>
                )}
              </div>
              <ErrorNote error={gift.error} />
            </div>
          </div>
          <ol className="mt-6 grid grid-cols-7 gap-1.5 sm:grid-cols-[repeat(14,minmax(0,1fr))]" aria-label={t("calendar")}>
            {Array.from({ length: ev.length }, (_, i) => {
              const d = i + 1;
              const got = ev.giftsOpened.includes(d);
              const isToday = d === ev.day;
              const special = ev.giftFrameDay === d;
              return (
                <li
                  key={d}
                  title={special && ev.giftFrame ? t("dayPrize", { day: d, prize: ev.giftFrame }) : t("day", { day: d })}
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
          {ev.giftFrame && ev.giftFrameDay && <p className="mt-3 font-hand text-[15px] text-foreground-secondary">{t("frameNote", { day: ev.giftFrameDay, frame: ev.giftFrame })}</p>}
        </div>
      </Section>

      </div>}

      <Section title={t("quests")} aside={ev.questTitle ? <span className="font-hand text-[14px] text-foreground-muted">{t("questsNote", { title: ev.questTitle })}</span> : undefined}>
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
                    {q.progress.toLocaleString(locale)}/{q.target.toLocaleString(locale)}
                  </span>
                </div>
                <div className="mt-3">
                  {q.claimed ? (
                    <span className="inline-flex items-center gap-1.5 font-hand text-[15px] font-bold text-pen">
                      <CheckIcon size={15} /> {t("claimed")}
                    </span>
                  ) : (
                    <button type="button" className={BTN} disabled={!done || quest.busy !== null} onClick={() => quest.run(q.id, () => act({ action: "claimEventQuest", id: q.id, eventId: ev.id }))}>
                      {done ? t("claim") : t("inProgress")}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        <ErrorNote error={quest.error} />
      </Section>

      <div id="tet-board" className="mt-12 scroll-mt-24">
      <Section
        title={t("board", { game: ev.featuredTitle })}
        aside={
          <span className="font-hand text-[14px] text-foreground-muted">
            {t.rich("best", { score: ev.best.toLocaleString(locale), b: (c) => <span className="font-bold tabular-nums text-pen">{c}</span> })}
          </span>
        }
      >
        <p className="mb-4 font-hand text-[15px] text-foreground-secondary">{t("boardNote", { game: ev.featuredTitle })}</p>
        <Leaderboard board="event" />
      </Section>

      </div>
      {limited.length > 0 && (
        <Section title={t("limited")}>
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
  const t = useTranslations("rewards.shop");
  const owned = p.cosmetics.owned.filter((c): c is NonNullable<typeof c> => Boolean(c));
  const frames = owned.filter((c) => c.kind === "frame")
    .sort((a, b) => FRAME_TIERS.indexOf(frameTier(b)) - FRAME_TIERS.indexOf(frameTier(a)));
  const titles = owned.filter((c) => c.kind === "title");
  return (
    <>
      <Section title={t("title")} aside={<Coins n={p.coins} className="text-sm" />}>
        <ul className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {p.shop.map((item) => (
            <ShopItem key={item.id} item={item} coins={p.coins} />
          ))}
        </ul>
      </Section>

      <Section title={t("collection")}>
        <FrameGuide season={p.season.number} />
        <div className="grid gap-4 lg:grid-cols-2">
          <div className={`${CARD} p-4`}>
            <p className={LABEL}>{t("frame")}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                aria-pressed={!p.cosmetics.frame}
                onClick={() => run("f", () => act({ action: "equip", slot: "frame", id: null }))}
                className={`${CHIP} ${chipTone(!p.cosmetics.frame)}`}
              >
                {!p.cosmetics.frame && <SegmentPill id="equip-frame" className="rounded-[8px]" />}
                <span className="relative">{t("none")}</span>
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
                    <CosmeticPreview c={f} size={60} />
                  </span>
                  <span className="relative flex flex-col items-start gap-1">{f.name}<FrameBadge id={f.id} /></span>
                </button>
              ))}
              {!frames.length && <p className="font-hand text-[15px] text-foreground-muted">{t("noFrames")}</p>}
            </div>
          </div>
          <div className={`${CARD} p-4`}>
            <p className={LABEL}>{t("title_")}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                aria-pressed={!p.cosmetics.title}
                onClick={() => run("t", () => act({ action: "equip", slot: "title", id: null }))}
                className={`${CHIP} ${chipTone(!p.cosmetics.title)}`}
              >
                {!p.cosmetics.title && <SegmentPill id="equip-title" className="rounded-[8px]" />}
                <span className="relative">{t("none")}</span>
              </button>
              {titles.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={p.cosmetics.title === c.id}
                  disabled={busy !== null}
                  onClick={() => run("t", () => act({ action: "equip", slot: "title", id: c.id }))}
                  className={`${CHIP} ${chipTone(p.cosmetics.title === c.id)}`}
                >
                  {p.cosmetics.title === c.id && <SegmentPill id="equip-title" className="rounded-[8px]" />}
                  <span className="relative">{c.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
        <ErrorNote error={error} />
      </Section>

      <Section title={t("trophies")}>
        {p.trophies.length ? (
          <ul className="grid gap-3 sm:grid-cols-3">
            {p.trophies.map((x) => (
              <li key={`${x.board}`} className={`${CARD} flex items-center gap-4 p-4`}>
                <PrizeDoodle place={x.rank} className={x.rank === 1 ? "h-14 w-12" : "h-12 w-10"} />
                <div>
                  <p className="font-hand text-[16px] font-bold text-accent">{x.label}</p>
                  <p className="font-hand text-[14px] font-bold tabular-nums text-pen">{t("rank", { rank: x.rank })}</p>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="font-hand text-[16px] text-foreground-muted">{t("noTrophies")}</p>
        )}
      </Section>
    </>
  );
}
