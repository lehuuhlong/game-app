'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useTranslations } from 'next-intl';
import { GAMES } from '@/config/games';
import { GameVisualGraphic } from '@/components/landing/GameVisualGraphic';
import { usePausedSvg } from '@/components/landing/observatory/usePausedSvg';
import { GenreDot } from '@/components/wall/Genre';
import { FOCUS, GENRES, INPUT, genreOf, type GenreId } from '@/components/wall/ui';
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
 * The board's title doubles as its game picker: a paper panel with a filter field, the duel
 * and solo groups, each game's doodle on its sticky-note color and its reigning #1. Arrow
 * keys move, Enter picks, Escape closes and returns focus to the title.
 */
export function GamePicker({ games, value, champions, onChange }: GamePickerProps) {
  const t = useTranslations('leaderboard.picker');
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
        <p className="px-3 pb-1.5 pt-3 font-hand text-[12px] font-bold uppercase tracking-[0.12em] text-pen">{label}</p>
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
                className={`flex cursor-pointer items-center gap-3 rounded-[8px] px-2.5 py-2 transition-colors duration-150 ${
                  highlighted ? 'bg-[rgb(255_219_51/0.3)]' : ''
                }`}
              >
                <span
                  className="relative block aspect-[16/10] w-14 shrink-0 overflow-hidden rounded-[2px] shadow-[0_1px_2px_rgb(80_64_0/0.16)]"
                  style={{ backgroundColor: GENRES[genreFor(g)].note }}
                  aria-hidden="true"
                >
                  <GameVisualGraphic id={g.id} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <GenreDot genre={genreFor(g)} size={7} />
                    <span className={`truncate font-hand text-[15px] font-bold ${selected ? 'text-accent' : 'text-foreground'}`}>{g.title}</span>
                  </span>
                  <span className="mt-0.5 block truncate text-[12px] text-foreground-muted">
                    {holder ? (
                      <>
                        {t.rich('holder', { name: holder.username, b: (c) => <span className="font-semibold text-foreground-secondary">{c}</span> })}
                      </>
                    ) : champions ? (
                      t('vacant')
                    ) : (
                      ' '
                    )}
                  </span>
                </span>
                {selected && (
                  <svg width="18" height="16" viewBox="0 0 14 12" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-pen" aria-hidden="true">
                    <path d="M1.5 6.5 5 10l7.5-8.5" />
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
        aria-label={t('change', { game: current.title })}
        onClick={() => (open ? close(false) : openPanel())}
        className={`group -ml-2 flex max-w-full items-center gap-2.5 rounded-[10px] px-2 py-1 text-left transition-colors duration-200 hover:bg-[var(--accent-light)] ${FOCUS} ${open ? 'bg-[var(--accent-light)]' : ''}`}
      >
        <GenreDot genre={genreFor(current)} size={10} />
        <span className="truncate font-hand text-[clamp(1.9rem,3.6vw,2.75rem)] font-bold leading-tight text-accent">{current.title}</span>
        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] border-[1.5px] border-border-hover bg-surface text-accent shadow-surface-sm transition-[transform,border-color] duration-200 group-hover:border-accent ${open ? 'rotate-180' : ''}`}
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
            className="absolute left-0 top-full z-40 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-[10px] border border-border bg-surface shadow-surface-xl"
          >
            <div className="border-b border-border p-2">
              <label className="relative block">
                <span className="sr-only">{t('find')}</span>
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 z-10 -translate-y-1/2 text-foreground-muted"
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
                  placeholder={t('find')}
                  className={`${INPUT} h-10 pl-9 text-[14px]`}
                />
              </label>
            </div>
            <ul ref={listRef} id={listId} role="listbox" aria-label={t('games')} className="max-h-[min(26rem,60vh)] overflow-y-auto overscroll-contain p-1.5 [scrollbar-width:thin]">
              {renderGroup(t('duels'), duels, 0)}
              {renderGroup(t('solo'), solo, duels.length)}
              {ordered.length === 0 && <li className="px-3 py-6 text-center font-hand text-[15px] text-foreground-muted">No game matches “{query}”.</li>}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
