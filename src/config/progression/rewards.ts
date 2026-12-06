/**
 * Progression economy: XP curve, coins, check-in rewards, play rewards and caps.
 * Client-safe (no server imports) so the UI renders the same numbers the server grants.
 */

export const MAX_LEVEL = 100;

/** XP needed to go from `level` to `level + 1`. */
export function xpForNextLevel(level: number): number {
  return 100 + (Math.max(1, level) - 1) * 50;
}

/** Level, XP into the current level and XP needed for the next, from lifetime XP. */
export function levelFromXp(totalXp: number) {
  let level = 1;
  let rest = Math.max(0, Math.floor(totalXp));
  while (level < MAX_LEVEL && rest >= xpForNextLevel(level)) {
    rest -= xpForNextLevel(level);
    level += 1;
  }
  return { level, into: rest, need: level >= MAX_LEVEL ? 0 : xpForNextLevel(level) };
}

/** Coins granted when reaching `level`. */
export function levelUpCoins(level: number): number {
  return 25 + level * 2 + (level % 5 === 0 ? 100 : 0);
}

/** Rewards for one counted game (a run that lasted at least MIN_PLAY_SECONDS). */
export const PLAY_REWARDS = {
  soloXp: 10,
  botXp: 8,
  botWinXp: 4,
  onlineXp: 12,
  onlineWinXp: 18,
  personalBestXp: 15,
  coinsPerPlay: 3,
  coinsPerOnlineWin: 6,
};

/** Runs shorter than this are not counted (stops restart-spam farming). */
export const MIN_PLAY_SECONDS = 8;

/**
 * Wins against the bot that count for rewards each day (quests, achievements, win stats).
 * Bot games run in the browser, so this bounds what a scripted client can farm; online wins
 * are decided by the game server and always count.
 */
export const BOT_WINS_PER_DAY = 10;
/** Daily caps on what plays alone can earn (quests, check-in and events are separate). */
export const DAILY_PLAY_XP_CAP = 600;
export const DAILY_PLAY_COIN_CAP = 60;

/** 7-day check-in cycle: day 7 is the big one. */
export const CHECKIN_CYCLE = [
  { coins: 20, xp: 20 },
  { coins: 25, xp: 25 },
  { coins: 30, xp: 30 },
  { coins: 40, xp: 35 },
  { coins: 50, xp: 40 },
  { coins: 60, xp: 50 },
  { coins: 120, xp: 80, freeze: 1 },
] as const;

/** Monthly check-in milestones (days checked in this Vietnam calendar month). */
export const MONTH_MILESTONES = [
  { days: 7, coins: 80 },
  { days: 14, coins: 150 },
  { days: 21, coins: 250, cosmetic: 'frame-calendar' },
  { days: 28, coins: 400, cosmetic: 'title-regular' },
] as const;

export const MAX_STREAK_FREEZES = 2;
/** Absent this many days or more → a one-off welcome-back gift on the next check-in. */
export const COMEBACK_AFTER_DAYS = 7;
export const COMEBACK_COINS = 150;

/** Daily quest rewards by tier, and the bonus for finishing all three. */
export const QUEST_REWARDS = {
  easy: { coins: 30, xp: 40 },
  medium: { coins: 50, xp: 70 },
  hard: { coins: 80, xp: 120 },
} as const;
export const DAILY_ALL_BONUS = { coins: 50, xp: 50 };
export const WEEKLY_QUEST_REWARD = { coins: 120, xp: 150 };
export const WEEKLY_CHEST = { coins: 300, xp: 200, freeze: 1 };

/** Achievement rewards by tier. */
export const ACHIEVEMENT_REWARDS = {
  bronze: { coins: 50, xp: 40 },
  silver: { coins: 120, xp: 100 },
  gold: { coins: 250, xp: 200 },
  secret: { coins: 200, xp: 150 },
} as const;
