'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { motion, useReducedMotion } from 'framer-motion';
import { useHydratedReducedMotion } from '@/components/shared/useHydratedReducedMotion';
import { useAuth } from '@/components/auth';
import { GAMES } from '@/config/games';
import { GameVisualGraphic } from '@/components/landing/GameVisualGraphic';
import { usePausedSvg } from '@/components/landing/observatory/usePausedSvg';
import { GenrePill, PlacePlate } from '@/components/wall/Genre';
import { WallBackdrop } from '@/components/wall/Backdrop';
import { GamePicker } from './GamePicker';
import { SegmentPill } from '@/components/wall/Segment';
import { BTN_PRIMARY, BTN_SMALL, FOCUS, GENRES, HEADING, genreOf, segment, SEGMENTS, type GenreId } from '@/components/wall/ui';
import {
  BOARD_GAMES,
  boardUrl,
  climbLine,
  defaultLevel,
  initialOf,
  isDuelBoard,
  leadLine,
  toRow,
  type BoardGame,
  type BoardRow,
} from './board';

type Champion = { username: string; avatarUrl: string | null } | null;
type Boards = Record<string, BoardRow[] | 'error' | undefined>;

const keyOf = (game: BoardGame, level?: string, friends = false) => `${game.id}:${level ?? ''}${friends ? ':friends' : ''}`;

async function loadBoard(game: BoardGame, level?: string, friends = false): Promise<BoardRow[]> {
  // Friends boards are per player: never reuse a cached copy across accounts.
  const res = await fetch(boardUrl(game.id, level, friends), friends ? { cache: 'no-store' } : undefined);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  const list = Array.isArray(json.leaderboard) ? json.leaderboard : [];
  return list.map((raw: Parameters<typeof toRow>[2]) => toRow(game, level, raw));
}


function boardGenre(game: BoardGame): GenreId {
  const info = GAMES.find((g) => g.id === game.id);
  return info ? genreOf(info) : game.duel ? 'duels' : 'arcade';
}

// Podium places wear gold, silver and bronze plates.
const PLACE: Record<number, { color: string; label: string }> = {
  1: { color: '#f2c14e', label: '1st' },
  2: { color: '#cdd5df', label: '2nd' },
  3: { color: '#df9361', label: '3rd' },
};

const ME_ROW = 'bg-[#4a6fd4]/[0.14] ring-1 ring-inset ring-[#8fb0ff]/60';

function Avatar({ name, avatarUrl, size }: { name: string; avatarUrl: string | null; size: string }) {
  return (
    <span className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-wall-line-strong bg-wall-raised font-bold text-chalk ${size}`}>
      {avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- user avatars are stored as data URLs
        <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
      ) : (
        <span aria-hidden="true">{initialOf(name)}</span>
      )}
    </span>
  );
}

function BoardArt({ id }: { id: string }) {
  const ref = useRef<HTMLSpanElement | null>(null);
  usePausedSvg(ref, Boolean(useReducedMotion()));
  return (
    <span aria-hidden="true" className="hidden shrink-0 rounded-xl bg-wall-well p-1.5 sm:block">
      <span ref={ref} className="relative block aspect-[16/10] w-28 overflow-hidden rounded-lg lg:w-32">
        <GameVisualGraphic id={id} />
      </span>
    </span>
  );
}

const isTimeTrial = (game: BoardGame) => game.id === 'minesweeper' || game.id === 'sudoku' || game.id === 'nonogram';

function inviteText(game: BoardGame, place: number) {
  if (game.duel) return `Win a ranked duel to take #${place}`;
  if (isTimeTrial(game)) return `Any clear takes #${place}`;
  return `Any score takes #${place}`;
}

interface PodiumProps {
  game: BoardGame;
  rows: BoardRow[];
  me?: string;
  onOpenPlayer: (username: string) => void;
}

// Metal ramps for the cups: highlight, light, body, shadow, deep.
const METALS: Record<number, [string, string, string, string, string]> = {
  1: ['#fff4c2', '#f7d154', '#d9a21c', '#9c6b06', '#5e3f02'],
  2: ['#ffffff', '#e3e8ef', '#aeb7c3', '#6e7886', '#3d444f'],
  3: ['#ffd9bd', '#e8a46f', '#b8693a', '#7c3f1b', '#4a230c'],
};

/**
 * Trophy cup drawn as polished metal: a cylindrical shading ramp across the bowl, a vertical
 * glint and a specular spot, curled handles, a knotted stem and a two-tier base with an
 * engraved plate. Gradient ids are unique per instance.
 */
function Trophy({ place, className = '' }: { place: number; className?: string }) {
  const [hi, light, body, shadow, deep] = METALS[place] ?? METALS[1];
  const uid = useId().replace(/:/g, '');
  const g = (n: string) => `${n}-${uid}`;
  return (
    <svg viewBox="0 0 64 76" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={g('bowl')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={shadow} />
          <stop offset="0.22" stopColor={light} />
          <stop offset="0.34" stopColor={hi} />
          <stop offset="0.5" stopColor={body} />
          <stop offset="0.82" stopColor={shadow} />
          <stop offset="1" stopColor={deep} />
        </linearGradient>
        <linearGradient id={g('rim')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={hi} />
          <stop offset="0.55" stopColor={body} />
          <stop offset="1" stopColor={shadow} />
        </linearGradient>
        <linearGradient id={g('inner')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={deep} />
          <stop offset="1" stopColor={shadow} />
        </linearGradient>
        <linearGradient id={g('handle')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={light} />
          <stop offset="1" stopColor={shadow} />
        </linearGradient>
        <linearGradient id={g('base')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={deep} />
          <stop offset="0.3" stopColor={body} />
          <stop offset="0.45" stopColor={light} />
          <stop offset="0.7" stopColor={body} />
          <stop offset="1" stopColor={deep} />
        </linearGradient>
        <radialGradient id={g('spec')} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Handles */}
      <path d="M15 14H8.5C6 14 4.6 16.4 5 19.6 5.8 26.8 10.4 32.4 17.6 34" fill="none" stroke={deep} strokeWidth="5" strokeLinecap="round" />
      <path d="M15 14H8.5C6 14 4.6 16.4 5 19.6 5.8 26.8 10.4 32.4 17.6 34" fill="none" stroke={`url(#${g('handle')})`} strokeWidth="3" strokeLinecap="round" />
      <path d="M49 14h6.5c2.5 0 3.9 2.4 3.5 5.6-.8 7.2-5.4 12.8-12.6 14.4" fill="none" stroke={deep} strokeWidth="5" strokeLinecap="round" />
      <path d="M49 14h6.5c2.5 0 3.9 2.4 3.5 5.6-.8 7.2-5.4 12.8-12.6 14.4" fill="none" stroke={`url(#${g('handle')})`} strokeWidth="3" strokeLinecap="round" />

      {/* Bowl */}
      <path d="M13 9h38v12.5C51 34.6 42.5 44 32 44S13 34.6 13 21.5z" fill={`url(#${g('bowl')})`} />
      <path d="M13 9h38v12.5C51 34.6 42.5 44 32 44S13 34.6 13 21.5z" fill="none" stroke={deep} strokeOpacity="0.55" strokeWidth="0.8" />
      {/* Embossed star */}
      <path
        d="M32 18.5l2.35 4.76 5.25.77-3.8 3.7.9 5.23L32 30.49l-4.7 2.47.9-5.23-3.8-3.7 5.25-.77z"
        fill={shadow}
        fillOpacity="0.55"
        transform="translate(0.6 0.6)"
      />
      <path d="M32 18.5l2.35 4.76 5.25.77-3.8 3.7.9 5.23L32 30.49l-4.7 2.47.9-5.23-3.8-3.7 5.25-.77z" fill={light} />
      {/* Glint and specular spot */}
      <path d="M19.5 13v8.5c0 6.4 2.4 11.6 6.2 15" fill="none" stroke="#fff" strokeOpacity="0.7" strokeWidth="2.2" strokeLinecap="round" />
      <ellipse cx="22.5" cy="15.5" rx="3.2" ry="2.2" fill={`url(#${g('spec')})`} />

      {/* Rim */}
      <rect x="10.5" y="5" width="43" height="6" rx="3" fill={`url(#${g('rim')})`} />
      <ellipse cx="32" cy="6.6" rx="19" ry="1.3" fill={`url(#${g('inner')})`} opacity="0.85" />

      {/* Stem */}
      <path d="M28.5 44h7l-1 5h-5z" fill={`url(#${g('base')})`} />
      <rect x="25.5" y="48.5" width="13" height="4" rx="2" fill={`url(#${g('rim')})`} />
      <path d="M29 52.5h6l2.2 6.5H26.8z" fill={`url(#${g('base')})`} />

      {/* Base: collar, block with engraved plate, foot */}
      <rect x="19" y="58.5" width="26" height="4" rx="1.6" fill={`url(#${g('rim')})`} />
      <rect x="16" y="62" width="32" height="8.5" rx="1.8" fill={`url(#${g('base')})`} />
      <rect x="24" y="64" width="16" height="4.5" rx="1" fill={deep} fillOpacity="0.55" />
      <rect x="24.6" y="64.6" width="14.8" height="0.8" rx="0.4" fill={hi} fillOpacity="0.35" />
      <rect x="13" y="70" width="38" height="4.5" rx="2" fill={deep} />
    </svg>
  );
}

const PLACE_NAME: Record<number, string> = { 1: 'Champion', 2: 'Runner-up', 3: 'Third' };

// Extra height above the shared rows: the champion's card stands tallest.
const LIFT: Record<number, string> = { 1: 'pt-7 sm:pt-10', 2: 'pt-4 sm:pt-6', 3: 'pt-3 sm:pt-4' };
const TROPHY_SIZE: Record<number, string> = { 1: 'h-[4.25rem] w-14 sm:h-[6.5rem] sm:w-[5.5rem]', 2: 'h-14 w-12 sm:h-[4.75rem] sm:w-16', 3: 'h-12 w-10 sm:h-[4.25rem] sm:w-14' };

/** Share of the leader's mark, 0–1; lower is better for clear times. */
function shareOf(r: BoardRow, leader: BoardRow) {
  if (!leader.value || !r.value) return 0;
  return r.metric === 'time' ? Math.min(1, leader.value / r.value) : Math.min(1, r.value / leader.value);
}

/**
 * The top three, 2nd–1st–3rd. Every card shares one bottom stack (avatar, name, mark, detail)
 * so those rows line up across the podium; places differ only above it: a taller lift and a
 * larger cup for the champion. Cards rise once per board.
 */
function Podium({ game, rows, me, onOpenPlayer }: PodiumProps) {
  const reduce = useHydratedReducedMotion();
  const places = [2, 1, 3];
  const delay: Record<number, number> = { 3: 0.04, 2: 0.12, 1: 0.2 };
  const champion = rows[0];
  const lead = champion ? leadLine(champion, rows[1]) : null;
  return (
    <div>
      <ol className="grid grid-cols-3 items-end gap-2 sm:gap-4">
        {places.map((place) => {
          const r = rows.find((row) => row.rank === place);
          const tone = PLACE[place];
          const first = place === 1;
          const isMe = r?.username === me;
          const body = (
            <>
              <Trophy place={place} className={`${TROPHY_SIZE[place]} drop-shadow-[0_6px_10px_rgb(0_0_0/0.55)]`} />
              <span className="mt-1 text-[10px] font-bold uppercase tracking-[0.12em] sm:text-[11px]" style={{ color: tone.color }}>
                {PLACE_NAME[place]}
              </span>
              {r ? (
                <>
                  <span
                    className={`mt-3 rounded-full border-2 p-0.5 sm:mt-4 ${isMe ? 'outline outline-2 outline-offset-2 outline-[#8fb0ff]' : ''}`}
                    style={{ borderColor: tone.color }}
                  >
                    <Avatar name={r.username} avatarUrl={r.avatarUrl} size="h-11 w-11 text-base sm:h-14 sm:w-14 sm:text-xl" />
                  </span>
                  <span className="mt-2.5 flex h-6 max-w-full items-center justify-center gap-1.5 text-[13px] font-bold text-chalk sm:text-[16px]">
                    <span className="truncate">{r.username}</span>
                    {isMe && (
                      <span className="hidden rounded bg-[#8fb0ff] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] text-[#0f131c] sm:inline">
                        You
                      </span>
                    )}
                  </span>
                  <span className="h-6 font-mono text-[13px] font-semibold leading-6 tabular-nums text-chalk sm:text-[16px]">{r.primary}</span>
                  <span className="hidden h-5 font-mono text-[11px] leading-5 tabular-nums text-chalk-3 sm:block">{r.detail ?? ''}</span>
                </>
              ) : (
                <>
                  <span className="mt-3 h-[3.25rem] w-[3.25rem] rounded-full border-2 border-dashed border-wall-line-strong sm:mt-4 sm:h-[4rem] sm:w-[4rem]" aria-hidden="true" />
                  <span className="mt-2.5 flex h-6 items-center text-[12px] text-chalk-3 sm:text-[14px]">Open</span>
                  <Link
                    href={game.route}
                    className={`h-6 rounded text-[11px] leading-6 text-chalk-2 underline decoration-wall-line-strong underline-offset-4 hover:text-chalk sm:text-[12px] ${FOCUS}`}
                  >
                    Take #{place}
                  </Link>
                  <span className="hidden h-5 sm:block" />
                </>
              )}
            </>
          );
          const card = `wall-glass flex w-full flex-col items-center rounded-2xl border px-2 pb-4 text-center shadow-wall-card sm:px-3 sm:pb-5 ${LIFT[place]}`;
          const style = { borderColor: `color-mix(in srgb, ${tone.color} ${first ? 55 : 28}%, transparent)` };
          return (
            <motion.li
              key={place}
              initial={reduce ? false : { y: 18, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: reduce ? 0 : 0.5, delay: reduce ? 0 : delay[place], ease: [0.16, 1, 0.3, 1] }}
              className="min-w-0"
            >
              {r ? (
                <button
                  type="button"
                  onClick={() => onOpenPlayer(r.username)}
                  aria-label={`${PLACE_NAME[place]}: ${r.username}, ${r.primary}`}
                  className={`${card} transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-wall-card-hover motion-reduce:hover:translate-y-0 ${FOCUS}`}
                  style={style}
                >
                  {body}
                </button>
              ) : (
                <div className={card} style={style}>
                  {body}
                </div>
              )}
            </motion.li>
          );
        })}
      </ol>
      {lead && <p className="mt-3 text-center text-[13px] text-chalk-2">{`${champion.username} · ${lead}`}</p>}
    </div>
  );
}

function Table({ game, rows, me, onOpenPlayer, accent }: PodiumProps & { accent: string }) {
  const rest = rows.filter((r) => r.rank > 3);
  const mine = me ? rows.find((r) => r.username === me) : undefined;
  const above = mine ? rows.find((r) => r.rank === mine.rank - 1) : undefined;
  const nextPlace = rows.length + 1;
  // The API returns the top 10 only; a full board reads as a cut, not a total.
  const capped = rows.length >= 10;
  const showInvite = !capped && nextPlace > 3;
  return (
    <div className="wall-glass overflow-hidden rounded-2xl border shadow-wall-card">
      {(rest.length > 0 || showInvite) && (
        <ol className="divide-y divide-wall-line">
          {rest.map((r) => {
            const isMe = r.username === me;
            return (
              <li key={`${r.rank}-${r.username}`}>
                <button
                  type="button"
                  onClick={() => onOpenPlayer(r.username)}
                  className={`grid w-full grid-cols-[2.5rem_auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-2.5 text-left transition-colors duration-200 hover:bg-wall-raised/50 sm:grid-cols-[2.5rem_auto_minmax(0,1fr)_minmax(6rem,12rem)_6rem] sm:px-5 ${FOCUS} ${isMe ? ME_ROW : ''}`}
                >
                  <span className="font-mono text-[13px] tabular-nums text-chalk-3">{String(r.rank).padStart(2, '0')}</span>
                  <Avatar name={r.username} avatarUrl={r.avatarUrl} size="h-8 w-8 text-xs" />
                  <span className="min-w-0">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-[14px] font-semibold text-chalk">{r.username}</span>
                      {isMe && <span className="rounded bg-[#8fb0ff] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] text-[#0f131c]">You</span>}
                    </span>
                    {r.detail && <span className="block truncate font-mono text-[11px] tabular-nums text-chalk-3">{r.detail}</span>}
                  </span>
                  <span className="hidden h-1.5 overflow-hidden rounded-full bg-wall-well sm:block" aria-hidden="true">
                    <span className="block h-full rounded-full" style={{ width: `${Math.max(3, shareOf(r, rows[0]) * 100)}%`, backgroundColor: accent }} />
                  </span>
                  <span className="text-right font-mono text-[14px] tabular-nums text-chalk-2">{r.primary}</span>
                </button>
              </li>
            );
          })}
          {showInvite && (
            <li className="grid grid-cols-[2.5rem_auto_minmax(0,1fr)] items-center gap-3 px-4 py-2.5 sm:px-5">
              <span className="font-mono text-[13px] tabular-nums text-chalk-3">{String(nextPlace).padStart(2, '0')}</span>
              <span className="h-8 w-8 rounded-full border border-dashed border-wall-line-strong" aria-hidden="true" />
              <Link href={game.route} className={`w-fit rounded text-[14px] text-chalk-2 underline decoration-wall-line-strong underline-offset-4 transition-colors hover:text-chalk ${FOCUS}`}>
                {inviteText(game, nextPlace)}
              </Link>
            </li>
          )}
        </ol>
      )}
      <div className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 text-[13px] text-chalk-3 sm:px-5 ${rest.length > 0 || showInvite ? 'border-t border-wall-line' : ''}`}>
        <span className="font-mono tabular-nums">{capped ? 'Top 10' : `${rows.length} ranked`}</span>
        {mine && mine.rank > 1 ? (
          <span className="text-chalk-2">
            You are <span className="font-mono tabular-nums text-chalk">#{mine.rank}</span>
            {climbLine(mine, above) ? <span className="text-chalk-3"> · {climbLine(mine, above)}</span> : null}
          </span>
        ) : mine ? (
          <span className="text-chalk-2">You hold this title.</span>
        ) : null}
      </div>
    </div>
  );
}

export function ChampionStage({
  onOpenPlayer,
  params,
}: {
  onOpenPlayer: (username: string) => void;
  /** The page's search params (the page reads them once, so its static fallback renders too). */
  params: Pick<URLSearchParams, 'get' | 'toString'>;
}) {
  const { user } = useAuth();
  const me = user?.username;
  const reduce = useHydratedReducedMotion();
  const router = useRouter();
  const pathname = usePathname();

  // The selected game and level live in the URL, so a title fight can be linked and
  // switching tabs comes back to the same board.
  const requestedIndex = BOARD_GAMES.findIndex((g) => g.id === params.get('game'));
  const index = requestedIndex >= 0 ? requestedIndex : 0;
  const game = BOARD_GAMES[index];
  const requestedLevel = params.get('level');
  const level = game.levels?.some((l) => l.id === requestedLevel) ? (requestedLevel as string) : defaultLevel(game);
  // Everyone, or the signed-in player and their friends (`?scope=friends`).
  const friendsScope = Boolean(user) && params.get('scope') === 'friends';
  const key = keyOf(game, level, friendsScope) + (friendsScope ? `:${user?.id}` : '');
  // Copy and calls to action follow the selected board (Keystroke Comet's Duel tab reads like a duel game)
  const shownGame = isDuelBoard(game, level) && !game.duel ? { ...game, duel: true } : game;
  const genre = boardGenre(game);

  const [boards, setBoards] = useState<Boards>({});
  const [champions, setChampions] = useState<Record<string, Champion> | null>(null);

  const board = boards[key];

  const navigate = (gameId: string, lv?: string, scope: 'all' | 'friends' = friendsScope ? 'friends' : 'all') => {
    const next = new URLSearchParams(params.toString());
    next.set('game', gameId);
    if (lv) next.set('level', lv);
    else next.delete('level');
    if (scope === 'friends') next.set('scope', 'friends');
    else next.delete('scope');
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  };

  // One request for every game's reigning #1: picker labels and title counts.
  useEffect(() => {
    let active = true;
    fetch('/api/leaderboard/champions')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((json) => active && setChampions(json.champions ?? {}))
      .catch(() => active && setChampions({}));
    return () => {
      active = false;
    };
  }, []);

  // The full top 10 only for the selected board; boards are cached once loaded.
  useEffect(() => {
    if (boards[key] !== undefined) return;
    let active = true;
    loadBoard(game, level, friendsScope)
      .then((rows) => active && setBoards((b) => ({ ...b, [key]: rows })))
      .catch(() => active && setBoards((b) => ({ ...b, [key]: 'error' })));
    return () => {
      active = false;
    };
  }, [boards, game, key, level, friendsScope]);

  const retry = () =>
    setBoards((b) => {
      const next = { ...b };
      delete next[key];
      return next;
    });

  const titlesHeld = useMemo(() => {
    if (!me || !champions) return 0;
    return Object.values(champions).filter((c) => c?.username === me).length;
  }, [champions, me]);

  const loaded = Array.isArray(board);
  const rows = loaded ? board : [];
  const champion = rows[0];
  const fade = { duration: reduce ? 0 : 0.3, ease: [0.16, 1, 0.3, 1] as const };

  // Hold the label until the board resolves, so it never flips mid-load.
  const ctaLabel = !loaded
    ? shownGame.duel
      ? 'Challenge'
      : 'Play'
    : !champion
      ? 'Be the first'
      : shownGame.duel
        ? 'Challenge'
        : 'Beat the record';
  const announcement = !loaded
    ? ''
    : champion
      ? `${game.title}: held by ${champion.username}, ${champion.primary}.`
      : `${game.title}: vacant.`;

  return (
    <section aria-label={`${game.title} standings`} className="mx-auto max-w-5xl px-4 pb-24 pt-6 sm:px-6 lg:px-8">
      <WallBackdrop key={game.id} ids={[game.id, game.id, game.id]} />
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>

      <div className="relative z-20 flex flex-col gap-4 wall-glass rounded-2xl border p-4 shadow-wall-card sm:flex-row sm:items-center sm:gap-5 sm:p-5">
        <BoardArt key={game.id} id={game.id} />
        <div className="min-w-0 flex-1">
          <GamePicker
            games={BOARD_GAMES}
            value={game.id}
            champions={champions}
            onChange={(id) => {
              const g = BOARD_GAMES.find((x) => x.id === id);
              if (g) navigate(g.id, defaultLevel(g));
            }}
          />
          <div className="mt-1.5 flex flex-wrap items-center gap-2 pl-[1.4rem]">
            <GenrePill genre={genre}>{GENRES[genre].label}</GenrePill>
            {shownGame.duel && genre !== 'duels' && <GenrePill genre="duels">Duel</GenrePill>}
            {me && titlesHeld > 0 && (
              <span className="text-[13px] text-chalk-3">
                You hold <span className="font-mono tabular-nums text-chalk">{titlesHeld}</span> {titlesHeld === 1 ? 'title' : 'titles'}
              </span>
            )}
          </div>
        </div>
        <Link href={game.route} className={`${BTN_PRIMARY} shrink-0 self-start sm:self-center`}>
          {ctaLabel}
          <span className="sr-only"> in {game.title}</span>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </Link>
      </div>

      {(game.levels || user) && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          {game.levels ? (
            <div role="group" aria-label="Difficulty" className={`${SEGMENTS} max-w-full overflow-x-auto [scrollbar-width:none]`}>
              {game.levels.map((lv) => (
                <button key={lv.id} type="button" aria-pressed={lv.id === level} onClick={() => navigate(game.id, lv.id)} className={segment(lv.id === level)}>
                  {lv.id === level && <SegmentPill id={`level-${game.id}`} />}
                  <span className="relative">{lv.label}</span>
                </button>
              ))}
            </div>
          ) : (
            <span />
          )}
          {user && (
            <div role="group" aria-label="Players shown" className={SEGMENTS}>
              {(['all', 'friends'] as const).map((s) => {
                const active = (s === 'friends') === friendsScope;
                return (
                  <button key={s} type="button" aria-pressed={active} onClick={() => navigate(game.id, level, s)} className={segment(active)}>
                    {active && <SegmentPill id="board-scope" />}
                    <span className="relative">{s === 'all' ? 'Everyone' : 'Friends'}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      <motion.div
          key={key + (loaded ? '' : board === 'error' ? ':error' : ':loading')}
          initial={reduce ? false : { opacity: 0.4, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={fade}
          className="mt-6"
        >
          {board === undefined ? (
            <div aria-busy="true">
              <p className="sr-only">Loading the standings…</p>
              <div className="grid gap-3 sm:grid-cols-3 sm:items-end">
                {[8, 10, 7].map((h, i) => (
                  <div key={i} className="wall-glass rounded-2xl border motion-safe:animate-pulse" style={{ height: `${h}rem` }} />
                ))}
              </div>
              <div className="mt-4 h-40 wall-glass rounded-2xl border motion-safe:animate-pulse" />
            </div>
          ) : board === 'error' ? (
            <div className="wall-glass rounded-2xl border px-5 py-8 shadow-wall-card">
              <p className="text-[15px] text-chalk-2">The standings are unavailable right now.</p>
              <button type="button" onClick={retry} className={`${BTN_SMALL} mt-3`}>
                Try again
              </button>
            </div>
          ) : champion ? (
            <div className="space-y-6">
              <Podium game={shownGame} rows={rows} me={me} onOpenPlayer={onOpenPlayer} />
              <Table game={shownGame} rows={rows} me={me} onOpenPlayer={onOpenPlayer} accent={GENRES[genre].color} />
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-wall-line-strong px-6 py-12 text-center">
              <PlacePlate color="var(--tape-gold)">1st</PlacePlate>
              <p className={`${HEADING} text-[22px] text-chalk`}>Vacant</p>
              <p className="text-[14px] text-chalk-2">
                {friendsScope ? 'Neither you nor your friends have a record here yet.' : 'Nobody holds this title yet.'}{' '}
                <Link href={game.route} className={`rounded underline decoration-wall-line-strong underline-offset-4 hover:text-chalk ${FOCUS}`}>
                  {inviteText(shownGame, 1)}
                </Link>
              </p>
            </div>
          )}
        </motion.div>
    </section>
  );
}
