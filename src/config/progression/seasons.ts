/**
 * Ranked seasons: one every three months (December, March, June, September), starting with
 * Season 1 in December 2026. Season XP is the XP earned during the season; it fills a free
 * 30-tier pass and ranks the season leaderboard.
 */

import { RESET_HOUR, vnDateToMs } from '@/lib/vnTime';

// Season boundaries follow the game day, independently of midnight event launches.
const seasonStart = (year: number, month: number) => vnDateToMs(year, month, 1) + RESET_HOUR * 3_600_000;

export const SEASON_TIERS = 30;
export const SEASON_XP_PER_TIER = 250;

export interface SeasonInfo {
  number: number;
  id: string;
  name: string;
  start: number;
  end: number;
}

export function seasonByNumber(n: number): SeasonInfo {
  const monthsFromStart = (n - 1) * 3; // Season 1 = Dec 2026
  const startMonthIdx = 11 + monthsFromStart; // 0-based month index from Jan 2026
  const sy = 2026 + Math.floor(startMonthIdx / 12);
  const sm = (startMonthIdx % 12) + 1;
  const endIdx = startMonthIdx + 3;
  const ey = 2026 + Math.floor(endIdx / 12);
  const em = (endIdx % 12) + 1;
  return { number: n, id: `s${n}`, name: `Season ${n}`, start: seasonStart(sy, sm), end: seasonStart(ey, em) };
}

export function currentSeason(at: number = Date.now()): SeasonInfo {
  let n = 1;
  while (seasonByNumber(n).end <= at && n < 400) n++;
  return seasonByNumber(n);
}

export interface SeasonTierReward {
  tier: number;
  coins: number;
  cosmetic?: string;
}

export function seasonTierReward(seasonNumber: number, tier: number): SeasonTierReward {
  if (tier === 15) return { tier, coins: 150, cosmetic: `s${seasonNumber}-frame` };
  if (tier === SEASON_TIERS) return { tier, coins: 500, cosmetic: `s${seasonNumber}-title` };
  if (tier % 5 === 0) return { tier, coins: 150 };
  return { tier, coins: 40 };
}

export function seasonTier(seasonXp: number): number {
  return Math.min(SEASON_TIERS, Math.floor(Math.max(0, seasonXp) / SEASON_XP_PER_TIER));
}

/** End-of-board rewards by final rank (season and event leaderboards). */
export function rankReward(rank: number): { coins: number; trophy: boolean } | null {
  if (rank === 1) return { coins: 1000, trophy: true };
  if (rank === 2) return { coins: 600, trophy: true };
  if (rank === 3) return { coins: 400, trophy: true };
  if (rank <= 10) return { coins: 150, trophy: false };
  return null;
}
