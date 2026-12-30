/**
 * Shapes a PlayerProgress document for the client (src/types/progress.ts mirrors this).
 */

import { nextVnReset, nextVnWeekStart, vnDateParts } from '@/lib/vnTime';
import { CHECKIN_CYCLE, MONTH_MILESTONES, levelFromXp, QUEST_REWARDS, WEEKLY_QUEST_REWARD, DAILY_ALL_BONUS, WEEKLY_CHEST } from '@/config/progression/rewards';
import { describeQuest, gameTitle, type QuestDef } from '@/config/progression/quests';
import { achievementCollection } from './achievementRules';
import { achievementProgress } from '@/config/progression/achievements';
import { SEASON_TIERS, SEASON_XP_PER_TIER, seasonTier, seasonTierReward } from '@/config/progression/seasons';
import { gameAvailable, OPENING_GIFTS, tetDay, TET_ID } from '@/config/tet2027';
import { THEMES, eventDayNumber, eventGiftCoins, eventLength } from '@/config/progression/events';
import { getCosmetic } from '@/config/progression/cosmetics';
import { statMap, type Ctx, type ProgressDoc } from './core';
import { shopItemsFor } from './actions';
import { seasonQuestProgress } from './seasonQuests';
import type { ProgressText } from '@/i18n/progressText';

function quest(q: ProgressDoc['quests']['items'][number], text: ProgressText) {
  const reward = q.tier === 'weekly' ? WEEKLY_QUEST_REWARD : QUEST_REWARDS[q.tier as keyof typeof QUEST_REWARDS];
  return {
    id: q.id,
    kind: q.kind,
    tier: q.tier,
    target: q.target,
    progress: q.progress,
    claimed: q.claimed,
    game: q.game ?? null,
    gameTitle: q.game ? gameTitle(q.game) : null,
    featured: Boolean(q.featured),
    description: text.quest(q, describeQuest(q as QuestDef)),
    reward,
  };
}

/** `text` puts names and lines in the request's interface language (getProgressText). */
export function toClientProgress(p: ProgressDoc, ctx: Ctx, opts: { hasPin: boolean }, text: ProgressText) {
  const lv = levelFromXp(p.xp);
  const { season } = ctx;
  const stats = statMap(p, ctx);
  const unlocked = new Map(p.achievements.map((a) => [a.id, a.at]));
  const ev = ctx.event;
  const springDay = tetDay(ctx.now);
  const { day, daysInMonth } = vnDateParts(ctx.now);
  const streak = p.checkIn.streak;
  const checkedInToday = p.checkIn.lastDay === ctx.today;
  // Position in the 7-day cycle of today's (or the next) check-in reward
  const nextStreak = checkedInToday ? streak : streak + 1;

  return {
    hasPin: opts.hasPin,
    level: lv.level,
    xp: p.xp,
    xpInto: lv.into,
    xpNeed: lv.need,
    coins: p.coins,
    lifetimeCoins: p.lifetimeCoins,
    stats: {
      plays: p.stats.plays,
      wins: p.stats.wins,
      onlineWins: p.stats.onlineWins,
      minutes: Math.floor(p.stats.minutes),
      questsDone: p.stats.questsDone,
      continues: p.stats.continues,
      checkins: p.stats.checkins,
      bestStreak: p.stats.bestStreak,
      distinctGames: p.gamesPlayed.length,
    },
    today: {
      day: ctx.today,
      plays: p.daily.plays,
      xpFromPlays: p.daily.xp,
      coinsFromPlays: p.daily.coins,
      resetAt: nextVnReset(ctx.now),
    },
    checkIn: {
      streak,
      freezes: p.checkIn.freezes,
      checkedInToday,
      canCheckIn: !checkedInToday && p.daily.plays > 0,
      cycleDay: ((Math.max(1, nextStreak) - 1) % 7) + 1,
      cycle: CHECKIN_CYCLE.map((c) => ({ coins: c.coins, xp: c.xp, freeze: 'freeze' in c ? c.freeze : 0 })),
      monthDays: [...p.checkIn.monthDays].sort((a, b) => a - b),
      dayOfMonth: day,
      daysInMonth,
      milestones: MONTH_MILESTONES.map((m) => ({
        days: m.days,
        coins: m.coins,
        cosmetic: 'cosmetic' in m ? text.cosmetic(m.cosmetic) : null,
        reached: p.checkIn.milestones.includes(m.days),
      })),
    },
    daily: {
      items: p.quests.items.map((q) => quest(q, text)),
      rerolled: p.quests.rerolled,
      bonusClaimed: p.quests.bonusClaimed,
      bonus: DAILY_ALL_BONUS,
    },
    weekly: {
      items: p.weekly.items.map((q) => quest(q, text)),
      chestClaimed: p.weekly.chestClaimed,
      chest: WEEKLY_CHEST,
      resetAt: nextVnWeekStart(ctx.now),
    },
    achievements: achievementCollection(season.number, unlocked.keys()).filter((a) => !a.game || gameAvailable(a.game, ctx.now)).map((a, i) => {
      const at = unlocked.get(a.id);
      const hidden = a.secret && !at;
      return {
        id: hidden ? `locked-${i}` : a.id,
        season: a.season ?? null,
        name: hidden ? text.secretName() : text.achievementName(a.id),
        description: hidden ? text.secretHint(a.id) : text.achievementDescription(a.id),
        tier: a.tier,
        game: hidden ? null : a.game ?? null,
        unlockedAt: at ? new Date(at).getTime() : null,
        progress: at ? 1 : hidden ? 0 : achievementProgress(a, stats),
      };
    }),
    season: {
      id: season.id,
      number: season.number,
      name: text.season(season.number),
      start: season.start,
      end: season.end,
      xp: p.season.xp,
      tier: seasonTier(p.season.xp),
      xpPerTier: SEASON_XP_PER_TIER,
      quests: ctx.seasonQuests.map((q) => {
        const progress = Math.min(q.target, seasonQuestProgress(p.season, q));
        const claimed = p.season.quests.claimed.includes(q.id);
        if (q.clue && !claimed && progress < q.target) {
          return { id: q.id, locked: true as const, secret: true, clue: q.clue };
        }
        return {
          id: q.id,
          locked: false as const,
          secret: Boolean(q.clue),
          description: text.quest(q),
          progress,
          target: q.target,
          game: q.kind === 'score' ? q.game : undefined,
          claimed,
          reward: q.reward,
        };
      }),
      tiers: Array.from({ length: SEASON_TIERS }, (_, i) => {
        const r = seasonTierReward(season.number, i + 1);
        return { tier: i + 1, coins: r.coins, cosmetic: r.cosmetic ? text.cosmetic(r.cosmetic) : null, claimed: p.season.claimed.includes(i + 1) };
      }),
    },
    tet: springDay ? {
      day: springDay,
      opened: [
        ...OPENING_GIFTS.flatMap((id, i) => p.cosmetics.owned.includes(id) ? [i + 1] : []),
        ...(ev?.id === TET_ID ? p.event.gifts.map((d) => d + OPENING_GIFTS.length) : []),
      ],
    } : null,
    event: ev
      ? {
          id: ev.id,
          theme: ev.theme,
          name: text.eventName(ev),
          tagline: text.eventTagline(ev),
          start: ev.start,
          end: ev.end,
          day: eventDayNumber(ev, ctx.now),
          length: eventLength(ev),
          featuredGame: ev.featuredGame,
          featuredTitle: gameTitle(ev.featuredGame),
          featuredTarget: ev.featuredTarget,
          best: p.event.best,
          giftsOpened: p.event.gifts,
          giftToday: eventGiftCoins(ev, eventDayNumber(ev, ctx.now)),
          giftFrameDay: ev.giftFrameDay ?? null,
          giftFrame: THEMES[ev.theme].giftFrame ? text.cosmetic(THEMES[ev.theme].giftFrame) : null,
          questTitle: text.cosmetic(THEMES[ev.theme].questTitle),
          quests: ev.quests.map((q) => {
            const progress = q.kind === 'plays' ? p.event.plays : q.kind === 'checkins' ? p.event.checkins : q.kind === 'daily_quests' ? p.event.dailyDone : p.event.best;
            const english =
              q.kind === 'plays'
                ? `Finish ${q.target} games during the event`
                : q.kind === 'checkins'
                ? `Check in on ${q.target} event days`
                : q.kind === 'daily_quests'
                ? `Complete ${q.target} daily quests during the event`
                : `Score ${q.target.toLocaleString('en-US')}+ in ${gameTitle(ev.featuredGame)}`;
            const description = text.eventQuest(q, ev.featuredGame, english);
            return { id: q.id, description, target: q.target, progress: Math.min(progress, q.target), coins: q.coins, claimed: p.event.claimed.includes(q.id) };
          }),
        }
      : null,
    shop: shopItemsFor(ctx)
      .map((id) => getCosmetic(id))
      .filter((c): c is NonNullable<typeof c> => Boolean(c))
      .map((c) => ({ ...c, name: text.cosmetic(c.id) ?? c.name, owned: p.cosmetics.owned.includes(c.id) })),
    cosmetics: {
      owned: p.cosmetics.owned
        .map((id) => getCosmetic(id))
        .filter((c): c is NonNullable<typeof c> => Boolean(c))
        .map((c) => ({ ...c, name: text.cosmetic(c.id) ?? c.name })),
      frame: p.cosmetics.frame,
      title: p.cosmetics.title,
      badges: showcaseOf(p),
    },
    trophies: p.trophies.map((t) => ({ board: t.board, label: text.board(t.board, t.label), rank: t.rank, at: new Date(t.at).getTime() })),
    /** Closed Weekly Tournament prizes to claim on /rewards. */
    weeklyPrizes: (ctx.weeklyPrizes ?? []).map((w) => ({ ...w, label: text.board(w.board, w.label) })),
    notices: p.notices.map((n) => {
      const line = n.msg?.t?.length ? text.notice(n.msg) : { title: n.title, detail: n.detail ?? null };
      return { kind: n.kind, title: line.title, detail: line.detail, coins: n.coins ?? 0, xp: n.xp ?? 0, at: new Date(n.at).getTime() };
    }),
  };
}

export type ClientProgress = ReturnType<typeof toClientProgress>;

/** Pinned badges that are still unlocked achievements (older documents have none). */
export function showcaseOf(p: Pick<ProgressDoc, 'cosmetics' | 'achievements'>): string[] {
  const unlocked = new Set(p.achievements.map((a) => a.id));
  return (p.cosmetics.badges ?? []).filter((id) => unlocked.has(id));
}

/** Public slice shown on a player's profile. */
export function toPublicProgress(p: ProgressDoc, text: ProgressText) {
  const lv = levelFromXp(p.xp);
  return {
    level: lv.level,
    frame: p.cosmetics.frame,
    title: p.cosmetics.title ? text.cosmetic(p.cosmetics.title) : null,
    badges: showcaseOf(p),
    streak: p.checkIn.streak,
    bestStreak: p.stats.bestStreak,
    achievements: p.achievements.map((a) => ({
      id: a.id, at: new Date(a.at).getTime(),
      description: text.badgeCaption(a.id),
    })),
    trophies: p.trophies.map((t) => ({ label: text.board(t.board, t.label), rank: t.rank })),
  };
}
