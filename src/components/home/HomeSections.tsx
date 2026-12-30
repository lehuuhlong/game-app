"use client";

import { Link } from "@/i18n/navigation";
import { useState, type ReactNode } from "react";
import { useVietnamDate } from "@/hooks/useVietnamDate";
import { gameAvailable } from "@/config/tet2027";
import { GAMES, getGameById, getNewGames, type GameInfo } from "@/config/games";
import { dailyQuests, describeQuest } from "@/config/progression/quests";
import { QUEST_REWARDS } from "@/config/progression/rewards";
import { vnDayKey } from "@/lib/vnTime";
import { GAME_DURATIONS } from "@/components/landing/GameCard3D";
import type { ArcadeLive } from "@/components/landing/observatory/useArcadeLive";
import { getGameSvgIcon } from "@/components/landing/GameIcons";
import { GameNote } from "@/components/notebook/GameNote";
import { useAuth } from "@/components/auth";
import { useProgress, CoinIcon } from "@/components/progress";
import { DoodleStar, PenArrow, Squiggle, Tick } from "@/components/notebook/doodles";
import { useNow } from "./useNow";
import { useTranslations } from "next-intl";
import { useGameDescription } from "@/i18n/gameText";
import { useQuestText } from "@/i18n/useQuestText";

const FOCUS = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/** A page section with a hand-lettered heading and its squiggle underline. */
function Page({
  id,
  title,
  note,
  aside,
  children,
}: {
  id?: string;
  title: string;
  /** A red-pen margin note written under the heading. */
  note?: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  const headingId = `${id ?? title.toLowerCase().replace(/[^a-z]+/g, "-")}-title`;
  return (
    <section id={id} aria-labelledby={headingId} className="mx-auto max-w-7xl scroll-mt-24 px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <h2 id={headingId} className="relative inline-block font-hand text-[clamp(1.9rem,3.6vw,2.6rem)] font-bold leading-tight text-accent">
            {title}
            <Squiggle className="absolute -bottom-2 left-0 h-3 w-full text-highlighter" draw={false} />
          </h2>
          {note && <p className="mt-4 font-hand text-[17px] font-bold text-pen">{note}</p>}
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}

/* ── Homework: today's three quests ──────────────────────────────── */

export function Homework() {
  const now = useNow();
  const { user } = useAuth();
  const { progress } = useProgress();
  const t = useTranslations("home.homework");
  const questText = useQuestText();
  const quests =
    user && progress
      ? progress.daily.items.map((q) => ({
          id: q.id,
          text: questText(q, q.description),
          done: q.progress >= q.target,
          claimed: q.claimed,
          progress: `${Math.min(q.progress, q.target).toLocaleString("en-US")}/${q.target.toLocaleString("en-US")}`,
          coins: q.reward.coins,
          game: q.game,
        }))
      : now
        ? dailyQuests(vnDayKey(now)).map((q) => ({
            id: q.id,
            text: questText(q, describeQuest(q)),
            done: false,
            claimed: false,
            progress: null as string | null,
            coins: QUEST_REWARDS[q.tier as keyof typeof QUEST_REWARDS]?.coins ?? 0,
            game: q.game ?? null,
          }))
        : null;

  return (
    <Page
      id="homework"
      note={t("note")}
      title={t("title")}
      aside={
        <Link href="/rewards" className={`inline-flex min-h-11 items-center gap-2 font-hand text-lg font-bold text-accent ${FOCUS}`}>
          {t("handIn")}
          <PenArrow className="h-3.5 w-7" draw={false} />
        </Link>
      }
    >
      <div className="sheet relative max-w-3xl overflow-hidden">
        {/* The card's own red margin line */}
        <span className="absolute inset-y-0 left-12 w-px bg-[var(--margin-rule)] sm:left-16" aria-hidden="true" />
        <ul className="ruled">
          {(quests ?? [0, 1, 2].map((i) => ({ id: String(i), text: "", done: false, claimed: false, progress: null, coins: 0, game: null }))).map((q, i) => (
            <li key={q.id} className="flex min-h-16 items-center gap-4 border-b border-dashed border-border py-3 pl-3 pr-4 last:border-b-0 sm:pl-4 sm:pr-6">
              <span
                className={`relative flex h-7 w-7 shrink-0 items-center justify-center rounded-[5px] border-2 ${
                  q.done ? "border-pen text-pen" : "border-foreground-muted/60 text-transparent"
                }`}
                aria-hidden="true"
              >
                {q.done && <Tick className="h-6 w-6" delay={0.2 + i * 0.15} />}
              </span>
              <div className="min-w-0 flex-1 pl-3 sm:pl-6">
                <p className={`font-hand text-lg font-semibold leading-snug ${q.text ? "text-foreground" : "text-foreground-muted"} ${q.claimed ? "line-through decoration-pen decoration-2" : ""}`}>
                  {q.text || "· · ·"}
                </p>
                {q.progress && <p className="text-sm tabular-nums text-foreground-muted">{q.done ? t("done") : t("progress", { progress: q.progress })}</p>}
              </div>
              {q.coins > 0 && (
                <span className="inline-flex shrink-0 items-center gap-1 font-hand text-lg font-bold tabular-nums text-pen">
                  +{q.coins}
                  <CoinIcon size={16} className="text-[#c48a0c]" />
                </span>
              )}
              {q.game && getGameById(q.game) && (
                <Link
                  href={getGameById(q.game)!.route}
                  aria-label={t("playGame", { game: getGameById(q.game)!.title })}
                  className={`hidden h-11 shrink-0 items-center rounded-[10px] border-2 border-accent px-3 font-hand text-base font-bold text-accent transition-colors hover:bg-accent-light sm:inline-flex ${FOCUS}`}
                >
                  {t("play")}
                </Link>
              )}
            </li>
          ))}
        </ul>
      </div>
      {!user && (
        <p className="mt-4 font-hand text-lg text-foreground-secondary">
          {t("signIn")}
        </p>
      )}
    </Page>
  );
}

/* ── Hot games: a pile of sticky notes, tossed across the page ───── */

const TILTS = [-2.2, 1.6, -1, 2.2, -1.6, 1.2];

export function HotGames({ ids }: { ids: string[] }) {
  const games = ids.map((id) => GAMES.find((g) => g.id === id)).filter((g): g is GameInfo => Boolean(g));
  const today = useVietnamDate();
  const t = useTranslations("home.hot");
  return (
    <Page
      id="hot"
      title={t("title")}
      note={t("note")}
      aside={
        <Link href="/games" className={`inline-flex min-h-11 items-center gap-2 font-hand text-lg font-bold text-accent ${FOCUS}`}>
          {t("all", { count: GAMES.filter((g) => gameAvailable(g.id, today)).length })}
          <PenArrow className="h-3.5 w-7" draw={false} />
        </Link>
      }
    >
      {/* From lg up the notes overlap their neighbours a little, each one over the right edge of
          the one before it (tags are left-aligned, so no title is covered); the note under the
          pointer or focus comes to the top of the pile. */}
      <ul className="grid grid-cols-2 gap-x-4 gap-y-12 sm:gap-x-8 lg:grid-cols-3 lg:gap-x-0 lg:gap-y-14">
        {games.map((g, i) => (
          <li
            key={g.id}
            className={`relative hover:!z-20 focus-within:!z-20 lg:-mx-2.5 ${i % 3 === 1 ? 'lg:translate-y-7' : ''}`}
            style={{ zIndex: (i % 3) + 1 }}
          >
            <GameNote game={g} duration={GAME_DURATIONS[g.id]} tilt={TILTS[i % TILTS.length]} index={i} size="lg" />
          </li>
        ))}
      </ul>
    </Page>
  );
}

/* ── Rooms open now: the class register ──────────────────────────── */

const HOSTABLE = ["chess", "caro", "battleship", "monopoly"];

export function OpenRooms({ live }: { live: ArcadeLive }) {
  const [copied, setCopied] = useState<{ code: string; ok: boolean } | null>(null);
  const offline = live.status === "offline";
  const hostable = GAMES.filter((g) => HOSTABLE.includes(g.id));
  const t = useTranslations("home.rooms");

  const copy = async (code: string) => {
    let ok = false;
    try {
      await navigator.clipboard.writeText(code);
      ok = true;
    } catch {
      // Clipboard blocked (permissions or insecure context): say so instead of faking success.
    }
    setCopied({ code, ok });
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <Page
      id="rooms"
      note={t("note")}
      title={t("title")}
      aside={
        <Link href="/watch" className={`inline-flex min-h-11 items-center gap-2 font-hand text-lg font-bold text-accent ${FOCUS}`}>
          {t("watch")}
          <PenArrow className="h-3.5 w-7" draw={false} />
        </Link>
      }
    >
      <div className="sheet max-w-4xl overflow-hidden">
        {offline ? (
          <p className="p-6 font-hand text-lg text-foreground-secondary">
            {t("offline")}
          </p>
        ) : live.loading ? (
          <p className="p-6 font-hand text-lg text-foreground-muted" aria-busy="true">
            {t("loading")}
          </p>
        ) : live.lobbies.length === 0 ? (
          <div className="p-6">
            <p className="font-hand text-xl text-foreground">{t("empty")}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              {hostable.map((g) => (
                <Link
                  key={g.id}
                  href={g.route}
                  className={`inline-flex min-h-11 items-center gap-2.5 rounded-[10px] border-2 border-accent bg-surface px-4 font-hand text-lg font-bold text-accent transition-colors hover:bg-accent-light ${FOCUS}`}
                >
                  {getGameSvgIcon(g.id, "", 16)}
                  {t("host", { game: g.title })}
                </Link>
              ))}
            </div>
          </div>
        ) : (
          <ul className="ruled">
            {live.lobbies.map((lobby, i) => {
              const state = copied?.code === lobby.roomCode ? (copied.ok ? t("copied") : t("copyFailed")) : null;
              return (
                <li
                  key={lobby.id}
                  className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 border-b border-dashed border-border px-4 py-3 last:border-b-0 sm:grid-cols-[2rem_auto_minmax(0,1fr)_auto_auto_auto] sm:gap-x-4 sm:px-6"
                >
                  <span className="hidden font-hand text-lg font-bold text-pen sm:block">{i + 1}.</span>
                  <span className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-accent/70 text-accent">
                    {getGameSvgIcon(lobby.gameId, "", 18)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-hand text-xl font-bold text-foreground">{lobby.gameTitle}</p>
                    <p className="truncate text-sm text-foreground-secondary">
                      {t("hostedBy", { name: lobby.hostName })}
                      <span className="sm:hidden"> · {lobby.currentPlayers}/{lobby.maxPlayers}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => copy(lobby.roomCode)}
                    aria-label={t("copyCode", { code: lobby.roomCode })}
                    className={`col-start-2 row-start-2 inline-flex h-11 items-center gap-2 justify-self-start rounded-[8px] px-2 text-sm font-bold tabular-nums tracking-[0.12em] text-foreground-secondary transition-colors hover:text-accent sm:col-auto sm:row-auto ${FOCUS}`}
                  >
                    <span aria-live="polite">{state ?? lobby.roomCode}</span>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                      <rect x="9" y="9" width="12" height="12" rx="2" />
                      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                    </svg>
                  </button>
                  <span className="hidden font-hand text-lg tabular-nums text-foreground-secondary sm:block">
                    {lobby.currentPlayers}/{lobby.maxPlayers}
                  </span>
                  <Link href={`${lobby.route}?room=${lobby.roomCode}`} className={`btn-ink row-span-2 h-11 px-5 sm:row-span-1 ${FOCUS}`}>
                    {t("join")}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Page>
  );
}

/* ── New in the notebook: fresh notes stuck over one another ────── */

export function NewArrivals() {
  const now = useNow();
  const fresh = now ? getNewGames(now) : [];
  const t = useTranslations("home.newArrivals");
  const describe = useGameDescription();
  if (fresh.length === 0) return null;
  return (
    <Page id="new" title={t("title")} note={t("note")}>
      <ul className="grid gap-y-10 md:grid-cols-2 md:gap-x-10 md:gap-y-12">
        {fresh.slice(0, 4).map((g, i) => (
          <li key={g.id} className={`relative hover:z-10 focus-within:z-10 ${i % 2 ? 'md:translate-y-8' : ''} ${i >= 2 ? 'max-md:hidden' : ''}`}>
            <GameNote
              game={g}
              duration={GAME_DURATIONS[g.id]}
              tilt={i % 2 ? 1.4 : -1.2}
              index={i + 1}
              layout="wide"
              blurb={describe(g)}
              cta={t("cta")}
              isNew
            />
          </li>
        ))}
      </ul>
    </Page>
  );
}

/* ── Coming soon: pencil sketches in the margin ──────────────────── */

export interface UpcomingGame {
  id: string;
  title: string;
  category: string;
  status: string;
  description: string;
  features: string[];
}

export function ComingSoon({ games }: { games: UpcomingGame[] }) {
  const t = useTranslations("home.comingSoon");
  // The page lists the teasers in English; `home.comingSoon.games.<id>` translates them.
  const localize = (g: UpcomingGame): UpcomingGame => {
    const key = `games.${g.id}` as "games.signalbastion";
    if (!t.has(`${key}.category`)) return g;
    return {
      ...g,
      category: t(`${key}.category`),
      status: t(`${key}.status`),
      description: t(`${key}.description`),
      features: t.raw(`${key}.features`) as string[],
    };
  };
  if (games.length === 0) return null;
  return (
    <Page id="soon" title={t("title")} note={t("note")}>
      <ul className="grid gap-4 md:grid-cols-3 md:gap-6">
        {games.map(localize).map((g, i) => (
          <li
            key={g.id}
            className="relative rounded-[12px] border-2 border-dashed border-foreground-muted/50 bg-paper/70 px-5 py-3 md:p-5"
            style={{ rotate: `${i % 2 ? 0.6 : -0.6}deg` }}
          >
            <p className="font-hand text-2xl font-bold text-foreground-secondary">{g.title}</p>
            <p className="font-hand text-[15px] font-bold text-foreground-muted">
              {g.category} · {g.status}
            </p>
            <p className="mt-2 hidden text-sm leading-relaxed text-foreground-secondary md:block">{g.description}</p>
            <ul className="mt-3 hidden space-y-1 md:block">
              {g.features.map((f) => (
                <li key={f} className="flex items-start gap-2 text-sm text-foreground-secondary">
                  <DoodleStar className="mt-0.5 h-4 w-4 shrink-0 text-foreground-muted" draw={false} />
                  {f}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </Page>
  );
}

/* ── Closing: your move ──────────────────────────────────────────── */

export function YourMove() {
  const t = useTranslations("home.yourMove");
  return (
    <section className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6 lg:px-8">
      <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="font-hand text-[clamp(2rem,4.4vw,3.2rem)] font-bold leading-tight text-accent">
          {t.rich("title", { dot: (chunks) => <span className="text-pen">{chunks}</span> })}
        </p>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link href="/games" className={`btn-ink h-12 px-6 text-base ${FOCUS}`}>
            {t("pick")}
          </Link>
          <Link href="/daily" className={`btn-pencil h-12 px-5 text-base ${FOCUS}`}>
            {t("today")}
          </Link>
        </div>
      </div>
    </section>
  );
}
