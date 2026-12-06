"use client";

/**
 * /daily: today's Daily Challenge. Shows the day's game and rule, starts the one ranked attempt
 * (the game runs inside a DailyProvider, see DailyContext.tsx), then the result, the streak and
 * the day's board. A finished player can practise the same board (not saved).
 */

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth, LoginModal } from "@/components/auth";
import type { DailyState } from "@/lib/daily";
import { DailyProvider, type DailyMode } from "./DailyContext";
import { DAILY_GAME_COMPONENTS } from "./dailyGames";

type Phase = "idle" | "ranked" | "practice";

const CARD = "rounded-2xl border border-border bg-surface p-5 sm:p-6";
const LABEL = "text-[11px] font-semibold uppercase tracking-[0.16em] text-foreground-muted";
const BTN_PRIMARY =
  "inline-flex items-center justify-center rounded-xl bg-cta px-5 py-2.5 text-sm font-semibold text-cta-foreground transition-colors duration-200 hover:bg-cta-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 disabled:opacity-50";
const BTN_SECONDARY =
  "inline-flex items-center justify-center rounded-xl border border-border px-5 py-2.5 text-sm font-semibold text-foreground transition-colors duration-200 hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60";

function formatTime(sec: number | null): string {
  if (sec === null) return "—";
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m >= 60 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
}

function formatResult(metric: DailyState["metric"], r: { score: number | null; timeSec: number | null; guesses: number | null }): string {
  if (metric === "score") return (r.score ?? 0).toLocaleString("en-US");
  if (metric === "time") return formatTime(r.timeSec);
  return r.guesses ? `${r.guesses}/6 · ${formatTime(r.timeSec)}` : "—";
}

function formatDay(day: string): string {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

const replayHref = (day: string, username: string) => `/daily/replay/${day}/${encodeURIComponent(username)}`;

function PlayIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M8 5.5v13l10.5-6.5L8 5.5z" />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </svg>
  );
}

function FlameIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 21c4 0 7-2.7 7-6.6 0-3.2-2-5.6-4-7.4-.3 2-1.3 3.2-2.6 3.8.3-3.4-1.2-6.3-4.4-7.8.4 3.6-3 5.8-3 10.4C5 18.3 8 21 12 21Z" />
    </svg>
  );
}

function outcomeLine(state: DailyState): string {
  const me = state.me;
  if (!me) return "";
  if (me.outcome === "ranked") return `Rank ${me.rank} of ${state.ranked}`;
  if (me.outcome === "unverified") return "Not ranked: the run could not be verified";
  if (state.metric === "guesses") return "Out of guesses: no rank today";
  return state.game === "minesweeper" ? "Hit a mine: no rank today" : "Not solved: no rank today";
}

type Loaded = { state: DailyState; error: null } | { state: null; error: string };

async function fetchDaily(): Promise<Loaded> {
  try {
    const res = await fetch("/api/daily", { cache: "no-store" });
    const data = await res.json();
    if (!res.ok) throw new Error(typeof data?.error === "string" ? data.error : "");
    return { state: data as DailyState, error: null };
  } catch (err) {
    return { state: null, error: (err as Error).message || "Could not load the Daily Challenge" };
  }
}

export function DailyChallenge() {
  const { user, isLoading } = useAuth();
  const [state, setState] = useState<DailyState | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [forfeited, setForfeited] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
  const [showLogin, setShowLogin] = useState(false);
  const [practiceKey, setPracticeKey] = useState(0);

  const apply = useCallback((r: Loaded) => {
    if (r.state) setState(r.state);
    setLoadError(r.error);
  }, []);
  const load = useCallback(() => fetchDaily().then(apply), [apply]);

  // Reload when the signed-in player changes (their attempt and streak).
  const userId = user?.id ?? null;
  useEffect(() => {
    let alive = true;
    void fetchDaily().then((r) => {
      if (alive) apply(r);
    });
    return () => {
      alive = false;
    };
  }, [apply, userId]);

  const finished = state?.me?.status === "finished";

  // The run's match record finishes the attempt on the server: poll until it has.
  useEffect(() => {
    if (phase !== "ranked" || finished) return;
    const id = setInterval(() => void load(), 8000);
    return () => clearInterval(id);
  }, [phase, finished, load]);

  // Leaving the page mid-run ends the attempt: ask first.
  useEffect(() => {
    if (phase !== "ranked" || finished || forfeited) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [phase, finished, forfeited]);

  const day = state?.day ?? "";
  const difficulty = state?.difficulty ?? null;
  const seed = state?.seed ?? undefined;
  const mode = useMemo<DailyMode | null>(() => {
    if (phase === "ranked") {
      return {
        kind: "ranked",
        day,
        difficulty,
        onStartError: (message) => {
          setStartError(message);
          setPhase("idle");
          void load();
        },
        onForfeit: () => setForfeited(true),
      };
    }
    if (phase === "practice") return { kind: "practice", day, difficulty, seed };
    return null;
  }, [phase, day, difficulty, seed, load]);

  const start = () => {
    setStartError(null);
    setForfeited(false);
    setPhase("ranked");
  };

  const practise = () => {
    setPracticeKey((k) => k + 1);
    setPhase("practice");
  };

  if (!state) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center text-sm text-foreground-secondary">
        {loadError ? (
          <div className="space-y-4">
            <p>{loadError}</p>
            <button type="button" onClick={() => void load()} className={BTN_SECONDARY}>
              Try again
            </button>
          </div>
        ) : (
          <p>Loading today’s challenge…</p>
        )}
      </div>
    );
  }

  const Game = DAILY_GAME_COMPONENTS[state.game];
  const me = state.me;
  const canPractise = finished && Boolean(state.seed) && state.metric !== "guesses";
  // Today's replays show today's board: open once the player has finished.
  const canWatch = finished;

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-8 sm:py-12">
      {showLogin && (
        <LoginModal
          title="Sign in to play"
          subtitle="The Daily Challenge ranks signed-in players. Your result, streak and coins are saved to your account."
          onSuccess={() => setShowLogin(false)}
          onClose={() => setShowLogin(false)}
        />
      )}

      {/* ── Head ─────────────────────────────────────────────── */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className={`${LABEL} flex items-center gap-2`}>
            <CalendarIcon />
            Daily Challenge · {formatDay(state.day)}
          </p>
          <h1 className="mt-2 text-3xl font-extrabold text-foreground sm:text-4xl">{state.title}</h1>
          <p className="mt-1 text-sm text-foreground-secondary">
            {state.goal} Same board for everyone, one ranked attempt. New challenge at 00:00 (UTC+7).
          </p>
        </div>
        <dl className="flex shrink-0 gap-6 text-sm">
          <div>
            <dt className={LABEL}>Players</dt>
            <dd className="mt-1 font-mono text-lg tabular-nums text-foreground">{state.players}</dd>
          </div>
          {user && (
            <div>
              <dt className={`${LABEL} flex items-center gap-1.5`}>
                <FlameIcon />
                Streak
              </dt>
              <dd className="mt-1 font-mono text-lg tabular-nums text-foreground">
                {state.streak} {state.streak === 1 ? "day" : "days"}
              </dd>
            </div>
          )}
        </dl>
      </header>

      {/* ── Playing ──────────────────────────────────────────── */}
      {mode && Game && (
        <section className="flex flex-col gap-4" aria-label={`${state.title} daily board`}>
          <div className="rounded-xl border border-border bg-background-secondary/40 px-4 py-3 text-sm text-foreground-secondary" role="status">
            {phase === "practice" ? (
              <>Practice on today’s board. Nothing is saved.</>
            ) : finished && me ? (
              <span className="flex flex-wrap items-center justify-between gap-3">
                <span>
                  Finished: <span className="font-mono tabular-nums text-foreground">{formatResult(state.metric, me)}</span> · {outcomeLine(state)} ·{" "}
                  <span className="font-mono tabular-nums">+{me.coins}</span> coins
                </span>
                <a href="#daily-board" className="text-accent hover:underline">
                  See the board
                </a>
              </span>
            ) : forfeited ? (
              <>Your ranked attempt ended when you started a new game. You are practising: nothing is saved.</>
            ) : (
              <>Ranked attempt in progress. Starting a new game or leaving this page ends it.</>
            )}
          </div>
          <DailyProvider value={mode}>
            <Game key={phase === "practice" ? `practice-${practiceKey}` : "ranked"} />
          </DailyProvider>
        </section>
      )}

      {/* ── Before / after the attempt ───────────────────────── */}
      {!mode && (
        <section className={CARD}>
          {!user ? (
            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-foreground-secondary">Sign in to play today’s challenge and keep your streak.</p>
              <button type="button" onClick={() => setShowLogin(true)} className={BTN_PRIMARY} disabled={isLoading}>
                Sign in to play
              </button>
            </div>
          ) : !me ? (
            <div className="flex flex-col gap-5">
              <ul className="space-y-1.5 text-sm text-foreground-secondary">
                <li>Everyone plays the same {state.title} board today{state.difficulty ? ` (${state.difficulty})` : ""}.</li>
                <li>You get one ranked attempt. Starting a new game or leaving the page ends it.</li>
                <li>Coin continues are off. Finishing earns coins, more for a longer streak.</li>
              </ul>
              {startError && (
                <p className="text-sm text-red-400" role="alert">
                  {startError}
                </p>
              )}
              <div>
                <button type="button" onClick={start} className={BTN_PRIMARY}>
                  Start today’s challenge
                </button>
              </div>
            </div>
          ) : me.status === "started" ? (
            <p className="text-sm text-foreground-secondary">
              Your attempt today was started but not finished, so it has no result. Come back tomorrow for a new board.
            </p>
          ) : (
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className={LABEL}>Your result</p>
                <p className="mt-1 font-mono text-3xl tabular-nums text-foreground">{formatResult(state.metric, me)}</p>
                <p className="mt-1 text-sm text-foreground-secondary">
                  {outcomeLine(state)} · <span className="font-mono tabular-nums">+{me.coins}</span> coins ·{" "}
                  <span className="font-mono tabular-nums">{me.streak}</span>-day streak
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                {canPractise && (
                  <button type="button" onClick={practise} className={BTN_PRIMARY}>
                    Practise this board
                  </button>
                )}
                {me.outcome !== "unverified" && user && (
                  <Link href={replayHref(state.day, user.username)} className={BTN_SECONDARY}>
                    Watch your run
                  </Link>
                )}
                <Link href={`/games/${state.game}`} className={BTN_SECONDARY}>
                  Play {state.title}
                </Link>
              </div>
            </div>
          )}
        </section>
      )}

      {/* ── Board ────────────────────────────────────────────── */}
      <section id="daily-board" className={CARD} aria-labelledby="daily-board-title">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="daily-board-title" className="text-lg font-bold text-foreground">
            Today’s board
          </h2>
          <p className="text-xs text-foreground-muted">
            <span className="font-mono tabular-nums">{state.ranked}</span> ranked · replay-verified results only
          </p>
        </div>
        {state.board.length === 0 ? (
          <p className="mt-4 text-sm text-foreground-secondary">No results yet today. Be the first on the board.</p>
        ) : (
          <ol className="mt-4 divide-y divide-border">
            {state.board.map((r) => {
              const mine = user?.username === r.username;
              return (
                <li
                  key={`${r.rank}-${r.username}`}
                  className={`flex items-center gap-4 py-2.5 text-sm ${mine ? "text-foreground" : "text-foreground-secondary"}`}
                >
                  <span className="w-8 shrink-0 font-mono tabular-nums text-foreground-muted">{r.rank}</span>
                  <Link href={`/players/${encodeURIComponent(r.username)}`} className="min-w-0 flex-1 truncate hover:text-foreground">
                    {r.username}
                    {mine && <span className="ml-2 text-xs text-accent">You</span>}
                  </Link>
                  <span className="font-mono tabular-nums text-foreground">{formatResult(state.metric, r)}</span>
                  {canWatch && (
                    <Link
                      href={replayHref(state.day, r.username)}
                      aria-label={`Watch ${r.username}’s run`}
                      title="Watch replay"
                      className="-my-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-foreground-muted transition-colors duration-200 hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
                    >
                      <PlayIcon />
                    </Link>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </div>
  );
}
