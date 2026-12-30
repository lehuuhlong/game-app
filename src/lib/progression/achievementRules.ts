/** Secret goals and seasonal earning windows are evaluated only by the server. */
import { PUBLIC_ACHIEVEMENTS, SEASON_BADGE_TIERS, badgeEdition, seasonBadge, type AchievementDef } from '@/config/progression/achievements';
import { SEASON_TIERS, seasonTier } from '@/config/progression/seasons';
import type { IPlayerProgress } from '@/models/PlayerProgress';
import type { SeasonQuest } from './seasonQuests';

const SECRETS: AchievementDef[] = [
  { id: 'secret-wordle-ace', name: 'Hole in One', description: 'Solve a Wordle on the very first guess', tier: 'secret', game: 'wordle', stat: 'wordleGuesses1', target: 1, secret: true },
  { id: 'secret-2048-tile', name: 'The Number', description: 'Reach the 2048 tile', tier: 'secret', game: '2048', stat: 'highest2048Tile', target: 2048, secret: true },
  { id: 'secret-night-owl', name: 'Night Owl', description: 'Finish a game between midnight and 4 AM', tier: 'secret', stat: 'p.nightPlays', target: 1, secret: true },
  { id: 'secret-second-wind', name: 'Second Wind', description: 'Use a continue to keep a run alive', tier: 'secret', stat: 'p.continues', target: 1, secret: true },
  { id: 'secret-collector', name: 'Collector', description: 'Own 10 cosmetics', tier: 'secret', stat: 'p.cosmetics', target: 10, secret: true },
];

const evergreen = [...PUBLIC_ACHIEVEMENTS, ...SECRETS];
const byId = new Map(evergreen.map((a) => [a.id, a]));

export function seasonAchievementStats(state: IPlayerProgress['season'], quests: SeasonQuest[]) {
  const season = state.quests;
  return {
    'season.tier': seasonTier(state.xp),
    'season.plays': season.plays,
    'season.wins': season.wins,
    'season.minutes': Math.floor(season.seconds / 60),
    'season.distinct': season.games.length,
    'season.checkins': season.checkins,
    'season.secrets': quests.filter((q) => q.clue && season.claimed.includes(q.id)).length,
    'season.spring': Number(season.sweeps > 0 && season.games.includes('tettreats') && season.games.includes('goattrails')),
    'season.bestDayWins': season.bestDayWins,
    'season.chests': season.chests,
    'season.sweeps': season.sweeps,
    'season.bestVariety': season.bestVariety,
  };
}

type SeasonStat = keyof ReturnType<typeof seasonAchievementStats> extends `season.${infer Stat}` ? Stat : never;
type Goal = [stat: SeasonStat, target: number, name: string, description: string];

const editions: { silver: Goal; secret: Goal }[] = [
  {
    silver: ['checkins', 7, 'Seven Spring Visits', 'Check in on 7 days'],
    secret: ['spring', 1, 'New Year Guest', 'Finish both Lunar New Year games and earn a daily sweep bonus'],
  },
  {
    silver: ['wins', 10, 'Spring Duelist', 'Win 10 matches'],
    secret: ['bestDayWins', 5, 'Five Petals', 'Win 5 matches in a day'],
  },
  {
    silver: ['minutes', 120, 'Long Summer', 'Play for 120 minutes'],
    secret: ['chests', 2, 'Sunken Treasure', 'Open 2 weekly chests'],
  },
  {
    silver: ['distinct', 9, 'Autumn Tour', 'Play 9 different games'],
    secret: ['sweeps', 6, 'Full Moon', 'Earn 6 daily sweep bonuses'],
  },
  {
    silver: ['plays', 65, 'Snow Tracks', 'Finish 65 games'],
    secret: ['bestVariety', 8, 'Snow Globe', 'Play 8 different games in a day'],
  },
];

/** Stable IDs keep earned badges available for profiles and showcases after rollover. */
export function seasonAchievements(number: number): AchievementDef[] {
  const edition = editions[badgeEdition(number) - 1];
  const goals: Goal[] = [
    ['tier', 3, 'Opening Act', 'Reach season pass tier 3'],
    edition.silver,
    ['tier', SEASON_TIERS, 'Full Pass', 'Complete the season pass'],
    ['secrets', 3, 'Seal Keeper', 'Claim all three secret season quest rewards'],
    edition.secret,
  ];
  return goals.map(([stat, target, name, description], i) => ({
    id: `s${number}-badge-${i + 1}`,
    season: number,
    stat: `season.${stat}`,
    target, name, description,
    tier: SEASON_BADGE_TIERS[i],
    secret: SEASON_BADGE_TIERS[i] === 'secret',
  }));
}

export function achievementById(id: string) {
  const badge = seasonBadge(id);
  return badge ? seasonAchievements(badge.number)[badge.slot - 1] : byId.get(id);
}

export function activeAchievements(number: number) {
  return [...evergreen, ...seasonAchievements(number)];
}

/** Expired goals are never evaluated. The collection still displays every earned badge. */
export function achievementCollection(number: number, unlocked: Iterable<string>) {
  const list = activeAchievements(number);
  for (const id of unlocked) {
    const badge = seasonBadge(id);
    if (badge && badge.number < number) list.push(seasonAchievements(badge.number)[badge.slot - 1]);
  }
  return list;
}
