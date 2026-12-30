/**
 * Daily and weekly quests. Every quest is generated from a seed (the Vietnam day or week),
 * so all players share the same board, and is checked only against what the server can
 * verify: counted runs, wins against the bot or online rivals, minutes played and scores
 * that passed the anti-cheat rules.
 */

import { gameAvailable } from '@/config/tet2027';
import { GAMES, GAME_MODES } from '@/config/games';
import { seededRandom } from '@/lib/vnTime';
import { QUEST_REWARDS, WEEKLY_QUEST_REWARD } from './rewards';

export type QuestKind =
  | 'plays' // finish N counted runs of any game
  | 'plays_game' // finish N runs of one game
  | 'score' // reach a score in one run of one game
  | 'distinct' // play N different games
  | 'wins' // win N matches against the bot or an online rival
  | 'minutes' // play N minutes in total
  | 'daily_quests' // weekly: complete N daily quests
  | 'checkins'; // weekly: check in on N days

export type QuestTier = 'easy' | 'medium' | 'hard' | 'weekly';

export interface QuestDef {
  id: string;
  kind: QuestKind;
  tier: QuestTier;
  target: number;
  game?: string;
  featured?: boolean;
}

/** One-run score thresholds [easy, medium, hard] for score-ranked games. */
export const SCORE_TARGETS: Record<string, [number, number, number]> = {
  flappybird: [5, 15, 25],
  trex: [15, 30, 40],
  '2048': [1000, 4000, 10000],
  neonsnake: [50, 120, 200],
  blockdrop: [800, 2500, 6000],
  eggpop: [200, 600, 1500],
  brickbreaker: [500, 2000, 5000],
  spaceinvaders: [1000, 2500, 3500],
  typecomet: [1500, 6000, 15000],
  tankbattle: [3000, 8000, 15000],
  mazemuncher: [1500, 5000, 12000],
  latticeburst: [800, 2000, 3000],
  line98: [100, 250, 600],
  pikachu: [2000, 6000, 15000],
  aimtrainer: [20, 35, 50],
  nonogram: [300, 800, 1500],
  tettreats: [500, 900, 1800],
  goattrails: [900, 1050, 1150],
};

export const SCORE_QUEST_GAMES = Object.keys(SCORE_TARGETS);

/** Games a player can always play alone (solo or against the bot). */
export const SOLO_PLAYABLE = GAMES.filter((g) => {
  const modes = GAME_MODES[g.id] ?? [];
  return modes.includes('solo') || modes.includes('bot');
}).map((g) => g.id);

/** Games with a bot mode, where "win a match" is always reachable. */
export const BOT_GAMES_FOR_QUESTS = GAMES.filter((g) => (GAME_MODES[g.id] ?? []).includes('bot')).map((g) => g.id);

export function gameTitle(id?: string): string {
  if (!id) return '';
  return GAMES.find((g) => g.id === id)?.title ?? id;
}

// Use the quest seed's date, so all players (including rerolls) see the same pool.
function available(ids: string[], key: string) {
  const at = Date.parse(`${key}T00:00:00+07:00`);
  return ids.filter((id) => gameAvailable(id, at));
}

function pick<T>(rand: () => number, list: readonly T[]): T {
  return list[Math.floor(rand() * list.length) % list.length];
}

/**
 * Featured game of the day (the home page's daily challenge = today's hard quest).
 * Rotates through solo-playable games by day index so it never repeats two days running.
 */
export function dailyFeaturedGame(dayKey: string): string {
  const [y, m, d] = dayKey.split('-').map(Number);
  const idx = Math.floor(Date.UTC(y, m - 1, d) / 86400000);
  const games = available(SOLO_PLAYABLE, dayKey);
  return games[idx % games.length];
}

function featuredQuest(dayKey: string): QuestDef {
  const game = dailyFeaturedGame(dayKey);
  if (SCORE_TARGETS[game]) {
    return { id: `d-feat-${game}`, kind: 'score', tier: 'hard', game, target: SCORE_TARGETS[game][1], featured: true };
  }
  if (BOT_GAMES_FOR_QUESTS.includes(game)) {
    return { id: `d-feat-${game}`, kind: 'wins', tier: 'hard', game, target: 1, featured: true };
  }
  return { id: `d-feat-${game}`, kind: 'plays_game', tier: 'hard', game, target: 2, featured: true };
}

function easyQuest(rand: () => number, dayKey: string): QuestDef {
  const roll = rand();
  if (roll < 0.4) return { id: 'd-plays-3', kind: 'plays', tier: 'easy', target: 3 };
  if (roll < 0.7) {
    const game = pick(rand, available(SOLO_PLAYABLE, dayKey));
    return { id: `d-pg-${game}`, kind: 'plays_game', tier: 'easy', game, target: 1 };
  }
  return { id: 'd-min-10', kind: 'minutes', tier: 'easy', target: 10 };
}

function mediumQuest(rand: () => number, dayKey: string, avoid?: string): QuestDef {
  const roll = rand();
  if (roll < 0.5) {
    const options = available(SCORE_QUEST_GAMES, dayKey).filter((g) => g !== avoid);
    const game = pick(rand, options);
    return { id: `d-sc-${game}`, kind: 'score', tier: 'medium', game, target: SCORE_TARGETS[game][0] };
  }
  if (roll < 0.8) return { id: 'd-distinct-3', kind: 'distinct', tier: 'medium', target: 3 };
  return { id: 'd-plays-6', kind: 'plays', tier: 'medium', target: 6 };
}

/** The three daily quests for a Vietnam day: easy, medium, and the featured hard one. */
export function dailyQuests(dayKey: string): QuestDef[] {
  const rand = seededRandom(`daily:${dayKey}`);
  const hard = featuredQuest(dayKey);
  return [easyQuest(rand, dayKey), mediumQuest(rand, dayKey, hard.game), hard];
}

/** A replacement quest of the same tier (one reroll per day, seeded per player). */
export function rerollQuest(dayKey: string, userId: string, old: QuestDef, taken: string[]): QuestDef {
  const rand = seededRandom(`reroll:${dayKey}:${userId}:${old.id}`);
  for (let i = 0; i < 12; i++) {
    let q: QuestDef;
    if (old.tier === 'easy') q = easyQuest(rand, dayKey);
    else if (old.tier === 'medium') q = mediumQuest(rand, dayKey);
    else {
      const game = pick(rand, available(SCORE_QUEST_GAMES, dayKey));
      q = rand() < 0.75
        ? { id: `d-rr-${game}`, kind: 'score', tier: 'hard', game, target: SCORE_TARGETS[game][1] }
        : { id: 'd-rr-wins', kind: 'wins', tier: 'hard', target: 1 };
    }
    if (q.id !== old.id && !taken.includes(q.id)) return q;
  }
  return { id: `d-plays-${old.tier}-alt`, kind: 'plays', tier: old.tier, target: old.tier === 'easy' ? 2 : old.tier === 'medium' ? 5 : 8 };
}

/** Five weekly quests for a Vietnam week (Monday key). */
export function weeklyQuests(weekKey: string): QuestDef[] {
  const rand = seededRandom(`weekly:${weekKey}`);
  const game = pick(rand, available(SCORE_QUEST_GAMES, weekKey));
  return [
    { id: 'w-plays-25', kind: 'plays', tier: 'weekly', target: 25 },
    { id: 'w-distinct-8', kind: 'distinct', tier: 'weekly', target: 8 },
    { id: 'w-daily-10', kind: 'daily_quests', tier: 'weekly', target: 10 },
    { id: 'w-checkins-5', kind: 'checkins', tier: 'weekly', target: 5 },
    { id: `w-sc-${game}`, kind: 'score', tier: 'weekly', game, target: SCORE_TARGETS[game][2] },
  ];
}

export function questReward(tier: QuestTier) {
  return tier === 'weekly' ? WEEKLY_QUEST_REWARD : QUEST_REWARDS[tier];
}

/** English description shown on the quest card. */
export function describeQuest(q: { kind: QuestKind; target: number; game?: string }): string {
  const t = q.target.toLocaleString('en-US');
  const g = gameTitle(q.game);
  switch (q.kind) {
    case 'plays':
      return `Finish ${t} games`;
    case 'plays_game':
      return q.target === 1 ? `Play a round of ${g}` : `Play ${t} rounds of ${g}`;
    case 'score':
      return `Score ${t}+ in one run of ${g}`;
    case 'distinct':
      return `Play ${t} different games`;
    case 'wins':
      return g ? `Win a match of ${g} (bot or online)` : `Win ${t === '1' ? 'a match' : `${t} matches`} against the bot or a rival`;
    case 'minutes':
      return `Play for ${t} minutes`;
    case 'daily_quests':
      return `Complete ${t} daily quests`;
    case 'checkins':
      return `Check in on ${t} days`;
  }
}
