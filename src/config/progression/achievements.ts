/**
 * Achievements. Most are read straight from the stats the portal already stores on each
 * player (best scores, wins, best times), so veterans unlock theirs the first time they
 * open the rewards page. The rest come from progression counters (runs, streaks, levels).
 */

import { gameTitle } from './quests';

export type AchievementTier = 'bronze' | 'silver' | 'gold' | 'secret';

export interface AchievementDef {
  id: string;
  name: string;
  description: string;
  tier: AchievementTier;
  /** Game id for per-game achievements (groups them in the UI). */
  game?: string;
  /** Earning window for a permanent season badge. */
  season?: number;
  /** Stat key: a User field, or `p.<counter>` for a progression counter. */
  stat: string;
  /** Unlocks when stat >= target, or (lowerIsBetter) when 0 < stat <= target. */
  target: number;
  lowerIsBetter?: boolean;
  /** Hidden until unlocked. */
  secret?: boolean;
}

const TIERS: AchievementTier[] = ['bronze', 'silver', 'gold'];
const fmt = (n: number) => n.toLocaleString('en-US');

/** [game, stat field, [bronze, silver, gold], names] for best-score games. */
const SCORE_SETS: [string, string, [number, number, number], [string, string, string]][] = [
  ['flappybird', 'bestScoreFlappy', [10, 25, 50], ['Lift Off', 'Pipe Dream', 'Featherweight Legend']],
  ['trex', 'bestScoreTrex', [20, 40, 80], ['First Steps', 'Cactus Dodger', 'Extinction Denied']],
  ['2048', 'bestScore2048', [2000, 8000, 20000], ['Merge Apprentice', 'Tile Tactician', 'Grid Master']],
  ['neonsnake', 'bestScoreNeonSnake', [100, 250, 500], ['Hatchling', 'Long Tail', 'Endless Coil']],
  ['blockdrop', 'bestScoreBlockDrop', [2000, 6000, 15000], ['Stacker', 'Line Breaker', 'Drop Architect']],
  ['eggpop', 'bestScoreEggPop', [500, 1500, 4000], ['Egg Cracker', 'Cluster Popper', 'Nest Clearer']],
  ['brickbreaker', 'bestScoreBrickBreaker', [1000, 4000, 10000], ['Brick Tapper', 'Wall Shatterer', 'Paddle Virtuoso']],
  ['spaceinvaders', 'bestScoreSpaceInvaders', [1500, 3500, 8000], ['Cadet', 'Fleet Ace', 'Planet Guardian']],
  ['typecomet', 'bestScoreTypeComet', [3000, 15000, 50000], ['Key Tapper', 'Comet Caller', 'Keystroke Legend']],
  ['tankbattle', 'bestScoreTankBattle', [5000, 15000, 40000], ['Tread Rookie', 'Sector Breaker', 'Iron Commander']],
  ['mazemuncher', 'bestScoreMazeMuncher', [3000, 10000, 25000], ['Bit Nibbler', 'Maze Runner', 'Core Devourer']],
  ['latticeburst', 'bestScoreLatticeBurst', [1000, 3000, 8000], ['Spark', 'Chain Reaction', 'Lattice Sage']],
  ['line98', 'bestScoreLine98', [200, 600, 1500], ['Line Up', 'Color Weaver', 'Ninety-Eight Master']],
  ['pikachu', 'pikachuBestScore', [3000, 10000, 30000], ['Pair Finder', 'Match Maker', 'Link Legend']],
  ['tettreats', 'bestScoreTetTreats', [500, 1500, 3000], ['First Tray', 'Gracious Host', 'Feast Master']],
  ['goattrails', 'bestScoreGoatTrails', [900, 1100, 1200], ['Garden Scout', 'Sure Footed', 'Perfect Trail']],
  ['aimtrainer', 'aimTrainerBestScore', [25, 45, 65], ['Steady Hand', 'Sharpshooter', 'Pinpoint']],
];

/** [game, wins field, names] for head-to-head games: 5 / 25 / 100 wins. */
const WIN_SETS: [string, string, [string, string, string]][] = [
  ['caro', 'caroWins', ['Five in a Row', 'Board Tactician', 'Caro Grandmaster']],
  ['chess', 'chessWins', ['Checkmate', 'Opening Theory', 'Chess Grandmaster']],
  ['battleship', 'battleshipWins', ['First Salvo', 'Fleet Admiral', 'Ruler of the Seas']],
  ['monopoly', 'monopolyWins', ['First Deed', 'Property Baron', 'Tycoon']],
  ['wordchain', 'wordchainWins', ['Wordsmith', 'Chain Keeper', 'Lexicon Champion']],
  ['billiards', 'billiardsWins', ['Clean Break', 'Pocket Hunter', 'Table Master']],
  ['typecomet', 'typecometWins', ['Duelist', 'Rapid Fingers', 'Duel Champion']],
  ['wordle', 'wordleWins', ['Five Letters', 'Word Detective', 'Wordle Sage']],
];
const WIN_TARGETS: [number, number, number] = [5, 25, 100];

/**
 * Win achievements read `w.<game>` (statMap in src/lib/progression/core.ts): wins from before
 * progress began (the User field, once) plus rewarded wins since, where bot wins are capped
 * per day. Wordle is a solo puzzle and keeps its User field.
 */
export const WIN_STAT_FIELDS: Record<string, string> = Object.fromEntries(
  WIN_SETS.filter(([game]) => game !== 'wordle').map(([game, field]) => [game, field]),
);

/** [game, field, best time ≤ seconds, name, tier] for timed puzzles. */
const TIME_SETS: [string, string, number, string, AchievementTier][] = [
  ['minesweeper', 'msBestBeginner', 999, 'Safe Sweep', 'bronze'],
  ['minesweeper', 'msBestIntermediate', 999, 'Minefield Walker', 'silver'],
  ['minesweeper', 'msBestExpert', 999, 'Bomb Whisperer', 'gold'],
  ['sudoku', 'sudokuBestEasy', 99999, 'Number Novice', 'bronze'],
  ['sudoku', 'sudokuBestMedium', 99999, 'Grid Logician', 'silver'],
  ['sudoku', 'sudokuBestHard', 99999, 'Sudoku Sensei', 'gold'],
  ['nonogram', 'nonogramBestEasy', 99999, 'Pixel Painter', 'bronze'],
  ['nonogram', 'nonogramBestMedium', 99999, 'Picture Solver', 'silver'],
  ['nonogram', 'nonogramBestHard', 99999, 'Nonogram Artist', 'gold'],
];
const TIME_LABEL: Record<string, string> = {
  msBestBeginner: 'Beginner',
  msBestIntermediate: 'Intermediate',
  msBestExpert: 'Expert',
  sudokuBestEasy: 'Easy',
  sudokuBestMedium: 'Medium',
  sudokuBestHard: 'Hard',
  nonogramBestEasy: 'Easy',
  nonogramBestMedium: 'Medium',
  nonogramBestHard: 'Hard',
};

/** Cross-game milestones from progression counters. */
const META_SETS: [string, string, [number, number, number], [string, string, string], (n: string) => string][] = [
  ['plays', 'p.plays', [50, 250, 1000], ['Warming Up', 'Regular', 'Marathoner'], (n) => `Finish ${n} games`],
  ['explorer', 'p.distinct', [5, 12, 24], ['Curious', 'Explorer', 'Completionist'], (n) => `Play ${n} different games`],
  ['rival', 'p.onlineWins', [1, 10, 50], ['First Blood', 'Contender', 'Champion'], (n) => `Win ${n} online matches`],
  ['streak', 'p.bestStreak', [7, 30, 100], ['Week Streak', 'Month Streak', 'Unbroken'], (n) => `Reach a ${n}-day check-in streak`],
  ['level', 'p.level', [10, 25, 50], ['Rising Star', 'Seasoned', 'Elite'], (n) => `Reach player level ${n}`],
  ['quests', 'p.questsDone', [10, 100, 500], ['Errand Runner', 'Quest Hunter', 'Quest Legend'], (n) => `Complete ${n} quests`],
  ['minutes', 'p.minutes', [60, 600, 3000], ['Hour In', 'Dedicated', 'Lifer'], (n) => `Play for ${n} minutes`],
  ['events', 'p.eventsJoined', [1, 4, 10], ['Festive', 'Celebrant', 'Every Holiday'], (n) => `Take part in ${n} seasonal events`],
];

function build(): AchievementDef[] {
  const out: AchievementDef[] = [];
  for (const [game, stat, targets, names] of SCORE_SETS) {
    targets.forEach((target, i) =>
      out.push({ id: `${game}-score-${i + 1}`, name: names[i], description: `Score ${fmt(target)}+ in ${gameTitle(game)}`, tier: TIERS[i], game, stat, target }),
    );
  }
  for (const [game, stat, names] of WIN_SETS) {
    WIN_TARGETS.forEach((target, i) => {
      const what = game === 'wordle' ? `Solve ${fmt(target)} Wordles` : game === 'typecomet' ? `Win ${fmt(target)} Keystroke Comet duels` : `Win ${fmt(target)} games of ${gameTitle(game)}`;
      const key = WIN_STAT_FIELDS[game] ? `w.${game}` : stat;
      out.push({ id: `${game}-wins-${i + 1}`, name: names[i], description: what, tier: TIERS[i], game, stat: key, target });
    });
  }
  for (const [game, stat, target, name, tier] of TIME_SETS) {
    out.push({ id: `${game}-clear-${stat}`, name, description: `Clear ${gameTitle(game)} on ${TIME_LABEL[stat]}`, tier, game, stat, target, lowerIsBetter: true });
  }
  for (const [key, stat, targets, names, desc] of META_SETS) {
    targets.forEach((target, i) =>
      out.push({ id: `meta-${key}-${i + 1}`, name: names[i], description: desc(fmt(target)), tier: TIERS[i], stat, target }),
    );
  }
  return out;
}

// Only public goals and badge metadata belong in the browser. The remaining
// rules are in src/lib/progression/achievementRules.ts.
export const PUBLIC_ACHIEVEMENTS = build();
const publicById = new Map(PUBLIC_ACHIEVEMENTS.map((a) => [a.id, a]));
export const SEASON_BADGE_TIERS = ['bronze', 'silver', 'gold', 'secret', 'secret'] as const;

export function badgeEdition(number: number) {
  return number === 1 ? 1 : 2 + ((number - 2) % 4);
}

export function seasonBadge(id: string) {
  const match = /^s([1-9]\d{0,2})-badge-([1-5])$/.exec(id);
  if (!match) return null;
  const number = Number(match[1]);
  const slot = Number(match[2]);
  const edition = badgeEdition(number);
  const nameKey = slot === 2 || slot === 5 ? `s${edition}-badge-${slot}` : `season-badge-${slot}`;
  return { number, slot, tier: SEASON_BADGE_TIERS[slot - 1], nameKey };
}

export function badgeTier(id: string): AchievementTier | undefined {
  if (id.startsWith('secret-')) return 'secret';
  return seasonBadge(id)?.tier ?? publicById.get(id)?.tier;
}

export function isAchieved(a: AchievementDef, stats: Record<string, number>): boolean {
  const v = Number(stats[a.stat] ?? 0);
  if (!Number.isFinite(v)) return false;
  return a.lowerIsBetter ? v > 0 && v <= a.target : v >= a.target;
}

/** Progress 0–1 toward an achievement (time-based ones are all-or-nothing). */
export function achievementProgress(a: AchievementDef, stats: Record<string, number>): number {
  if (isAchieved(a, stats)) return 1;
  if (a.lowerIsBetter) return 0;
  return Math.max(0, Math.min(1, Number(stats[a.stat] ?? 0) / a.target));
}
