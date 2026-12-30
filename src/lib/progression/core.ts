/**
 * Progression core (server only): loading a player's progress with daily/weekly/season/event
 * rollovers, granting coins/XP/cosmetics with level-ups, achievements and notices, and the
 * optimistic-concurrency save loop every write goes through.
 */

import mongoose from 'mongoose';
import dbConnect from '@/lib/mongodb';
import PlayerProgress, { type INotice, type IPlayerProgress } from '@/models/PlayerProgress';
import type { NoticeMsg } from '@/i18n/progressText';
import BoardScore from '@/models/BoardScore';
import User from '@/models/User';
import { vnDayKey, vnMonthKey, vnWeekKey } from '@/lib/vnTime';
import { dailyQuests, weeklyQuests, describeQuest, type QuestDef } from '@/config/progression/quests';
import { levelFromXp, levelUpCoins, ACHIEVEMENT_REWARDS } from '@/config/progression/rewards';
import { activeAchievements, seasonAchievementStats } from './achievementRules';
import { WIN_STAT_FIELDS, isAchieved } from '@/config/progression/achievements';
import { currentSeason, type SeasonInfo } from '@/config/progression/seasons';
import { initialSeasonQuests, seasonQuestProgress, seasonQuests, type SeasonQuest } from './seasonQuests';
import { getActiveEvent, type SeasonalEvent } from '@/config/progression/events';
import { getCosmetic } from '@/config/progression/cosmetics';

export type ProgressDoc = IPlayerProgress;

export interface Ctx {
  now: number;
  today: string;
  event: SeasonalEvent | null;
  /** User stat fields for achievements (empty when the caller didn't load them). */
  userStats: Record<string, number>;
  season: SeasonInfo;
  seasonQuests: SeasonQuest[];
  seasonDirty: boolean;
  eventDirty: boolean;
  /** The win baseline was taken in this very update (it already includes the match being counted). */
  winBaselineFresh: boolean;
  /** Closed Weekly Tournament prizes waiting to be claimed (set by loadProgress and runAction). */
  weeklyPrizes?: PendingWeeklyPrize[];
}

/** A closed week's prize the player has not claimed yet (claimed on /rewards). */
export interface PendingWeeklyPrize {
  board: string;
  week: string;
  label: string;
  rank: number;
  coins: number;
  title: boolean;
  trophy: boolean;
}

export class ProgressError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

const MAX_NOTICES = 30;

export function questState(q: QuestDef) {
  return { id: q.id, kind: q.kind, tier: q.tier, target: q.target, game: q.game, featured: q.featured, progress: 0, claimed: false };
}

/** Bring the document up to date with today, this week, this season and the active event. */
export function rollover(p: ProgressDoc, ctx: Ctx) {
  const { today, now } = ctx;
  // Recover legacy counters before resetting the last recorded day, week and month.
  const { season } = ctx;
  if (p.season.id !== season.id) {
    p.season = { id: season.id, xp: 0, claimed: [], quests: initialSeasonQuests(p, season) };
  } else if (!p.season.quests) {
    p.season.quests = initialSeasonQuests(p, season);
  }
  if (p.daily.day !== today) {
    p.daily = { day: today, plays: 0, xp: 0, coins: 0, seconds: 0, games: [], wins: 0, botWins: 0 };
  }
  if (p.quests.day !== today) {
    p.quests = { day: today, items: dailyQuests(today).map(questState), rerolled: false, bonusClaimed: false };
  }
  const week = vnWeekKey(now);
  if (p.weekly.week !== week) {
    p.weekly = { week, items: weeklyQuests(week).map(questState), chestClaimed: false, checkinDays: [], games: [] };
  }
  const month = vnMonthKey(now);
  if (p.checkIn.month !== month) {
    p.checkIn.month = month;
    p.checkIn.monthDays = [];
    p.checkIn.milestones = [];
  }
  const evId = ctx.event?.id ?? '';
  if (p.event.id !== evId) {
    p.event = { id: evId, plays: 0, checkins: 0, dailyDone: 0, best: 0, claimed: [], gifts: [] };
  }
}

export function pushNotice(p: ProgressDoc, n: Omit<INotice, 'at'>) {
  p.notices.push({ ...n, at: new Date() });
  if (p.notices.length > MAX_NOTICES) p.notices.splice(0, p.notices.length - MAX_NOTICES);
}

/** Mark the player as on the season board (and the event board) so it is ranked and settled. */
function track(p: ProgressDoc, board: string) {
  if (!p.boards.includes(board)) p.boards.push(board);
}

export function addXp(p: ProgressDoc, ctx: Ctx, xp: number) {
  if (!(xp > 0)) return;
  const before = levelFromXp(p.xp).level;
  p.xp += xp;
  p.season.xp += xp;
  ctx.seasonDirty = true;
  track(p, `season:${p.season.id}`);
  const after = levelFromXp(p.xp).level;
  for (let lv = before + 1; lv <= after; lv++) {
    const coins = levelUpCoins(lv);
    p.coins += coins;
    p.lifetimeCoins += coins;
    pushNotice(p, { kind: 'level', title: `Level ${lv}`, detail: 'You levelled up', coins, msg: { t: [{ k: 'level', v: { level: lv } }], d: [{ k: 'levelUp' }] } });
  }
}

export function grant(
  p: ProgressDoc,
  ctx: Ctx,
  r: { coins?: number; xp?: number; cosmetic?: string; freeze?: number },
  notice?: { kind: INotice['kind']; title: string; detail?: string; msg?: NoticeMsg },
) {
  const coins = Math.max(0, Math.floor(r.coins ?? 0));
  if (coins) {
    p.coins += coins;
    p.lifetimeCoins += coins;
  }
  addXp(p, ctx, Math.max(0, Math.floor(r.xp ?? 0)));
  if (r.cosmetic && getCosmetic(r.cosmetic) && !p.cosmetics.owned.includes(r.cosmetic)) {
    p.cosmetics.owned.push(r.cosmetic);
  }
  if (r.freeze) p.checkIn.freezes = Math.min(2, p.checkIn.freezes + r.freeze);
  if (notice) {
    const cos = r.cosmetic ? getCosmetic(r.cosmetic) : null;
    pushNotice(p, {
      ...notice,
      detail: [notice.detail, cos ? `Unlocked ${cos.name}` : ''].filter(Boolean).join(' · ') || undefined,
      msg: notice.msg && { t: notice.msg.t, d: [...(notice.msg.d ?? []), ...(cos ? [{ k: 'unlocked', c: cos.id }] : [])] },
      coins: coins || undefined,
      xp: r.xp || undefined,
    });
  }
}

/** Take the pre-progress win counts once, from the User stat fields. */
function ensureWinBaseline(p: ProgressDoc, ctx: Ctx) {
  if (p.winBaselineSet || !Object.keys(ctx.userStats).length) return;
  for (const [game, field] of Object.entries(WIN_STAT_FIELDS)) p.winBaseline.set(game, Math.max(0, ctx.userStats[field] ?? 0));
  p.winBaselineSet = true;
  ctx.winBaselineFresh = true;
}

export function statMap(p: ProgressDoc, ctx: Ctx): Record<string, number> {
  const wins: Record<string, number> = {};
  for (const game of Object.keys(WIN_STAT_FIELDS)) {
    wins[`w.${game}`] = (p.winBaseline?.get(game) ?? 0) + (p.gameWins?.get(game) ?? 0);
  }
  return {
    ...ctx.userStats,
    ...wins,
    ...seasonAchievementStats(p.season, ctx.seasonQuests),
    'p.plays': p.stats.plays,
    'p.distinct': p.gamesPlayed.length,
    'p.onlineWins': p.stats.onlineWins,
    'p.bestStreak': p.stats.bestStreak,
    'p.level': levelFromXp(p.xp).level,
    'p.questsDone': p.stats.questsDone,
    'p.minutes': Math.floor(p.stats.minutes),
    'p.eventsJoined': p.stats.eventsJoined,
    'p.nightPlays': p.stats.nightPlays,
    'p.continues': p.stats.continues,
    'p.cosmetics': p.cosmetics.owned.length,
  };
}

/** Unlock every achievement whose condition now holds (rewards can unlock more: loop). */
export function evaluateAchievements(p: ProgressDoc, ctx: Ctx) {
  const available = activeAchievements(ctx.season.number);
  for (let pass = 0; pass < 3; pass++) {
    const have = new Set(p.achievements.map((a) => a.id));
    const stats = statMap(p, ctx);
    const fresh = available.filter((a) => !have.has(a.id) && isAchieved(a, stats));
    if (!fresh.length) return;
    for (const a of fresh) {
      p.achievements.push({ id: a.id, at: new Date(ctx.now) });
      grant(p, ctx, ACHIEVEMENT_REWARDS[a.tier], { kind: 'achievement', title: a.name, detail: a.description, msg: { t: [{ a: a.id }], d: [{ ad: a.id }] } });
    }
  }
}

/** Mark a quest complete (crossing its target) with a notice. */
export function bumpQuest(p: ProgressDoc, q: { progress: number; target: number; kind: string; game?: string; claimed: boolean }, value: number, mode: 'add' | 'set' | 'max') {
  if (q.claimed || q.progress >= q.target) return;
  const next = mode === 'add' ? q.progress + value : mode === 'set' ? value : Math.max(q.progress, value);
  q.progress = Math.min(q.target, Math.max(0, next));
  if (q.progress >= q.target) {
    pushNotice(p, {
      kind: 'quest',
      title: 'Quest complete',
      detail: `${describeQuest(q as unknown as QuestDef)} · claim your reward`,
      msg: { t: [{ k: 'questComplete' }], d: [{ q: { kind: q.kind, target: q.target, game: q.game } }, { k: 'claimReward' }] },
    });
  }
}

export async function loadUserStats(userId: string): Promise<{ stats: Record<string, number>; username: string } | null> {
  const u = await User.findById(userId).select('-pikachuSavedGame').lean();
  if (!u) return null;
  const stats: Record<string, number> = {};
  for (const [k, v] of Object.entries(u)) if (typeof v === 'number' && !k.startsWith('pin')) stats[k] = v;
  return { stats, username: String((u as { username?: string }).username ?? '') };
}

function isVersionError(err: unknown) {
  return err instanceof mongoose.Error.VersionError || (err as { name?: string })?.name === 'VersionError';
}

/**
 * Load (or create) a player's progress, apply rollovers, run `fn`, then save. Retries when
 * another request saved the same document in between (optimistic concurrency).
 */
export async function withProgress<R>(
  userId: string,
  fn: (p: ProgressDoc, ctx: Ctx) => R | Promise<R>,
  opts: { userStats?: Record<string, number>; username?: string; loadStats?: boolean } = {},
): Promise<{ result: R; progress: ProgressDoc; ctx: Ctx }> {
  await dbConnect();
  let userStats = opts.userStats;
  let username = opts.username;
  if (!userStats && opts.loadStats) {
    const loaded = await loadUserStats(userId);
    if (!loaded) throw new ProgressError('Account not found', 404);
    userStats = loaded.stats;
    username = username ?? loaded.username;
  }
  for (let attempt = 0; attempt < 5; attempt++) {
    let p = await PlayerProgress.findOne({ userId });
    if (!p) {
      if (!username) {
        const u = await User.findById(userId).select('username').lean();
        if (!u) throw new ProgressError('Account not found', 404);
        username = u.username;
      }
      p = new PlayerProgress({ userId: new mongoose.Types.ObjectId(userId), username });
    }
    if (username && p.username !== username) p.username = username;
    const now = Date.now();
    const season = currentSeason(now);
    const ctx: Ctx = {
      season,
      seasonQuests: seasonQuests(season.number),
      now,
      today: vnDayKey(now),
      event: getActiveEvent(now),
      userStats: userStats ?? {},
      seasonDirty: false,
      eventDirty: false,
      winBaselineFresh: false,
    };
    rollover(p, ctx);
    ensureWinBaseline(p, ctx);
    try {
      // Compare inside the retry loop so concurrent requests announce a discovery only once.
      const pending = ctx.seasonQuests.filter((q) => seasonQuestProgress(p.season, q) < q.target);
      const result = await fn(p, ctx);
      for (const q of pending) {
        if (seasonQuestProgress(p.season, q) < q.target) continue;
        const { kind, target, game, secondGame } = q;
        pushNotice(p, {
          kind: 'quest',
          title: q.clue ? 'Secret quest discovered' : 'Season quest complete',
          msg: {
            t: [{ s: season.number }, { k: q.clue ? 'secretDiscovered' : 'questComplete' }],
            d: [{ q: { kind, target, game, secondGame } }, { k: 'claimReward' }],
          },
        });
      }
      await p.save();
      await syncBoards(p, ctx);
      return { result, progress: p, ctx };
    } catch (err) {
      if (isVersionError(err) || (err as { code?: number })?.code === 11000) continue;
      throw err;
    }
  }
  throw new ProgressError('Too many simultaneous updates, please retry', 409);
}

async function syncBoards(p: ProgressDoc, ctx: Ctx) {
  const ops: Promise<unknown>[] = [];
  if (ctx.seasonDirty && p.season.xp > 0) {
    ops.push(
      BoardScore.updateOne(
        { board: `season:${p.season.id}`, userId: p.userId },
        { $max: { value: p.season.xp }, $set: { username: p.username } },
        { upsert: true },
      ),
    );
  }
  if (ctx.eventDirty && p.event.id && p.event.best > 0) {
    ops.push(
      BoardScore.updateOne(
        { board: `event:${p.event.id}`, userId: p.userId },
        { $max: { value: p.event.best }, $set: { username: p.username } },
        { upsert: true },
      ),
    );
  }
  if (ops.length) await Promise.all(ops).catch((err) => console.error('Board sync failed:', err));
}

export { track as trackBoard };
