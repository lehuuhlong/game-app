// One place that knows how every game is ranked on /leaderboard: which games have a
// board, their difficulty levels, and how a raw `/api/leaderboard` row reads on screen.
// Adding a game: add it to BOARD_GAMES; add a `case` in `toRow` unless it ranks by `score`.
// Rated 1v1 games (ELO_GAMES in src/config/elo.ts) get a Rating tab, served by `?level=rating`.

import { GAMES, MULTIPLAYER_GAMES } from '@/config/games';
import { isEloGame } from '@/config/elo';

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
const pts = (v: number) => `${v.toLocaleString('en-US')} pts`;
const plural = (v: number, word: string) => `${v} ${word}${v === 1 ? '' : 's'}`;

type RawRow = Record<string, unknown> & { rank: number; username: string; avatarUrl: string | null };

/** Reads one `/api/leaderboard` row for the given game (and level). */
export function toRow(game: BoardGame, level: string | undefined, raw: RawRow): BoardRow {
  const base = { rank: raw.rank, username: raw.username, avatarUrl: raw.avatarUrl ?? null };

  if (level === 'rating') {
    const rating = n(raw.rating);
    const draws = n(raw.draws);
    const record = `${n(raw.wins)}–${n(raw.losses)}${draws ? `–${draws}` : ''}`;
    return {
      ...base,
      primary: `${rating.toLocaleString('en-US')} Elo`,
      detail: raw.provisional ? `${record} · provisional` : `${record} · peak ${n(raw.peak).toLocaleString('en-US')}`,
      value: rating,
      metric: 'rating',
    };
  }

  if (game.duel) {
    const wins = n(raw.wins);
    return {
      ...base,
      primary: plural(wins, 'win'),
      detail: `${n(raw.winRate)}% · ${n(raw.total)} played`,
      value: wins,
      metric: 'wins',
    };
  }

  switch (game.id) {
    case 'minesweeper':
    case 'sudoku':
    case 'nonogram':
      return { ...base, primary: formatClock(n(raw.time)), detail: 'clear time', value: n(raw.time), metric: 'time' };
    case 'wordle': {
      if (level && level !== 'overall') {
        const count = n(raw.count);
        return {
          ...base,
          primary: `${count} solved in ${level}`,
          detail: `${n(raw.share)}% of their wins`,
          value: count,
          metric: 'solves',
        };
      }
      const wins = n(raw.wins);
      return {
        ...base,
        primary: plural(wins, 'win'),
        detail: `${n(raw.winRate)}% · ${n(raw.total)} played`,
        value: wins,
        metric: 'wins',
      };
    }
    case '2048': {
      const tile = n(raw.highestTile);
      return { ...base, primary: pts(n(raw.score)), detail: tile ? `${tile} tile` : undefined, value: n(raw.score), metric: 'points' };
    }
    case 'aimtrainer':
      return { ...base, primary: pts(n(raw.score)), detail: `${n(raw.accuracy)}% accuracy`, value: n(raw.score), metric: 'points' };
    case 'typecomet': {
      if (level !== 'duel') return { ...base, primary: pts(n(raw.score)), value: n(raw.score), metric: 'points' };
      const wins = n(raw.wins);
      return {
        ...base,
        primary: plural(wins, 'win'),
        detail: `${n(raw.winRate)}% · ${n(raw.total)} played`,
        value: wins,
        metric: 'wins',
      };
    }
    case 'pikachu':
      return {
        ...base,
        primary: pts(n(raw.score)),
        detail: raw.highestLevel ? `level ${n(raw.highestLevel)}` : undefined,
        value: n(raw.score),
        metric: 'points',
      };
    default:
      return { ...base, primary: pts(n(raw.score)), value: n(raw.score), metric: 'points' };
  }
}

/** How far `leader` is ahead of `next`, phrased for the stage ("7 wins clear of King2048"). */
export function leadLine(leader: BoardRow, next: BoardRow | undefined) {
  if (!next) return null;
  const gap = Math.round(Math.abs(leader.value - next.value));
  if (gap === 0) return `Level with ${next.username}`;
  switch (leader.metric) {
    case 'time':
      return `${gap}s faster than ${next.username}`;
    case 'wins':
      return `${plural(gap, 'win')} clear of ${next.username}`;
    case 'solves':
      return `${gap} more than ${next.username}`;
    case 'rating':
      return `${gap.toLocaleString('en-US')} Elo above ${next.username}`;
    default:
      return `${gap.toLocaleString('en-US')} pts clear of ${next.username}`;
  }
}

/** What it takes to move up one place ("3 wins to #3"). */
export function climbLine(me: BoardRow, above: BoardRow | undefined) {
  if (!above) return null;
  const gap = Math.round(Math.abs(above.value - me.value));
  const target = `#${above.rank}`;
  switch (me.metric) {
    case 'time':
      return gap === 0 ? `Tied with ${target}` : `${gap}s faster takes ${target}`;
    case 'wins':
      return `${plural(gap + 1, 'win')} to ${target}`;
    case 'solves':
      return `${gap + 1} more to ${target}`;
    case 'rating':
      return `${(gap + 1).toLocaleString('en-US')} Elo to ${target}`;
    default:
      return `${(gap + 1).toLocaleString('en-US')} pts to ${target}`;
  }
}

export function initialOf(username: string) {
  return Array.from(username.trim())[0]?.toUpperCase() ?? '?';
}
