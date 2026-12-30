'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from '@/i18n/navigation';
import { GAMES, getGameDisplayTitle, isScoreBasedGame } from '@/config/games';
import { GameVisualGraphic } from '@/components/landing/GameVisualGraphic';
import { usePausedSvg } from '@/components/landing/observatory/usePausedSvg';
import { GenrePill } from '@/components/wall/Genre';
import { BTN_SECONDARY, FOCUS, GENRES, HEADING, genreOf } from '@/components/wall/ui';
import { PROFILE_PANEL } from './ProfileRecords';
import { formatNumber, formatTime, playerHref } from './records';
import { useLocale, useTranslations } from 'next-intl';

interface MatchPlayer {
  userId?: string;
  username: string;
  score?: number;
  result?: 'win' | 'loss' | 'draw';
  isBot?: boolean;
  /** Rated 1v1 games: Elo after the match and its change. */
  rating?: number;
  ratingDelta?: number;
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

type HistoryT = ReturnType<typeof useTranslations<'profile.history'>>;

/** Game-specific one-liner for a match ("Wave 7", "Expert · 02:41", …). */
function matchDetail(m: MatchRow, won: boolean, scoreVal: number, t: HistoryT): string {
  const d = m.gameData ?? {};
  const level = t('difficulty', { level: d.difficulty || 'normal' });
  switch (m.gameType) {
    case 'wordle':
      return d.solution ? `${d.solution.toUpperCase()}${won ? ` · ${d.guessesCount || 1}/6` : ''}` : '';
    case 'minesweeper':
    case 'sudoku':
      return won ? `${level} · ${formatTime(d.time || m.duration || scoreVal)}` : level;
    case 'eggpop':
    case 'brickbreaker':
    case 'pikachu':
      return d.level ? t('level', { n: d.level }) : '';
    case 'spaceinvaders':
      return d.wave ? t('wave', { n: d.wave }) : '';
    case 'typecomet':
      if (d.mode === 'duel') return t('duel');
      return d.wave ? `${t('wave', { n: d.wave })}${d.levelLabel ? ` · ${d.levelLabel}` : ''}` : '';
    case 'tankbattle':
      return d.level ? t('sector', { n: d.level }) : '';
    case 'mazemuncher':
      return d.level ? t('stage', { n: d.level }) : '';
    case 'latticeburst':
    case 'blockdrop':
      return d.lines ? t('lines', { count: d.lines }) : '';
    case 'goattrails':
    case 'line98':
      return d.moveCount ? t('moves', { count: d.moveCount }) : '';
    case 'aimtrainer':
      return d.accuracy !== undefined ? t('accuracy', { pct: d.accuracy }) : '';
    case '2048':
      return d.highestTile ? t('tile', { n: d.highestTile }) : '';
    case 'nonogram':
      return d.time || m.duration ? formatTime(d.time || m.duration) : '';
    default:
      return '';
  }
}

// Result tags in the notebook's inks: blue win, graphite draw, red-pen loss.
const RESULT_COLOR: Record<string, string> = {
  win: 'var(--accent)',
  draw: 'var(--foreground-muted)',
  loss: 'var(--pen)',
};

/** The game's doodle on its sticky-note color, stuck on a little crooked. */
function Thumb({ id }: { id: string }) {
  const ref = useRef<HTMLSpanElement | null>(null);
  usePausedSvg(ref, true);
  const info = GAMES.find((g) => g.id === id);
  // Retired games keep their history but have no preview art.
  if (!info) {
    return (
      <span aria-hidden="true" className="flex aspect-[16/10] w-14 shrink-0 items-center justify-center rounded-[3px] border-[1.5px] border-dashed border-border-hover font-hand text-base font-bold text-foreground-muted sm:w-[72px]">
        {getGameDisplayTitle(id).charAt(0)}
      </span>
    );
  }
  return (
    <span
      ref={ref}
      aria-hidden="true"
      className="relative block aspect-[16/10] w-14 shrink-0 -rotate-2 overflow-hidden rounded-[2px] shadow-[0_1px_2px_rgb(80_64_0/0.16),0_6px_10px_-6px_rgb(80_64_0/0.35)] sm:w-[72px]"
      style={{ backgroundColor: GENRES[genreOf(info)].note }}
    >
      <GameVisualGraphic id={id} />
    </span>
  );
}

function Row({ m, username, profileIds }: { m: MatchRow; username: string; profileIds: string[] }) {
  const lower = username.toLowerCase();
  const me = m.players?.find(
    (p) => (p.userId && profileIds.includes(String(p.userId))) || p.username?.toLowerCase() === lower
  );
  const won = me?.result === 'win';
  const scoreVal = me?.score ?? m.gameData?.score ?? 0;
  const isScore = isScoreBasedGame(m.gameType) || (me?.score !== undefined && me.score > 0);
  const opponents = (m.players ?? []).filter((p) => p !== me);
  const t = useTranslations('profile.history');
  const locale = useLocale();
  const detail = matchDetail(m, won, scoreVal, t);
  const date = new Date(m.createdAt);
  const result = me?.result;

  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3.5 gap-y-1 px-4 py-3.5 sm:grid-cols-[auto_minmax(0,1.2fr)_minmax(0,1fr)_auto_6.5rem] sm:gap-x-5 sm:px-6">
      <span className="row-span-2 sm:row-span-1">
        <Thumb id={m.gameType} />
      </span>

      <div className="min-w-0">
        <p className="truncate font-hand text-[16px] font-bold leading-snug text-foreground">{getGameDisplayTitle(m.gameType)}</p>
        <p className="mt-0.5 truncate text-[13px] text-foreground-muted">
          {detail || (isScore ? t('soloRun') : '')}
          {!isScore && opponents.length > 0 && (
            <span className="sm:hidden">
              {detail ? ' · ' : ''}
              {t('vs', { names: opponents.map((p) => p.username).join(', ') })}
            </span>
          )}
        </p>
      </div>

      <p className="hidden min-w-0 truncate text-[14px] text-foreground-muted sm:block">
        {isScore ? (
          ''
        ) : opponents.length === 0 ? (
          t('solo')
        ) : (
          <>
            {t('vsLabel')}{' '}
            {opponents.map((p, i) => (
              <span key={`${p.username}-${i}`}>
                {i > 0 && ', '}
                {p.isBot ? (
                  <span className="text-foreground-secondary">{t('bot', { name: p.username })}</span>
                ) : (
                  <Link href={playerHref(p.username)} className={`rounded font-semibold text-foreground-secondary underline-offset-4 transition-colors hover:text-accent hover:underline ${FOCUS}`}>
                    {p.username}
                  </Link>
                )}
              </span>
            ))}
            {opponents.some((p) => p.isBot) && (
              <span
                className="ml-2 inline-flex h-[20px] items-center rounded-[4px] border border-dashed border-border-hover px-2 font-hand text-[12px] font-bold text-foreground-muted"
                title={t('practiceHint')}
              >
                {t('practice')}
              </span>
            )}
          </>
        )}
      </p>

      <span className="justify-self-end">
        {isScore ? (
          <span className="font-mono text-[14px] font-bold tabular-nums text-accent">
            {formatNumber(scoreVal)} <span className="font-normal text-foreground-muted">{t('pts')}</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-2">
            <GenrePill color={RESULT_COLOR[result ?? '']}>{t('result', { result: result ?? 'played' })}</GenrePill>
            {typeof me?.ratingDelta === 'number' && (
              <span
                className="font-mono text-[12px] font-semibold tabular-nums text-foreground-muted"
                title={typeof me.rating === 'number' ? t('ratingAfter', { rating: me.rating }) : undefined}
              >
                {me.ratingDelta > 0 ? '+' : me.ratingDelta < 0 ? '−' : '±'}
                {Math.abs(me.ratingDelta)}
              </span>
            )}
          </span>
        )}
      </span>

      <time
        dateTime={m.createdAt}
        className="col-start-3 justify-self-end font-hand text-[13px] tabular-nums text-foreground-muted sm:col-start-auto"
        title={date.toLocaleString(locale)}
      >
        {date.toLocaleDateString(locale, { month: 'short', day: 'numeric', year: 'numeric' })}
      </time>
    </li>
  );
}

interface MatchHistoryProps {
  username: string;
  profileIds: string[];
  /** Called once with the player's total recorded matches (all games). */
  onTotal?: (total: number) => void;
  /** The signed-in player's own profile (they see more of their history than visitors). */
  isOwner?: boolean;
}

/** Matches visitors see of someone's history (the server's VISITOR_HISTORY). */
const VISITOR_HISTORY = 5;

export function MatchHistory({ username, profileIds, onTotal, isOwner = false }: MatchHistoryProps) {
  const [game, setGame] = useState('all');
  const [rows, setRows] = useState<MatchRow[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState<number | null>(null);
  const [cap, setCap] = useState<number | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const t = useTranslations('profile.history');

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
        setCap(typeof data.pagination?.historyCap === 'number' ? data.pagination.historyCap : null);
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
    <section aria-labelledby="history-title" className="mt-14 sm:mt-16">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="history-title" className={`${HEADING} text-[clamp(1.375rem,2.4vw,1.75rem)] leading-none`}>
            {t('title')}
          </h2>
          <p className="mt-2 font-hand text-[15px] tabular-nums text-foreground-muted" aria-live="polite">
            {total === null
              ? '…'
              : game !== 'all'
                ? t('countIn', { count: total, n: formatNumber(total), game: getGameDisplayTitle(game) })
                : t('count', { count: total, n: formatNumber(total) })}
          </p>
          {cap !== null && total !== null && total > 0 && (
            <p className="mt-1 font-hand text-[14px] text-foreground-muted">
              {isOwner ? t('capOwner', { count: cap, visitors: VISITOR_HISTORY }) : t('capVisitor', { count: Math.min(cap, total) })}
            </p>
          )}
        </div>
        <label className="relative block sm:w-56">
          <span className="sr-only">{t('filter')}</span>
          <select
            value={game}
            onChange={(e) => setGame(e.target.value)}
            className={`h-11 w-full cursor-pointer appearance-none rounded-[10px] border border-border bg-surface pl-3.5 pr-10 text-[14px] font-semibold text-foreground shadow-surface-sm transition-colors duration-200 hover:border-border-hover focus:border-accent focus:outline-none ${FOCUS}`}
          >
            <option value="all">{t('allGames')}</option>
            {[...GAMES]
              .sort((a, b) => a.title.localeCompare(b.title))
              .map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title}
                </option>
              ))}
          </select>
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-accent"
            aria-hidden="true"
          >
            <path d="M6 9l6 6 6-6" />
          </svg>
        </label>
      </div>

      <div className={`${PROFILE_PANEL} mt-6 overflow-hidden`}>
        {status === 'error' && rows.length === 0 ? (
          <p className="px-5 py-10 font-hand text-[17px] text-foreground-secondary sm:px-6">
            {t('error')}{' '}
            <button type="button" onClick={() => load(1, game)} className={`scribble-link font-bold text-accent ${FOCUS}`}>
              {t('retry')}
            </button>
          </p>
        ) : status === 'loading' && rows.length === 0 ? (
          <ul className="divide-y divide-[color:var(--rule-major)]" aria-busy="true" aria-label={t('loading')}>
            {Array.from({ length: 4 }, (_, i) => (
              <li key={i} className="flex items-center gap-4 px-4 py-3.5 motion-safe:animate-pulse sm:px-6">
                <span className="aspect-[16/10] w-14 rounded-[2px] bg-border/70 sm:w-[72px]" />
                <span className="h-3 w-40 rounded bg-border/70" />
              </li>
            ))}
          </ul>
        ) : rows.length === 0 ? (
          <p className="px-5 py-10 text-pretty font-hand text-[17px] text-foreground-muted sm:px-6">
            {game === 'all' ? t('empty') : t('emptyGame', { game: getGameDisplayTitle(game) })}
          </p>
        ) : (
          <ul className="divide-y divide-[color:var(--rule-major)]">
            {rows.map((m) => (
              <Row key={m._id} m={m} username={username} profileIds={profileIds} />
            ))}
          </ul>
        )}
      </div>
      {rows.length > 0 && page < totalPages && (
        <div className="mt-6 flex justify-center">
          <button type="button" disabled={status === 'loading'} onClick={() => load(page + 1, game)} className={`${BTN_SECONDARY} disabled:opacity-60`}>
            {status === 'loading' ? t('loadingMore') : t('more')}
          </button>
        </div>
      )}
    </section>
  );
}
