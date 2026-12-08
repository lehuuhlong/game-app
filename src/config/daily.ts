/**
 * Daily Challenge rules: once a day (09:00 UTC+7) every player gets the same seeded board of
 * one game and one ranked attempt at it. Only the seeded, replay-verified games take part, so
 * every ranked result has been replayed on the server (src/lib/replay).
 *
 * Server side: src/lib/daily.ts (seed, start, finish, board). Client: /daily.
 */

import { dayIndexFromKey } from '@/lib/vnTime';

/** How a result is ranked. */
export type DailyMetric = 'score' | 'time' | 'guesses';

export interface DailyGameRule {
  id: string;
  metric: DailyMetric;
  /** Fixed difficulty for games that have one (the board depends on it). */
  difficulty?: string;
  /** Shown under the title on /daily. */
  goal: string;
}

/** Rotation order: one game a day, puzzles and score games alternating. */
export const DAILY_GAMES: DailyGameRule[] = [
  { id: '2048', metric: 'score', goal: 'Highest score wins.' },
  { id: 'sudoku', metric: 'time', difficulty: 'medium', goal: 'Fastest solve wins. Medium grid.' },
  { id: 'line98', metric: 'score', goal: 'Highest score wins.' },
  { id: 'minesweeper', metric: 'time', difficulty: 'intermediate', goal: 'Fastest clear wins. Intermediate board.' },
  { id: 'latticeburst', metric: 'score', goal: 'Highest score wins.' },
  { id: 'wordle', metric: 'guesses', goal: 'Fewest guesses wins, then fastest.' },
  { id: 'blockdrop', metric: 'score', goal: 'Highest score wins.' },
  { id: 'nonogram', metric: 'time', difficulty: 'medium', goal: 'Fastest solve wins. Medium picture.' },
];

export const DAILY_GAME_IDS = DAILY_GAMES.map((g) => g.id);

/** Coins for finishing the day's run (any result), plus a bonus that grows with the streak. */
export const DAILY_REWARD = {
  coins: 30,
  streakBonusPerDay: 5,
  /** The streak bonus stops growing after this many consecutive days. */
  streakBonusMaxDays: 7,
} as const;

export function dailyCoins(streak: number): number {
  const bonusDays = Math.min(Math.max(streak - 1, 0), DAILY_REWARD.streakBonusMaxDays - 1);
  return DAILY_REWARD.coins + bonusDays * DAILY_REWARD.streakBonusPerDay;
}

/** The game of a day (`YYYY-MM-DD`, UTC+7). */
export function dailyRuleFor(day: string): DailyGameRule {
  const n = DAILY_GAMES.length;
  return DAILY_GAMES[((dayIndexFromKey(day) % n) + n) % n];
}

/** Rows shown on the day's board. */
export const DAILY_BOARD_SIZE = 50;
