/**
 * Progression actions (server only): counting a finished run, checking in, claiming quest,
 * season and event rewards, the shop, equipping cosmetics, coin continues and settling
 * finished leaderboards. Every function runs inside withProgress() so writes are atomic
 * per player.
 */

import { seasonQuestProgress } from './seasonQuests';
import GameEvent from '@/models/GameEvent';
import BoardScore from '@/models/BoardScore';
import User from '@/models/User';
import PlayerProgress from '@/models/PlayerProgress';
import { dayIndexFromKey, vnDateParts, vnDayKey } from '@/lib/vnTime';
import {
  CHECKIN_CYCLE,
  COMEBACK_AFTER_DAYS,
  COMEBACK_COINS,
  DAILY_ALL_BONUS,
  DAILY_PLAY_COIN_CAP,
  DAILY_PLAY_XP_CAP,
  BOT_WINS_PER_DAY,
  MAX_STREAK_FREEZES,
  MIN_PLAY_SECONDS,
  MONTH_MILESTONES,
  PLAY_REWARDS,
  WEEKLY_CHEST,
} from '@/config/progression/rewards';
import { describeQuest, questReward, rerollQuest, type QuestDef } from '@/config/progression/quests';
import { SEASON_TIERS, rankReward, seasonByNumber, seasonTier, seasonTierReward } from '@/config/progression/seasons';
import { championFrame, OPENING_GIFTS, TET_GIFT_FRAMES, TET_ID, tetDay } from '@/config/tet2027';
import { THEMES, eventDayNumber, eventGiftCoins, eventLength, getEventById } from '@/config/progression/events';
import { SHOP_PERMANENT, getCosmetic } from '@/config/progression/cosmetics';
import { CONTINUE_RULES, continueCost, normalizeStage, stageFloorFromTime } from '@/config/progression/continues';
import { WIN_STAT_FIELDS } from '@/config/progression/achievements';
import { WEEKLY_CHAMPION_TITLE, WEEKLY_CLOSE_SLACK_MS, isWeekKey, weekEndMs, weeklyPrize, weeklyRuleFor } from '@/config/weekly';
import { getGameDisplayTitle } from '@/config/games';
import { runMaxAgeMs } from '@/config/gameRules';
import { weeklyRankOf } from '@/lib/weekly';
import {
  ProgressError,
  bumpQuest,
  evaluateAchievements,
  grant,
  loadUserStats,
  pushNotice,
  questState,
  trackBoard,
  withProgress,
  type Ctx,
  type PendingWeeklyPrize,
  type ProgressDoc,
} from './core';

// ── Counting a finished run ─────────────────────────────────────────

export interface PlayInput {
  userId: string;
  /** Idempotency key: the same key is only ever counted once. */
  key: string;
  game: string;
  durationSec: number;
  mode: 'solo' | 'bot' | 'online';
  result?: 'win' | 'loss' | 'draw';
  /** Score that passed the anti-cheat rules (null when unknown or rejected). */
  score?: number | null;
}

function markEventJoined(p: ProgressDoc) {
  if (p.event.id && p.event.plays === 0 && p.event.gifts.length === 0 && p.event.checkins === 0) {
    p.stats.eventsJoined += 1;
  }
}

function applyPlay(p: ProgressDoc, ctx: Ctx, input: PlayInput) {
  const seconds = Math.min(Math.max(0, input.durationSec), 3 * 3600);
  let win = input.result === 'win' && input.mode !== 'solo';
  if (win && input.mode === 'bot') {
    if (p.daily.botWins >= BOT_WINS_PER_DAY) {
      win = false; // still a counted play, just not a rewarded win
    } else {
      p.daily.botWins += 1;
      if (p.daily.botWins === BOT_WINS_PER_DAY) {
        pushNotice(p, {
          kind: 'reward',
          title: 'Bot wins maxed for today',
          detail: `Wins against the bot count ${BOT_WINS_PER_DAY} times a day; online wins always count`,
          msg: { t: [{ k: 'botWinsMaxed' }], d: [{ k: 'botWinsMaxedDetail', v: { count: BOT_WINS_PER_DAY } }] },
        });
      }
    }
  }
  // The baseline taken in this same update already includes this match's User win.
  if (win && WIN_STAT_FIELDS[input.game] && !ctx.winBaselineFresh) {
    p.gameWins.set(input.game, (p.gameWins.get(input.game) ?? 0) + 1);
  }
  const score = typeof input.score === 'number' && Number.isFinite(input.score) ? input.score : null;

  // Counters
  p.daily.plays += 1;
  p.daily.seconds += seconds;
  if (!p.daily.games.includes(input.game)) p.daily.games.push(input.game);
  if (!p.weekly.games.includes(input.game)) p.weekly.games.push(input.game);
  if (!p.gamesPlayed.includes(input.game)) p.gamesPlayed.push(input.game);
  p.stats.plays += 1;
  p.stats.minutes += seconds / 60;
  if (win) {
    p.stats.wins += 1;
    p.daily.wins += 1;
    if (input.mode === 'online') p.stats.onlineWins += 1;
  }
  const hour = new Date(ctx.now + 7 * 3600000).getUTCHours();
  if (hour < 4) p.stats.nightPlays += 1;

  // XP and coins, capped per day
  let xp = input.mode === 'online' ? PLAY_REWARDS.onlineXp : input.mode === 'bot' ? PLAY_REWARDS.botXp : PLAY_REWARDS.soloXp;
  if (win) xp += input.mode === 'online' ? PLAY_REWARDS.onlineWinXp : PLAY_REWARDS.botWinXp;
  let coins = PLAY_REWARDS.coinsPerPlay + (win && input.mode === 'online' ? PLAY_REWARDS.coinsPerOnlineWin : 0);
  xp = Math.max(0, Math.min(xp, DAILY_PLAY_XP_CAP - p.daily.xp));
  coins = Math.max(0, Math.min(coins, DAILY_PLAY_COIN_CAP - p.daily.coins));
  p.daily.xp += xp;
  p.daily.coins += coins;
  grant(p, ctx, { xp, coins });

  // Seasons and game days reset at the same hour.
  const season = p.season.quests;
  season.plays += 1;
  season.seconds += seconds;
  if (win) season.wins += 1;
  season.bestDayWins = Math.max(season.bestDayWins, p.daily.wins);
  season.bestDayPlays = Math.max(season.bestDayPlays, p.daily.plays);
  if (!season.games.includes(input.game)) season.games.push(input.game);
  season.bestVariety = Math.max(season.bestVariety, p.daily.games.length);
  if (score !== null && ctx.seasonQuests.some((q) => q.kind === 'score' && q.game === input.game)) {
    season.best = Math.max(season.best, score);
  }

  // Daily quests
  for (const q of p.quests.items) {
    switch (q.kind) {
      case 'plays':
        bumpQuest(p, q, 1, 'add');
        break;
      case 'plays_game':
        if (q.game === input.game) bumpQuest(p, q, 1, 'add');
        break;
      case 'score':
        if (q.game === input.game && score !== null) bumpQuest(p, q, score, 'max');
        break;
      case 'distinct':
        bumpQuest(p, q, p.daily.games.length, 'set');
        break;
      case 'wins':
        if (win && (!q.game || q.game === input.game)) bumpQuest(p, q, 1, 'add');
        break;
      case 'minutes':
        bumpQuest(p, q, Math.floor(p.daily.seconds / 60), 'set');
        break;
    }
  }
  // Weekly quests
  for (const q of p.weekly.items) {
    if (q.kind === 'plays') bumpQuest(p, q, 1, 'add');
    else if (q.kind === 'distinct') bumpQuest(p, q, p.weekly.games.length, 'set');
    else if (q.kind === 'score' && q.game === input.game && score !== null) bumpQuest(p, q, score, 'max');
  }
  // Event
  if (ctx.event && p.event.id === ctx.event.id) {
    markEventJoined(p);
    p.event.plays += 1;
    if (input.game === ctx.event.featuredGame && score !== null && score > p.event.best) {
      p.event.best = score;
      ctx.eventDirty = true;
      trackBoard(p, `event:${ctx.event.id}`);
    }
  }
  evaluateAchievements(p, ctx);
}

/**
 * Count one finished run for a player. Idempotent on `key`; runs shorter than
 * MIN_PLAY_SECONDS (solo) are recorded but earn nothing. Never throws (rewards must not
 * break score or match saving).
 */
export async function recordPlay(input: PlayInput): Promise<boolean> {
  try {
    try {
      await GameEvent.create({ key: input.key, userId: input.userId, game: input.game });
    } catch (err) {
      if ((err as { code?: number })?.code === 11000) return false;
      throw err;
    }
    if (input.mode === 'solo' && !(input.durationSec >= MIN_PLAY_SECONDS)) return false;
    await withProgress(input.userId, (p, ctx) => applyPlay(p, ctx, input), { loadStats: true });
    return true;
  } catch (err) {
    console.error('recordPlay failed:', err);
    return false;
  }
}

/** Bonus XP for beating a personal best (score endpoint), once per run (renewed tokens share the run id). */
export async function recordPersonalBest(userId: string, runId: string, game: string): Promise<void> {
  try {
    try {
      await GameEvent.create({ key: `pb:${runId}`, userId, game });
    } catch (err) {
      if ((err as { code?: number })?.code === 11000) return;
      throw err;
    }
    await withProgress(
      userId,
      (p, ctx) => {
        grant(p, ctx, { xp: PLAY_REWARDS.personalBestXp });
        evaluateAchievements(p, ctx);
      },
      { loadStats: true },
    );
  } catch (err) {
    console.error('recordPersonalBest failed:', err);
  }
}

// ── Check-in ────────────────────────────────────────────────────────

function checkIn(p: ProgressDoc, ctx: Ctx) {
  const ci = p.checkIn;
  if (ci.lastDay === ctx.today) throw new ProgressError('Already checked in today');
  if (p.daily.plays < 1) throw new ProgressError('Finish one game today to unlock your check-in');

  const today = dayIndexFromKey(ctx.today);
  const gap = ci.lastDay ? today - dayIndexFromKey(ci.lastDay) : Infinity;
  const comeback = ci.lastDay !== '' && gap >= COMEBACK_AFTER_DAYS;
  if (gap === 1) ci.streak += 1;
  else if (Number.isFinite(gap) && gap > 1 && ci.freezes >= gap - 1) {
    ci.freezes -= gap - 1;
    ci.streak += 1;
    pushNotice(p, {
      kind: 'checkin',
      title: 'Streak saved',
      detail: `Used ${gap - 1} streak freeze${gap - 1 > 1 ? 's' : ''}`,
      msg: { t: [{ k: 'streakSaved' }], d: [{ k: 'freezesUsed', v: { count: gap - 1 } }] },
    });
  } else ci.streak = 1;
  ci.lastDay = ctx.today;
  p.stats.checkins += 1;
  p.season.quests.checkins += 1;
  p.stats.bestStreak = Math.max(p.stats.bestStreak, ci.streak);

  const reward = CHECKIN_CYCLE[(ci.streak - 1) % CHECKIN_CYCLE.length];
  const freeze = 'freeze' in reward ? reward.freeze : 0;
  grant(p, ctx, { coins: reward.coins, xp: reward.xp, freeze: ci.freezes < MAX_STREAK_FREEZES ? freeze : 0 }, {
    kind: 'checkin',
    title: `Day ${((ci.streak - 1) % 7) + 1} check-in`,
    detail: `${ci.streak}-day streak`,
    msg: { t: [{ k: 'checkinDay', v: { day: ((ci.streak - 1) % 7) + 1 } }], d: [{ k: 'streakDays', v: { count: ci.streak } }] },
  });
  if (comeback) grant(p, ctx, { coins: COMEBACK_COINS }, {
      kind: 'reward',
      title: 'Welcome back',
      detail: 'A gift for coming back',
      msg: { t: [{ k: 'welcomeBack' }], d: [{ k: 'welcomeBackDetail' }] },
    });

  const { day } = vnDateParts(ctx.now);
  if (!ci.monthDays.includes(day)) ci.monthDays.push(day);
  for (const m of MONTH_MILESTONES) {
    if (ci.monthDays.length >= m.days && !ci.milestones.includes(m.days)) {
      ci.milestones.push(m.days);
      grant(p, ctx, { coins: m.coins, cosmetic: 'cosmetic' in m ? m.cosmetic : undefined }, {
        kind: 'checkin',
        title: `${m.days} days this month`,
        detail: 'Monthly check-in milestone',
        msg: { t: [{ k: 'monthDays', v: { count: m.days } }], d: [{ k: 'monthMilestone' }] },
      });
    }
  }
  if (!p.weekly.checkinDays.includes(ctx.today)) p.weekly.checkinDays.push(ctx.today);
  for (const q of p.weekly.items) if (q.kind === 'checkins') bumpQuest(p, q, p.weekly.checkinDays.length, 'set');
  if (ctx.event && p.event.id === ctx.event.id) {
    markEventJoined(p);
    p.event.checkins += 1;
  }
  evaluateAchievements(p, ctx);
}

// ── Quests ──────────────────────────────────────────────────────────

function claimQuest(p: ProgressDoc, ctx: Ctx, scope: 'daily' | 'weekly', id: string) {
  const list = scope === 'daily' ? p.quests.items : p.weekly.items;
  const q = list.find((x) => x.id === id);
  if (!q) throw new ProgressError('Quest not found', 404);
  if (q.claimed) throw new ProgressError('Reward already claimed');
  if (q.progress < q.target) throw new ProgressError('Quest not complete yet');
  q.claimed = true;
  if (scope === 'weekly') p.season.quests.weeklyDone += 1;
  p.stats.questsDone += 1;
  grant(p, ctx, questReward(q.tier as QuestDef['tier']), {
    kind: 'quest',
    title: 'Quest reward',
    detail: describeQuest(q as QuestDef),
    msg: { t: [{ k: 'questReward' }], d: [{ q: { kind: q.kind, target: q.target, game: q.game } }] },
  });

  if (scope === 'daily') {
    p.season.quests.dailyDone += 1;
    for (const w of p.weekly.items) if (w.kind === 'daily_quests') bumpQuest(p, w, 1, 'add');
    if (ctx.event && p.event.id === ctx.event.id) p.event.dailyDone += 1;
    if (!p.quests.bonusClaimed && p.quests.items.every((x) => x.claimed)) {
      p.quests.bonusClaimed = true;
      p.season.quests.sweeps += 1;
      grant(p, ctx, DAILY_ALL_BONUS, {
        kind: 'quest',
        title: 'Daily sweep',
        detail: 'All three daily quests done',
        msg: { t: [{ k: 'dailySweep' }], d: [{ k: 'dailySweepDetail' }] },
      });
    }
  } else if (!p.weekly.chestClaimed && p.weekly.items.every((x) => x.claimed)) {
    p.weekly.chestClaimed = true;
    p.season.quests.chests += 1;
    grant(p, ctx, WEEKLY_CHEST, {
      kind: 'quest',
      title: 'Weekly chest',
      detail: 'Every weekly quest done · +1 streak freeze',
      msg: { t: [{ k: 'weeklyChest' }], d: [{ k: 'weeklyChestDetail' }] },
    });
  }
  evaluateAchievements(p, ctx);
}

function rerollDaily(p: ProgressDoc, ctx: Ctx, id: string) {
  if (p.quests.rerolled) throw new ProgressError('You already swapped a quest today');
  const idx = p.quests.items.findIndex((x) => x.id === id);
  if (idx === -1) throw new ProgressError('Quest not found', 404);
  const old = p.quests.items[idx];
  if (old.claimed || old.progress >= old.target) throw new ProgressError('Finished quests cannot be swapped');
  const next = rerollQuest(ctx.today, p.userId.toString(), old as QuestDef, p.quests.items.map((x) => x.id));
  const state = questState(next);
  // Day-wide counters carry over so a swap never erases what was already played today.
  if (next.kind === 'plays') state.progress = Math.min(next.target, p.daily.plays);
  if (next.kind === 'distinct') state.progress = Math.min(next.target, p.daily.games.length);
  if (next.kind === 'minutes') state.progress = Math.min(next.target, Math.floor(p.daily.seconds / 60));
  if (next.kind === 'wins' && !next.game) state.progress = Math.min(next.target, p.daily.wins);
  p.quests.items.splice(idx, 1, state);
  p.quests.rerolled = true;
}

// ── Season pass ─────────────────────────────────────────────────────

function claimSeasonQuest(p: ProgressDoc, ctx: Ctx, seasonId: unknown, id: unknown) {
  const q = ctx.seasonQuests.find((item) => item.id === id);
  if (!q || seasonId !== ctx.season.id) throw new ProgressError('Quest not found', 404);
  if (p.season.quests.claimed.includes(q.id)) throw new ProgressError('Reward already claimed');
  if (seasonQuestProgress(p.season, q) < q.target) throw new ProgressError('Quest not complete yet');
  p.season.quests.claimed.push(q.id);
  p.stats.questsDone += 1;
  const { kind, target, game, secondGame } = q;
  grant(p, ctx, q.reward, {
    kind: 'season',
    title: 'Season quest reward',
    msg: { t: [{ s: ctx.season.number }, { k: 'questReward' }], d: [{ q: { kind, target, game, secondGame } }] },
  });
  evaluateAchievements(p, ctx);
}

function claimSeasonTier(p: ProgressDoc, ctx: Ctx, tier: number) {
  const { season } = ctx;
  if (!Number.isInteger(tier) || tier < 1 || tier > SEASON_TIERS) throw new ProgressError('Invalid tier');
  if (tier > seasonTier(p.season.xp)) throw new ProgressError('Tier not reached yet');
  if (p.season.claimed.includes(tier)) throw new ProgressError('Tier already claimed');
  p.season.claimed.push(tier);
  const r = seasonTierReward(season.number, tier);
  grant(p, ctx, { coins: r.coins, cosmetic: r.cosmetic }, {
    kind: 'season',
    title: `${season.name} · Tier ${tier}`,
    msg: { t: [{ s: season.number }, { k: 'tier', v: { tier } }] },
  });
  evaluateAchievements(p, ctx);
}

function claimAllSeasonTiers(p: ProgressDoc, ctx: Ctx) {
  const reached = seasonTier(p.season.xp);
  let n = 0;
  for (let t = 1; t <= reached; t++) {
    if (!p.season.claimed.includes(t)) {
      claimSeasonTier(p, ctx, t);
      n++;
    }
  }
  if (!n) throw new ProgressError('Nothing to claim yet');
}

// ── Event ───────────────────────────────────────────────────────────

function eventQuestProgress(p: ProgressDoc, kind: string): number {
  if (kind === 'plays') return p.event.plays;
  if (kind === 'checkins') return p.event.checkins;
  if (kind === 'daily_quests') return p.event.dailyDone;
  return p.event.best;
}

function claimEventQuest(p: ProgressDoc, ctx: Ctx, id: string) {
  const ev = ctx.event;
  if (!ev || p.event.id !== ev.id) throw new ProgressError('No event is running');
  const q = ev.quests.find((x) => x.id === id);
  if (!q) throw new ProgressError('Event quest not found', 404);
  if (p.event.claimed.includes(id)) throw new ProgressError('Reward already claimed');
  if (eventQuestProgress(p, q.kind) < q.target) throw new ProgressError('Event quest not complete yet');
  p.event.claimed.push(id);
  grant(p, ctx, { coins: q.coins }, {
    kind: 'event',
    title: ev.name,
    detail: 'Event quest reward',
    msg: { t: [{ e: ev.id }], d: [{ k: 'eventQuestReward' }] },
  });
  if (ev.quests.every((x) => p.event.claimed.includes(x.id))) {
    grant(p, ctx, { cosmetic: THEMES[ev.theme].questTitle, xp: 200 }, {
      kind: 'event',
      title: `${ev.name} complete`,
      detail: 'Every event quest done',
      msg: { t: [{ k: 'eventComplete', e: ev.id }], d: [{ k: 'eventCompleteDetail' }] },
    });
  }
  evaluateAchievements(p, ctx);
}

function claimOpeningGift(p: ProgressDoc, ctx: Ctx, requestedDay: unknown) {
  const day = tetDay(ctx.now);
  const cosmetic = OPENING_GIFTS[day - 1];
  if (!cosmetic || day !== requestedDay) throw new ProgressError('No gift today');
  if (p.cosmetics.owned.includes(cosmetic)) throw new ProgressError("Today's gift is already open");
  grant(p, ctx, { cosmetic }, {
    kind: 'event', title: 'Lunar New Year',
    msg: { t: [{ k: 'eventGift', e: TET_ID, v: { day } }] },
  });
}

function claimEventGift(p: ProgressDoc, ctx: Ctx) {
  const ev = ctx.event;
  if (!ev || p.event.id !== ev.id) throw new ProgressError('No event is running');
  const day = eventDayNumber(ev, ctx.now);
  if (day < 1 || day > eventLength(ev)) throw new ProgressError('No gift today');
  if (p.event.gifts.includes(day)) throw new ProgressError("Today's gift is already open");
  markEventJoined(p);
  p.event.gifts.push(day);
  const giftFrame = THEMES[ev.theme].giftFrame;
  const cosmetic = ev.id === TET_ID
    ? TET_GIFT_FRAMES[day + OPENING_GIFTS.length]
    : giftFrame && ev.giftFrameDay === day ? giftFrame : undefined;
  grant(p, ctx, { coins: eventGiftCoins(ev, day), cosmetic }, {
    kind: 'event',
    title: `${ev.name} · Day ${day} gift`,
    msg: { t: [{ k: 'eventGift', e: ev.id, v: { day: ev.id === TET_ID ? day + OPENING_GIFTS.length : day } }] },
  });
  evaluateAchievements(p, ctx);
}

// ── Shop & cosmetics ────────────────────────────────────────────────

export function shopItemsFor(ctx: Ctx): string[] {
  const items = [...SHOP_PERMANENT];
  if (ctx.event) items.push(...THEMES[ctx.event.theme].shopItems);
  return items;
}

function buy(p: ProgressDoc, ctx: Ctx, itemId: string) {
  const item = getCosmetic(itemId);
  if (!item || !item.price || !shopItemsFor(ctx).includes(itemId)) throw new ProgressError('This item is not for sale right now', 404);
  if (p.cosmetics.owned.includes(itemId)) throw new ProgressError('You already own this');
  if (p.coins < item.price) throw new ProgressError('Not enough coins', 402);
  p.coins -= item.price;
  p.cosmetics.owned.push(itemId);
  pushNotice(p, {
    kind: 'reward',
    title: `Bought ${item.name}`,
    detail: `−${item.price} coins`,
    msg: { t: [{ k: 'bought', c: item.id }], d: [{ k: 'coinsSpent', v: { count: item.price } }] },
  });
  evaluateAchievements(p, ctx);
}

function equip(p: ProgressDoc, slot: unknown, itemId: unknown) {
  if (slot !== 'frame' && slot !== 'title') throw new ProgressError('Invalid slot');
  if (itemId === null || itemId === '') {
    p.cosmetics[slot] = null;
    return;
  }
  const item = typeof itemId === 'string' ? getCosmetic(itemId) : null;
  if (!item || item.kind !== slot) throw new ProgressError('Invalid item');
  if (!p.cosmetics.owned.includes(item.id)) throw new ProgressError('You do not own this item', 403);
  p.cosmetics[slot] = item.id;
}

/** Achievements a player may pin next to their name (shown to everyone). */
export const MAX_SHOWCASE_BADGES = 3;

/** showcase: pick up to MAX_SHOWCASE_BADGES unlocked achievements, in order. */
function showcase(p: ProgressDoc, ids: unknown) {
  if (!Array.isArray(ids)) throw new ProgressError('Invalid badges');
  const unlocked = new Set(p.achievements.map((a) => a.id));
  const picked: string[] = [];
  for (const id of ids) {
    if (typeof id !== 'string' || !unlocked.has(id)) throw new ProgressError('You have not unlocked that badge', 403);
    if (!picked.includes(id)) picked.push(id);
  }
  if (picked.length > MAX_SHOWCASE_BADGES) throw new ProgressError(`Pick at most ${MAX_SHOWCASE_BADGES} badges`);
  p.cosmetics.badges = picked;
}

// ── Coin continue ───────────────────────────────────────────────────

export interface ContinueResult {
  cost: number;
  used: number;
  max: number;
  nextCost: number | null;
  coins: number;
}

/** Client-reported stage, raised to what the run's age implies. */
function priceStage(game: string, rawStage: unknown, score: unknown, elapsedSec: number): number {
  const rule = CONTINUE_RULES[game];
  return Math.max(normalizeStage(rule, rawStage, score), stageFloorFromTime(rule, elapsedSec));
}

/**
 * Ceiling on per-run continue entries. Entries leave only when their run is past its maximum age
 * (`runMaxAgeMs`), never to make room: dropping a live run's entry would reset its count and let
 * it buy past `max`. The cap sits far above any realistic number of runs open at once; when every
 * slot still holds a live run, a new run's purchase is refused ("No continues left for this run",
 * already translated on the client) instead of evicting one.
 */
const MAX_RUN_ENTRIES = 32;

type RunSlots = { run?: { sessionId?: string; continues?: number } | null; runs?: { sessionId?: string; game?: string; continues?: number; at?: Date | string }[] | null };

/** Continues already bought for one run: its own entry, else the legacy single slot. */
function continuesFor(p: RunSlots, sessionId: string): number {
  const entry = p.runs?.find((r) => r.sessionId === sessionId);
  if (entry) return Math.max(0, entry.continues ?? 0);
  return p.run?.sessionId === sessionId ? Math.max(0, p.run.continues ?? 0) : 0;
}

/** Entries of other runs still inside their run maximum age (expired ones are dropped). */
function liveOtherRuns(p: ProgressDoc, sessionId: string, now: number) {
  return (p.runs ?? []).filter(
    (r) => r.sessionId !== sessionId && now - new Date(r.at).getTime() <= runMaxAgeMs(r.game),
  );
}

/** Records one more paid continue for a run; `kept` comes from liveOtherRuns (below the cap). */
function recordContinue(p: ProgressDoc, kept: ProgressDoc['runs'], sessionId: string, game: string, used: number, now: number) {
  p.runs = [...kept, { sessionId, game, continues: used + 1, at: new Date(now) }];
  // The legacy slot now lives in `runs`; clear it so it can't shadow a later run with the same id.
  if (p.run?.sessionId === sessionId) p.run = { sessionId: '', continues: 0 };
}

function useContinue(p: ProgressDoc, ctx: Ctx, sessionId: string, game: string, rawStage: unknown, score: unknown, elapsedSec: number): ContinueResult {
  const rule = CONTINUE_RULES[game];
  if (!rule) throw new ProgressError('This game has no continues');
  const used = continuesFor(p, sessionId);
  const stage = priceStage(game, rawStage, score, elapsedSec);
  const cost = continueCost(game, stage, used);
  if (cost === null) throw new ProgressError('No continues left for this run');
  if (p.coins < cost) throw new ProgressError('Not enough coins', 402);
  const now = Date.now();
  const kept = liveOtherRuns(p, sessionId, now);
  // Every slot holds another live run: refuse rather than evict one (see MAX_RUN_ENTRIES).
  if (kept.length >= MAX_RUN_ENTRIES) throw new ProgressError('No continues left for this run');
  p.coins -= cost;
  recordContinue(p, kept, sessionId, game, used, now);
  p.stats.continues += 1;
  evaluateAchievements(p, ctx);
  return { cost, used: used + 1, max: rule.max, nextCost: continueCost(game, stage, used + 1), coins: p.coins };
}

/** Price quote for the next continue in a run (read-only). */
export function quoteContinue(p: ProgressDoc, sessionId: string, game: string, rawStage: unknown, score: unknown, elapsedSec: number) {
  const rule = CONTINUE_RULES[game];
  if (!rule) return null;
  const used = continuesFor(p, sessionId);
  const stage = priceStage(game, rawStage, score, elapsedSec);
  const full = liveOtherRuns(p, sessionId, Date.now()).length >= MAX_RUN_ENTRIES;
  return { cost: full ? null : continueCost(game, stage, used), used, max: rule.max, stage, stageLabel: rule.stageLabel, coins: p.coins };
}

/**
 * Coin continues an account bought for one run (`PlayerProgress.runs`, keyed by the run id that
 * /api/progress/continue records; the legacy `run` slot is the fallback). The replay verifiers
 * accept no more revives than this.
 */
export async function paidContinues(userId: string, runId: string): Promise<number> {
  const doc = await PlayerProgress.findOne({ userId }).select('run runs').lean<RunSlots>();
  return doc ? continuesFor(doc, runId) : 0;
}

// ── Leaderboard settlement ──────────────────────────────────────────

function boardInfo(board: string): { end: number; label: string; championTitle?: string } | null {
  const [kind, id] = board.split(':');
  if (kind === 'weekly') {
    if (!isWeekKey(id)) return null;
    const [, m, d] = id.split('-').map(Number);
    const date = new Date(Date.UTC(2000, m - 1, d)).toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short' });
    // Settled after the close slack, when no attempt can still change the ranks.
    return {
      end: weekEndMs(id) + WEEKLY_CLOSE_SLACK_MS,
      label: `Weekly ${getGameDisplayTitle(weeklyRuleFor(id).id)} · week of ${date}`,
      championTitle: WEEKLY_CHAMPION_TITLE,
    };
  }
  if (kind === 'season') {
    const n = Number(id?.slice(1));
    if (!Number.isInteger(n) || n < 1) return null;
    const s = seasonByNumber(n);
    return { end: s.end, label: s.name, championTitle: `s${n}-champion` };
  }
  if (kind === 'event') {
    const ev = getEventById(id ?? '');
    if (!ev) return null;
    return { end: ev.end, label: `${ev.name} ${new Date(ev.start + 7 * 3600000).getUTCFullYear()}` };
  }
  return null;
}

/** Final place on a season or event board (BoardScore) and its reward. */
async function boardPlace(board: string, userId: ProgressDoc['userId']) {
  const mine = await BoardScore.findOne({ board, userId }).lean();
  if (!mine || !(mine.value > 0)) return null;
  // Suspended accounts neither place nor count ahead (the public board hides them too); read
  // from the database, not the cached list, because prizes depend on it.
  const banned = await User.find({ banned: true }).distinct('_id');
  if (banned.some((id) => String(id) === String(userId))) return null;
  const ahead = await BoardScore.countDocuments({
    board,
    userId: { $nin: banned },
    $or: [{ value: { $gt: mine.value } }, { value: mine.value, updatedAt: { $lt: mine.updatedAt } }],
  });
  const rank = ahead + 1;
  const reward = rankReward(rank);
  return reward ? { rank, reward } : null;
}

/** Final place on a Weekly Tournament board (WeeklyEntry, src/lib/weekly.ts) and its prize. */
async function weeklyPlace(board: string, userId: string) {
  const rank = await weeklyRankOf(board.slice('weekly:'.length), userId);
  const prize = rank ? weeklyPrize(rank) : null;
  return rank && prize ? { rank, reward: { coins: prize.coins, trophy: prize.trophy }, title: prize.title } : null;
}

const isWeeklyBoard = (board: string) => board.startsWith('weekly:');

/**
 * Closed Weekly Tournament boards the player placed on, kept for them to claim on /rewards
 * (`claimWeekly`). A closed board without a place (no ranked attempt, suspended) is settled
 * with nothing to claim.
 */
async function collectWeeklyPrizes(p: ProgressDoc, ctx: Ctx) {
  const pending: PendingWeeklyPrize[] = [];
  for (const board of p.boards) {
    if (!isWeeklyBoard(board) || p.settled.includes(board)) continue;
    const info = boardInfo(board);
    if (!info) {
      p.settled.push(board);
      continue;
    }
    if (info.end > ctx.now) continue;
    const placed = await weeklyPlace(board, String(p.userId));
    if (!placed) {
      p.settled.push(board);
      continue;
    }
    pending.push({
      board,
      week: board.slice('weekly:'.length),
      label: info.label,
      rank: placed.rank,
      coins: placed.reward.coins,
      title: Boolean(placed.title),
      trophy: placed.reward.trophy,
    });
  }
  ctx.weeklyPrizes = pending;
}

/** Claim a closed week's prize: coins, plus the trophy and the champion title when earned. */
async function claimWeekly(p: ProgressDoc, ctx: Ctx, board: string) {
  if (!isWeeklyBoard(board) || !p.boards.includes(board)) throw new ProgressError('No prize for that week', 404);
  if (p.settled.includes(board)) throw new ProgressError('Prize already claimed');
  const info = boardInfo(board);
  if (!info) throw new ProgressError('No prize for that week', 404);
  if (info.end > ctx.now) throw new ProgressError('This week has not closed yet');
  const placed = await weeklyPlace(board, String(p.userId));
  p.settled.push(board);
  if (!placed) throw new ProgressError('No prize for that week', 404);
  const { rank, reward } = placed;
  if (reward.trophy) p.trophies.push({ board, label: info.label, rank, at: new Date() });
  grant(
    p,
    ctx,
    { coins: reward.coins, cosmetic: placed.title ? info.championTitle : undefined },
    {
      kind: 'trophy',
      title: `${info.label} · #${rank}`,
      detail: 'Weekly Tournament prize',
      msg: { t: [{ b: board }, { k: 'rank', v: { rank } }], d: [{ k: 'weeklyPrize' }] },
    },
  );
  const frame = rank === 1 && championFrame(board.slice('weekly:'.length));
  if (frame) grant(p, ctx, { cosmetic: frame });
  return { rank, coins: reward.coins };
}

/** Final ranks for season and event boards that have ended: rewards, trophies, champion titles.
 *  Weekly boards are claimed instead (`claimWeekly`). */
async function settleBoards(p: ProgressDoc, ctx: Ctx) {
  for (const board of p.boards) {
    if (p.settled.includes(board) || isWeeklyBoard(board)) continue;
    const info = boardInfo(board);
    if (!info) {
      p.settled.push(board);
      continue;
    }
    if (info.end > ctx.now) continue;
    p.settled.push(board);
    const placed = await boardPlace(board, p.userId);
    if (!placed) continue;
    const { rank, reward } = placed;
    if (reward.trophy) p.trophies.push({ board, label: info.label, rank, at: new Date() });
    grant(
      p,
      ctx,
      { coins: reward.coins, cosmetic: rank === 1 ? info.championTitle : undefined },
      {
        kind: 'trophy',
        title: `${info.label} · #${rank}`,
        detail: 'Final leaderboard reward',
        msg: { t: [{ b: board }, { k: 'rank', v: { rank } }], d: [{ k: 'finalReward' }] },
      },
    );
  }
}

// ── Public entry points ─────────────────────────────────────────────

export type ProgressAction =
  | { action: 'checkin' }
  | { action: 'claimQuest'; scope: 'daily' | 'weekly'; id: string }
  | { action: 'reroll'; id: string }
  | { action: 'claimSeason'; seasonId?: string; tier?: number }
  | { action: 'claimSeasonQuest'; seasonId: string; id: string }
  | { action: 'claimEventQuest'; id: string; eventId?: string }
  | { action: 'claimOpeningGift'; day: number }
  | { action: 'claimEventGift'; eventId?: string; day?: number }
  | { action: 'claimWeekly'; board: string }
  | { action: 'buy'; id: string }
  | { action: 'equip'; slot: 'frame' | 'title'; id: string | null }
  | { action: 'showcase'; ids: string[] }
  | { action: 'ackNotices'; upTo?: number };

export async function runAction(userId: string, body: Record<string, unknown>) {
  const apply = async (p: ProgressDoc, ctx: Ctx) => {
    // A click in a stale tab must not claim a different event's gift or quest.
    if ((body.action === 'claimEventGift' || body.action === 'claimEventQuest') &&
      body.eventId !== undefined && body.eventId !== ctx.event?.id) throw new ProgressError('No event is running');
    switch (body.action) {
      case 'claimOpeningGift':
        return claimOpeningGift(p, ctx, body.day);
      case 'checkin':
        return checkIn(p, ctx);
      case 'claimQuest':
        return claimQuest(p, ctx, body.scope === 'weekly' ? 'weekly' : 'daily', String(body.id ?? ''));
      case 'reroll':
        return rerollDaily(p, ctx, String(body.id ?? ''));
      case 'claimSeasonQuest':
        return claimSeasonQuest(p, ctx, body.seasonId, body.id);
      case 'claimSeason':
        if (body.seasonId !== undefined && body.seasonId !== ctx.season.id) throw new ProgressError('Invalid tier');
        return typeof body.tier === 'number' ? claimSeasonTier(p, ctx, body.tier) : claimAllSeasonTiers(p, ctx);
      case 'claimEventQuest':
        return claimEventQuest(p, ctx, String(body.id ?? ''));
      case 'claimEventGift':
        if (ctx.event && body.day !== undefined && body.day !== eventDayNumber(ctx.event, ctx.now)) {
          throw new ProgressError('No gift today');
        }
        return claimEventGift(p, ctx);
      case 'claimWeekly':
        return claimWeekly(p, ctx, String(body.board ?? ''));
      case 'buy':
        return buy(p, ctx, String(body.id ?? ''));
      case 'equip':
        return equip(p, body.slot, body.id ?? null);
      case 'showcase':
        return showcase(p, body.ids);
      case 'ackNotices': {
        const upTo = Number(body.upTo);
        if (!Number.isFinite(upTo)) p.notices.splice(0, p.notices.length);
        else p.notices = p.notices.filter((n) => new Date(n.at).getTime() > upTo);
        return;
      }
      default:
        throw new ProgressError('Unknown action');
    }
  };
  return withProgress(
    userId,
    async (p, ctx) => {
      const result = await apply(p, ctx);
      // The reply carries the whole progress: keep the unclaimed weekly prizes in it.
      await collectWeeklyPrizes(p, ctx);
      return result;
    },
    { loadStats: true },
  );
}

/** Load for display: also unlocks retroactive achievements and settles finished boards. */
export async function loadProgress(userId: string) {
  const loaded = await loadUserStats(userId);
  if (!loaded) throw new ProgressError('Account not found', 404);
  return withProgress(
    userId,
    async (p, ctx) => {
      evaluateAchievements(p, ctx);
      await settleBoards(p, ctx);
      await collectWeeklyPrizes(p, ctx);
    },
    { userStats: loaded.stats, username: loaded.username },
  );
}

export async function spendContinue(userId: string, sessionId: string, game: string, stage: unknown, score: unknown, elapsedSec: number) {
  return withProgress(userId, (p, ctx) => useContinue(p, ctx, sessionId, game, stage, score, elapsedSec), { loadStats: true });
}

export { vnDayKey };
