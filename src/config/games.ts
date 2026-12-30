/**
 * Game registry — the single source of truth for all available games.
 *
 * To add a new game to the portal:
 * 1. Create a folder in /src/games/<game-name>/
 * 2. Add an entry to the GAMES array below
 * 3. Create a route at /src/app/games/<game-name>/page.tsx
 *
 * That's it. The home page and navigation will pick it up automatically.
 */

export interface GameInfo {
  id: string;
  title: string;
  description: string;
  thumbnail?: string; // optional path relative to /public
  route: string;
  minPlayers: number;
  maxPlayers: number;
  tags: string[];
  /** Launch day (YYYY-MM-DD). Drives the "New" badge and the landing's new-arrivals row. */
  releasedAt?: string;
}

export type GameConfig = GameInfo;

export type GamePlayMode = 'solo' | 'online' | 'bot' | 'local';

export type GameRankedMetric = 'score' | 'time' | 'wins';

export const GAMES: GameInfo[] = [
  {
    id: 'billiards',
    title: '8 Ball Pool',
    description:
      'Classic 8-ball billiards with realistic Matter.js physics. Aim with the cue stick, pot your balls, and sink the 8 to win in online duels or local 2-player mode.',
    route: '/games/billiards',
    releasedAt: '2026-09-14',
    minPlayers: 2,
    maxPlayers: 2,
    tags: ['Strategy', 'Multiplayer', 'Board Game', 'Physics'],
  },
  {
    id: 'flappybird',
    title: 'Flappy Bird',
    description: 'Tap to flap through an endless course of pipes. Master the rhythm, survive the shrinking gaps, and chase your best score.',
    route: '/games/flappybird',
    releasedAt: '2026-08-25',
    minPlayers: 1,
    maxPlayers: 1,
    tags: ['Arcade', 'Single Player', 'Reflex', 'Endless'],
  },
  {
    id: '2048',
    title: '2048',
    description: 'Slide numbered tiles on a grid to combine them and reach the 2048 tile. A single-player puzzle of strategy and luck.',
    route: '/games/2048',
    releasedAt: '2026-04-27',
    minPlayers: 1,
    maxPlayers: 1,
    tags: ['Puzzle', 'Single Player', 'Strategy'],
  },
  {
    id: 'caro',
    title: 'Caro',
    description: 'A classic 5-in-a-row strategy game. Play locally with a friend or compete online in real-time.',
    route: '/games/caro',
    releasedAt: '2026-04-27',
    minPlayers: 2,
    maxPlayers: 2,
    tags: ['Strategy', 'Multiplayer', 'Board Game'],
  },
  {
    id: 'minesweeper',
    title: 'Minesweeper',
    description: 'Navigate a minefield by revealing safe cells. Use logic to flag mines and clear the board without exploding!',
    route: '/games/minesweeper',
    releasedAt: '2026-04-28',
    minPlayers: 1,
    maxPlayers: 1,
    tags: ['Puzzle', 'Single Player', 'Logic'],
  },
  {
    id: 'wordle',
    title: 'Wordle',
    description: 'Guess the 5-letter word in 6 tries. Each guess reveals clues — green, yellow, or gray — to crack the code.',
    route: '/games/wordle',
    releasedAt: '2026-04-28',
    minPlayers: 1,
    maxPlayers: 1,
    tags: ['Word', 'Single Player', 'Puzzle'],
  },
  {
    id: 'sudoku',
    title: 'Sudoku',
    description: 'Fill the 9x9 grid so that each column, row, and 3x3 section contain all of the digits between 1 and 9.',
    route: '/games/sudoku',
    releasedAt: '2026-04-28',
    minPlayers: 1,
    maxPlayers: 1,
    tags: ['Number', 'Single Player', 'Logic'],
  },
  {
    id: 'trex',
    title: 'T-Rex Runner',
    description: "Chrome's classic offline dinosaur game. Jump over cacti, dodge pterodactyls, and chase your high score in this endless runner!",
    route: '/games/trex',
    releasedAt: '2026-05-05',
    minPlayers: 1,
    maxPlayers: 1,
    tags: ['Arcade', 'Single Player', 'Endless'],
  },
  {
    id: 'wordchain',
    title: 'Word Chain',
    description:
      'A fast-paced multiplayer word game. Connect words where the next word starts with the last letter of the previous one. English and Vietnamese supported!',
    route: '/games/wordchain',
    releasedAt: '2026-05-05',
    minPlayers: 2,
    maxPlayers: 2,
    tags: ['Word', 'Multiplayer', 'Fast Paced'],
  },
  {
    id: 'aimtrainer',
    title: 'Aim Trainer',
    description: 'Test your reflexes and precision. Hit as many targets as you can in 60 seconds and track your click accuracy.',
    route: '/games/aimtrainer',
    releasedAt: '2026-05-06',
    minPlayers: 1,
    maxPlayers: 1,
    tags: ['Action', 'Single Player', 'Reflex'],
  },
  {
    id: 'battleship',
    title: 'Battleship',
    description: "Engage in tactical naval combat. Place your fleet strategically and sink the enemy's ships in this real-time multiplayer classic.",
    route: '/games/battleship',
    releasedAt: '2026-05-06',
    minPlayers: 2,
    maxPlayers: 2,
    tags: ['Strategy', 'Multiplayer', 'War'],
  },
  {
    id: 'monopoly',
    title: 'Monopoly',
    description:
      'The classic property trading board game. Roll dice, buy properties, collect rent, and bankrupt your opponents in real-time 2-4 player multiplayer.',
    route: '/games/monopoly',
    releasedAt: '2026-08-15',
    minPlayers: 2,
    maxPlayers: 4,
    tags: ['Strategy', 'Multiplayer', 'Board Game'],
  },
  {
    id: 'chess',
    title: 'Chess',
    description:
      'The royal game of strategy. Real-time 2-player multiplayer with standard chess rules, 15-minute game clocks, and FEN state synchronization.',
    route: '/games/chess',
    releasedAt: '2026-08-18',
    minPlayers: 2,
    maxPlayers: 2,
    tags: ['Strategy', 'Multiplayer', 'Board Game', 'Classic'],
  },
  {
    id: 'pikachu',
    title: 'Pikachu',
    description:
      'The legendary 3-line animal tile connection classic. Link identical pairs with unobstructed pathlines, trigger combo lightning storms, and beat the ticking timer.',
    route: '/games/pikachu',
    releasedAt: '2026-09-14',
    minPlayers: 1,
    maxPlayers: 1,
    tags: ['Puzzle', 'Single Player', 'Classic', 'Reflex'],
  },
  {
    id: 'line98',
    title: 'Line 98',
    description:
      'Classic Color Lines puzzle. Move balls on a 9×9 grid to align 5+ of the same color. Score combos with intersecting lines and earn length bonuses!',
    route: '/games/line98',
    releasedAt: '2026-09-22',
    minPlayers: 1,
    maxPlayers: 1,
    tags: ['Puzzle', 'Single Player', 'Strategy', 'Classic'],
  },
  {
    id: 'neonsnake',
    title: 'Neon Snake',
    description:
      'A high-octane cyberpunk twist on the classic snake game. Slither across the neon grid, absorb glowing energy cells, and push your reflexes to the extreme.',
    route: '/games/neonsnake',
    releasedAt: '2026-09-22',
    minPlayers: 1,
    maxPlayers: 1,
    tags: ['Arcade', 'Single Player', 'Reflex', 'Cyberpunk'],
  },
  {
    id: 'blockdrop',
    title: 'Retro Block Drop',
    description:
      'Classic falling-block puzzle with shiny 3D gems. Rotate pieces, align rows, clear lines, and beat escalating gravity drop speeds.',
    route: '/games/blockdrop',
    releasedAt: '2026-09-23',
    minPlayers: 1,
    maxPlayers: 1,
    tags: ['Puzzle', 'Retro', 'Arcade', 'Single Player'],
  },
  {
    id: 'eggpop',
    title: 'Dino Egg Pop',
    description:
      'Classic prehistoric bubble shooter. Aim and bounce off walls, match 3+ dino eggs to pop, and trigger cascading cluster drops before the eggs reach the ground!',
    route: '/games/eggpop',
    releasedAt: '2026-10-10',
    minPlayers: 1,
    maxPlayers: 1,
    tags: ['Arcade', 'Single Player', 'Puzzle', 'Classic', 'Reflex'],
  },
  {
    id: 'nonogram',
    title: 'Neon Nonogram',
    description:
      'Classic Japanese picture logic puzzle. Deduce row and column number clues to fill neon cells, reveal hidden pixel art, and beat the clock without making mistakes.',
    route: '/games/nonogram',
    releasedAt: '2026-11-05',
    minPlayers: 1,
    maxPlayers: 1,
    tags: ['Puzzle', 'Single Player', 'Logic', 'Strategy'],
  },
  {
    id: 'spaceinvaders',
    title: 'Cyber Space Invaders',
    description:
      'Retro arcade space shooter. Defend Earth against waves of cyber alien fleets, dodge Galaga-style swooping dive-bombs, collect EMP power-ups, and annihilate Dreadnought Bosses.',
    route: '/games/spaceinvaders',
    releasedAt: '2026-11-10',
    minPlayers: 1,
    maxPlayers: 1,
    tags: ['Arcade', 'Single Player', 'Action', 'Reflex', 'Classic'],
  },
  {
    id: 'typecomet',
    title: 'Keystroke Comet',
    description:
      'Typing-defense arcade in orbit. Lock onto falling comets by their first letter, type the word to shoot them down, and protect your station through waves of heavy comets: type English from Vietnamese meanings with IPA, Japanese romaji or Chinese pinyin. Or open a 1v1 room: combos send heavy comets to your rival.',
    route: '/games/typecomet',
    releasedAt: '2026-11-28',
    minPlayers: 1,
    maxPlayers: 2,
    tags: ['Word', 'Single Player', 'Multiplayer', 'Arcade', 'Reflex'],
  },
  {
    id: 'brickbreaker',
    title: 'Neon Brick Breaker',
    description:
      'High-octane arcade voxel block breaker. Deflect laser-charged spheres, collect multi-ball power-ups, unlock rocket blasters, and shatter indestructible brick bosses.',
    route: '/games/brickbreaker',
    releasedAt: '2026-11-10',
    minPlayers: 1,
    maxPlayers: 1,
    tags: ['Arcade', 'Single Player', 'Reflex', 'Classic', 'Action'],
  },
  {
    id: 'tankbattle',
    title: 'Cyber Tank',
    description:
      'Top-down hover-tank arena on a cyber grid. Capture uplinks, bank shells off steel and manage cannon heat against nine unit types, from shielded Bulwarks to blinking Phantoms, with a multi-phase boss core every 4th sector.',
    route: '/games/tankbattle',
    releasedAt: '2026-11-23',
    minPlayers: 1,
    maxPlayers: 1,
    tags: ['Arcade', 'Single Player', 'Action', 'Strategy'],
  },
  {
    id: 'mazemuncher',
    title: 'Neon Maze Muncher',
    description:
      'Steer a drone through a new procedural maze every stage. Chain data bits into streaks, slip past four shape-coded sentinels on patrol, and overcharge to take them down before they re-form.',
    route: '/games/mazemuncher',
    releasedAt: '2026-11-28',
    minPlayers: 1,
    maxPlayers: 1,
    tags: ['Arcade', 'Single Player', 'Action', 'Reflex'],
  },
  {
    id: 'latticeburst',
    title: 'Lattice Burst',
    description:
      'Drag three pieces at a time onto an 8×8 lattice and burst full rows and columns. Chain clears for a streak multiplier and pick up a saved run any time.',
    route: '/games/latticeburst',
    releasedAt: '2026-11-29',
    minPlayers: 1,
    maxPlayers: 1,
    tags: ['Puzzle', 'Single Player', 'Strategy', 'Endless'],
  },
  {
    id: 'tettreats',
    title: 'Tet Treats',
    description: 'Serve trays of festive treats in 60 seconds. Match every order to keep your streak going.',
    route: '/games/tettreats',
    releasedAt: '2027-01-03',
    minPlayers: 1,
    maxPlayers: 1,
    tags: ['Arcade', 'Single Player', 'Reflex', 'Tet'],
  },
  {
    id: 'goattrails',
    title: 'Goat Trails',
    description: 'Guide a little goat through three gardens. Collect every lucky envelope without crossing your trail.',
    route: '/games/goattrails',
    releasedAt: '2027-01-04',
    minPlayers: 1,
    maxPlayers: 1,
    tags: ['Puzzle', 'Single Player', 'Strategy', 'Tet'],
  },
];

export const MULTIPLAYER_GAMES = [
  'caro',
  'chess',
  'battleship',
  'wordchain',
  'monopoly',
  'billiards',
];

export const GAME_DURATIONS: Record<string, string> = {
  '2048': '3–10m',
  caro: '5–15m',
  minesweeper: '2–8m',
  wordle: '3–5m',
  sudoku: '5–20m',
  trex: '1–5m',
  flappybird: '1–5m',
  wordchain: '3–10m',
  aimtrainer: '1m',
  tettreats: '1m',
  goattrails: '2–4m',
  battleship: '10–20m',
  monopoly: '15–45m',
  chess: '10–30m',
  billiards: '10–20m',
  line98: '5–20m',
  neonsnake: '1–5m',
  blockdrop: '2–10m',
  eggpop: '3–10m',
  nonogram: '3–15m',
  pikachu: '5–15m',
  brickbreaker: '3–10m',
  spaceinvaders: '3–8m',
  typecomet: '3–10m',
  tankbattle: '5–15m',
  mazemuncher: '4–12m',
  latticeburst: '5–20m',
};

export const GAME_MODES: Record<string, GamePlayMode[]> = {
  billiards: ['online', 'local'],
  flappybird: ['solo'],
  '2048': ['solo'],
  caro: ['online', 'bot'],
  minesweeper: ['solo'],
  wordle: ['solo'],
  sudoku: ['solo'],
  trex: ['solo'],
  wordchain: ['online'],
  aimtrainer: ['solo'],
  tettreats: ['solo'],
  goattrails: ['solo'],
  battleship: ['online'],
  monopoly: ['online'],
  chess: ['online', 'bot'],
  pikachu: ['solo'],
  line98: ['solo'],
  neonsnake: ['solo'],
  blockdrop: ['solo'],
  eggpop: ['solo'],
  nonogram: ['solo'],
  spaceinvaders: ['solo'],
  typecomet: ['solo', 'online'],
  brickbreaker: ['solo'],
  tankbattle: ['solo'],
  mazemuncher: ['solo'],
  latticeburst: ['solo'],
};

export const GAME_RANKED_METRIC: Record<string, GameRankedMetric> = {
  billiards: 'wins',
  flappybird: 'score',
  '2048': 'score',
  caro: 'wins',
  minesweeper: 'time',
  wordle: 'wins',
  sudoku: 'time',
  trex: 'score',
  wordchain: 'wins',
  aimtrainer: 'score',
  tettreats: 'score',
  goattrails: 'score',
  battleship: 'wins',
  monopoly: 'wins',
  chess: 'wins',
  pikachu: 'score',
  line98: 'score',
  neonsnake: 'score',
  blockdrop: 'score',
  eggpop: 'score',
  nonogram: 'time',
  spaceinvaders: 'score',
  typecomet: 'score',
  brickbreaker: 'score',
  tankbattle: 'score',
  mazemuncher: 'score',
  latticeburst: 'score',
};

export const SCORE_GAMES = [
  '2048',
  'pikachu',
  'trex',
  'flappybird',
  'aimtrainer',
  'tettreats',
  'goattrails',
  'line98',
  'neonsnake',
  'blockdrop',
  'eggpop',
  'brickbreaker',
  'spaceinvaders',
  'typecomet',
  'nonogram',
  'tankbattle',
  'mazemuncher',
  'latticeburst',
];

export function isScoreBasedGame(gameType: string): boolean {
  return SCORE_GAMES.includes(gameType);
}

export function isMultiplayerGame(gameType: string): boolean {
  return MULTIPLAYER_GAMES.includes(gameType);
}

export function getGameById(id: string): GameInfo | undefined {
  return GAMES.find((g) => g.id === id);
}

/** How long a game keeps its "New" badge after `releasedAt`. */
export const NEW_GAME_WINDOW_DAYS = 21;

export function isNewGame(game: GameInfo, now: number = Date.now()): boolean {
  if (!game.releasedAt) return false;
  const released = Date.parse(`${game.releasedAt}T00:00:00+07:00`);
  if (Number.isNaN(released) || released > now) return false;
  return now - released < NEW_GAME_WINDOW_DAYS * 86_400_000;
}

/** Games still inside the "New" window, newest first. */
export function getNewGames(now: number = Date.now()): GameInfo[] {
  return GAMES.filter((g) => isNewGame(g, now)).sort((a, b) => (b.releasedAt ?? '').localeCompare(a.releasedAt ?? ''));
}

export function getGameDisplayTitle(id: string): string {
  const game = getGameById(id);
  if (game) return game.title;
  return id.charAt(0).toUpperCase() + id.slice(1);
}

