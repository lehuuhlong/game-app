// Class recipes and genre accents for the "Warm Stone" surface (/games, /leaderboard, /rewards).
// The five genre accents share one lightness and chroma so they sit together; they appear
// on dots, pills, duration bars and the podium only, never as a fill behind running text.

import type { GameInfo } from '@/config/games';

export type GenreId = 'arcade' | 'puzzle' | 'strategy' | 'duels' | 'words';

export const GENRES: Record<GenreId, { label: string; color: string }> = {
  arcade: { label: 'Arcade', color: 'var(--genre-arcade)' },
  puzzle: { label: 'Puzzle', color: 'var(--genre-puzzle)' },
  strategy: { label: 'Strategy', color: 'var(--genre-strategy)' },
  duels: { label: 'Duel', color: 'var(--genre-duels)' },
  words: { label: 'Words', color: 'var(--genre-words)' },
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
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8fb0ff]';

export const HEADING = 'font-sans font-extrabold tracking-[-0.02em]';

export const LABEL = 'text-[12px] font-semibold uppercase tracking-[0.08em]';

export const BTN_PRIMARY = `inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-cta px-5 text-[14px] font-bold text-cta-foreground transition-colors duration-200 hover:bg-cta-hover ${FOCUS}`;

export const BTN_SECONDARY = `inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-wall-line-strong bg-wall-raised px-5 text-[14px] font-semibold text-chalk transition-colors duration-200 hover:border-chalk-3 ${FOCUS}`;

export const BTN_SMALL = `inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-wall-line-strong bg-wall-raised px-3.5 text-[13px] font-semibold text-chalk transition-colors duration-200 hover:border-chalk-3 ${FOCUS}`;

/** Segmented control shell + item (view switchers, level chips, filters). */
export const SEGMENTS = 'wall-glass inline-flex rounded-xl border p-1';
export const segment = (active: boolean) =>
  `relative inline-flex h-9 items-center whitespace-nowrap rounded-lg px-3.5 text-[13px] font-semibold transition-colors duration-200 ${FOCUS} ${
    active ? 'text-[#0f131c]' : 'text-chalk-3 hover:text-chalk'
  }`;

export const INPUT = `wall-glass h-10 w-full rounded-xl border px-3.5 text-[14px] text-chalk placeholder:text-chalk-3 transition-colors duration-200 hover:border-wall-line-strong focus:border-chalk-3 focus:outline-none ${FOCUS}`;

export function playersLabel(min: number, max: number) {
  return min === max ? `${min}P` : `${min}–${max}P`;
}
