// Class recipes and genre pencils for the notebook pages (/games, /leaderboard, /rewards and
// the player profile). Each genre has a colored pencil (dots, tags, bars, the podium) and a
// sticky-note color for its game notes; neither is ever used as text on paper.

import type { GameInfo } from '@/config/games';

export type GenreId = 'arcade' | 'puzzle' | 'strategy' | 'duels' | 'words';

export const GENRES: Record<GenreId, { label: string; color: string; note: string }> = {
  arcade: { label: 'Arcade', color: 'var(--genre-arcade)', note: 'var(--sticky-peach)' },
  puzzle: { label: 'Puzzle', color: 'var(--genre-puzzle)', note: 'var(--sticky-green)' },
  strategy: { label: 'Strategy', color: 'var(--genre-strategy)', note: 'var(--sticky-blue)' },
  duels: { label: 'Duel', color: 'var(--genre-duels)', note: 'var(--sticky-lilac)' },
  words: { label: 'Words', color: 'var(--genre-words)', note: 'var(--sticky)' },
};

// A game's accent comes from its first genre tag (the registry lists the main one first).
const TAG_TO_GENRE: Record<string, GenreId> = {
  Word: 'words',
  Arcade: 'arcade',
  Action: 'arcade',
  Puzzle: 'puzzle',
  Number: 'puzzle',
  Logic: 'puzzle',
  Strategy: 'strategy',
};

export function genreOf(game: Pick<GameInfo, 'tags' | 'maxPlayers'>): GenreId {
  for (const tag of game.tags) {
    const genre = TAG_TO_GENRE[tag];
    if (genre) return genre;
  }
  return game.maxPlayers > 1 ? 'duels' : 'arcade';
}

/** Upper bound of a "3–10m" duration label in minutes; drives the duration bar length. */
export function durationMinutes(label: string | undefined): number {
  if (!label) return 0;
  const nums = label.match(/\d+/g);
  return nums ? Number(nums[nums.length - 1]) : 0;
}

export const FOCUS =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';

/** Hand-lettered heading in ballpoint ink (size and leading come from the caller). */
export const HEADING = 'font-hand font-bold tracking-[-0.005em] text-accent';

/** Small hand-lettered caps label (the caller picks the color). */
export const LABEL = 'font-hand text-[13px] font-bold uppercase tracking-[0.12em]';

export const BTN_PRIMARY = `btn-ink h-11 px-5 text-[14px] ${FOCUS}`;

export const BTN_SECONDARY = `btn-pencil h-11 px-5 text-[14px] ${FOCUS}`;

export const BTN_SMALL = `btn-pencil h-9 min-h-9 border-[1.5px] px-3.5 text-[13px] ${FOCUS}`;

/**
 * The ink primary at BTN_SMALL's size, for a row of small buttons. Never shrink BTN_PRIMARY by
 * appending `h-9 px-3.5 …`: Tailwind picks between two heights by stylesheet order, not class
 * order, so its `h-11 px-5` still win. The lighter shadow keeps it level with its neighbours.
 */
export const BTN_PRIMARY_SMALL = `btn-ink h-9 min-h-9 px-3.5 text-[13px] shadow-[0_1px_2px_rgb(20_26_80/0.25)] ${FOCUS}`;

/** Segmented control shell + item (view switchers, level chips, filters). The active item
 *  carries a SegmentPill: a highlighter swipe that slides between items. */
export const SEGMENTS = 'inline-flex rounded-[10px] border border-border bg-surface p-1 shadow-surface-sm';
export const segment = (active: boolean) =>
  `relative inline-flex h-9 items-center whitespace-nowrap rounded-[7px] px-3.5 text-[13px] font-semibold transition-colors duration-200 ${FOCUS} ${
    active ? 'text-foreground' : 'text-foreground-muted hover:text-foreground'
  }`;

export const INPUT = `h-11 w-full rounded-[10px] border border-border bg-surface px-3.5 text-[15px] text-foreground shadow-surface-sm placeholder:text-foreground-muted transition-colors duration-200 hover:border-border-hover focus:border-accent focus:outline-none ${FOCUS}`;

/** "Solo", "2 players", "2–4 players". */
export function playersText(min: number, max: number) {
  if (max <= 1) return 'Solo';
  return min === max ? `${max} players` : `${min}–${max} players`;
}

export function playersLabel(min: number, max: number) {
  return min === max ? `${min}P` : `${min}–${max}P`;
}
