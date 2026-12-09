"use client";

/**
 * /daily: today's Daily Challenge. Shows the day's game and rule, starts the one ranked attempt
 * (the game runs inside a DailyProvider, see DailyContext.tsx), then the result, the streak and
 * the day's board. A finished player can practise the same board (not saved).
 */

import { Link } from "@/i18n/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth, LoginModal } from "@/components/auth";
import { ArtNote } from "@/components/notebook/ArtNote";
import { Squiggle } from "@/components/notebook/doodles";
import { BTN_PRIMARY, BTN_SECONDARY, FOCUS, HEADING, LABEL } from "@/components/wall/ui";
import type { DailyState } from "@/lib/daily";
import { DailyProvider, type DailyMode } from "./DailyContext";
import { DAILY_GAME_COMPONENTS } from "./dailyGames";
import { ChallengeSkeleton } from "./ChallengeSkeleton";
import { stateCache } from "./stateCache";
import { forgetOpenDaily } from "./playedStore";
import { vnDayKey } from "@/lib/vnTime";
import { useLocale, useTranslations } from "next-intl";
import { useErrorText } from "@/i18n/errorText";
import { useDailyGoal } from "@/i18n/useDailyGoal";

type Phase = "idle" | "ranked" | "practice";

/** The highlighter-yellow "you" row, as on the leaderboard. */
const ME_ROW = "bg-[rgb(255_219_51/0.24)]";

export function formatTime(sec: number | null): string {
  if (sec === null) return "—";
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m >= 60 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
}

export function formatResult(
  metric: DailyState["metric"],
  r: { score: number | null; timeSec: number | null; guesses: number | null },
  locale = "en-US",
): string {
  if (metric === "score") return (r.score ?? 0).toLocaleString(locale);
  if (metric === "time") return formatTime(r.timeSec);
  return r.guesses ? `${r.guesses}/6 · ${formatTime(r.timeSec)}` : "—";
}

function formatDay(day: string, locale: string): string {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString(locale === "en" ? "en-GB" : locale, {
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

function FlameIcon({ className = "" }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d="M12 21c4 0 7-2.7 7-6.6 0-3.2-2-5.6-4-7.4-.3 2-1.3 3.2-2.6 3.8.3-3.4-1.2-6.3-4.4-7.8.4 3.6-3 5.8-3 10.4C5 18.3 8 21 12 21Z" />
    </svg>
  );
}

/** The red double margin line of a ruled sheet. */
export function MarginLine() {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-y-0 left-[3.1rem] z-[1] w-[1.5px] sm:left-[3.6rem]"
      style={{ background: "var(--margin-rule)", boxShadow: "3px 0 0 rgb(224 96 122 / 0.35)" }}
    />
  );
}

type DailyT = ReturnType<typeof useTranslations<"daily">>;

function outcomeLine(state: DailyState, t: DailyT): string {
  const me = state.me;
  if (!me) return "";
  if (me.outcome === "ranked") return t("outcome.ranked", { rank: me.rank ?? 0, of: state.ranked });
  if (me.outcome === "unverified") return t("outcome.unverified");
  if (state.metric === "guesses") return t("outcome.guesses");
  return state.game === "minesweeper" ? t("outcome.mine") : t("outcome.unsolved");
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

/** The page's last state in this tab (see stateCache): today's board until the daily reset. */
const dailyCache = stateCache<DailyState>((s, now) => s.day === vnDayKey(now));

export function DailyChallenge() {
  const { user, isLoading } = useAuth();
  const userId = user?.id ?? null;
  // The player the page loads for; undefined until the account is read in this browser.
  const player = isLoading ? undefined : userId;
  // Coming back to the page: show this tab's last copy at once instead of the skeleton.
  const [cached] = useState(() => (player === undefined ? null : dailyCache.get(player)));
  const [state, setState] = useState<DailyState | null>(cached?.data ?? null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [forfeited, setForfeited] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
  const [showLogin, setShowLogin] = useState(false);
  const [practiceKey, setPracticeKey] = useState(0);
  const t = useTranslations("daily");
  const locale = useLocale();
  const errorText = useErrorText();
  const dailyGoal = useDailyGoal();

  const playerRef = useRef<string | null | undefined>(player);
  useEffect(() => {
    playerRef.current = player;
  }, [player]);

  const apply = useCallback((r: Loaded) => {
    if (r.state) setState(r.state);
    setLoadError(r.error);
  }, []);
  const load = useCallback(
    () =>
      fetchDaily().then((r) => {
        if (r.state) dailyCache.set(r.state, player);
        apply(r);
      }),
    [player, apply]
  );

  // First load: none while this tab's copy is fresh, in the background behind an older copy,
  // else at once. The request carries the sign-in cookie, so it already answers for the
  // signed-in player even before the account is read in this browser.
  useEffect(() => {
    if (cached?.fresh) return;
    let alive = true;
    void fetchDaily().then((r) => {
      // Remembered even if the page has been left; the player is read when the answer lands
      // (the account may have been read from this browser meanwhile).
      if (r.state) dailyCache.set(r.state, playerRef.current);
      if (alive) apply(r);
    });
    return () => {
      alive = false;
    };
  }, [cached, apply]);

  // Load again only when the player signs in or out on the page (their attempt and streak).
  const loadedFor = useRef<string | null | undefined>(cached ? player : undefined);
  useEffect(() => {
    if (player === undefined) return;
    if (loadedFor.current === undefined) {
      loadedFor.current = player;
      dailyCache.claim(player);
      return;
    }
    if (loadedFor.current === player) return;
    loadedFor.current = player;
    void load();
  }, [player, load]);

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
    dailyCache.drop();
    forgetOpenDaily();
    setStartError(null);
    setForfeited(false);
    setPhase("ranked");
  };

  const practise = () => {
    setPracticeKey((k) => k + 1);
    setPhase("practice");
  };

  if (!state) {
    if (!loadError) return <ChallengeSkeleton label={t("loading")} />;
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <div className="space-y-4">
          <p className="font-hand text-[18px] font-bold text-pen">{errorText(loadError)}</p>
          <button type="button" onClick={() => void load()} className={BTN_SECONDARY}>
            {t("retry")}
          </button>
        </div>
      </div>
    );
  }

  const Game = DAILY_GAME_COMPONENTS[state.game];
  const me = state.me;
  const canPractise = finished && Boolean(state.seed) && state.metric !== "guesses";
  // Today's replays show today's board: open once the player has finished.
  const canWatch = finished;

  const rules = [
    state.difficulty
      ? t("rules.sameBoardLevel", { game: state.title, level: t("difficulty", { level: state.difficulty }) })
      : t("rules.sameBoard", { game: state.title }),
    t("rules.oneAttempt"),
    t("rules.noContinues"),
  ];

  return (
    <div className="relative overflow-x-clip">
      <div className="mx-auto flex max-w-4xl flex-col gap-10 px-4 pb-20 pt-8 sm:gap-12 sm:pt-12">
        {showLogin && (
          <LoginModal
            title={t("login.title")}
            subtitle={t("login.subtitle")}
            onSuccess={() => setShowLogin(false)}
            onClose={() => setShowLogin(false)}
          />
        )}

        {/* ── Head: today's page, dated like a school exercise ─────── */}
        <header>
          <div className="flex items-start justify-between gap-5">
            <div className="min-w-0">
              <h1 className={`${HEADING} relative inline-block text-[clamp(2.4rem,5vw,3.4rem)] leading-none`}>
                {state.title}
                <Squiggle className="absolute -bottom-3 left-0 h-3 w-full text-highlighter" draw={false} />
              </h1>
              <p className="mt-6 flex flex-wrap items-center gap-x-2 font-hand text-[17px] text-foreground-secondary">
                <span className="text-pen">
                  <CalendarIcon />
                </span>
                <span className="font-bold text-pen">{t("label")}</span>
                <span aria-hidden="true">·</span>
                {formatDay(state.day, locale)}
              </p>
            </div>
            <ArtNote
              id={state.game}
              className="drop-in mt-2 w-[6.5rem] [--note-rot:3deg] [--tape-w:44px] sm:mt-0 sm:w-56 sm:[--tape-w:72px]"
            />
          </div>
          <p className="mt-4 max-w-xl text-pretty text-[15px] leading-relaxed text-foreground-secondary">
            {dailyGoal({ id: state.game, goal: state.goal })} {t("intro")}
          </p>
          <ul className="mt-4 flex flex-wrap items-baseline gap-x-8 gap-y-2 font-hand text-[16px] text-foreground-muted">
            <li>
              {t.rich("players", { count: state.players, n: (c) => <span className="mr-1.5 text-[26px] font-bold leading-none tabular-nums text-pen">{c}</span> })}
            </li>
            {user && (
              <li className="inline-flex items-baseline gap-1.5">
                <FlameIcon className="self-center text-pen" />
                <span>
                  {t.rich("streak", { count: state.streak, n: (c) => <span className="text-[26px] font-bold leading-none tabular-nums text-pen">{c}</span> })}
                </span>
              </li>
            )}
          </ul>
        </header>

        {/* ── Playing ──────────────────────────────────────────── */}
        {mode && Game && (
          <section className="flex flex-col gap-4" aria-label={t("boardLabel", { game: state.title })}>
            <div
              className="rounded-[4px] bg-[rgb(255_219_51/0.34)] px-4 py-3 font-hand text-[16px] leading-snug text-foreground"
              role="status"
            >
              {phase === "practice" ? (
                t("status.practice")
              ) : finished && me ? (
                <span className="flex flex-wrap items-center justify-between gap-3">
                  <span>
                    {t.rich("status.finished", {
                      result: formatResult(state.metric, me, locale),
                      outcome: outcomeLine(state, t),
                      coins: me.coins,
                      r: (c) => <span className="font-mono font-bold tabular-nums text-accent">{c}</span>,
                      n: (c) => <span className="font-bold tabular-nums text-pen">{c}</span>,
                    })}
                  </span>
                  <a href="#daily-board" className={`scribble-link font-bold text-accent ${FOCUS}`}>
                    {t("seeBoard")}
                  </a>
                </span>
              ) : forfeited ? (
                t("status.forfeited")
              ) : (
                t("status.ranked")
              )}
            </div>
            <DailyProvider value={mode}>
              <Game key={phase === "practice" ? `practice-${practiceKey}` : "ranked"} />
            </DailyProvider>
          </section>
        )}

        {/* ── Before the attempt: the rules, written on ruled paper ── */}
        {!mode && (!user || !me) && (
          <section aria-labelledby="daily-rules" className="sheet taped relative rounded-[4px] [--tape-rot:-2deg] [--tape-w:96px]">
            <MarginLine />
            <h2 id="daily-rules" className="border-b border-[color:var(--rule-major)] py-3 pl-[3.9rem] pr-4 font-hand text-[19px] font-bold text-accent sm:pl-[4.4rem]">
              {t("rules.title")}
            </h2>
            <ol>
              {rules.map((rule, i) => (
                <li
                  key={i}
                  className="grid grid-cols-[3.1rem_minmax(0,1fr)] items-baseline border-b border-[color:var(--rule-major)] py-3 pr-4 sm:grid-cols-[3.6rem_minmax(0,1fr)] sm:pr-6"
                >
                  <span className="pr-3 text-right font-hand text-[19px] font-bold leading-none text-pen">{i + 1}</span>
                  <span className="pl-3 text-pretty text-[15px] text-foreground-secondary">{rule}</span>
                </li>
              ))}
            </ol>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3 py-4 pl-[3.9rem] pr-4 sm:pl-[4.4rem] sm:pr-6">
              {user ? (
                <button type="button" onClick={start} className={BTN_PRIMARY}>
                  {t("start")}
                </button>
              ) : (
                <>
                  <button type="button" onClick={() => setShowLogin(true)} className={BTN_PRIMARY} disabled={isLoading}>
                    {t("login.title")}
                  </button>
                  <span className="font-hand text-[15px] text-foreground-muted">{t("savedNote")}</span>
                </>
              )}
              {startError && (
                <p className="w-full font-hand text-[15px] font-bold text-pen" role="alert">
                  {errorText(startError)}
                </p>
              )}
            </div>
          </section>
        )}

        {/* ── Started but never finished ───────────────────────── */}
        {!mode && user && me?.status === "started" && (
          <section className="sticky-note relative max-w-xl px-5 py-4 [--note-color:var(--sticky-pink)] [--note-rot:-1deg]">
            <p className="font-hand text-[17px] leading-snug">
              {t("unfinished")}
            </p>
          </section>
        )}

        {/* ── After the attempt: the result, stamped ───────────── */}
        {!mode && user && me && me.status !== "started" && (
          <section aria-labelledby="daily-result" className="sheet taped relative rounded-[4px] p-5 [--tape-rot:2deg] [--tape-w:96px] sm:p-7">
            <div className="flex flex-col gap-6">
              <div className="flex items-center gap-5">
                {me.outcome === "ranked" && me.rank ? (
                  <span aria-hidden="true" className="stamp stamp-in h-[4.75rem] w-[4.75rem] shrink-0 bg-paper/80 text-[22px] [--stamp-rot:-12deg]">
                    #{me.rank}
                  </span>
                ) : (
                  <span
                    aria-hidden="true"
                    className="stamp stamp-in h-[4.75rem] w-[4.75rem] shrink-0 bg-paper/80 text-[14px] text-foreground-muted [--stamp-rot:-12deg]"
                  >
                    {t("noRank")}
                  </span>
                )}
                <div className="min-w-0">
                  <h2 id="daily-result" className={`${LABEL} text-pen`}>
                    {t("yourResult")}
                  </h2>
                  <p className="mt-1 font-mono text-[clamp(2rem,5vw,2.75rem)] font-bold leading-none tabular-nums text-accent">
                    {formatResult(state.metric, me, locale)}
                  </p>
                  <p className="mt-2 font-hand text-[16px] text-foreground-secondary">
                    {outcomeLine(state, t)} ·{" "}
                    <span className="whitespace-nowrap">
                      {t.rich("coins", { coins: me.coins, n: (c) => <span className="font-bold tabular-nums text-pen">{c}</span> })}
                    </span>{" "}
                    ·{" "}
                    <span className="whitespace-nowrap">
                      {t.rich("streak", { count: me.streak, n: (c) => <span className="font-bold tabular-nums text-pen">{c}</span> })}
                    </span>
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-3 border-t border-dashed border-border pt-5">
                {canPractise && (
                  <button type="button" onClick={practise} className={BTN_PRIMARY}>
                    {t("practise")}
                  </button>
                )}
                {me.outcome !== "unverified" && (
                  <Link href={replayHref(state.day, user.username)} className={BTN_SECONDARY}>
                    {t("watchYours")}
                  </Link>
                )}
                <Link href={`/games/${state.game}`} className={BTN_SECONDARY}>
                  {t("play", { game: state.title })}
                </Link>
              </div>
            </div>
          </section>
        )}

        {/* ── Board: ranks in the margin, as on the leaderboard ── */}
        <section id="daily-board" aria-labelledby="daily-board-title">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
            <h2 id="daily-board-title" className={`${HEADING} text-[clamp(1.5rem,2.6vw,1.9rem)] leading-none`}>
              {t("board")}
            </h2>
            <p className="font-hand text-[15px] text-foreground-muted">
              {t.rich("rankedNote", { count: state.ranked, n: (c) => <span className="font-bold tabular-nums text-pen">{c}</span> })}
            </p>
          </div>
          <div className="sheet relative rounded-[4px]">
            <MarginLine />
            {state.board.length === 0 ? (
              <p className="py-5 pl-[3.9rem] pr-4 font-hand text-[17px] text-foreground-muted sm:pl-[4.4rem]">
                {t("empty")}
              </p>
            ) : (
              <ol>
                {state.board.map((r) => {
                  const mine = user?.username === r.username;
                  return (
                    <li
                      key={`${r.rank}-${r.username}`}
                      className={`grid grid-cols-[3.1rem_minmax(0,1fr)_auto_auto] items-center gap-x-3 border-b border-[color:var(--rule-major)] py-2.5 pr-3 last:border-b-0 sm:grid-cols-[3.6rem_minmax(0,1fr)_auto_auto] sm:gap-x-4 sm:pr-5 ${mine ? ME_ROW : ""}`}
                    >
                      <span className="pr-3 text-right font-hand text-[19px] font-bold leading-none tabular-nums text-pen">{r.rank}</span>
                      <Link
                        href={`/players/${encodeURIComponent(r.username)}`}
                        className={`min-w-0 truncate rounded pl-1 text-[15px] font-semibold text-foreground underline-offset-4 transition-colors duration-200 hover:text-accent hover:underline ${FOCUS}`}
                      >
                        <span className={mine ? "hl" : ""}>{r.username}</span>
                        {mine && <span className="ml-2 font-hand text-[13px] font-bold text-pen">{t("you")}</span>}
                      </Link>
                      <span className="text-right font-mono text-[15px] font-bold tabular-nums text-accent">{formatResult(state.metric, r, locale)}</span>
                      {canWatch ? (
                        <Link
                          href={replayHref(state.day, r.username)}
                          aria-label={t("watchRun", { name: r.username })}
                          title={t("watchReplay")}
                          className={`-my-2 inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full border-[1.5px] border-border-hover bg-surface text-accent transition-colors duration-200 hover:border-accent hover:bg-[var(--accent-light)] ${FOCUS}`}
                        >
                          <PlayIcon />
                        </Link>
                      ) : (
                        <span aria-hidden="true" />
                      )}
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
