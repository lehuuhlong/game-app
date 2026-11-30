'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { GAMES, MULTIPLAYER_GAMES, getGameDisplayTitle } from '@/config/games';
import { GameVisualGraphic } from '@/components/landing/GameVisualGraphic';
import { FOCUS, LABEL } from '@/components/landing/observatory/ui';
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

function dayLabel(iso: string, now: Date) {
  const d = new Date(iso);
  const start = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((start(now) - start(d)) / 86400000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

const timeOf = (iso: string) => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

function Thumb({ id }: { id: string }) {
  const ref = useRef<HTMLSpanElement | null>(null);
  usePausedSvg(ref, true);
  // Retired games keep their history but have no preview art.
  if (!GAMES.some((g) => g.id === id)) {
    return (
      <span aria-hidden="true" className="flex aspect-[16/10] w-16 shrink-0 items-center justify-center rounded-lg border border-dashed border-white/15 font-[family-name:var(--font-display)] text-sm uppercase text-slate-400 sm:w-20">
        {getGameDisplayTitle(id).charAt(0)}
      </span>
    );
  }
  return (
    <span ref={ref} aria-hidden="true" className="relative block aspect-[16/10] w-16 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-black sm:w-20">
      <GameVisualGraphic id={id} />
    </span>
  );
}

function Name({ player, bright, onOpen }: { player: MatchPlayer; bright: boolean; onOpen: (u: string) => void }) {
  const tone = bright ? 'text-slate-100' : 'text-slate-400';
  if (player.isBot) return <span className={tone}>{player.username} (bot)</span>;
  // Guests have no account, so there is no profile to open.
  if (!player.userId) return <span className={`truncate ${tone}`}>{player.username}</span>;
  return (
    <button type="button" onClick={() => onOpen(player.username)} className={`max-w-full truncate rounded text-left transition-colors hover:text-white ${tone} ${FOCUS}`}>
      {player.username}
    </button>
  );
}

function Duel({ m, onOpen, onCompare }: { m: Match; onOpen: (u: string) => void; onCompare: (a: string, b: string) => void }) {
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
        <span className="flex h-7 w-7 items-center justify-center rounded-full border border-white/40 text-[11px] text-slate-100">{initialOf(left.username)}</span>
        <span className="-ml-2 flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-[#05070d] text-[11px] text-slate-400">{initialOf(right.username)}</span>
      </span>
      <span className="flex min-w-0 items-center gap-1.5 text-sm">
        <Name player={left} bright onOpen={onOpen} />
        <span className="text-slate-400">{draw ? 'drew with' : 'beat'}</span>
        <Name player={right} bright={draw} onOpen={onOpen} />
      </span>
      {humans && (
        <button
          type="button"
          onClick={() => onCompare(left.username, right.username)}
          className={`rounded text-xs text-slate-400 underline decoration-white/15 underline-offset-4 transition-colors hover:text-slate-200 ${FOCUS}`}
        >
          Head-to-head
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
  const reduce = useReducedMotion();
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
        dayLabel(prev.match.createdAt, now) === dayLabel(m.createdAt, now);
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
      const day = dayLabel(e.match.createdAt, now);
      const last = byDay[byDay.length - 1];
      if (last?.day === day) last.entries.push(e);
      else byDay.push({ day, entries: [e] });
    }
    return byDay;
  }, [matches, filter]);

  const FILTERS: { id: Filter; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'duels', label: 'Duels' },
    { id: 'solo', label: 'Solo' },
  ];

  return (
    <section aria-label="Match history" className="mx-auto max-w-7xl px-4 pb-24 pt-10 sm:px-6 sm:pt-14 lg:px-8">
      <div role="group" aria-label="Show" className="flex gap-1">
        {FILTERS.map((f) => {
          const active = f.id === filter;
          return (
            <button
              key={f.id}
              type="button"
              aria-pressed={active}
              onClick={() => setFilter(f.id)}
              className={`relative inline-flex h-9 items-center rounded-full px-4 font-[family-name:var(--font-display)] text-[11px] uppercase tracking-[0.2em] transition-colors ${FOCUS} ${
                active ? 'text-amber-100' : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="results-filter"
                  transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 34 }}
                  className="absolute inset-0 rounded-full border border-amber-200/55 bg-amber-300/[0.07]"
                />
              )}
              <span className="relative">{f.label}</span>
            </button>
          );
        })}
      </div>

      {status === 'loading' && matches.length === 0 && (
        <p className="mt-10 text-sm text-slate-400" aria-busy="true">
          Loading results…
        </p>
      )}
      {status === 'error' && matches.length === 0 && (
        <p className="mt-10 text-sm text-slate-400">Match history is unavailable right now. Games still work, so try again in a moment.</p>
      )}
      {status === 'ready' && groups.length === 0 && (
        <p className="mt-10 text-sm text-slate-400">No {filter === 'all' ? '' : filter === 'duels' ? 'duel ' : 'solo '}results yet.</p>
      )}

      <div className="mt-8 space-y-10">
        {groups.map((g) => (
          <div key={g.day}>
            <h2 className={`${LABEL} text-slate-400`}>{g.day}</h2>
            <ol className="mt-3 border-t border-white/[0.07]">
              {g.entries.map(({ id, match: m, runs, best }) => {
                const solo = m.players.length === 1;
                const p = m.players[0];
                return (
                  <li
                    key={id}
                    className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-b border-white/[0.06] py-3 [contain-intrinsic-size:auto_76px] [content-visibility:auto] sm:grid-cols-[4.5rem_auto_minmax(0,1fr)_auto] sm:gap-5"
                  >
                    <span className="hidden font-mono text-xs tabular-nums text-slate-400 sm:block">{timeOf(m.createdAt)}</span>
                    <Thumb id={m.gameType} />
                    <div className="min-w-0">
                      <p className="truncate font-[family-name:var(--font-display)] text-[13px] uppercase tracking-[0.16em] text-slate-300 [font-stretch:112%]">
                        {getGameDisplayTitle(m.gameType)}
                        <span className="ml-2 font-mono text-[11px] normal-case tracking-normal text-slate-400 sm:hidden">{timeOf(m.createdAt)}</span>
                      </p>
                      <div className="mt-1">
                        {solo ? (
                          <span className="flex min-w-0 items-center gap-1.5 text-sm">
                            <Name player={p} bright onOpen={onOpenPlayer} />
                            {runs > 1 && <span className="text-slate-400">· {runs} runs</span>}
                          </span>
                        ) : (
                          <Duel m={m} onOpen={onOpenPlayer} onCompare={onCompare} />
                        )}
                      </div>
                    </div>
                    <span className="text-right font-mono text-sm tabular-nums text-slate-300">
                      {solo && typeof (runs > 1 ? best : p.score) === 'number'
                        ? `${runs > 1 ? 'best ' : ''}${(runs > 1 ? best! : p.score!).toLocaleString('en-US')}`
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
        <p className="mt-8 text-sm text-slate-300">
          Older results didn&apos;t load.{' '}
          <button
            type="button"
            onClick={() => setAttempt((n) => n + 1)}
            className={`rounded underline decoration-white/25 underline-offset-4 hover:text-white ${FOCUS}`}
          >
            Try again
          </button>
        </p>
      )}

      {hasMore && status !== 'error' && (
        <button
          type="button"
          onClick={() => setPage((n) => n + 1)}
          className={`mt-8 inline-flex h-11 items-center rounded-full border border-white/20 px-6 font-[family-name:var(--font-display)] text-[11px] uppercase tracking-[0.24em] text-slate-200 transition-colors hover:border-white/45 ${FOCUS}`}
        >
          Load older results
        </button>
      )}
    </section>
  );
}
