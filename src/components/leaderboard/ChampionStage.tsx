'use client';

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useAuth } from '@/components/auth';
import { CoverArt, STAGE_ART_BOX_DEEP, StageArt } from '@/components/landing/observatory/StageArt';
import { BTN_PRIMARY, DISPLAY, FOCUS, LABEL, PANEL } from '@/components/landing/observatory/ui';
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

// Usernames keep their own case: Saira light, no uppercase transform.
const NAME = 'font-[family-name:var(--font-display)] font-extralight tracking-[0.03em] [font-stretch:110%]';

type Champion = { username: string; avatarUrl: string | null } | null;
type Boards = Record<string, BoardRow[] | 'error' | undefined>;

const keyOf = (game: BoardGame, level?: string) => `${game.id}:${level ?? ''}`;

async function loadBoard(game: BoardGame, level?: string): Promise<BoardRow[]> {
  const res = await fetch(boardUrl(game.id, level));
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  const list = Array.isArray(json.leaderboard) ? json.leaderboard : [];
  return list.map((raw: Parameters<typeof toRow>[2]) => toRow(game, level, raw));
}

function Monogram({ name, avatarUrl, size, ring }: { name: string; avatarUrl: string | null; size: string; ring: string }) {
  return (
    <span className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-full border ${ring} ${size}`}>
      {avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- user avatars are stored as data URLs
        <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
      ) : (
        <span aria-hidden="true">{initialOf(name)}</span>
      )}
    </span>
  );
}

function Crown() {
  return (
    <svg width="26" height="14" viewBox="0 0 26 14" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12.5h22M3 11l-1-8 6.5 4.5L13 1.5l4.5 6L24 3l-1 8z" />
    </svg>
  );
}

const isTimeTrial = (game: BoardGame) => game.id === 'minesweeper' || game.id === 'sudoku' || game.id === 'nonogram';

function inviteText(game: BoardGame, place: number) {
  if (game.duel) return `Win a ranked duel to take #${place}`;
  if (isTimeTrial(game)) return `Any clear takes #${place}`;
  return `Any score takes #${place}`;
}

interface StandingsProps {
  game: BoardGame;
  rows: BoardRow[];
  me?: string;
  onOpenPlayer: (username: string) => void;
}

function Standings({ game, rows, me, onOpenPlayer }: StandingsProps) {
  const rest = rows.slice(1);
  const mine = me ? rows.find((r) => r.username === me) : undefined;
  const above = mine ? rows.find((r) => r.rank === mine.rank - 1) : undefined;
  const nextPlace = rows.length + 1;
  // The API returns the top 10 only; a full board reads as a cut, not a total.
  const capped = rows.length >= 10;
  return (
    // Near-solid fill: the list sits over the stage art and must read cleanly.
    <div className={`${PANEL} overflow-hidden bg-[#05070d]/95!`}>
      <div className="flex items-baseline justify-between gap-4 px-5 pb-3 pt-5 sm:px-6">
        <h3 className={`${LABEL} text-slate-400`}>Standings</h3>
        <p className="font-mono text-xs tabular-nums text-slate-400">{capped ? 'Top 10' : `${rows.length} ranked`}</p>
      </div>
      <ol className="border-t border-white/[0.07]">
        {rest.map((r) => {
          const isMe = r.username === me;
          return (
            <li key={`${r.rank}-${r.username}`} className="border-b border-white/[0.06] last:border-b-0">
              <button
                type="button"
                onClick={() => onOpenPlayer(r.username)}
                className={`grid w-full grid-cols-[2.25rem_auto_minmax(0,1fr)_auto] items-center gap-3 px-5 py-2.5 text-left transition-colors hover:bg-white/[0.03] sm:px-6 ${FOCUS} ${
                  isMe ? 'bg-amber-300/[0.05] ring-1 ring-inset ring-amber-200/45' : ''
                }`}
              >
                <span className="font-mono text-xs tabular-nums text-slate-400">{String(r.rank).padStart(2, '0')}</span>
                <Monogram name={r.username} avatarUrl={r.avatarUrl} size="h-8 w-8 text-xs" ring="border-white/20 text-slate-200" />
                <span className="min-w-0">
                  <span className="flex items-center gap-2">
                    <span className="truncate text-sm text-slate-100">{r.username}</span>
                    {isMe && <span className="text-[11px] uppercase tracking-[0.2em] text-amber-200">You</span>}
                  </span>
                  {r.detail && <span className="block truncate font-mono text-[11px] tabular-nums text-slate-400">{r.detail}</span>}
                </span>
                <span className="font-mono text-sm tabular-nums text-slate-200">{r.primary}</span>
              </button>
            </li>
          );
        })}
        {!capped && (
          <li className="grid grid-cols-[2.25rem_auto_minmax(0,1fr)] items-center gap-3 px-5 py-2.5 sm:px-6">
            <span className="font-mono text-xs tabular-nums text-slate-400">{String(nextPlace).padStart(2, '0')}</span>
            <span className="h-8 w-8 rounded-full border border-dashed border-white/20" aria-hidden="true" />
            <Link href={game.route} className={`w-fit rounded text-sm text-slate-400 underline decoration-white/20 underline-offset-4 transition-colors hover:text-white ${FOCUS}`}>
              {inviteText(game, nextPlace)}
            </Link>
          </li>
        )}
      </ol>
      {mine && mine.rank > 1 && (
        <p className="border-t border-white/[0.07] px-5 py-3 text-sm text-slate-300 sm:px-6">
          You are <span className="font-mono tabular-nums text-white">#{mine.rank}</span>
          {climbLine(mine, above) ? <span className="text-slate-400"> · {climbLine(mine, above)}</span> : null}
        </p>
      )}
    </div>
  );
}

function RailLabel({ children }: { children: string }) {
  return (
    <span aria-hidden="true" className={`${LABEL} flex shrink-0 rotate-180 items-center text-slate-400 [writing-mode:vertical-rl]`}>
      {children}
    </span>
  );
}

export function ChampionStage({ onOpenPlayer }: { onOpenPlayer: (username: string) => void }) {
  const { user } = useAuth();
  const me = user?.username;
  const reduce = useReducedMotion();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  // The selected game and level live in the URL, so a title fight can be linked and
  // switching tabs comes back to the same board.
  const requestedIndex = BOARD_GAMES.findIndex((g) => g.id === params.get('game'));
  const index = requestedIndex >= 0 ? requestedIndex : 0;
  const game = BOARD_GAMES[index];
  const requestedLevel = params.get('level');
  const level = game.levels?.some((l) => l.id === requestedLevel) ? (requestedLevel as string) : defaultLevel(game);
  const key = keyOf(game, level);
  // Copy and calls to action follow the selected board (Keystroke Comet's Duel tab reads like a duel game)
  const shownGame = isDuelBoard(game, level) && !game.duel ? { ...game, duel: true } : game;

  const [boards, setBoards] = useState<Boards>({});
  const [champions, setChampions] = useState<Record<string, Champion> | null>(null);
  const tileRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const railRef = useRef<HTMLDivElement | null>(null);
  const [railEdge, setRailEdge] = useState({ start: true, end: false });

  const board = boards[key];

  const navigate = (gameId: string, lv?: string) => {
    const next = new URLSearchParams(params.toString());
    next.set('game', gameId);
    if (lv) next.set('level', lv);
    else next.delete('level');
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  };

  // One request for every game's reigning #1: rail badges and title counts.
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

  // The full top 10 only for the board on stage; boards are cached once loaded.
  useEffect(() => {
    if (boards[key] !== undefined) return;
    let active = true;
    loadBoard(game, level)
      .then((rows) => active && setBoards((b) => ({ ...b, [key]: rows })))
      .catch(() => active && setBoards((b) => ({ ...b, [key]: 'error' })));
    return () => {
      active = false;
    };
  }, [boards, game, key, level]);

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

  const updateRailEdge = () => {
    const rail = railRef.current;
    if (!rail) return;
    setRailEdge({ start: rail.scrollLeft < 8, end: rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 8 });
  };

  useEffect(() => {
    updateRailEdge();
    window.addEventListener('resize', updateRailEdge);
    return () => window.removeEventListener('resize', updateRailEdge);
  }, []);

  const select = (i: number, moveFocus = false) => {
    const g = BOARD_GAMES[i];
    navigate(g.id, defaultLevel(g));
    if (moveFocus) {
      const tile = tileRefs.current[i];
      tile?.focus();
      tile?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
    }
  };

  const onRailKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const last = BOARD_GAMES.length - 1;
    let next: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = index === last ? 0 : index + 1;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = index === 0 ? last : index - 1;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = last;
    if (next === null) return;
    e.preventDefault();
    select(next, true);
  };

  const scrollRail = (dir: 1 | -1) => {
    const rail = railRef.current;
    if (!rail) return;
    rail.scrollBy({ left: dir * rail.clientWidth * 0.8, behavior: reduce ? 'auto' : 'smooth' });
  };

  const loaded = Array.isArray(board);
  const rows = loaded ? board : [];
  const champion = rows[0];
  const ease = [0.16, 1, 0.3, 1] as const;
  const fade = { duration: reduce ? 0 : 0.45, ease };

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

  const standings = rows.length > 1 ? <Standings game={shownGame} rows={rows} me={me} onOpenPlayer={onOpenPlayer} /> : null;

  return (
    <section aria-label={`${game.title} standings`} className="relative isolate overflow-hidden">
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>

      <div aria-hidden="true" className={STAGE_ART_BOX_DEEP}>
        <AnimatePresence initial={false}>
          <motion.div
            key={game.id}
            className="absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={fade}
          >
            <StageArt id={game.id} focusX={0.5} />
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="relative mx-auto max-w-7xl px-4 sm:flex sm:min-h-[min(80vh,800px)] sm:flex-col sm:justify-end sm:px-6 sm:pt-24 lg:px-8">
        <div className="-mt-8 sm:mt-0 lg:grid lg:grid-cols-[minmax(0,1fr)_26rem] lg:items-end lg:gap-12">
          <div>
            <h2 className={`${DISPLAY} text-balance text-[clamp(2.25rem,5vw,4.25rem)] leading-[1.04] tracking-[0.06em] text-white`}>
              {game.title}
            </h2>

            {game.levels && (
              <div role="group" aria-label="Difficulty" className="mt-4 flex flex-wrap gap-1">
                {game.levels.map((lv) => {
                  const active = lv.id === level;
                  return (
                    <button
                      key={lv.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => navigate(game.id, lv.id)}
                      className={`inline-flex h-9 items-center rounded-full border px-3.5 font-[family-name:var(--font-display)] text-[11px] uppercase tracking-[0.18em] transition-colors ${FOCUS} ${
                        active
                          ? 'border-amber-200/55 bg-amber-300/[0.07] text-amber-100'
                          : 'border-transparent text-slate-400 hover:text-slate-100'
                      }`}
                    >
                      {lv.label}
                    </button>
                  );
                })}
              </div>
            )}

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={key + (loaded ? '' : board === 'error' ? ':error' : ':loading')}
                initial={reduce ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={fade}
                className="mt-7"
              >
                {board === undefined ? (
                  <div className="flex items-center gap-6" aria-busy="true">
                    <span className="h-24 w-24 rounded-full border border-white/10 sm:h-28 sm:w-28" />
                    <p className="text-sm text-slate-400">Loading the standings…</p>
                  </div>
                ) : board === 'error' ? (
                  <div className="max-w-[30rem]">
                    <p className="text-sm text-slate-300">The standings are unavailable right now.</p>
                    <button
                      type="button"
                      onClick={retry}
                      className={`mt-3 inline-flex h-9 items-center rounded-full border border-white/20 px-4 text-xs uppercase tracking-[0.2em] text-slate-200 transition-colors hover:border-white/45 hover:text-white ${FOCUS}`}
                    >
                      Try again
                    </button>
                  </div>
                ) : champion ? (
                  <div className="flex items-center gap-5 sm:gap-7">
                    <div className="relative shrink-0">
                      <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-amber-300">
                        <Crown />
                      </span>
                      <Monogram
                        name={champion.username}
                        avatarUrl={champion.avatarUrl}
                        size={`h-24 w-24 sm:h-28 sm:w-28 ${DISPLAY} text-[40px] sm:text-[46px]`}
                        ring="border-amber-200/70 text-amber-50 bg-[#05070d]/60"
                      />
                    </div>
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => onOpenPlayer(champion.username)}
                        className={`block max-w-full truncate rounded text-left text-[clamp(1.9rem,3.6vw,3rem)] leading-tight text-white transition-colors hover:text-amber-50 ${NAME} ${FOCUS}`}
                      >
                        {champion.username}
                      </button>
                      <p className="mt-1 font-mono text-sm tabular-nums text-slate-200">
                        {champion.primary}
                        {champion.detail ? <span className="text-slate-400"> · {champion.detail}</span> : null}
                      </p>
                      <p className="mt-1 text-sm text-slate-300">
                        {leadLine(champion, rows[1]) ?? (
                          <>
                            No challengers yet.{' '}
                            <Link href={game.route} className={`rounded underline decoration-white/25 underline-offset-4 hover:text-white ${FOCUS}`}>
                              {inviteText(shownGame, 2)}
                            </Link>
                          </>
                        )}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-5 sm:gap-7">
                    <span className="h-24 w-24 shrink-0 rounded-full border border-dashed border-white/25 sm:h-28 sm:w-28" aria-hidden="true" />
                    <div>
                      <p className={`${DISPLAY} text-[clamp(1.6rem,3vw,2.4rem)] tracking-[0.12em] text-white`}>Vacant</p>
                      <p className="mt-1 text-sm text-slate-300">Nobody holds this title yet. The first ranked result takes it.</p>
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            {me && titlesHeld > 0 && (
              <p className="mt-4 text-sm text-slate-400">
                You hold <span className="font-mono tabular-nums text-white">{titlesHeld}</span>{' '}
                {titlesHeld === 1 ? 'title' : 'titles'} across the arcade.
              </p>
            )}

            <Link href={game.route} className={`${BTN_PRIMARY} mt-7`}>
              <span>
                {ctaLabel}
                <span className="sr-only"> in {game.title}</span>
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-current/30">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </span>
            </Link>
          </div>

          {standings && <div className="hidden lg:block">{standings}</div>}
        </div>

        {/* Game rail: duels, then solo games. Each cover carries its champion's initial. */}
        <div className="mt-10 sm:mt-14">
          <div className="mb-3 hidden justify-end gap-2 sm:flex">
            {([-1, 1] as const).map((dir) => (
              <button
                key={dir}
                type="button"
                onClick={() => scrollRail(dir)}
                disabled={dir === -1 ? railEdge.start : railEdge.end}
                aria-label={dir === -1 ? 'Scroll games left' : 'Scroll games right'}
                className={`flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-slate-300 transition-colors hover:border-white/45 hover:text-white disabled:pointer-events-none disabled:opacity-30 ${FOCUS}`}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                  <path d={dir === -1 ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6'} />
                </svg>
              </button>
            ))}
          </div>
          <div
            ref={railRef}
            role="radiogroup"
            aria-label="Choose a game"
            onKeyDown={onRailKey}
            onScroll={updateRailEdge}
            className="relative -mx-4 flex snap-x scroll-px-4 items-stretch gap-3 overflow-x-auto px-4 pb-7 pt-2 [scrollbar-width:none] sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:-mx-8 lg:scroll-px-8 lg:px-8 [&::-webkit-scrollbar]:hidden"
          >
            <RailLabel>Duels</RailLabel>
            {BOARD_GAMES.map((g, i) => {
              const active = i === index;
              const holder = champions?.[g.id];
              const known = champions !== null;
              const firstSolo = !g.duel && BOARD_GAMES[i - 1]?.duel;
              return (
                <div key={g.id} className="flex shrink-0 items-stretch gap-3">
                  {firstSolo && (
                    <>
                      <span aria-hidden="true" className="mx-1 w-px self-stretch bg-white/15" />
                      <RailLabel>Solo</RailLabel>
                    </>
                  )}
                  <button
                    ref={(el) => {
                      tileRefs.current[i] = el;
                    }}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    aria-label={`${g.title}${holder ? `, held by ${holder.username}` : known ? ', vacant' : ''}`}
                    title={g.title}
                    tabIndex={active ? 0 : -1}
                    onClick={() => select(i)}
                    className={`group relative aspect-[16/10] w-[7.5rem] snap-start rounded-[14px] border bg-black transition-[transform,border-color] duration-300 sm:w-[9rem] ${FOCUS} ${
                      active ? '-translate-y-1 border-amber-200/70' : 'border-white/[0.1] hover:border-white/25'
                    }`}
                  >
                    <CoverArt id={g.id} active={active} />
                    <span
                      aria-hidden="true"
                      className={`absolute -bottom-2 -right-2 flex h-7 w-7 items-center justify-center rounded-full border bg-[#05070d] text-[11px] ${
                        holder
                          ? active
                            ? 'border-amber-200/70 text-amber-100'
                            : 'border-white/25 text-slate-200'
                          : 'border-dashed border-white/25 text-transparent'
                      }`}
                    >
                      {holder ? initialOf(holder.username) : '·'}
                    </span>
                    {active && (
                      <span className="absolute -bottom-3.5 left-1/2 h-[2px] w-8 -translate-x-1/2 rounded-full bg-amber-300" aria-hidden="true" />
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {standings && <div className="mt-2 pb-4 lg:hidden">{standings}</div>}
      </div>
    </section>
  );
}
