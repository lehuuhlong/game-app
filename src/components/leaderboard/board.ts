// One place that knows how every game is ranked on /leaderboard: which games have a
// board, their difficulty levels, and how a raw `/api/leaderboard` row reads on screen.
// Adding a game: add it to BOARD_GAMES; add a `case` in `toRow` unless it ranks by `score`.
// Rated 1v1 games (ELO_GAMES in src/config/elo.ts) get a Rating tab, served by `?level=rating`.

import { GAMES, MULTIPLAYER_GAMES } from '@/config/games';
import { isEloGame } from '@/config/elo';
import { useMemo } from 'react';
import { useFormatter, useTranslations } from 'next-intl';
import type { PlayerLook } from '@/lib/progression/looks';

export interface BoardLevel {
  id: string;
  label: string;
}

export interface BoardGame {
  id: string;
  title: string;
  route: string;
  duel: boolean;
  levels?: BoardLevel[];
}

type Metric = 'wins' | 'points' | 'time' | 'solves' | 'rating';

export interface BoardRow {
  rank: number;
  username: string;
  avatarUrl: string | null;
  /** Equipped frame and title and pinned badges, shown to everyone. */
  look: PlayerLook | null;
  /** Headline figure, e.g. "15 wins" or "20,200 pts". */
  primary: string;
  /** Supporting figure, e.g. "56% · 27 played". */
  detail?: string;
  /** Comparable number behind `primary`; lower is better for `time`. */
  value: number;
  metric: Metric;
}

const LEVELS: Record<string, BoardLevel[]> = {
  minesweeper: [
    { id: 'beginner', label: 'Beginner' },
    { id: 'intermediate', label: 'Intermediate' },
    { id: 'expert', label: 'Expert' },
  ],
  sudoku: [
    { id: 'easy', label: 'Easy' },
    { id: 'medium', label: 'Medium' },
    { id: 'hard', label: 'Hard' },
  ],
  nonogram: [
    { id: 'easy', label: '5×5' },
    { id: 'medium', label: '10×10' },
    { id: 'hard', label: '15×15' },
  ],
  // Keystroke Comet: solo best score, online 1v1 duel wins, or duel rating
  typecomet: [
    { id: 'solo', label: 'Solo' },
    { id: 'duel', label: 'Duel wins' },
    { id: 'rating', label: 'Duel rating' },
  ],
  wordle: [
    { id: 'overall', label: 'Overall' },
    { id: '1', label: 'In 1' },
    { id: '2', label: 'In 2' },
    { id: '3', label: 'In 3' },
    { id: '4', label: 'In 4' },
    { id: '5', label: 'In 5' },
    { id: '6', label: 'In 6' },
  ],
};

/** Rated duel games: Elo first, then the all-time wins board. */
const DUEL_LEVELS: BoardLevel[] = [
  { id: 'rating', label: 'Rating' },
  { id: 'wins', label: 'Wins' },
];

// Duels first, then solo games, in the order the rail shows them.
const BOARD_IDS = [
  'caro',
  'chess',
  'battleship',
  'wordchain',
  'monopoly',
  'billiards',
  '2048',
  'aimtrainer',
  'minesweeper',
  'sudoku',
  'trex',
  'flappybird',
  'wordle',
  'pikachu',
  'line98',
  'neonsnake',
  'blockdrop',
  'tettreats',
  'goattrails',
  'eggpop',
  'nonogram',
  'brickbreaker',
  'spaceinvaders',
  'typecomet',
  'tankbattle',
  'mazemuncher',
  'latticeburst',
];

export const BOARD_GAMES: BoardGame[] = BOARD_IDS.flatMap((id) => {
  const game = GAMES.find((g) => g.id === id);
  if (!game) return [];
  const duel = MULTIPLAYER_GAMES.includes(id);
  const levels = LEVELS[id] ?? (duel && isEloGame(id) ? DUEL_LEVELS : undefined);
  return [{ id, title: game.title, route: game.route, duel, levels }];
});

/** A board of 1v1 results: duel games, plus the Duel tabs of a solo game (Keystroke Comet). */
export function isDuelBoard(game: BoardGame, level: string | undefined) {
  return game.duel || (game.id === 'typecomet' && (level === 'duel' || level === 'rating'));
}

/** The board /leaderboard opens on when the URL names no game. */
export const DEFAULT_BOARD = 'flappybird';

/** Index in BOARD_GAMES of the `?game=` board, else of DEFAULT_BOARD. */
export function boardIndex(gameId: string | null) {
  const requested = BOARD_GAMES.findIndex((g) => g.id === gameId);
  if (requested >= 0) return requested;
  return Math.max(0, BOARD_GAMES.findIndex((g) => g.id === DEFAULT_BOARD));
}

export function defaultLevel(game: BoardGame) {
  return game.levels?.[0]?.id;
}

export function boardUrl(gameId: string, level?: string, friends = false) {
  return `/api/leaderboard?game=${gameId}${level ? `&level=${level}` : ''}${friends ? '&scope=friends' : ''}`;
}

export function formatClock(seconds: number) {
  if (!seconds || seconds <= 0) return '--:--';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

const n = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

/**
 * Board lines in the interface language: `t` reads `leaderboard.board.*`, `num` formats a
 * number for the locale. Built by `useBoardText()` in the components.
 */
export interface BoardText {
  t: (key: string, values?: Record<string, string | number>) => string;
  num: (v: number) => string;
}

type RawRow = Record<string, unknown> & { rank: number; username: string; avatarUrl: string | null; look?: PlayerLook | null };

/** A difficulty tab's label in the interface language (`leaderboard.board.levels.*`). */
export function levelLabel(game: BoardGame, level: BoardLevel, { t }: BoardText): string {
  if (game.id === 'nonogram') return level.label;
  if (game.id === 'wordle' && /^\d$/.test(level.id)) return t('levels.inN', { n: Number(level.id) });
  if (game.id === 'typecomet' && level.id === 'rating') return t('levels.duelRating');
  return t(`levels.${level.id}`);
}

/** Reads one `/api/leaderboard` row for the given game (and level). */
export function toRow(game: BoardGame, level: string | undefined, raw: RawRow, { t, num }: BoardText): BoardRow {
  const base = { rank: raw.rank, username: raw.username, avatarUrl: raw.avatarUrl ?? null, look: raw.look ?? null };
  const pts = (v: number) => t('pts', { value: num(v) });
  const wins = (v: number) => t('wins', { count: v });
  const record = () => t('record', { rate: n(raw.winRate), total: n(raw.total) });

  if (level === 'rating') {
    const rating = n(raw.rating);
    const draws = n(raw.draws);
    const record = `${n(raw.wins)}–${n(raw.losses)}${draws ? `–${draws}` : ''}`;
    return {
      ...base,
      primary: t('elo', { value: num(rating) }),
      detail: raw.provisional ? t('provisional', { record }) : t('peak', { record, peak: num(n(raw.peak)) }),
      value: rating,
      metric: 'rating',
    };
  }

  if (game.duel) {
    const won = n(raw.wins);
    return { ...base, primary: wins(won), detail: record(), value: won, metric: 'wins' };
  }

  switch (game.id) {
    case 'minesweeper':
    case 'sudoku':
    case 'nonogram':
      return { ...base, primary: formatClock(n(raw.time)), detail: t('clearTime'), value: n(raw.time), metric: 'time' };
    case 'wordle': {
      if (level && level !== 'overall') {
        const count = n(raw.count);
        return {
          ...base,
          primary: t('solvedIn', { count, guesses: level }),
          detail: t('shareOfWins', { share: n(raw.share) }),
          value: count,
          metric: 'solves',
        };
      }
      const won = n(raw.wins);
      return { ...base, primary: wins(won), detail: record(), value: won, metric: 'wins' };
    }
    case '2048': {
      const tile = n(raw.highestTile);
      return { ...base, primary: pts(n(raw.score)), detail: tile ? t('tile', { tile }) : undefined, value: n(raw.score), metric: 'points' };
    }
    case 'aimtrainer':
      return { ...base, primary: pts(n(raw.score)), detail: t('accuracy', { value: n(raw.accuracy) }), value: n(raw.score), metric: 'points' };
    case 'typecomet': {
      if (level !== 'duel') return { ...base, primary: pts(n(raw.score)), value: n(raw.score), metric: 'points' };
      const won = n(raw.wins);
      return { ...base, primary: wins(won), detail: record(), value: won, metric: 'wins' };
    }
    case 'pikachu':
      return {
        ...base,
        primary: pts(n(raw.score)),
        detail: raw.highestLevel ? t('level', { level: n(raw.highestLevel) }) : undefined,
        value: n(raw.score),
        metric: 'points',
      };
    default:
      return { ...base, primary: pts(n(raw.score)), value: n(raw.score), metric: 'points' };
  }
}

/** How far `leader` is ahead of `next`, phrased for the stage ("7 wins clear of King2048"). */
export function leadLine(leader: BoardRow, next: BoardRow | undefined, { t, num }: BoardText) {
  if (!next) return null;
  const gap = Math.round(Math.abs(leader.value - next.value));
  const name = next.username;
  if (gap === 0) return t('lead.level', { name });
  switch (leader.metric) {
    case 'time':
      return t('lead.time', { gap, name });
    case 'wins':
      return t('lead.wins', { count: gap, name });
    case 'solves':
      return t('lead.solves', { gap, name });
    case 'rating':
      return t('lead.rating', { gap: num(gap), name });
    default:
      return t('lead.points', { gap: num(gap), name });
  }
}

/** What it takes to move up one place ("3 wins to #3"). */
export function climbLine(me: BoardRow, above: BoardRow | undefined, { t, num }: BoardText) {
  if (!above) return null;
  const gap = Math.round(Math.abs(above.value - me.value));
  const rank = above.rank;
  switch (me.metric) {
    case 'time':
      return gap === 0 ? t('climb.tied', { rank }) : t('climb.time', { gap, rank });
    case 'wins':
      return t('climb.wins', { count: gap + 1, rank });
    case 'solves':
      return t('climb.solves', { gap: gap + 1, rank });
    case 'rating':
      return t('climb.rating', { gap: num(gap + 1), rank });
    default:
      return t('climb.points', { gap: num(gap + 1), rank });
  }
}

export function initialOf(username: string) {
  return Array.from(username.trim())[0]?.toUpperCase() ?? '?';
}

/** `BoardText` for the current interface language. */
export function useBoardText(): BoardText {
  const t = useTranslations('leaderboard.board');
  const format = useFormatter();
  return useMemo(
    () => ({ t: t as unknown as BoardText['t'], num: (v: number) => format.number(v) }),
    [t, format],
  );
}
