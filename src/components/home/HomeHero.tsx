"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { dailyRuleFor } from "@/config/daily";
import { GAMES, getGameDisplayTitle } from "@/config/games";
import { nextVnMidnight, vnDayIndex, vnDayKey } from "@/lib/vnTime";
import type { ArcadeLive } from "@/components/landing/observatory/useArcadeLive";
import { CaroDoodle } from "./CaroDoodle";
import { PenArrow, Squiggle, Tally } from "@/components/notebook/doodles";
import { clockLabel, useNow } from "./useNow";

const FOCUS = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/** The date line every notebook page starts with, written in the browser's own day. */
function DateLine() {
  const now = useNow();
  const label = now
    ? new Date(now).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "Asia/Ho_Chi_Minh" })
    : " ";
  return (
    <p className="write-in font-hand text-lg font-semibold text-pen">
      {label}
    </p>
  );
}

/** Players online as tally marks (the count is printed too). */
function OnlineTally({ live }: { live: ArcadeLive }) {
  const rooms = live.lobbies.length;
  return (
    <div className="write-in mt-10 flex flex-wrap items-center gap-x-4 gap-y-2 [--write-delay:0.3s]" aria-live="polite">
      {live.status === "offline" ? (
        <p className="font-hand text-lg text-foreground-muted">The game server is napping. Solo games still work.</p>
      ) : live.online === null ? (
        <p className="font-hand text-lg text-foreground-muted">Counting who&apos;s online…</p>
      ) : (
        <>
          <p className="font-hand text-lg font-semibold text-foreground-secondary">Online now</p>
          <span className="text-accent">
            <Tally count={live.online} />
          </span>
          <p className="font-hand text-2xl font-bold tabular-nums text-accent">{live.online}</p>
          {rooms > 0 && (
            <a href="#rooms" className={`scribble-link font-hand text-lg font-semibold text-pen ${FOCUS}`}>
              {rooms} {rooms === 1 ? "room" : "rooms"} open
            </a>
          )}
        </>
      )}
    </div>
  );
}

/** Today's Daily Challenge on a taped sticky note, with the time left on today's board. */
function DailyNote({ className = "" }: { className?: string }) {
  const now = useNow();
  const rule = now ? dailyRuleFor(vnDayKey(now)) : null;
  const left = now ? clockLabel(nextVnMidnight(now) - now) : "--:--:--";
  return (
    <aside
      aria-label="Daily challenge"
      className={`sticky-note taped drop-in relative px-5 pb-4 pt-6 [--drop-delay:0.45s] [--note-rot:2.5deg] [--tape-rot:-4deg] ${className}`}
    >
      <p className="font-hand text-sm font-bold uppercase tracking-[0.12em] text-pen">Daily challenge</p>
      <p className="mt-1 font-hand text-[26px] font-bold leading-tight">
        {rule ? getGameDisplayTitle(rule.id) : "Today's board"}
      </p>
      <p className="mt-1.5 text-sm leading-snug">
        {rule ? rule.goal : "One shared board a day."} Same board for everyone, one ranked try.
      </p>
      <p className="mt-3 text-xs font-medium">
        New board in <span className="font-bold tabular-nums">{left}</span>
      </p>
      <Link href="/daily" className={`mt-1 inline-flex min-h-11 items-center gap-1.5 font-hand text-lg font-bold text-accent ${FOCUS}`}>
        Play today&apos;s board
        <PenArrow className="h-3.5 w-7" draw={false} />
      </Link>
    </aside>
  );
}

// Score games whose top three take turns on the home page, one per day.
const HI_SCORE_GAMES = ["blockdrop", "neonsnake", "flappybird", "brickbreaker", "spaceinvaders", "2048", "line98", "trex", "eggpop"];

type ScoreRow = { rank: number; username: string; score: number };

/** The red-pen HI-SCORES list: today's game's top three from the real leaderboard. */
function HiScores({ className = "" }: { className?: string }) {
  const now = useNow();
  const gameId = now ? HI_SCORE_GAMES[vnDayIndex(now) % HI_SCORE_GAMES.length] : null;
  const [rows, setRows] = useState<{ game: string; list: ScoreRow[] | null } | null>(null);

  useEffect(() => {
    if (!gameId) return;
    let cancelled = false;
    fetch(`/api/leaderboard?game=${encodeURIComponent(gameId)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((data: { leaderboard?: ScoreRow[] }) => {
        if (!cancelled) setRows({ game: gameId, list: (data.leaderboard ?? []).slice(0, 3) });
      })
      .catch(() => {
        if (!cancelled) setRows({ game: gameId, list: null });
      });
    return () => {
      cancelled = true;
    };
  }, [gameId]);

  const list = rows && rows.game === gameId ? rows.list : undefined;
  const title = gameId ? getGameDisplayTitle(gameId) : "";

  return (
    <section aria-labelledby="hi-scores-title" className={`drop-in [--drop-delay:0.6s] ${className}`}>
      <h2 id="hi-scores-title" className="flex flex-wrap items-baseline gap-x-2">
        <span className="font-hand text-base font-bold uppercase tracking-[0.14em] text-pen">Hi-scores</span>
        <span className="font-hand text-lg font-bold text-foreground">{title}</span>
      </h2>
      <ol className="mt-1.5">
        {list === undefined
          ? [0, 1, 2].map((i) => (
              <li key={i} className="flex h-8 items-center border-b border-dashed border-border text-foreground-muted" aria-hidden="true">
                <span className="font-hand">{i + 1}. · · ·</span>
              </li>
            ))
          : list === null || list.length === 0
            ? (
              <li className="flex min-h-8 items-center border-b border-dashed border-border font-hand text-lg text-foreground-secondary">
                {list === null ? "Scores are resting. Try again soon." : "No scores yet. Be the first!"}
              </li>
            )
            : list.map((r) => (
              <li key={r.username} className="flex h-8 items-baseline gap-2 border-b border-dashed border-border">
                <span className="w-5 shrink-0 font-hand text-lg font-bold text-pen">{r.rank}.</span>
                <span className="min-w-0 truncate font-hand text-lg font-semibold text-foreground">{r.username}</span>
                <span className="mb-1.5 min-w-4 flex-1 self-end border-b-2 border-dotted border-border" aria-hidden="true" />
                <span className="text-[15px] font-bold tabular-nums text-foreground">{r.score.toLocaleString("en-US")}</span>
              </li>
            ))}
      </ol>
      {gameId && (
        <Link
          href={`/leaderboard?game=${gameId}`}
          className={`mt-2 inline-flex min-h-11 items-center gap-1.5 font-hand text-base font-bold text-accent ${FOCUS}`}
        >
          Full leaderboard
          <PenArrow className="h-3 w-6" draw={false} />
        </Link>
      )}
    </section>
  );
}

export function HomeHero({ live }: { live: ArcadeLive }) {
  const total = GAMES.length;
  return (
    <section className="relative mx-auto max-w-7xl px-4 pb-14 pt-8 sm:px-6 sm:pt-12 lg:px-8 lg:pb-20">
      <div className="grid items-start gap-x-12 gap-y-10 xl:grid-cols-[minmax(0,1fr)_620px]">
        <div className="max-w-[36rem] xl:pt-6">
          <DateLine />
          <h1 className="write-in mt-3 text-balance font-hand text-[clamp(2.35rem,5.2vw,4.1rem)] font-bold leading-[1.08] tracking-[-0.01em] text-accent [--write-delay:0.05s]">
            The games from the back of your{" "}
            <span className="whitespace-nowrap">
              <span className="hl swipe-in text-pen">notebook</span>,
            </span>{" "}
            now online.
          </h1>
          <p className="write-in mt-5 max-w-[34ch] text-lg leading-relaxed text-foreground-secondary [--write-delay:0.12s]">
            {total} classics in your browser: Caro, Chess, Minesweeper, Sudoku, Block Drop and more. Duel a friend with a
            room code. No downloads, no passwords.
          </p>
          <div className="write-in mt-8 flex flex-wrap items-center gap-x-7 gap-y-4 [--write-delay:0.2s]">
            <Link href="/games/caro" className={`btn-ink h-12 px-6 text-base ${FOCUS}`}>
              Play Caro
              <PenArrow className="h-3.5 w-7" draw={false} />
            </Link>
            <Link href="/games" className={`group relative inline-flex min-h-11 items-center font-hand text-xl font-bold text-accent ${FOCUS}`}>
              Browse all {total} games
              <Squiggle className="absolute -bottom-0.5 left-0 h-2.5 w-full text-accent transition-transform duration-300 group-hover:scale-x-105" delay={0.9} />
            </Link>
          </div>
          <OnlineTally live={live} />
        </div>

        <div className="relative">
          <div className="flex flex-col gap-8 sm:flex-row sm:items-start sm:gap-6 xl:block">
            <CaroDoodle />
            <DailyNote className="w-full max-w-[17rem] self-center sm:mt-6 sm:self-start xl:absolute xl:right-0 xl:top-0 xl:mt-0 xl:w-[196px]" />
          </div>
          <HiScores className="mt-6 max-w-[22rem]" />
        </div>
      </div>
    </section>
  );
}
