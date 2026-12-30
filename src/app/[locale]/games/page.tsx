'use client';

import { Suspense, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { usePathname, useRouter } from '@/i18n/navigation';
import { useVietnamDate } from '@/hooks/useVietnamDate';
import { gameAvailable } from '@/config/tet2027';
import { GAMES, MULTIPLAYER_GAMES, getNewGames, isNewGame, type GameInfo } from '@/config/games';
import { useAuth } from '@/components/auth';
import { buildRecords, type ProfileData } from '@/components/profile/records';
import { MODES } from '@/components/landing/observatory/modes';
import { Link } from '@/i18n/navigation';
import { useArcadeLive } from '@/components/landing/observatory/useArcadeLive';
import { DailyBanner } from '@/components/wall/DailyBanner';
import { SegmentPill } from '@/components/wall/Segment';
import { GenreDot } from '@/components/wall/Genre';
import { BTN_SMALL, FOCUS, HEADING, INPUT, LABEL, SEGMENTS, segment, type GenreId } from '@/components/wall/ui';
import { GameNote } from '@/components/notebook/GameNote';
import { Squiggle } from '@/components/notebook/doodles';
import { useTranslations } from 'next-intl';
import { useGameDescription } from '@/i18n/gameText';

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
  'tettreats': '1m',
  'goattrails': '2–4m',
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

// Teacher's picks, shown above the unfiltered library.
const FEATURED_IDS = ['pikachu', 'minesweeper', 'typecomet'];

// Resting tilts for the library notes, so the grid reads as notes stuck on by hand.
const TILTS = [-1.4, 1.1, -0.7, 1.5, -1.1, 0.8, -1.6, 1.3];

// Older catalog links used tag filters; map them onto the genre filters.
const LEGACY_FILTER: Record<string, string> = { arcade: 'arcade', puzzle: 'puzzle', strategy: 'strategy', word: 'words' };

type Players = 'any' | 'solo' | 'multi';

// "New" sits right after "All" and only appears while some game is inside the new window.
// Labels come from `catalog.tabs.<id>`.
const TABS: { id: string; genre?: GenreId }[] = [
  { id: 'all' },
  { id: 'new' },
  ...MODES.map((m) => ({ id: m.id, genre: m.id as GenreId })),
];

const PLAYERS: Players[] = ['any', 'solo', 'multi'];

function gamesForTab(id: string, today: number): GameInfo[] {
  if (id === 'new') return getNewGames(today);
  const mode = MODES.find((m) => m.id === id);
  return GAMES.filter((g) => gameAvailable(g.id, today) && (!mode || mode.match(g)));
}

function tabFromParams(params: URLSearchParams) {
  const genre = params.get('genre');
  if (genre && TABS.some((t) => t.id === genre)) return genre;
  if (params.get('players') === 'multiplayer') return 'duels';
  const legacy = LEGACY_FILTER[(params.get('filter') ?? '').toLowerCase()];
  return legacy ?? 'all';
}

/** The first sentence of a description ("." or the CJK full stop "。"). */
function firstSentence(text: string) {
  return text.split(/(?<=[.!?])\s+|(?<=[。！？])/)[0];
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
  const today = useVietnamDate();
  const requested = tabFromParams(new URLSearchParams(params.toString()));
  const hasNew = getNewGames(today).length > 0;
  const tab = requested === 'new' && !hasNew ? 'all' : requested;
  const [query, setQuery] = useState('');
  const [players, setPlayers] = useState<Players>('any');
  const t = useTranslations('catalog');
  const describe = useGameDescription();
  const tabLabel = (id: string) => t(`tabs.${id as 'all'}`);

  const featured = useMemo(
    () => FEATURED_IDS.map((id) => GAMES.find((g) => g.id === id)).filter((g): g is GameInfo => Boolean(g)),
    []
  );

  const counts = useMemo(() => Object.fromEntries(TABS.map((t) => [t.id, gamesForTab(t.id, today).length])), [today]);

  const library = useMemo(() => {
    const term = query.trim().toLowerCase();
    const list = gamesForTab(tab, today).filter((g) => {
      if (players === 'solo' && g.minPlayers > 1) return false;
      if (players === 'multi' && g.maxPlayers < 2) return false;
      if (term && !`${g.title} ${g.tags.join(' ')}`.toLowerCase().includes(term)) return false;
      return true;
    });
    // The New filter keeps its newest-first order; everything else reads A–Z.
    return tab === 'new' ? list : [...list].sort((a, b) => a.title.localeCompare(b.title));
  }, [tab, players, query, today]);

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

  const activeLabel = tabLabel(TABS.some((x) => x.id === tab) ? tab : 'all');

  return (
    <div className="relative overflow-x-clip">
      <div className="mx-auto max-w-7xl px-4 pb-24 pt-8 sm:px-6 sm:pt-12 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div>
            <h1 className={`${HEADING} relative inline-block text-[clamp(2.4rem,5vw,3.4rem)] leading-none`}>
              {t('title')}
              <Squiggle className="absolute -bottom-3 left-0 h-3 w-full text-highlighter" draw={false} />
            </h1>
          </div>
          <p className="font-hand text-[17px] text-foreground-secondary">
            {t.rich('summary', {
              games: counts.all,
              live: MULTIPLAYER_GAMES.length,
              n: (chunks) => <span className="font-bold tabular-nums text-pen">{chunks}</span>,
            })}{' '}
            ·{' '}
            <Link href="/watch" className={`scribble-link font-bold text-accent ${FOCUS}`}>
              {liveMatches > 0 ? t('liveMatches', { count: liveMatches }) : t('watchLive')}
            </Link>
          </p>
        </div>

        <DailyBanner />

        <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-8 sm:mt-10 lg:grid-cols-[14.5rem_minmax(0,1fr)] lg:gap-10">
          <aside aria-label={t('filters')} className="min-w-0 lg:sticky lg:top-24 lg:self-start">
            <label className="relative block">
              <span className="sr-only">{t('search')}</span>
              <span className="pointer-events-none absolute left-3.5 top-1/2 z-10 -translate-y-1/2 text-foreground-muted">
                <SearchIcon />
              </span>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('search')}
                className={`${INPUT} pl-10`}
              />
            </label>

            <p className={`${LABEL} mt-7 hidden text-pen lg:block`} id="genre-label">
              {t('genre')}
            </p>
            <div
              role="group"
              aria-labelledby="genre-label"
              aria-label={t('genre')}
              className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:-mx-6 sm:px-6 lg:mx-0 lg:mt-2 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:px-0 lg:pb-0 [&::-webkit-scrollbar]:hidden"
            >
              {TABS.filter((item) => item.id !== 'new' || hasNew).map((item) => {
                const active = item.id === tab;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => chooseTab(item.id)}
                    className={`relative flex h-10 shrink-0 items-center gap-2.5 rounded-[8px] px-3 text-left font-hand text-[17px] font-bold transition-colors duration-200 max-lg:border max-lg:bg-surface max-lg:shadow-surface-sm lg:w-full ${FOCUS} ${
                      active ? 'text-foreground max-lg:border-transparent' : 'text-foreground-secondary hover:text-accent max-lg:border-border'
                    }`}
                  >
                    {active && <SegmentPill id="games-genre" className="rounded-[8px] lg:-rotate-[0.6deg]" />}
                    <GenreDot genre={item.genre} color={item.genre ? undefined : 'var(--accent)'} size={9} className="relative" />
                    <span className="relative flex-1 whitespace-nowrap">{tabLabel(item.id)}</span>
                    <span className="relative font-sans text-[12px] font-semibold tabular-nums text-foreground-muted">{counts[item.id]}</span>
                  </button>
                );
              })}
            </div>

            <p className={`${LABEL} mt-7 hidden text-pen lg:block`} id="players-label">
              {t('players')}
            </p>
            <div role="group" aria-label={t('players')} className={`${SEGMENTS} mt-4 w-full lg:mt-2`}>
              {PLAYERS.map((p) => (
                <button
                  key={p}
                  type="button"
                  aria-pressed={players === p}
                  onClick={() => setPlayers(p)}
                  className={`${segment(players === p)} flex-1 justify-center px-2`}
                >
                  {players === p && <SegmentPill id="games-players" />}
                  <span className="relative">{t(`playerFilter.${p}`)}</span>
                </button>
              ))}
            </div>
          </aside>

          <div className="min-w-0">
            {!filtered && (
              <section aria-labelledby="featured-title" className="mb-14">
                <h2 id="featured-title" className={`${HEADING} text-[26px] leading-tight`}>
                  {t('featured')}
                </h2>
                <ul className="-mx-4 mt-6 flex snap-x gap-5 overflow-x-auto scroll-px-4 px-4 pb-6 pt-3 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-x-8 sm:gap-y-12 sm:overflow-visible sm:px-0 sm:pb-0 xl:grid-cols-3 [&::-webkit-scrollbar]:hidden">
                  {featured.map((g, i) => (
                    <li key={g.id} className={`relative w-[80%] shrink-0 snap-start hover:z-10 sm:w-auto ${i === 2 ? 'sm:max-xl:hidden' : ''}`}>
                      <GameNote
                        game={g}
                        duration={GAME_DURATIONS[g.id]}
                        tilt={i % 2 ? 1.6 : -1.3}
                        index={i}
                        size="lg"
                        blurb={firstSentence(describe(g))}
                        duel={MULTIPLAYER_GAMES.includes(g.id)}
                        liveRooms={roomsByGame[g.id]}
                        played={played.has(g.id)}
                      />
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section aria-labelledby="library-title">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h2 id="library-title" className={`${HEADING} text-[26px] leading-tight`}>
                  {filtered ? activeLabel : tabLabel('all')}
                </h2>
                <p className="font-hand text-[15px] text-foreground-secondary" aria-live="polite">
                  {t.rich('count', { count: library.length, n: (chunks) => <span className="font-bold tabular-nums text-pen">{chunks}</span> })} ·{' '}
                  {tab === 'new' ? t('newestFirst') : t('aToZ')}
                </p>
              </div>

              {library.length === 0 ? (
                <div className="mt-6 rounded-[12px] border-2 border-dashed border-border-hover bg-paper/70 px-6 py-12 text-center">
                  <p className="font-hand text-xl font-bold text-foreground-secondary">{t('empty')}</p>
                  <button type="button" onClick={clearFilters} className={`${BTN_SMALL} mt-4`}>
                    {t('clear')}
                  </button>
                </div>
              ) : (
                <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-7 sm:gap-y-12 md:grid-cols-3 xl:grid-cols-4">
                  {library.map((g, i) => (
                    <li key={g.id} className="relative hover:z-10 focus-within:z-10">
                      <GameNote
                        game={g}
                        duration={GAME_DURATIONS[g.id]}
                        tilt={TILTS[i % TILTS.length]}
                        index={i}
                        duel={MULTIPLAYER_GAMES.includes(g.id)}
                        isNew={isNewGame(g, today)}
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
