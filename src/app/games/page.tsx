'use client';

import React, { useState, useMemo, useEffect, useRef, Suspense } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { useSearchParams } from 'next/navigation';
import { GAMES } from '@/config/games';
import { CatalogCard, CatalogRow } from '@/components/landing/observatory/CatalogCard';
import { BTN_GHOST, DISPLAY, FOCUS, LABEL, PANEL } from '@/components/landing/observatory/ui';

const GENRE_TAGS = [
  'All',
  'Arcade',
  'Board Game',
  'Puzzle',
  'Strategy',
  'Single Player',
  'Action',
  'Reflex',
  'Word',
];

type PlayerFilter = 'all' | 'solo' | 'multiplayer';
type ViewMode = 'grid' | 'list';
type SortOption = 'featured' | 'name' | 'players';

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
  'tankbattle': '5–15m',
};

function GamesCatalogContent() {
  const searchParams = useSearchParams();
  const initialFilter = searchParams.get('filter') || 'All';

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState(
    GENRE_TAGS.find((t) => t.toLowerCase() === initialFilter.toLowerCase()) || 'All'
  );
  const initialPlayers = searchParams.get('players');
  const [playerFilter, setPlayerFilter] = useState<PlayerFilter>(
    initialPlayers === 'solo' || initialPlayers === 'multiplayer' ? initialPlayers : 'all'
  );
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');

  const searchInputRef = useRef<HTMLInputElement>(null);
  const reduce = useReducedMotion();

  // ── Keyboard shortcut `/` to focus search input ─────────────
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement !== searchInputRef.current &&
        !['INPUT', 'TEXTAREA'].includes((document.activeElement as HTMLElement)?.tagName)
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // ── Multi-criteria Filtering & Sorting ──────────────────────
  const filteredGames = useMemo(() => {
    let result = GAMES.filter((game) => {
      const q = searchQuery.trim().toLowerCase();

      // Search keyword matching
      const matchesSearch =
        !q ||
        game.title.toLowerCase().includes(q) ||
        game.description.toLowerCase().includes(q) ||
        game.tags.some((t) => t.toLowerCase().includes(q)) ||
        (q.includes('multi') && game.maxPlayers > 1) ||
        (q.includes('solo') && game.minPlayers === 1 && game.maxPlayers === 1);

      // Genre tag matching
      const matchesTag =
        selectedTag === 'All' ||
        game.tags.some((t) => t.toLowerCase() === selectedTag.toLowerCase());

      // Player mode matching
      const matchesPlayerMode =
        playerFilter === 'all' ||
        (playerFilter === 'solo' && game.minPlayers === 1 && game.maxPlayers === 1) ||
        (playerFilter === 'multiplayer' && game.maxPlayers > 1);

      return matchesSearch && matchesTag && matchesPlayerMode;
    });

    // Sorting
    if (sortBy === 'name') {
      result = [...result].sort((a, b) => a.title.localeCompare(b.title));
    } else if (sortBy === 'players') {
      result = [...result].sort((a, b) => b.maxPlayers - a.maxPlayers);
    }

    return result;
  }, [searchQuery, selectedTag, playerFilter, sortBy]);

  const multiplayerCount = useMemo(() => GAMES.filter((g) => g.maxPlayers > 1).length, []);
  const soloCount = useMemo(() => GAMES.filter((g) => g.minPlayers === 1 && g.maxPlayers === 1).length, []);

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedTag('All');
    setPlayerFilter('all');
    setSortBy('featured');
  };

  const modes: { id: PlayerFilter; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: GAMES.length },
    { id: 'multiplayer', label: 'Duels', count: multiplayerCount },
    { id: 'solo', label: 'Solo', count: soloCount },
  ];

  return (
    <div className="relative min-h-screen bg-[#03050b] text-slate-100 selection:bg-blue-500/30 selection:text-white">
      <div className="mx-auto max-w-7xl px-4 pb-24 pt-14 sm:px-6 sm:pt-20 lg:px-8">
        {/* ── Header ─────────────────────────────────────────────── */}
        <header className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className={`${DISPLAY} text-[clamp(2.25rem,5vw,4rem)] leading-[1.04] tracking-[0.04em] text-white`}>
              Game catalog
            </h1>
            <p className="mt-5 max-w-[38rem] text-[15px] leading-[1.75] text-slate-300">
              All {GAMES.length} games in one place. Play solo against the clock, beat your best score, or open a
              room and duel a friend in real time.
            </p>
          </div>
          <dl className="grid shrink-0 grid-cols-3 gap-6 border-t border-white/[0.09] pt-4 md:border-t-0 md:pt-0">
            {[
              ['Games', GAMES.length],
              ['Duels', multiplayerCount],
              ['Solo', soloCount],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-[10px] uppercase tracking-[0.24em] text-slate-400">{label}</dt>
                <dd className="mt-1 font-mono text-2xl font-light tabular-nums text-slate-100">{value}</dd>
              </div>
            ))}
          </dl>
        </header>

        {/* ── Toolbar ────────────────────────────────────────────── */}
        <div className={`${PANEL} mt-12 p-4 sm:p-5`}>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative w-full lg:max-w-md">
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="7" />
                <line x1="20" y1="20" x2="16" y2="16" />
              </svg>
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by title, rules or tag"
                aria-label="Search games"
                className="h-11 w-full rounded-full border border-white/[0.12] bg-black/40 pl-11 pr-12 text-sm text-slate-100 placeholder:text-slate-500 transition-colors focus:border-blue-400/70 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
              />
              <div className="absolute right-3 top-1/2 -translate-y-1/2">
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className={`flex h-7 w-7 items-center justify-center rounded-full text-slate-400 transition-colors hover:text-white ${FOCUS}`}
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  </button>
                ) : (
                  <kbd className="hidden rounded-md border border-white/15 px-1.5 py-0.5 font-mono text-[11px] text-slate-400 sm:inline-block">
                    /
                  </kbd>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div role="radiogroup" aria-label="Player mode" className="flex rounded-full border border-white/[0.12] p-1">
                {modes.map((m) => {
                  const active = playerFilter === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setPlayerFilter(m.id)}
                      className={`relative h-9 rounded-full px-4 font-[family-name:var(--font-display)] text-[11px] uppercase tracking-[0.22em] transition-colors ${FOCUS} ${
                        active ? 'text-amber-100' : 'text-slate-400 hover:text-slate-100'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="catalog-mode"
                          transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 34 }}
                          className="absolute inset-0 rounded-full border border-amber-200/55 bg-amber-300/[0.07]"
                        />
                      )}
                      <span className="relative">
                        {m.label} <span className="font-mono tabular-nums text-slate-500">{m.count}</span>
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex rounded-full border border-white/[0.12] p-1" role="group" aria-label="Layout">
                {(['grid', 'list'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setViewMode(mode)}
                    aria-pressed={viewMode === mode}
                    aria-label={mode === 'grid' ? 'Grid view' : 'List view'}
                    className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors ${FOCUS} ${
                      viewMode === mode ? 'bg-amber-300/[0.09] text-amber-100' : 'text-slate-500 hover:text-slate-200'
                    }`}
                  >
                    {mode === 'grid' ? (
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                        <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
                        <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
                        <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
                        <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
                      </svg>
                    ) : (
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                        <line x1="4" y1="7" x2="20" y2="7" />
                        <line x1="4" y1="12" x2="20" y2="12" />
                        <line x1="4" y1="17" x2="20" y2="17" />
                      </svg>
                    )}
                  </button>
                ))}
              </div>

              <label className="relative">
                <span className="sr-only">Sort games</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className={`h-11 cursor-pointer appearance-none rounded-full border border-white/[0.12] bg-[#05070d] pl-5 pr-10 font-[family-name:var(--font-display)] text-[11px] uppercase tracking-[0.2em] text-slate-200 transition-colors hover:border-white/30 ${FOCUS}`}
                >
                  <option value="featured">Featured</option>
                  <option value="name">Title A–Z</option>
                  <option value="players">Most players</option>
                </select>
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                >
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </label>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-4">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Genre">
              {GENRE_TAGS.map((tag) => {
                const isSelected = selectedTag === tag;
                const count =
                  tag === 'All'
                    ? GAMES.length
                    : GAMES.filter((g) => g.tags.some((t) => t.toLowerCase() === tag.toLowerCase())).length;
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setSelectedTag(tag)}
                    aria-pressed={isSelected}
                    className={`h-8 rounded-full border px-3.5 text-[11px] uppercase tracking-[0.16em] transition-colors ${FOCUS} ${
                      isSelected
                        ? 'border-amber-200/55 bg-amber-300/[0.07] text-amber-100'
                        : 'border-white/[0.1] text-slate-400 hover:border-white/25 hover:text-slate-100'
                    }`}
                  >
                    {tag} <span className="font-mono tabular-nums opacity-70">{count}</span>
                  </button>
                );
              })}
            </div>
            <p className={`${LABEL} tracking-[0.2em] text-slate-400`} aria-live="polite">
              <span className="font-mono tabular-nums text-slate-200">{filteredGames.length}</span> of{' '}
              <span className="font-mono tabular-nums">{GAMES.length}</span> games
            </p>
          </div>
        </div>

        {/* ── Results ────────────────────────────────────────────── */}
        <AnimatePresence mode="wait">
          {filteredGames.length === 0 ? (
            <motion.div
              key="empty"
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className={`${PANEL} mt-8 px-6 py-14 text-center`}
            >
              <p className={`${DISPLAY} text-2xl tracking-[0.12em] text-white`}>No games found</p>
              <p className="mx-auto mt-3 max-w-sm text-sm text-slate-400">
                {searchQuery
                  ? <>Nothing matches &ldquo;{searchQuery}&rdquo; with the current filters.</>
                  : 'Nothing matches the current filters.'}
              </p>
              <button type="button" onClick={resetFilters} className={`${BTN_GHOST} mt-7`}>
                Reset filters
              </button>
            </motion.div>
          ) : viewMode === 'grid' ? (
            <motion.ul
              key="grid"
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            >
              {filteredGames.map((game) => (
                <li key={game.id}>
                  <CatalogCard game={game} duration={GAME_DURATIONS[game.id] || '5–15m'} />
                </li>
              ))}
            </motion.ul>
          ) : (
            <motion.ul
              key="list"
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className={`${PANEL} mt-8 divide-y divide-white/[0.07] overflow-hidden`}
            >
              {filteredGames.map((game, i) => (
                <CatalogRow key={game.id} game={game} index={i} duration={GAME_DURATIONS[game.id] || '5–15m'} />
              ))}
            </motion.ul>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default function GamesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#03050b] p-12 text-center text-sm text-slate-400">Loading the catalog…</div>
      }
    >
      <GamesCatalogContent />
    </Suspense>
  );
}
