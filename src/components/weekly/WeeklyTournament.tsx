"use client";

/**
 * /weekly: this week's Weekly Tournament. Shows the week's game, the prizes and the board, and
 * runs the player's ranked attempts one at a time: each runs inside a DailyProvider whose
 * ranked token comes from `{ weekly: true }` (src/lib/weekly.ts), so the games behave exactly
 * as in the Daily Challenge (fixed difficulty, no coin continues, a restart ends the attempt).
 */

import { Link } from "@/i18n/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth, LoginModal } from "@/components/auth";
import { ArtNote } from "@/components/notebook/ArtNote";
import { Squiggle } from "@/components/notebook/doodles";
import { PrizeDoodle } from "@/components/notebook/Prize";
import { CoinIcon, TrophyIcon } from "@/components/progress/icons";
import { BTN_PRIMARY, BTN_SECONDARY, FOCUS, HEADING, LABEL } from "@/components/wall/ui";
import { DailyProvider, type DailyMode } from "@/components/daily/DailyContext";
import { DAILY_GAME_COMPONENTS } from "@/components/daily/dailyGames";
import { MarginLine, formatResult } from "@/components/daily/DailyChallenge";
import { useNow } from "@/components/home/useNow";
import type { WeeklyAttemptView, WeeklyState } from "@/lib/weekly";

/** The highlighter-yellow "you" row, as on the leaderboard. */
const ME_ROW = "bg-[rgb(255_219_51/0.24)]";

const WEEKLY_START = { weekly: true } as const;

function formatWeek(week: string): string {
  const [y, m, d] = week.split("-").map(Number);
  const start = new Date(Date.UTC(y, m - 1, d));
  const end = new Date(Date.UTC(y, m - 1, d + 6));
  const opts = { timeZone: "UTC" } as const;
  const sameMonth = start.getUTCMonth() === end.getUTCMonth();
  const from = start.toLocaleDateString("en-GB", { ...opts, day: "numeric", ...(sameMonth ? {} : { month: "short" }) });
  const to = end.toLocaleDateString("en-GB", { ...opts, day: "numeric", month: sameMonth ? "long" : "short" });
  return `Week of ${from} – ${to}`;
}

function closesIn(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(total / 86400);
  const h = Math.floor((total % 86400) / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const clock = [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
  return d > 0 ? `${d}d ${clock}` : clock;
}

function attemptNote(a: WeeklyAttemptView | undefined, metric: WeeklyState["metric"]): string {
  if (!a) return "Unused";
  if (a.status === "started") return "Not finished";
  switch (a.outcome) {
    case "ranked":
      return formatResult(metric, a);
    case "lost":
      return "No result";
    case "late":
      return "After the close";
    default:
      return "Not verified";
  }
}

type Loaded = { state: WeeklyState; error: null } | { state: null; error: string };

async function fetchWeekly(): Promise<Loaded> {
  try {
    const res = await fetch("/api/weekly", { cache: "no-store" });
    const data = await res.json();
    if (!res.ok) throw new Error(typeof data?.error === "string" ? data.error : "");
    return { state: data as WeeklyState, error: null };
  } catch (err) {
    return { state: null, error: (err as Error).message || "Could not load the Weekly Tournament" };
  }
}

export function WeeklyTournament() {
  const { user, isLoading } = useAuth();
  const now = useNow();
  const [state, setState] = useState<WeeklyState | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  /** Attempts used before the current one started: the current attempt is `base + 1`. */
  const [base, setBase] = useState(0);
  const [runKey, setRunKey] = useState(0);
  const [forfeited, setForfeited] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [showLogin, setShowLogin] = useState(false);

  const apply = useCallback((r: Loaded) => {
    if (r.state) setState(r.state);
    setLoadError(r.error);
  }, []);
  const load = useCallback(() => fetchWeekly().then(apply), [apply]);

  // Reload when the signed-in player changes (their attempts and place).
  const userId = user?.id ?? null;
  useEffect(() => {
    let alive = true;
    void fetchWeekly().then((r) => {
      if (alive) apply(r);
    });
    return () => {
      alive = false;
    };
  }, [apply, userId]);

  const current = state?.me?.attempts[base];
  const currentDone = playing && current?.status === "finished";

  // The run's match record finishes the attempt on the server: poll until it has.
  useEffect(() => {
    if (!playing || currentDone || forfeited) return;
    const id = setInterval(() => void load(), 8000);
    return () => clearInterval(id);
  }, [playing, currentDone, forfeited, load]);

  // Leaving the page mid-run ends the attempt: ask first.
  useEffect(() => {
    if (!playing || currentDone || forfeited) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [playing, currentDone, forfeited]);

  const week = state?.week ?? "";
  const difficulty = state?.difficulty ?? null;
  const mode = useMemo<DailyMode | null>(() => {
    if (!playing) return null;
    return {
      kind: "ranked",
      day: week,
      difficulty,
      startBody: WEEKLY_START,
      onStartError: (message) => {
        setStartError(message);
        setPlaying(false);
        void load();
      },
      onForfeit: () => {
        setForfeited(true);
        void load();
      },
    };
  }, [playing, week, difficulty, load]);

  const max = state?.attemptsMax ?? 0;
  const used = state?.me?.attemptsUsed ?? 0;
  const left = Math.max(0, max - used);

  const start = async () => {
    setStartError(null);
    setStarting(true);
    const r = await fetchWeekly();
    apply(r);
    setStarting(false);
    const usedNow = r.state?.me?.attemptsUsed ?? 0;
    if (r.state && usedNow >= r.state.attemptsMax) {
      setStartError(`You have used all ${r.state.attemptsMax} attempts this week.`);
      setPlaying(false);
      return;
    }
    setBase(usedNow);
    setForfeited(false);
    setRunKey((k) => k + 1);
    setPlaying(true);
  };

  if (!state) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        {loadError ? (
          <div className="space-y-4">
            <p className="font-hand text-[18px] font-bold text-pen">{loadError}</p>
            <button type="button" onClick={() => void load()} className={BTN_SECONDARY}>
              Try again
            </button>
          </div>
        ) : (
          <p className="font-hand text-[18px] text-foreground-muted motion-safe:animate-pulse">Loading this week’s tournament…</p>
        )}
      </div>
    );
  }

  const Game = DAILY_GAME_COMPONENTS[state.game];
  const me = state.me;
  const closed = now > 0 && now >= state.endsAt;
  const nextNumber = used + 1;
  const bestNumber = me?.best?.attempt ?? null;

  const rules = [
    `Everyone plays the same ${max} ${state.title} boards this week${state.difficulty ? ` (${state.difficulty})` : ""}: attempt 1 is the same board for every player, attempt 2 the next, and so on.`,
    `You get ${max} ranked attempts. Your best one counts; on a tie, whoever got there first ranks higher.`,
    "Starting a new game or leaving the page ends the attempt in play. Coin continues are off.",
    "The week closes on Sunday at 24:00 (UTC+7). Then claim your prize on the Rewards page.",
  ];

  const startButton = (label: string) =>
    user ? (
      <button type="button" onClick={() => void start()} className={`${BTN_PRIMARY} font-sans`} disabled={starting || closed}>
        {label}
      </button>
    ) : (
      <button type="button" onClick={() => setShowLogin(true)} className={`${BTN_PRIMARY} font-sans`} disabled={isLoading}>
        Sign in to play
      </button>
    );

  return (
    <div className="relative overflow-x-clip">
      <div className="mx-auto flex max-w-4xl flex-col gap-10 px-4 pb-20 pt-8 sm:gap-12 sm:pt-12">
        {showLogin && (
          <LoginModal
            title="Sign in to play"
            subtitle="The Weekly Tournament ranks signed-in players. Your attempts and prizes are saved to your account."
            onSuccess={() => setShowLogin(false)}
            onClose={() => setShowLogin(false)}
          />
        )}

        {/* ── Head ───────────────────────────────────────────── */}
        <header>
          <div className="flex items-start justify-between gap-5">
            <div className="min-w-0">
              <p className={`${LABEL} flex items-center gap-2 text-pen`}>
                <TrophyIcon />
                Weekly tournament
              </p>
              <p className="mt-1 font-hand text-[17px] text-foreground-secondary">{formatWeek(state.week)}</p>
              <h1 className={`${HEADING} relative mt-3 inline-block text-[clamp(2.4rem,5vw,3.4rem)] leading-none`}>
                {state.title}
                <Squiggle className="absolute -bottom-3 left-0 h-3 w-full text-highlighter" draw={false} />
              </h1>
            </div>
            <ArtNote
              id={state.game}
              className="drop-in mt-2 w-[6.5rem] [--note-color:var(--sticky-blue)] [--note-rot:-3deg] [--tape-w:44px] sm:mt-0 sm:w-56 sm:[--tape-w:72px]"
            />
          </div>
          <p className="mt-7 max-w-xl text-pretty text-[15px] leading-relaxed text-foreground-secondary">
            {state.goal} Same boards for everyone, best of {max} attempts. Prizes for the whole board when the week closes.
          </p>
          <ul className="mt-4 flex flex-wrap items-baseline gap-x-8 gap-y-2 font-hand text-[16px] text-foreground-muted">
            <li>
              <span className="mr-1.5 text-[26px] font-bold leading-none tabular-nums text-pen">{state.players}</span>
              {state.players === 1 ? "player" : "players"} this week
            </li>
            <li aria-live="off">
              {closed ? (
                <span className="font-bold text-pen">Closed · prizes are being settled</span>
              ) : now > 0 ? (
                <>
                  Closes in <span className="font-mono text-[17px] font-bold tabular-nums text-pen">{closesIn(state.endsAt - now)}</span>
                </>
              ) : null}
            </li>
          </ul>
        </header>

        {/* ── Playing ──────────────────────────────────────────── */}
        {mode && Game && (
          <section className="flex flex-col gap-4" aria-label={`${state.title} tournament attempt ${base + 1}`}>
            <div
              className="flex flex-wrap items-center justify-between gap-3 rounded-[4px] border-l-[3px] border-pen bg-[rgb(255_219_51/0.28)] px-4 py-3 font-hand text-[16px] leading-snug text-foreground"
              role="status"
            >
              {currentDone && current ? (
                <>
                  <span>
                    Attempt {base + 1} finished: <span className="font-mono font-bold tabular-nums text-accent">{attemptNote(current, state.metric)}</span>
                    {me?.rank ? <> · you are <span className="font-bold tabular-nums text-pen">#{me.rank}</span> this week</> : null}
                  </span>
                  <span className="flex flex-wrap items-center gap-3">
                    {left > 0 && !closed && startButton(`Start attempt ${nextNumber}`)}
                    <a href="#weekly-board" className={`scribble-link font-bold text-accent ${FOCUS}`}>
                      See the board
                    </a>
                  </span>
                </>
              ) : forfeited ? (
                <>
                  <span>Attempt {base + 1} ended when you started a new game. You are practising: nothing is saved.</span>
                  {left > 0 && !closed && startButton(`Start attempt ${nextNumber}`)}
                </>
              ) : (
                <span>
                  Attempt {base + 1} of {max} in progress. Starting a new game or leaving this page ends it.
                </span>
              )}
            </div>
            <DailyProvider value={mode}>
              <Game key={`weekly-${runKey}`} />
            </DailyProvider>
          </section>
        )}

        {/* ── Your attempts ───────────────────────────────────── */}
        {user && (
          <section aria-labelledby="weekly-attempts" className="flex flex-col gap-4">
            <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
              <h2 id="weekly-attempts" className={`${HEADING} text-[clamp(1.5rem,2.6vw,1.9rem)] leading-none`}>
                Your attempts
              </h2>
              <p className="font-hand text-[15px] text-foreground-muted">
                <span className="font-bold tabular-nums text-pen">{left}</span> of {max} left
                {me?.rank ? (
                  <>
                    {" "}· place <span className="font-bold tabular-nums text-pen">#{me.rank}</span>
                  </>
                ) : null}
              </p>
            </div>
            <ol className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {Array.from({ length: max }, (_, i) => {
                const a = me?.attempts[i];
                const best = bestNumber === i + 1;
                const live = playing && !forfeited && !currentDone && i === base;
                return (
                  <li
                    key={i}
                    className={`relative flex min-h-[5.5rem] flex-col justify-between rounded-[4px] px-3 py-2.5 ${
                      a ? "sheet" : "border-[1.5px] border-dashed border-border-hover"
                    } ${live ? "outline outline-2 outline-offset-2 outline-accent" : ""}`}
                  >
                    <span className="font-hand text-[13px] font-bold uppercase tracking-[0.12em] text-pen">Attempt {i + 1}</span>
                    <span
                      className={`font-mono text-[15px] font-bold tabular-nums ${
                        a?.outcome === "ranked" ? "text-accent" : "text-foreground-muted"
                      }`}
                    >
                      {live ? "Playing…" : attemptNote(a, state.metric)}
                    </span>
                    {best && (
                      <span aria-label="Best attempt" className="stamp stamp-in absolute -right-2 -top-3 h-12 w-12 bg-paper/90 text-[13px] [--stamp-rot:12deg]">
                        Best
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
            {!playing && (
              <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                {left > 0 && !closed ? (
                  startButton(used === 0 ? "Start your first attempt" : `Start attempt ${nextNumber}`)
                ) : (
                  <p className="font-hand text-[16px] text-foreground-secondary">
                    {closed ? "This week has closed." : `You have used all ${max} attempts. See you next week.`}
                  </p>
                )}
                <Link href={`/games/${state.game}`} className={BTN_SECONDARY}>
                  Practise {state.title}
                </Link>
              </div>
            )}
            {startError && (
              <p className="font-hand text-[15px] font-bold text-pen" role="alert">
                {startError}
              </p>
            )}
          </section>
        )}

        {/* ── Rules + prizes ──────────────────────────────────── */}
        {!playing && (
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_17rem] lg:items-start">
            <section aria-labelledby="weekly-rules" className="sheet taped relative rounded-[4px] [--tape-rot:-2deg] [--tape-w:96px]">
              <MarginLine />
              <h2 id="weekly-rules" className="border-b border-[color:var(--rule-major)] py-3 pl-[3.9rem] pr-4 font-hand text-[19px] font-bold text-accent sm:pl-[4.4rem]">
                How the week works
              </h2>
              <ol>
                {rules.map((rule, i) => (
                  <li
                    key={i}
                    className="grid grid-cols-[3.1rem_minmax(0,1fr)] items-baseline border-b border-[color:var(--rule-major)] py-3 pr-4 last:border-b-0 sm:grid-cols-[3.6rem_minmax(0,1fr)] sm:pr-6"
                  >
                    <span className="pr-3 text-right font-hand text-[19px] font-bold leading-none text-pen">{i + 1}</span>
                    <span className="pl-3 text-pretty text-[15px] text-foreground-secondary">{rule}</span>
                  </li>
                ))}
              </ol>
              {!user && (
                <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-[color:var(--rule-major)] py-4 pl-[3.9rem] pr-4 sm:pl-[4.4rem] sm:pr-6">
                  {startButton("Sign in to play")}
                  <span className="font-hand text-[15px] text-foreground-muted">Your attempts and prizes are saved to your account.</span>
                </div>
              )}
            </section>

            <section
              aria-labelledby="weekly-prizes"
              className="sticky-note taped relative px-5 pb-5 pt-7 [--note-rot:1.5deg] [--tape-color:var(--tape-gold)] [--tape-w:64px]"
            >
              <h2 id="weekly-prizes" className="font-hand text-[20px] font-bold leading-snug">
                Prizes
              </h2>
              <ul className="mt-2 flex flex-col gap-2">
                {state.prizes.map((p, i) => (
                  <li key={p.label} className="flex items-start gap-2.5">
                    {i < 3 ? (
                      <PrizeDoodle place={i + 1} className="h-8 w-7 shrink-0" />
                    ) : (
                      <span aria-hidden="true" className="flex h-8 w-7 shrink-0 items-center justify-center text-[#5b5230]">
                        <CoinIcon size={16} />
                      </span>
                    )}
                    <span className="min-w-0">
                      <span className="block font-hand text-[15px] font-bold leading-tight">{p.label}</span>
                      <span className="block text-[13px] leading-snug text-[#5b5230]">
                        <span className="font-mono font-bold tabular-nums">{p.coins}</span> coins
                        {p.title ? " · “Weekly Champion” title" : ""}
                        {p.trophy ? " · profile trophy" : ""}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        )}

        {/* ── Last week ───────────────────────────────────────── */}
        {state.lastWeek && state.lastWeek.podium.length > 0 && (
          <section aria-labelledby="weekly-last" className="sheet relative rounded-[4px] p-5 sm:p-6">
            <h2 id="weekly-last" className={`${LABEL} text-pen`}>
              Last week · {state.lastWeek.title}
            </h2>
            <ol className="mt-3 flex flex-wrap gap-x-8 gap-y-3">
              {state.lastWeek.podium.map((r) => (
                <li key={r.rank} className="flex items-center gap-2.5">
                  <PrizeDoodle place={r.rank} className="h-9 w-8 shrink-0" />
                  <span className="min-w-0">
                    <Link
                      href={`/players/${encodeURIComponent(r.username)}`}
                      className={`block truncate text-[15px] font-semibold text-foreground underline-offset-4 hover:text-accent hover:underline ${FOCUS}`}
                    >
                      {r.username}
                    </Link>
                    <span className="block font-mono text-[13px] font-bold tabular-nums text-accent">{formatResult(state.lastWeek!.metric, r)}</span>
                  </span>
                </li>
              ))}
            </ol>
            {state.lastWeek.me && (
              <p className="mt-4 border-t border-dashed border-border pt-3 font-hand text-[16px] text-foreground-secondary">
                You finished <span className="font-bold tabular-nums text-pen">#{state.lastWeek.me.rank}</span> of {state.lastWeek.ranked}:{" "}
                <span className="font-bold tabular-nums text-pen">+{state.lastWeek.me.coins}</span> coins
                {state.lastWeek.me.title ? ", the Weekly Champion title" : ""}
                {state.lastWeek.me.trophy ? " and a trophy" : ""}.{" "}
                {state.lastWeek.me.claimed ? (
                  <span className="text-foreground-muted">Claimed.</span>
                ) : (
                  <Link href="/rewards" className={`scribble-link font-bold text-accent ${FOCUS}`}>
                    Claim it on the Rewards page
                  </Link>
                )}
              </p>
            )}
          </section>
        )}

        {/* ── Board ───────────────────────────────────────────── */}
        <section id="weekly-board" aria-labelledby="weekly-board-title">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
            <h2 id="weekly-board-title" className={`${HEADING} text-[clamp(1.5rem,2.6vw,1.9rem)] leading-none`}>
              This week’s board
            </h2>
            <p className="font-hand text-[15px] text-foreground-muted">
              <span className="font-bold tabular-nums text-pen">{state.ranked}</span> ranked · best attempt, replay-verified
            </p>
          </div>
          <div className="sheet relative rounded-[4px]">
            <MarginLine />
            {state.board.length === 0 ? (
              <p className="py-5 pl-[3.9rem] pr-4 font-hand text-[17px] text-foreground-muted sm:pl-[4.4rem]">
                No results yet this week. Be the first on the board.
              </p>
            ) : (
              <ol>
                {state.board.map((r) => {
                  const mine = user?.username === r.username;
                  return (
                    <li
                      key={`${r.rank}-${r.username}`}
                      className={`grid grid-cols-[3.1rem_minmax(0,1fr)_auto] items-center gap-x-3 border-b border-[color:var(--rule-major)] py-2.5 pr-3 last:border-b-0 sm:grid-cols-[3.6rem_minmax(0,1fr)_auto_auto] sm:gap-x-4 sm:pr-5 ${mine ? ME_ROW : ""}`}
                    >
                      <span className="pr-3 text-right font-hand text-[19px] font-bold leading-none tabular-nums text-pen">{r.rank}</span>
                      <Link
                        href={`/players/${encodeURIComponent(r.username)}`}
                        className={`min-w-0 truncate rounded pl-1 text-[15px] font-semibold text-foreground underline-offset-4 transition-colors duration-200 hover:text-accent hover:underline ${FOCUS}`}
                      >
                        <span className={mine ? "hl" : ""}>{r.username}</span>
                        {mine && <span className="ml-2 font-hand text-[13px] font-bold text-pen">(you)</span>}
                      </Link>
                      <span className="hidden font-hand text-[14px] text-foreground-muted sm:inline">
                        {r.attempt ? `attempt ${r.attempt}` : ""}
                      </span>
                      <span className="text-right font-mono text-[15px] font-bold tabular-nums text-accent">{formatResult(state.metric, r)}</span>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
