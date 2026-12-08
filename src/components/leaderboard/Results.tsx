'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { GAMES, MULTIPLAYER_GAMES, getGameDisplayTitle } from '@/config/games';
import { GameVisualGraphic } from '@/components/landing/GameVisualGraphic';
import { BTN_SECONDARY, FOCUS, GENRES, HEADING, SEGMENTS, genreOf, segment } from '@/components/wall/ui';
import { SegmentPill } from '@/components/wall/Segment';
import { usePausedSvg } from '@/components/landing/observatory/usePausedSvg';
import { initialOf } from './board';

interface MatchPlayer {
  userId?: string | null;
  username: string;
  score?: number;
  result: 'win' | 'loss' | 'draw';
  isBot?: boolean;
}

interface Match {
  _id: string;
  gameType: string;
  players: MatchPlayer[];
  createdAt: string;
  gameData?: { mode?: string };
}

/** Consecutive solo runs by one player in one game read as a single entry. */
interface Entry {
  id: string;
  match: Match;
  runs: number;
  best?: number;
}

type Filter = 'all' | 'duels' | 'solo';

const PAGE = 100;

// Time trials record seconds: the best run is the lowest.
const TIMED = new Set(['minesweeper', 'sudoku', 'nonogram']);

type ResultsT = ReturnType<typeof useTranslations<'leaderboard.results'>>;

function dayLabel(iso: string, now: Date, t: ResultsT, locale: string) {
  const d = new Date(iso);
  const start = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((start(now) - start(d)) / 86400000);
  if (diff === 0) return t('today');
  if (diff === 1) return t('yesterday');
  return d.toLocaleDateString(locale, { weekday: 'short', month: 'short', day: 'numeric' });
}

const timeOf = (iso: string, locale: string) => new Date(iso).toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' });

/** The game's doodle on its sticky-note color, stuck on a little crooked. */
function Thumb({ id, tilt }: { id: string; tilt: number }) {
  const ref = useRef<HTMLSpanElement | null>(null);
  usePausedSvg(ref, true);
  const info = GAMES.find((g) => g.id === id);
  // Retired games keep their history but have no preview art.
  if (!info) {
    return (
      <span aria-hidden="true" className="flex aspect-[16/10] w-16 shrink-0 items-center justify-center rounded-[3px] border-[1.5px] border-dashed border-border-hover font-hand text-base font-bold text-foreground-muted sm:w-20">
        {getGameDisplayTitle(id).charAt(0)}
      </span>
    );
  }
  return (
    <span
      ref={ref}
      aria-hidden="true"
      className="relative block aspect-[16/10] w-16 shrink-0 overflow-hidden rounded-[2px] shadow-[0_1px_2px_rgb(80_64_0/0.16),0_6px_10px_-6px_rgb(80_64_0/0.35)] sm:w-20"
      style={{ backgroundColor: GENRES[genreOf(info)].note, rotate: `${tilt}deg` }}
    >
      <GameVisualGraphic id={id} />
    </span>
  );
}

function Name({ player, bright, onOpen }: { player: MatchPlayer; bright: boolean; onOpen: (u: string) => void }) {
  const tone = bright ? 'font-semibold text-foreground' : 'text-foreground-muted';
  if (player.isBot) return <span className={tone}>{player.username} (bot)</span>;
  // Guests have no account, so there is no profile to open.
  if (!player.userId) return <span className={`truncate ${tone}`}>{player.username}</span>;
  return (
    <button type="button" onClick={() => onOpen(player.username)} className={`max-w-full truncate rounded text-left transition-colors hover:text-accent ${tone} ${FOCUS}`}>
      {player.username}
    </button>
  );
}

function Duel({ m, onOpen, onCompare }: { m: Match; onOpen: (u: string) => void; onCompare: (a: string, b: string) => void }) {
  const t = useTranslations('leaderboard.results');
  const [a, b] = m.players;
  const draw = m.players.every((p) => p.result === 'draw');
  const aWon = a.result === 'win';
  const winner = draw ? null : aWon ? a : b;
  const loser = draw ? null : aWon ? b : a;
  const left = winner ?? a;
  const right = loser ?? b;
  const humans = !a.isBot && !b.isBot;
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
      <span className="flex items-center" aria-hidden="true">
        <span className={`relative z-[1] flex h-7 w-7 items-center justify-center rounded-full border-[1.5px] border-accent font-hand text-[13px] font-bold text-accent ${draw ? 'bg-surface' : 'bg-highlighter'}`}>
          {initialOf(left.username)}
        </span>
        <span className="-ml-2 flex h-7 w-7 items-center justify-center rounded-full border-[1.5px] border-border-hover bg-surface font-hand text-[13px] font-bold text-foreground-muted">
          {initialOf(right.username)}
        </span>
      </span>
      <span className="flex min-w-0 items-center gap-1.5 text-[14px]">
        <Name player={left} bright onOpen={onOpen} />
        <span className="font-hand text-[15px] text-foreground-muted">{draw ? t('drewWith') : t('beat')}</span>
        <Name player={right} bright={draw} onOpen={onOpen} />
      </span>
      {humans && (
        <button
          type="button"
          onClick={() => onCompare(left.username, right.username)}
          className={`rounded font-hand text-[14px] font-bold text-foreground-muted underline decoration-border-hover decoration-dotted decoration-2 underline-offset-4 transition-colors hover:text-accent hover:decoration-accent ${FOCUS}`}
        >
          {t('h2h')}
        </button>
      )}
    </div>
  );
}

interface ResultsProps {
  onOpenPlayer: (username: string) => void;
  onCompare: (p1: string, p2: string) => void;
}

export function Results({ onOpenPlayer, onCompare }: ResultsProps) {
  const t = useTranslations('leaderboard.results');
  const locale = useLocale();
  const [matches, setMatches] = useState<Match[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);
  const [filter, setFilter] = useState<Filter>('all');

  useEffect(() => {
    let active = true;
    fetch(`/api/matches?limit=${PAGE}&page=${page}`, { cache: 'no-store' })
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((json) => {
        if (!active) return;
        const list: Match[] = Array.isArray(json.matches) ? json.matches : [];
        setMatches((prev) => (page === 1 ? list : [...prev, ...list]));
        setHasMore(page < (json.pagination?.totalPages ?? 1));
        setStatus('ready');
      })
      .catch(() => active && setStatus('error'));
    return () => {
      active = false;
    };
  }, [page, attempt]);

  const groups = useMemo(() => {
    const now = new Date();
    const visible = matches.filter((m) => {
      if (!m.players?.length) return false;
      const duel =
        (MULTIPLAYER_GAMES.includes(m.gameType) || (m.gameType === 'typecomet' && m.gameData?.mode === 'duel')) &&
        m.players.length >= 2;
      return filter === 'all' || (filter === 'duels' ? duel : !duel);
    });
    const entries: Entry[] = [];
    for (const m of visible) {
      const prev = entries[entries.length - 1];
      const solo = m.players.length === 1;
      const sameRun =
        prev &&
        solo &&
        prev.match.players.length === 1 &&
        prev.match.gameType === m.gameType &&
        prev.match.players[0].username === m.players[0].username &&
        dayLabel(prev.match.createdAt, now, t, locale) === dayLabel(m.createdAt, now, t, locale);
      if (sameRun) {
        prev.runs += 1;
        const s = m.players[0].score;
        if (typeof s === 'number') {
          const best = prev.best ?? s;
          prev.best = TIMED.has(m.gameType) ? Math.min(best, s) : Math.max(best, s);
        }
      } else {
        entries.push({ id: m._id, match: m, runs: 1, best: solo ? m.players[0].score : undefined });
      }
    }
    const byDay: { day: string; entries: Entry[] }[] = [];
    for (const e of entries) {
      const day = dayLabel(e.match.createdAt, now, t, locale);
      const last = byDay[byDay.length - 1];
      if (last?.day === day) last.entries.push(e);
      else byDay.push({ day, entries: [e] });
    }
    return byDay;
  }, [matches, filter, t, locale]);

  const FILTERS: { id: Filter; label: string }[] = [
    { id: 'all', label: t('filters.all') },
    { id: 'duels', label: t('filters.duels') },
    { id: 'solo', label: t('filters.solo') },
  ];

  return (
    <section aria-label={t('label')} className="mx-auto max-w-5xl px-4 pb-24 pt-6 sm:px-6 lg:px-8">
      <div role="group" aria-label={t('show')} className={SEGMENTS}>
        {FILTERS.map((f) => (
          <button key={f.id} type="button" aria-pressed={f.id === filter} onClick={() => setFilter(f.id)} className={segment(f.id === filter)}>
            {f.id === filter && <SegmentPill id="results-filter" />}
            <span className="relative">{f.label}</span>
          </button>
        ))}
      </div>

      {status === 'loading' && matches.length === 0 && (
        <p className="mt-10 font-hand text-[17px] text-foreground-muted" aria-busy="true">
          {t('loading')}
        </p>
      )}
      {status === 'error' && matches.length === 0 && (
        <p className="mt-10 font-hand text-[17px] text-foreground-secondary">{t('unavailable')}</p>
      )}
      {status === 'ready' && groups.length === 0 && (
        <p className="mt-10 font-hand text-[17px] text-foreground-muted">{t('empty', { filter })}</p>
      )}

      <div className="mt-9 space-y-12">
        {groups.map((g) => (
          <div key={g.day}>
            <h2 className={`${HEADING} text-[22px] leading-tight`}>{g.day}</h2>
            <ol className="sheet relative mt-4 rounded-[4px]">
              {/* The red double margin line, with the time written in the margin */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-[5.6rem] hidden w-[1.5px] sm:block"
                style={{ background: 'var(--margin-rule)', boxShadow: '3px 0 0 rgb(224 96 122 / 0.35)' }}
              />
              {g.entries.map(({ id, match: m, runs, best }, i) => {
                const solo = m.players.length === 1;
                const p = m.players[0];
                return (
                  <li
                    key={id}
                    className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-b border-[color:var(--rule-major)] py-3 pl-4 pr-4 last:border-b-0 [contain-intrinsic-size:auto_76px] [content-visibility:auto] sm:grid-cols-[4.5rem_auto_minmax(0,1fr)_auto] sm:gap-5 sm:pl-3 sm:pr-5"
                  >
                    <span className="hidden text-right font-hand text-[14px] font-bold tabular-nums text-foreground-muted sm:block">{timeOf(m.createdAt, locale)}</span>
                    <Thumb id={m.gameType} tilt={i % 2 ? 1.5 : -1.5} />
                    <div className="min-w-0">
                      <p className="truncate font-hand text-[16px] font-bold text-foreground">
                        {getGameDisplayTitle(m.gameType)}
                        <span className="ml-2 font-hand text-[13px] font-bold tabular-nums text-foreground-muted sm:hidden">{timeOf(m.createdAt, locale)}</span>
                      </p>
                      <div className="mt-1">
                        {solo ? (
                          <span className="flex min-w-0 items-center gap-1.5 text-[14px]">
                            <Name player={p} bright onOpen={onOpenPlayer} />
                            {runs > 1 && <span className="font-hand text-[15px] text-foreground-muted">· {t('runs', { count: runs })}</span>}
                          </span>
                        ) : (
                          <Duel m={m} onOpen={onOpenPlayer} onCompare={onCompare} />
                        )}
                      </div>
                    </div>
                    <span className="text-right font-mono text-[15px] font-bold tabular-nums text-accent">
                      {solo && typeof (runs > 1 ? best : p.score) === 'number'
                        ? runs > 1
                          ? t('best', { score: best!.toLocaleString(locale) })
                          : p.score!.toLocaleString(locale)
                        : null}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
        ))}
      </div>

      {status === 'error' && matches.length > 0 && (
        <p className="mt-8 font-hand text-[17px] text-foreground-secondary">
          {t('olderFailed')}{' '}
          <button type="button" onClick={() => setAttempt((n) => n + 1)} className={`scribble-link font-bold text-accent ${FOCUS}`}>
            {t('tryAgain')}
          </button>
        </p>
      )}

      {hasMore && status !== 'error' && (
        <button
          type="button"
          onClick={() => setPage((n) => n + 1)}
          className={`${BTN_SECONDARY} mt-8`}
        >
          {t('loadOlder')}
        </button>
      )}
    </section>
  );
}
