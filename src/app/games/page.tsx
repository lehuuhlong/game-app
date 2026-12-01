'use client';

import { Suspense, useMemo } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { GAMES, MULTIPLAYER_GAMES, getNewGames, isNewGame, type GameInfo } from '@/config/games';
import { NewBadge, Plate } from '@/components/landing/observatory/CatalogCard';
import { Launcher } from '@/components/landing/observatory/Launcher';
import { PRESERVE_3D, Tilt3D, Z } from '@/components/landing/observatory/Tilt3D';
import { MODES } from '@/components/landing/observatory/modes';
import { DISPLAY, FOCUS, playersLabel } from '@/components/landing/observatory/ui';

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

// Featured rail, calm art first: the stage opens on Chess.
const FEATURED_IDS = ['chess', 'billiards', 'spaceinvaders', 'tankbattle', '2048', 'wordle', 'flappybird', 'blockdrop'];

// Backdrop focal points so the subject stays clear of the title on the left.
const ART_FOCUS: Record<string, number> = {};

// Older catalog links used tag filters; map them onto the genre tabs.
const LEGACY_FILTER: Record<string, string> = { arcade: 'arcade', puzzle: 'puzzle', strategy: 'strategy', word: 'words' };

// "New" sits right after "All" and only appears while some game is inside the new window.
const NEW_TAB = { id: 'new', label: 'New' };
const TABS = [
  { id: 'all', label: 'All' },
  ...(getNewGames().length > 0 ? [NEW_TAB] : []),
  ...MODES.map((m) => ({ id: m.id, label: m.label })),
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

function LibraryTile({ game }: { game: GameInfo }) {
  const isDuel = MULTIPLAYER_GAMES.includes(game.id);
  return (
    <Link href={game.route} className={`group block rounded-[16px] ${FOCUS}`}>
      <Tilt3D>
        <div className={`relative aspect-[16/10] ${PRESERVE_3D}`}>
          <div className="absolute inset-0 overflow-hidden rounded-[16px] border border-white/[0.09] bg-black transition-colors duration-200 group-hover:border-white/25">
            <Plate id={game.id} />
          </div>
          {isNewGame(game) && <NewBadge className={Z.badge} />}
          <span
            aria-hidden="true"
            className={`absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100 ${Z.action}`}
          >
            <span className="inline-flex h-10 items-center gap-2 rounded-full bg-cta px-5 font-[family-name:var(--font-display)] text-[11px] uppercase tracking-[0.22em] text-cta-foreground">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="7 4 20 12 7 20 7 4" />
              </svg>
              Play
            </span>
          </span>
        </div>
        <p className={`mt-3 line-clamp-2 px-1 font-[family-name:var(--font-display)] text-[13px] uppercase leading-snug tracking-[0.12em] text-slate-100 [font-stretch:112%] sm:tracking-[0.2em] ${Z.text}`}>
          {game.title}
        </p>
        <p className={`mt-1 px-1 font-mono text-[11px] tabular-nums tracking-[0.08em] text-slate-400 ${Z.text}`}>
          {playersLabel(game.minPlayers, game.maxPlayers)} · {GAME_DURATIONS[game.id] ?? '—'}
          {isDuel ? ' · Duel' : ''}
        </p>
      </Tilt3D>
    </Link>
  );
}

function GamesCatalogContent() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const reduce = useReducedMotion();
  // The URL is the source of truth, so nav links and Back keep the tabs in sync.
  const tab = tabFromParams(new URLSearchParams(params.toString()));

  const featured = useMemo(
    () => FEATURED_IDS.map((id) => GAMES.find((g) => g.id === id)).filter((g): g is GameInfo => Boolean(g)),
    []
  );

  const counts = useMemo(
    () => Object.fromEntries(TABS.map((t) => [t.id, gamesForTab(t.id).length])),
    []
  );

  const library = useMemo(() => {
    const list = gamesForTab(tab);
    // The New tab keeps its newest-first order; every other tab reads A–Z.
    return tab === 'new' ? list : [...list].sort((a, b) => a.title.localeCompare(b.title));
  }, [tab]);

  const chooseTab = (id: string) => {
    router.replace(id === 'all' ? pathname : `${pathname}?genre=${id}`, { scroll: false });
  };

  return (
    <div className="relative min-h-screen bg-[#03050b] text-slate-100 selection:bg-blue-500/30 selection:text-white">
      <h1 className="sr-only">Game catalog</h1>
      <Launcher games={featured} durations={GAME_DURATIONS} focus={ART_FOCUS} />

      <section aria-labelledby="library-title" className="mx-auto max-w-7xl px-4 pb-24 pt-16 sm:px-6 sm:pt-24 lg:px-8">
        <div className="flex items-end justify-between gap-6 border-b border-white/[0.08] pb-5">
          <h2 id="library-title" className={`${DISPLAY} text-[clamp(1.75rem,3.4vw,2.75rem)] leading-[1.08] tracking-[0.06em] text-white`}>
            Library
          </h2>
          <p className="font-mono text-xs uppercase tabular-nums tracking-[0.16em] text-slate-400" aria-live="polite">
            {library.length} games · {tab === 'new' ? 'Newest first' : 'A–Z'}
          </p>
        </div>

        <div
          role="group"
          aria-label="Filter by genre"
          className="-mx-4 mt-6 flex gap-1 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden"
        >
          {TABS.map((t) => {
            const active = t.id === tab;
            return (
              <button
                key={t.id}
                type="button"
                aria-pressed={active}
                onClick={() => chooseTab(t.id)}
                className={`relative inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-4 font-[family-name:var(--font-display)] text-[11px] uppercase tracking-[0.22em] transition-colors duration-200 ${FOCUS} ${
                  active ? 'text-amber-100' : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="library-tab"
                    transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 34 }}
                    className="absolute inset-0 rounded-full border border-amber-200/55 bg-amber-300/[0.07]"
                  />
                )}
                <span className="relative">{t.label}</span>
                <span className="relative font-mono tabular-nums text-current/70">{counts[t.id]}</span>
              </button>
            );
          })}
        </div>

        <ul className="mt-8 grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-5 lg:gap-y-9">
          {library.map((g) => (
            <li key={g.id}>
              <LibraryTile game={g} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export default function GamesPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#03050b]" />}>
      <GamesCatalogContent />
    </Suspense>
  );
}
