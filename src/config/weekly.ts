/**
 * Weekly Tournament rules: every game week (Monday 09:00 to the next Monday 09:00, UTC+7) one of the
 * replay-verified games is the week's game. Each signed-in player gets a few ranked attempts;
 * attempt N deals the same board for everyone, and a player's best attempt ranks them. When the
 * week closes, final ranks earn coins, the champion a title, the podium a profile trophy.
 *
 * Server side: src/lib/weekly.ts (start, finish, board) and the `weekly` board prizes in
 * src/lib/progression/actions.ts (`collectWeeklyPrizes`, claimed with `claimWeekly` on
 * /rewards). Client: /weekly.
 */

import { DAILY_GAMES, type DailyGameRule } from '@/config/daily';
import { dayIndexFromKey, nextVnWeekStart, vnDayStartMs, vnWeekKey } from '@/lib/vnTime';

/** Ranked attempts per player per week. */
export const WEEKLY_ATTEMPTS = 5;

/** Rows shown on the week's board. */
export const WEEKLY_BOARD_SIZE = 50;

/**
 * A run finishing this long after the close still counts (requests in flight, clock skew).
 * Ranks are settled after it, so they never change once prizes are paid.
 */
export const WEEKLY_CLOSE_SLACK_MS = 5 * 60 * 1000;

/** The champion's title (src/config/progression/cosmetics.ts). */
export const WEEKLY_CHAMPION_TITLE = 'title-weekly-champion';

export interface WeeklyPrize {
  coins: number;
  /** A trophy on the player's profile. */
  trophy: boolean;
  /** The champion's title. */
  title: boolean;
}

/** Prizes by final rank; every ranked player earns something. */
export const WEEKLY_PRIZES: { label: string; from: number; to: number; prize: WeeklyPrize }[] = [
  { label: '1st', from: 1, to: 1, prize: { coins: 500, trophy: true, title: true } },
  { label: '2nd', from: 2, to: 2, prize: { coins: 300, trophy: true, title: false } },
  { label: '3rd', from: 3, to: 3, prize: { coins: 200, trophy: true, title: false } },
  { label: '4th–10th', from: 4, to: 10, prize: { coins: 100, trophy: false, title: false } },
  { label: 'Every ranked player', from: 11, to: Infinity, prize: { coins: 30, trophy: false, title: false } },
];

export function weeklyPrize(rank: number): WeeklyPrize | null {
  if (!Number.isInteger(rank) || rank < 1) return null;
  return WEEKLY_PRIZES.find((p) => rank >= p.from && rank <= p.to)?.prize ?? null;
}

const WEEK_KEY = /^\d{4}-\d{2}-\d{2}$/;

/** A week key is the date of its Monday (`YYYY-MM-DD`, UTC+7), as `vnWeekKey` returns. */
export function isWeekKey(week: unknown): week is string {
  return typeof week === 'string' && WEEK_KEY.test(week) && vnWeekKey(weekStartMs(week)) === week;
}

/** Epoch ms of the week's start (its Monday at the reset hour, UTC+7). */
export function weekStartMs(week: string): number {
  return vnDayStartMs(week);
}

/** Epoch ms of the week's close (the next Monday at the reset hour, UTC+7). */
export function weekEndMs(week: string): number {
  return nextVnWeekStart(weekStartMs(week));
}

/** The week before `week`. */
export function previousWeek(week: string): string {
  return vnWeekKey(weekStartMs(week) - 1);
}

/**
 * The week's game: the Daily Challenge rotation (same rules, metrics and fixed difficulties),
 * one game a week, offset so the first week of the rotation is not 2048 again.
 */
export function weeklyRuleFor(week: string): DailyGameRule {
  const n = DAILY_GAMES.length;
  const index = Math.floor(dayIndexFromKey(week) / 7) + 3;
  return DAILY_GAMES[((index % n) + n) % n];
}
