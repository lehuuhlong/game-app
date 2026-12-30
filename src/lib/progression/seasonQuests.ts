/** Server-side objectives. Only send a locked secret's slot and clue to players. */
import { SCORE_TARGETS } from '@/config/progression/quests';
import type { SeasonInfo } from '@/config/progression/seasons';
import { vnDayStartMs } from '@/lib/vnTime';
import type { IPlayerProgress, ISeasonQuests } from '@/models/PlayerProgress';

type Goal = 'plays' | 'distinct' | 'checkins' | 'daily_claims' | 'weekly_claims' | 'minutes' | 'wins';
type Secret = 'day_variety' | 'day_wins' | 'day_plays' | 'sweeps' | 'week_chests';
// These tags are the only clue identifiers sent before discovery.
const HINTS = {
  day_variety: 'journey', day_wins: 'podium', day_plays: 'encore', sweeps: 'stamps', week_chests: 'key',
} as const;
type PairClue = 'spring' | 'tiles' | 'blocks' | 'comet' | 'chase';

export interface SeasonQuest {
  id: string;
  kind: Goal | Secret | 'score' | 'season_xp' | 'pair';
  target: number;
  game?: string;
  secondGame?: string;
  clue?: (typeof HINTS)[Secret] | PairClue;
  reward: { coins: number; xp: number };
}

interface Plan {
  goals: [[Goal, number], [Goal, number], [Goal, number], [Goal, number]];
  spotlight: string;
  xp: number;
  secrets: [[Secret, number], [Secret, number]];
  pair: [string, string, PairClue];
}

// The launch season straddles 2026/27. Subsequent years repeat the four quarterly lineups.
const LAUNCH: Plan = {
  goals: [['plays', 50], ['distinct', 10], ['checkins', 14], ['daily_claims', 24]],
  spotlight: '2048', xp: 3500,
  secrets: [['day_variety', 5], ['sweeps', 3]],
  pair: ['tettreats', 'goattrails', 'spring'],
};

const QUARTERS: Plan[] = [
  { // March
    goals: [['plays', 60], ['distinct', 12], ['wins', 12], ['weekly_claims', 10]],
    spotlight: 'eggpop', xp: 3750,
    secrets: [['day_wins', 3], ['week_chests', 1]],
    pair: ['pikachu', 'line98', 'tiles'],
  },
  { // June
    goals: [['plays', 75], ['minutes', 180], ['checkins', 18], ['daily_claims', 30]],
    spotlight: 'neonsnake', xp: 4000,
    secrets: [['day_variety', 6], ['day_plays', 10]],
    pair: ['brickbreaker', 'blockdrop', 'blocks'],
  },
  { // September
    goals: [['distinct', 14], ['wins', 15], ['checkins', 16], ['weekly_claims', 12]],
    spotlight: 'latticeburst', xp: 4250,
    secrets: [['day_plays', 12], ['sweeps', 4]],
    pair: ['typecomet', 'aimtrainer', 'comet'],
  },
  { // December
    goals: [['plays', 80], ['minutes', 200], ['checkins', 20], ['daily_claims', 36]],
    spotlight: 'flappybird', xp: 4500,
    secrets: [['day_wins', 4], ['week_chests', 2]],
    pair: ['trex', 'mazemuncher', 'chase'],
  },
];

export function seasonQuests(number: number): SeasonQuest[] {
  const plan = number === 1 ? LAUNCH : QUARTERS[(number - 2) % QUARTERS.length];
  const [a, b, c, d] = plan.goals;
  const [first, second] = plan.secrets;
  const [game, secondGame, clue] = plan.pair;
  return [
    { id: 'q1', kind: a[0], target: a[1], reward: { coins: 90, xp: 80 } },
    { id: 'q2', kind: b[0], target: b[1], reward: { coins: 100, xp: 90 } },
    { id: 'q3', kind: 'score', game: plan.spotlight, target: SCORE_TARGETS[plan.spotlight][1], reward: { coins: 120, xp: 100 } },
    { id: 'q4', kind: c[0], target: c[1], reward: { coins: 150, xp: 120 } },
    { id: 'q5', kind: d[0], target: d[1], reward: { coins: 160, xp: 140 } },
    { id: 'q6', kind: 'season_xp', target: plan.xp, reward: { coins: 200, xp: 0 } },
    { id: 'h1', kind: first[0], clue: HINTS[first[0]], target: first[1], reward: { coins: 100, xp: 80 } },
    { id: 'h2', kind: second[0], clue: HINTS[second[0]], target: second[1], reward: { coins: 150, xp: 100 } },
    { id: 'h3', kind: 'pair', game, secondGame, clue, target: 2, reward: { coins: 180, xp: 120 } },
  ];
}

/** On rollout, recover only counters whose time window falls inside this season.
 * GameEvent also contains excluded runs and personal-best markers, so it cannot be replayed. */
export function initialSeasonQuests(p: IPlayerProgress, season: SeasonInfo): ISeasonQuests {
  const day = vnDayStartMs(p.daily.day) >= season.start;
  const week = vnDayStartMs(p.weekly.week) >= season.start;
  const month = vnDayStartMs(`${p.checkIn.month}-01`) >= season.start;
  const todayGames = day ? [...p.daily.games] : [];
  const todayClaims = day ? p.quests.items.filter((q) => q.claimed).length : 0;
  const weeklyClaims = week ? p.weekly.items.find((q) => q.kind === 'daily_quests')?.progress ?? 0 : 0;
  return {
    plays: Math.max(day ? p.daily.plays : 0, week ? p.weekly.items.find((q) => q.kind === 'plays')?.progress ?? 0 : 0),
    games: week ? [...p.weekly.games] : todayGames,
    wins: day ? p.daily.wins : 0,
    seconds: day ? p.daily.seconds : 0,
    weeklyDone: week ? p.weekly.items.filter((q) => q.claimed).length : 0,
    bestDayWins: day ? p.daily.wins : 0,
    bestDayPlays: day ? p.daily.plays : 0,
    chests: week && p.weekly.chestClaimed ? 1 : 0,
    checkins: month ? p.checkIn.monthDays.length : 0,
    dailyDone: Math.max(todayClaims, weeklyClaims),
    best: 0,
    bestVariety: todayGames.length,
    sweeps: day && p.quests.bonusClaimed ? 1 : 0,
    claimed: [],
  };
}

export function seasonQuestProgress(season: IPlayerProgress['season'], q: SeasonQuest): number {
  const stats = season.quests;
  switch (q.kind) {
    case 'plays': return stats.plays;
    case 'distinct': return stats.games.length;
    case 'score': return stats.best;
    case 'minutes': return Math.floor(stats.seconds / 60);
    case 'wins': return stats.wins;
    case 'weekly_claims': return stats.weeklyDone;
    case 'day_wins': return stats.bestDayWins;
    case 'day_plays': return stats.bestDayPlays;
    case 'week_chests': return stats.chests;
    case 'checkins': return stats.checkins;
    case 'daily_claims': return stats.dailyDone;
    case 'season_xp': return season.xp;
    case 'day_variety': return stats.bestVariety;
    case 'sweeps': return stats.sweeps;
    case 'pair': return [q.game, q.secondGame].filter((game) => game && stats.games.includes(game)).length;
  }
}
