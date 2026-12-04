'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { GAMES } from '@/config/games';
import { GameVisualGraphic } from '@/components/landing/GameVisualGraphic';
import { usePausedSvg } from '@/components/landing/observatory/usePausedSvg';
import { GenreDot } from '@/components/wall/Genre';
import { FOCUS, genreOf, type GenreId } from '@/components/wall/ui';
import type { BoardGame } from './board';

type Champion = { username: string; avatarUrl: string | null } | null;

function genreFor(game: BoardGame): GenreId {
  const info = GAMES.find((g) => g.id === game.id);
  return info ? genreOf(info) : game.duel ? 'duels' : 'arcade';
}

interface GamePickerProps {
  games: BoardGame[];
  value: string;
  champions: Record<string, Champion> | null;
  onChange: (id: string) => void;
}

/**
 * The board's title doubles as its game picker: a glass panel with a filter field, the duel
 * and solo groups, each game's art and its reigning #1. Arrow keys move, Enter picks, Escape
 * closes and returns focus to the title.
 */
export function GamePicker({ games, value, champions, onChange }: GamePickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const reduce = useReducedMotion();
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLUListElement | null>(null);
  const listId = useId();
  // The thumbnails hold still: a list of animating previews would be noise.
  usePausedSvg(listRef, open);

  const current = games.find((g) => g.id === value) ?? games[0];

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return term ? games.filter((g) => g.title.toLowerCase().includes(term)) : games;
  }, [games, query]);
  const duels = filtered.filter((g) => g.duel);
  const solo = filtered.filter((g) => !g.duel);
  // Keyboard order follows the visual order: duels, then solo.
  const ordered = useMemo(() => [...duels, ...solo], [duels, solo]);

  const openPanel = () => {
    setQuery('');
    setActive(Math.max(0, games.findIndex((g) => g.id === value)));
    setOpen(true);
  };

  const close = (refocus: boolean) => {
    setOpen(false);
    if (refocus) requestAnimationFrame(() => triggerRef.current?.focus());
  };

  const pick = (id: string) => {
    onChange(id);
    close(true);
  };

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!panelRef.current?.contains(t) && !triggerRef.current?.contains(t)) close(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open]);

  // Keep the highlighted option in view while arrowing through the list.
  useEffect(() => {
    if (!open) return;
    const el = listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [active, open]);

  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((i) => (ordered.length ? (i + 1) % ordered.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => (ordered.length ? (i - 1 + ordered.length) % ordered.length : 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const g = ordered[active];
      if (g) pick(g.id);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      close(true);
    }
  };

  const optionId = (i: number) => `${listId}-opt-${i}`;

  const renderGroup = (label: string, list: BoardGame[], offset: number) =>
    list.length > 0 && (
      <li role="presentation">
        <p className="px-3 pb-1.5 pt-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-chalk-3">{label}</p>
        <ul role="group" aria-label={label}>
          {list.map((g, j) => {
            const i = offset + j;
            const holder = champions?.[g.id];
            const selected = g.id === value;
            const highlighted = i === active;
            return (
              <li
                key={g.id}
                id={optionId(i)}
                data-index={i}
                role="option"
                aria-selected={selected}
                onPointerMove={() => setActive(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(g.id)}
                className={`flex cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 transition-colors duration-150 ${
                  highlighted ? 'bg-white/[0.07]' : ''
                }`}
              >
                <span className="relative block aspect-[16/10] w-12 shrink-0 overflow-hidden rounded-md bg-wall-well" aria-hidden="true">
                  <GameVisualGraphic id={g.id} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <GenreDot genre={genreFor(g)} size={7} />
                    <span className={`truncate text-[14px] font-semibold ${selected ? 'text-chalk' : 'text-chalk-2'}`}>{g.title}</span>
                  </span>
                  <span className="mt-0.5 block truncate text-[12px] text-chalk-3">
                    {holder ? (
                      <>
                        #1 <span className="text-chalk-2">{holder.username}</span>
                      </>
                    ) : champions ? (
                      'Vacant'
                    ) : (
                      ' '
                    )}
                  </span>
                </span>
                {selected && (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8fb0ff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                  </svg>
                )}
              </li>
            );
          })}
        </ul>
      </li>
    );

  return (
    <div className="relative min-w-0">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Game: ${current.title}. Change game`}
        onClick={() => (open ? close(false) : openPanel())}
        className={`group -ml-2 flex max-w-full items-center gap-2.5 rounded-xl px-2 py-1 text-left transition-colors duration-200 hover:bg-white/[0.05] ${FOCUS} ${open ? 'bg-white/[0.05]' : ''}`}
      >
        <GenreDot genre={genreFor(current)} size={10} />
        <span className="truncate text-[clamp(1.75rem,3.4vw,2.5rem)] font-extrabold leading-tight tracking-[-0.02em] text-chalk">{current.title}</span>
        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 text-chalk-2 transition-[transform,border-color] duration-200 group-hover:border-white/25 ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 9l6 6 6-6" />
          </svg>
        </span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            ref={panelRef}
            initial={reduce ? false : { opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: reduce ? 0 : 0.18, ease: [0.16, 1, 0.3, 1] }}
            style={{ transformOrigin: 'top left' }}
            className="absolute left-0 top-full z-40 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-white/10 bg-[#141a28] shadow-[0_24px_48px_-12px_rgb(0_0_0/0.8)]"
          >
            <div className="border-b border-white/[0.08] p-2">
              <label className="relative block">
                <span className="sr-only">Find a game</span>
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-chalk-3"
                >
                  <circle cx="11" cy="11" r="7" />
                  <path d="M20 20l-3.5-3.5" />
                </svg>
                <input
                  ref={inputRef}
                  role="combobox"
                  aria-expanded="true"
                  aria-controls={listId}
                  aria-autocomplete="list"
                  aria-activedescendant={ordered[active] ? optionId(active) : undefined}
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setActive(0);
                  }}
                  onKeyDown={onKey}
                  placeholder="Find a game"
                  className="h-10 w-full rounded-xl border border-white/10 bg-black/25 pl-9 pr-3 text-[14px] text-chalk placeholder:text-chalk-3 focus:border-white/25 focus:outline-none"
                />
              </label>
            </div>
            <ul ref={listRef} id={listId} role="listbox" aria-label="Games" className="max-h-[min(26rem,60vh)] overflow-y-auto overscroll-contain p-1.5 [scrollbar-width:thin]">
              {renderGroup('Duels', duels, 0)}
              {renderGroup('Solo', solo, duels.length)}
              {ordered.length === 0 && <li className="px-3 py-6 text-center text-[13px] text-chalk-3">No game matches “{query}”.</li>}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
