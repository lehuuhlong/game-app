'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { GAMES, getGameDisplayTitle, isScoreBasedGame } from '@/config/games';
import { getGameSvgIcon } from '@/components/landing/GameIcons';
import { FOCUS, LABEL } from '@/components/landing/observatory/ui';
import { formatNumber, formatTime, playerHref } from './records';

interface MatchPlayer {
  userId?: string;
  username: string;
  score?: number;
  result?: 'win' | 'loss' | 'draw';
  isBot?: boolean;
}

export interface MatchRow {
  _id: string;
  gameType: string;
  createdAt: string;
  duration?: number;
  players?: MatchPlayer[];
  gameData?: Record<string, unknown> & {
    score?: number;
    level?: number;
    wave?: number;
    mode?: string;
    levelLabel?: string;
    lines?: number;
    moveCount?: number;
    accuracy?: number;
    highestTile?: number;
    time?: number;
    difficulty?: string;
    solution?: string;
    guessesCount?: number;
  };
}

const PAGE_SIZE = 15;

const capitalize = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');

/** Game-specific one-liner for a match ("Wave 7", "Expert · 02:41", …). */
function matchDetail(m: MatchRow, won: boolean, scoreVal: number): string {
  const d = m.gameData ?? {};
  switch (m.gameType) {
    case 'wordle':
      return d.solution ? `${d.solution.toUpperCase()}${won ? ` · ${d.guessesCount || 1}/6` : ''}` : '';
    case 'minesweeper':
    case 'sudoku':
      return won ? `${capitalize(d.difficulty || 'Normal')} · ${formatTime(d.time || m.duration || scoreVal)}` : capitalize(d.difficulty || 'Normal');
    case 'eggpop':
    case 'brickbreaker':
    case 'pikachu':
      return d.level ? `Level ${d.level}` : '';
    case 'spaceinvaders':
      return d.wave ? `Wave ${d.wave}` : '';
    case 'typecomet':
      if (d.mode === 'duel') return 'Duel';
      return d.wave ? `Wave ${d.wave}${d.levelLabel ? ` · ${d.levelLabel}` : ''}` : '';
    case 'tankbattle':
      return d.level ? `Sector ${d.level}` : '';
    case 'mazemuncher':
      return d.level ? `Stage ${d.level}` : '';
    case 'latticeburst':
    case 'blockdrop':
      return d.lines ? `${d.lines} lines` : '';
    case 'line98':
      return d.moveCount ? `${d.moveCount} moves` : '';
    case 'aimtrainer':
      return d.accuracy !== undefined ? `${d.accuracy}% accuracy` : '';
    case '2048':
      return d.highestTile ? `Tile ${d.highestTile}` : '';
    case 'nonogram':
      return d.time || m.duration ? formatTime(d.time || m.duration) : '';
    default:
      return '';
  }
}

const RESULT_STYLE: Record<string, string> = {
  win: 'border-emerald-400/40 text-emerald-300',
  draw: 'border-amber-300/40 text-amber-200',
  loss: 'border-rose-400/40 text-rose-300',
};

function Row({ m, username, profileIds }: { m: MatchRow; username: string; profileIds: string[] }) {
  const lower = username.toLowerCase();
  const me = m.players?.find(
    (p) => (p.userId && profileIds.includes(String(p.userId))) || p.username?.toLowerCase() === lower
  );
  const won = me?.result === 'win';
  const scoreVal = me?.score ?? m.gameData?.score ?? 0;
  const isScore = isScoreBasedGame(m.gameType) || (me?.score !== undefined && me.score > 0);
  const opponents = (m.players ?? []).filter((p) => p !== me);
  const detail = matchDetail(m, won, scoreVal);
  const date = new Date(m.createdAt);

  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-4 py-4 sm:grid-cols-[auto_minmax(0,1.2fr)_minmax(0,1fr)_auto_auto] sm:px-6">
      <span className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-slate-300">
        {getGameSvgIcon(m.gameType, '', 16)}
      </span>

      <div className="min-w-0">
        <p className="truncate font-[family-name:var(--font-display)] text-[13px] uppercase tracking-[0.16em] text-slate-100">
          {getGameDisplayTitle(m.gameType)}
        </p>
        <p className="mt-0.5 truncate text-xs text-slate-400">
          {detail || (isScore ? 'Solo run' : '')}
          {!isScore && opponents.length > 0 && (
            <span className="sm:hidden">
              {detail ? ' · ' : ''}vs {opponents.map((p) => p.username).join(', ')}
            </span>
          )}
        </p>
      </div>

      <p className="hidden min-w-0 truncate text-sm text-slate-400 sm:block">
        {isScore ? (
          ''
        ) : opponents.length === 0 ? (
          'Solo'
        ) : (
          <>
            vs{' '}
            {opponents.map((p, i) => (
              <span key={`${p.username}-${i}`}>
                {i > 0 && ', '}
                {p.isBot ? (
                  <span className="text-slate-300">{p.username}</span>
                ) : (
                  <Link href={playerHref(p.username)} className={`rounded text-slate-200 underline-offset-4 hover:text-white hover:underline ${FOCUS}`}>
                    {p.username}
                  </Link>
                )}
              </span>
            ))}
            {opponents.some((p) => p.isBot) && (
              <span
                className="ml-2 rounded-full border border-white/15 px-2 py-0.5 text-[10px] uppercase tracking-[0.16em] text-slate-400"
                title="Practice game against the bot. Not counted on the leaderboard."
              >
                Practice
              </span>
            )}
          </>
        )}
      </p>

      <span className="justify-self-end">
        {isScore ? (
          <span className="font-mono text-sm tabular-nums text-blue-100">{formatNumber(scoreVal)} pts</span>
        ) : (
          <span
            className={`inline-flex h-7 items-center rounded-full border px-3 text-[10px] uppercase tracking-[0.2em] ${RESULT_STYLE[me?.result ?? ''] ?? 'border-white/15 text-slate-300'}`}
          >
            {me?.result ?? 'Played'}
          </span>
        )}
      </span>

      <time
        dateTime={m.createdAt}
        className="col-start-3 justify-self-end font-mono text-[11px] tabular-nums text-slate-500 sm:col-start-auto"
        title={date.toLocaleString('en-US')}
      >
        {date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
      </time>
    </li>
  );
}

interface MatchHistoryProps {
  username: string;
  profileIds: string[];
  /** Called once with the player's total recorded matches (all games). */
  onTotal?: (total: number) => void;
}

export function MatchHistory({ username, profileIds, onTotal }: MatchHistoryProps) {
  const [game, setGame] = useState('all');
  const [rows, setRows] = useState<MatchRow[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState<number | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  const load = useCallback(
    async (nextPage: number, gameType: string, signal?: AbortSignal) => {
      setStatus('loading');
      try {
        const q = new URLSearchParams({ username, limit: String(PAGE_SIZE), page: String(nextPage) });
        if (gameType !== 'all') q.set('gameType', gameType);
        const res = await fetch(`/api/matches?${q}`, { signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const fresh: MatchRow[] = data.matches ?? [];
        setRows((prev) => (nextPage === 1 ? fresh : [...prev, ...fresh]));
        setPage(nextPage);
        setTotalPages(data.pagination?.totalPages ?? 1);
        setTotal(data.pagination?.total ?? fresh.length);
        if (gameType === 'all' && nextPage === 1) onTotal?.(data.pagination?.total ?? fresh.length);
        setStatus('ready');
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
        setStatus('error');
      }
    },
    [username, onTotal]
  );

  useEffect(() => {
    const ctrl = new AbortController();
    // Fetching on filter change is the point of this effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load(1, game, ctrl.signal);
    return () => ctrl.abort();
  }, [load, game]);

  return (
    <section aria-labelledby="history-title" className="mt-20 sm:mt-24">
      <div className="flex flex-col gap-4 border-b border-white/[0.08] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="history-title" className={`${LABEL} text-slate-400`}>
            Match history
          </h2>
          <p className="mt-2 font-mono text-xs tabular-nums text-slate-500" aria-live="polite">
            {total === null ? '…' : `${formatNumber(total)} ${total === 1 ? 'match' : 'matches'}`}
            {game !== 'all' ? ` in ${getGameDisplayTitle(game)}` : ' recorded'}
          </p>
        </div>
        <label className="flex items-center gap-3 text-xs uppercase tracking-[0.2em] text-slate-400">
          Game
          <select
            value={game}
            onChange={(e) => setGame(e.target.value)}
            className={`h-10 rounded-full border border-white/15 bg-[#05070d] px-4 text-sm normal-case tracking-normal text-slate-100 ${FOCUS}`}
          >
            <option value="all">All games</option>
            {[...GAMES]
              .sort((a, b) => a.title.localeCompare(b.title))
              .map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title}
                </option>
              ))}
          </select>
        </label>
      </div>

      {status === 'error' && rows.length === 0 ? (
        <p className="py-10 text-sm text-slate-400">
          Match history could not load.{' '}
          <button type="button" onClick={() => load(1, game)} className={`text-blue-300 underline underline-offset-4 ${FOCUS}`}>
            Try again
          </button>
        </p>
      ) : status === 'loading' && rows.length === 0 ? (
        <ul className="divide-y divide-white/[0.06]" aria-busy="true">
          {Array.from({ length: 4 }, (_, i) => (
            <li key={i} className="flex items-center gap-4 px-4 py-4 sm:px-6">
              <span className="h-10 w-10 rounded-full bg-white/[0.05]" />
              <span className="h-3 w-40 rounded bg-white/[0.05]" />
            </li>
          ))}
        </ul>
      ) : rows.length === 0 ? (
        <p className="py-10 text-pretty text-sm text-slate-400">
          {game === 'all' ? 'No matches recorded yet.' : `No ${getGameDisplayTitle(game)} matches recorded yet.`}
        </p>
      ) : (
        <>
          <ul className="divide-y divide-white/[0.06]">
            {rows.map((m) => (
              <Row key={m._id} m={m} username={username} profileIds={profileIds} />
            ))}
          </ul>
          {page < totalPages && (
            <div className="mt-6 flex justify-center">
              <button
                type="button"
                disabled={status === 'loading'}
                onClick={() => load(page + 1, game)}
                className={`inline-flex h-11 items-center rounded-full border border-white/20 px-6 font-[family-name:var(--font-display)] text-[11px] uppercase tracking-[0.24em] text-slate-200 transition-colors hover:border-white/45 hover:text-white disabled:opacity-50 ${FOCUS}`}
              >
                {status === 'loading' ? 'Loading…' : 'Load more'}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
