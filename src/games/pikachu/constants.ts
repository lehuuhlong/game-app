import { LevelConfig } from './types';

export const TILE_DEFINITIONS = [
  { type: 0, name: 'Pikachu', emoji: '⚡', glowColor: '#facc15' },
  { type: 1, name: 'Charmander', emoji: '🔥', glowColor: '#f97316' },
  { type: 2, name: 'Squirtle', emoji: '💧', glowColor: '#38bdf8' },
  { type: 3, name: 'Bulbasaur', emoji: '🍃', glowColor: '#4ade80' },
  { type: 4, name: 'Gengar', emoji: '👻', glowColor: '#a855f7' },
  { type: 5, name: 'Jigglypuff', emoji: '💖', glowColor: '#f472b6' },
  { type: 6, name: 'Snorlax', emoji: '💤', glowColor: '#94a3b8' },
  { type: 7, name: 'Mewtwo', emoji: '🔮', glowColor: '#c084fc' },
  { type: 8, name: 'Dragonite', emoji: '🐉', glowColor: '#fb923c' },
  { type: 9, name: 'Eevee', emoji: '🦊', glowColor: '#eab308' },
  { type: 10, name: 'Psyduck', emoji: '🦆', glowColor: '#fde047' },
  { type: 11, name: 'Magikarp', emoji: '🐟', glowColor: '#ef4444' },
  { type: 12, name: 'Lapras', emoji: '🌊', glowColor: '#06b6d4' },
  { type: 13, name: 'Vulpix', emoji: '✨', glowColor: '#fb7185' },
  { type: 14, name: 'Meowth', emoji: '🪙', glowColor: '#f59e0b' },
  { type: 15, name: 'Machop', emoji: '🥊', glowColor: '#cbd5e1' },
  { type: 16, name: 'Geodude', emoji: '🪨', glowColor: '#a1a1aa' },
  { type: 17, name: 'Abra', emoji: '💫', glowColor: '#818cf8' },
  { type: 18, name: 'Zubat', emoji: '🦇', glowColor: '#3b82f6' },
  { type: 19, name: 'Butterfree', emoji: '🦋', glowColor: '#67e8f9' },
  { type: 20, name: 'Poliwag', emoji: '🌀', glowColor: '#60a5fa' },
  { type: 21, name: 'Diglett', emoji: '🌱', glowColor: '#b45309' },
  { type: 22, name: 'Togepi', emoji: '🥚', glowColor: '#fef08a' },
  { type: 23, name: 'Rayquaza', emoji: '🐲', glowColor: '#10b981' },
  { type: 24, name: 'Slowpoke', emoji: '🌸', glowColor: '#f472b6' },
  { type: 25, name: 'Bellsprout', emoji: '🌿', glowColor: '#a3e635' },
  { type: 26, name: 'Gastly', emoji: '🌑', glowColor: '#9333ea' },
  { type: 27, name: 'Onix', emoji: '⛰️', glowColor: '#78716c' },
  { type: 28, name: 'Drowzee', emoji: '🌀', glowColor: '#eab308' },
  { type: 29, name: 'Krabby', emoji: '🦀', glowColor: '#ef4444' },
  { type: 30, name: 'Voltorb', emoji: '🔴', glowColor: '#dc2626' },
  { type: 31, name: 'Exeggcute', emoji: '🌱', glowColor: '#ec4899' },
  { type: 32, name: 'Cubone', emoji: '🦴', glowColor: '#d97706' },
  { type: 33, name: 'Hitmonlee', emoji: '🥋', glowColor: '#b45309' },
  { type: 34, name: 'Koffing', emoji: '💨', glowColor: '#8b5cf6' },
  { type: 35, name: 'Horsea', emoji: '🌊', glowColor: '#0ea5e9' },
];

export const LEVELS: LevelConfig[] = [
  {
    level: 1,
    name: 'Neon Genesis',
    description: 'Classic board with no gravity. Master the turning angles!',
    rows: 9,
    cols: 16,
    uniqueTilesCount: 18,
    timeLimit: 480, // fixed 480s (8 mins)
    gravity: 'none',
  },
  {
    level: 2,
    name: 'Downfall Shift',
    description: 'Gravity pulls downward! Upper tiles fall when space opens.',
    rows: 9,
    cols: 16,
    uniqueTilesCount: 22,
    timeLimit: 480,
    gravity: 'down',
  },
  {
    level: 3,
    name: 'Leftward Drift',
    description: 'Gravity shifts leftward! The grid constantly compresses to the left.',
    rows: 9,
    cols: 16,
    uniqueTilesCount: 26,
    timeLimit: 480,
    gravity: 'left',
  },
  {
    level: 4,
    name: 'Rightward Surge',
    description: 'Gravity shifts rightward! Anticipate tile displacement.',
    rows: 9,
    cols: 16,
    uniqueTilesCount: 30,
    timeLimit: 480,
    gravity: 'right',
  },
  {
    level: 5,
    name: 'Vortex Inward',
    description: 'Gravity pulls toward center! Top and bottom halves converge.',
    rows: 9,
    cols: 16,
    uniqueTilesCount: 34,
    timeLimit: 480,
    gravity: 'center-vertical',
  },
  {
    level: 6,
    name: 'Cyber Chaos',
    description: 'The ultimate trial! All 36 creature symbols with upward gravity.',
    rows: 9,
    cols: 16,
    uniqueTilesCount: 36,
    timeLimit: 480,
    gravity: 'up',
  },
];

export const BASE_MATCH_SCORE = 100;
export const TIME_BONUS_PER_MATCH = 0; // No time bonus on match
export const COMBO_WINDOW_MS = 3500; // 3.5s to maintain streak
export const INITIAL_HINTS = 3;
export const INITIAL_SHUFFLES = 3;

/**
 * Returns LevelConfig for any level (including Endless Mode Level 7+).
 * Seamlessly rotates gravity patterns and increases difficulty.
 */
export function getLevelConfig(levelIdx: number): LevelConfig {
  if (levelIdx < LEVELS.length) {
    return LEVELS[levelIdx];
  }

  const levelNumber = levelIdx + 1;
  const loopNumber = Math.floor(levelIdx / LEVELS.length) + 1;

  const endlessGravities: { gravity: LevelConfig['gravity']; name: string; desc: string }[] = [
    {
      gravity: 'down',
      name: 'Downfall Shift',
      desc: 'Downward gravity pulls tiles to the bottom as space opens.',
    },
    {
      gravity: 'left',
      name: 'Leftward Drift',
      desc: 'Leftward gravity constantly compresses the grid to the left.',
    },
    {
      gravity: 'right',
      name: 'Rightward Surge',
      desc: 'Rightward gravity pulls all tiles toward the right border.',
    },
    {
      gravity: 'center-vertical',
      name: 'Vortex Inward',
      desc: 'Top and bottom halves converge toward the vertical center.',
    },
    {
      gravity: 'center-horizontal',
      name: 'Horizontal Pinch',
      desc: 'Left and right columns compress toward the horizontal center.',
    },
    {
      gravity: 'up',
      name: 'Ascension Rush',
      desc: 'Upward gravity challenges your reflex with upward displacement.',
    },
  ];

  const cycleIdx = (levelIdx - LEVELS.length) % endlessGravities.length;
  const g = endlessGravities[cycleIdx];

  // Progressively increase unique creatures up to 36 at higher levels
  const uniqueTilesCount = Math.min(
    TILE_DEFINITIONS.length,
    22 + Math.min(14, Math.floor((levelIdx - 5) * 2))
  );

  return {
    level: levelNumber,
    name: `${g.name} (Loop ${loopNumber})`,
    description: `[Endless Loop ${loopNumber}] ${g.desc}`,
    rows: 9,
    cols: 16,
    uniqueTilesCount,
    timeLimit: 480, // Fixed 480 seconds (8 mins) per level
    gravity: g.gravity,
  };
}

