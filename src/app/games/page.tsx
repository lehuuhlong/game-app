'use client';

import { Suspense, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { GAMES, MULTIPLAYER_GAMES, getNewGames, isNewGame, type GameInfo } from '@/config/games';
import { useAuth } from '@/components/auth';
import { buildRecords, type ProfileData } from '@/components/profile/records';
import { MODES } from '@/components/landing/observatory/modes';
import Link from 'next/link';
import { useArcadeLive } from '@/components/landing/observatory/useArcadeLive';
import { FeaturedCard } from '@/components/wall/FeaturedCard';
import { DailyBanner } from '@/components/wall/DailyBanner';
import { GameCard } from '@/components/wall/GameCard';
import { WallBackdrop } from '@/components/wall/Backdrop';
import { SegmentPill } from '@/components/wall/Segment';
import { GenreDot } from '@/components/wall/Genre';
import { BTN_SMALL, FOCUS, HEADING, INPUT, LABEL, SEGMENTS, segment, type GenreId } from '@/components/wall/ui';

const GAME_DURATIONS: Record<string, string> = {
  '2048': '3–10m',
  'caro': '5–15m',
  'minesweeper': '2–8m',
  'wordle': '3–5m',
  'sudoku': '5–20m',
  'trex': '1–5m',
  'flappybird': '1–5m',
  'wordchain': '3–10m',
  'aimtrainer': '1m',
  'battleship': '10–20m',
  'monopoly': '15–45m',
  'chess': '10–30m',
  'billiards': '10–20m',
  'line98': '5–20m',
  'neonsnake': '1–5m',
  'blockdrop': '2–10m',
  'eggpop': '3–10m',
  'nonogram': '3–15m',
  'pikachu': '5–15m',
  'brickbreaker': '3–10m',
  'spaceinvaders': '3–8m',
  'typecomet': '3–10m',
  'tankbattle': '5–15m',
  'mazemuncher': '4–12m',
  'latticeburst': '5–20m',
};

// Featured strip shown above the unfiltered library.
const FEATURED_IDS = ['pikachu', 'minesweeper', 'typecomet'];

// Older catalog links used tag filters; map them onto the genre filters.
const LEGACY_FILTER: Record<string, string> = { arcade: 'arcade', puzzle: 'puzzle', strategy: 'strategy', word: 'words' };

type Players = 'any' | 'solo' | 'multi';

// "New" sits right after "All" and only appears while some game is inside the new window.
const TABS: { id: string; label: string; genre?: GenreId }[] = [
  { id: 'all', label: 'All games' },
  ...(getNewGames().length > 0 ? [{ id: 'new', label: 'New' }] : []),
  ...MODES.map((m) => ({ id: m.id, label: m.id === 'duels' ? 'Duels' : m.label, genre: m.id as GenreId })),
];

const PLAYERS: { id: Players; label: string }[] = [
  { id: 'any', label: 'Any' },
  { id: 'solo', label: 'Solo' },
  { id: 'multi', label: '2+ players' },
];

function gamesForTab(id: string): GameInfo[] {
  if (id === 'new') return getNewGames();
  const mode = MODES.find((m) => m.id === id);
  return mode ? GAMES.filter(mode.match) : GAMES;
}

function tabFromParams(params: URLSearchParams) {
  const genre = params.get('genre');
  if (genre && TABS.some((t) => t.id === genre)) return genre;
  if (params.get('players') === 'multiplayer') return 'duels';
  const legacy = LEGACY_FILTER[(params.get('filter') ?? '').toLowerCase()];
  return legacy ?? 'all';
}

function SearchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </svg>
  );
}

type Params = Pick<URLSearchParams, 'get' | 'toString'>;

function GamesCatalogContent({ params }: { params: Params }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useAuth();
  const live = useArcadeLive();
  // The URL is the source of truth for the genre, so nav links and Back keep it in sync.
  const tab = tabFromParams(new URLSearchParams(params.toString()));
  const [query, setQuery] = useState('');
  const [players, setPlayers] = useState<Players>('any');

  const featured = useMemo(
    () => FEATURED_IDS.map((id) => GAMES.find((g) => g.id === id)).filter((g): g is GameInfo => Boolean(g)),
    []
  );

  const counts = useMemo(() => Object.fromEntries(TABS.map((t) => [t.id, gamesForTab(t.id).length])), []);

  const library = useMemo(() => {
    const term = query.trim().toLowerCase();
    const list = gamesForTab(tab).filter((g) => {
      if (players === 'solo' && g.minPlayers > 1) return false;
      if (players === 'multi' && g.maxPlayers < 2) return false;
      if (term && !`${g.title} ${g.tags.join(' ')}`.toLowerCase().includes(term)) return false;
      return true;
    });
    // The New filter keeps its newest-first order; everything else reads A–Z.
    return tab === 'new' ? list : [...list].sort((a, b) => a.title.localeCompare(b.title));
  }, [tab, players, query]);

  const filtered = tab !== 'all' || players !== 'any' || query.trim() !== '';

  // Signed-in players see which games they already have a record in.
  const played = useMemo(() => {
    if (!user) return new Set<string>();
    const records = buildRecords(user as unknown as ProfileData);
    return new Set(records.filter((r) => r.played).map((r) => r.id));
  }, [user]);

  const roomsByGame = useMemo(() => {
    const map: Record<string, number> = {};
    for (const lobby of live.lobbies) {
      if (lobby.status !== 'waiting') continue;
      map[lobby.gameId] = (map[lobby.gameId] ?? 0) + 1;
    }
    return map;
  }, [live.lobbies]);

  // Online matches in progress that can be watched (/watch).
  const liveMatches = useMemo(
    () => live.lobbies.filter((l) => l.spectatable && l.status === 'playing').length,
    [live.lobbies]
  );

  const chooseTab = (id: string) => {
    router.replace(id === 'all' ? pathname : `${pathname}?genre=${id}`, { scroll: false });
  };

  const clearFilters = () => {
    setQuery('');
    setPlayers('any');
    chooseTab('all');
  };

  const activeLabel = TABS.find((t) => t.id === tab)?.label ?? 'All games';

  return (
    <div data-surface="wall" className="relative isolate min-h-screen">
      <WallBackdrop ids={FEATURED_IDS} />
      <div className="mx-auto max-w-7xl px-4 pb-24 pt-8 sm:px-6 sm:pt-12 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
          <h1 className={`${HEADING} text-[clamp(2.25rem,5vw,3.25rem)] leading-none text-chalk`}>Games</h1>
          <p className="font-mono text-[13px] tabular-nums text-chalk-3">
            {GAMES.length} games · {MULTIPLAYER_GAMES.length} with live rooms ·{' '}
            <Link href="/watch" className={`rounded text-chalk-2 underline-offset-4 transition-colors hover:text-chalk hover:underline ${FOCUS}`}>
              {liveMatches > 0 ? `${liveMatches} live ${liveMatches === 1 ? 'match' : 'matches'} to watch` : 'Watch live matches'}
            </Link>
          </p>
        </div>

        <DailyBanner />

        <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 sm:mt-8 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-8">
          <aside aria-label="Filters" className="min-w-0 lg:sticky lg:top-24 lg:self-start">
            <label className="relative block">
              <span className="sr-only">Search games</span>
              <span className="pointer-events-none absolute left-3 top-1/2 z-10 -translate-y-1/2 text-chalk-3">
                <SearchIcon />
              </span>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search games"
                className={`${INPUT} pl-9`}
              />
            </label>

            <p className={`${LABEL} mt-6 hidden text-chalk-3 lg:block`} id="genre-label">
              Genre
            </p>
            <div
              role="group"
              aria-labelledby="genre-label"
              aria-label="Genre"
              className="-mx-4 mt-3 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] sm:-mx-6 sm:px-6 lg:mx-0 lg:mt-2 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden"
            >
              {TABS.map((t) => {
                const active = t.id === tab;
                return (
                  <button
                    key={t.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => chooseTab(t.id)}
                    className={`relative flex h-10 shrink-0 items-center gap-2.5 rounded-xl px-3 text-left text-[14px] font-semibold transition-colors duration-200 max-lg:border lg:w-full ${FOCUS} ${
                      active
                        ? 'text-[#0f131c] max-lg:border-chalk'
                        : 'text-chalk-2 hover:bg-wall-card hover:text-chalk max-lg:border-white/10 max-lg:bg-[#1b2130]/60 max-lg:backdrop-blur-md'
                    }`}
                  >
                    {active && <SegmentPill id="games-genre" className="rounded-xl" />}
                    {t.genre ? (
                      <GenreDot genre={t.genre} size={9} className="relative" />
                    ) : (
                      <GenreDot color={active ? '#0f131c' : 'var(--chalk-2)'} size={9} className="relative" />
                    )}
                    <span className="relative flex-1 whitespace-nowrap">{t.label}</span>
                    <span className={`relative font-mono text-[12px] tabular-nums ${active ? 'text-[#55607a]' : 'text-chalk-3'}`}>{counts[t.id]}</span>
                  </button>
                );
              })}
            </div>

            <p className={`${LABEL} mt-6 hidden text-chalk-3 lg:block`} id="players-label">
              Players
            </p>
            <div role="group" aria-label="Players" className={`${SEGMENTS} mt-3 w-full lg:mt-2`}>
              {PLAYERS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={players === p.id}
                  onClick={() => setPlayers(p.id)}
                  className={`${segment(players === p.id)} flex-1 justify-center px-2`}
                >
                  {players === p.id && <SegmentPill id="games-players" />}
                  <span className="relative">{p.label}</span>
                </button>
              ))}
            </div>
          </aside>

          <div className="min-w-0">
            {!filtered && (
              <section aria-labelledby="featured-title" className="mb-10">
                <h2 id="featured-title" className="text-[18px] font-bold text-chalk">
                  Featured
                </h2>
                <div className="-mx-4 mt-3 flex snap-x gap-3 overflow-x-auto scroll-px-4 px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0 xl:grid-cols-3 [&::-webkit-scrollbar]:hidden">
                  {featured.map((g, i) => (
                    <div key={g.id} className={`w-[78%] shrink-0 snap-start sm:w-auto ${i === 2 ? 'sm:max-xl:hidden' : ''}`}>
                      <FeaturedCard game={g} duration={GAME_DURATIONS[g.id]} duel={MULTIPLAYER_GAMES.includes(g.id)} />
                    </div>
                  ))}
                </div>
              </section>
            )}

            <section aria-labelledby="library-title">
              <div className="flex items-baseline justify-between gap-4">
                <h2 id="library-title" className="text-[18px] font-bold text-chalk">
                  {filtered ? activeLabel : 'All games'}
                </h2>
                <p className="font-mono text-[12px] tabular-nums text-chalk-3" aria-live="polite">
                  {library.length} {library.length === 1 ? 'game' : 'games'} · {tab === 'new' ? 'newest first' : 'A–Z'}
                </p>
              </div>

              {library.length === 0 ? (
                <div className="mt-4 rounded-2xl border border-dashed border-wall-line-strong px-6 py-12 text-center">
                  <p className="text-[15px] text-chalk-2">No games match these filters.</p>
                  <button type="button" onClick={clearFilters} className={`${BTN_SMALL} mt-4`}>
                    Clear filters
                  </button>
                </div>
              ) : (
                <ul className="mt-3 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
                  {library.map((g) => (
                    <li key={g.id}>
                      <GameCard
                        game={g}
                        duration={GAME_DURATIONS[g.id]}
                        duel={MULTIPLAYER_GAMES.includes(g.id)}
                        isNew={isNewGame(g)}
                        liveRooms={roomsByGame[g.id]}
                        played={played.has(g.id)}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}

function GamesCatalogWithParams() {
  return <GamesCatalogContent params={useSearchParams()} />;
}

/**
 * useSearchParams() makes the static page render its Suspense fallback on the server, so the
 * fallback is the catalog itself with no query (the "All" tab): the HTML carries every game
 * card and paints before any JavaScript runs; the client then renders with the real query.
 */
export default function GamesPage() {
  return (
    <Suspense fallback={<GamesCatalogContent params={NO_PARAMS} />}>
      <GamesCatalogWithParams />
    </Suspense>
  );
}

const NO_PARAMS: Params = new URLSearchParams();
