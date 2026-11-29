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
  color: string; // Tailwind gradient class for the card
}

export const GAMES: GameInfo[] = [
  {
    id: 'billiards',
    title: '8 Ball Pool',
    description:
      'Classic 8-ball billiards with realistic Matter.js physics. Aim with the cue stick, pot your balls, then sink the 8 to win in local 2-player mode.',
    route: '/games/billiards',
    minPlayers: 2,
    maxPlayers: 2,
    tags: ['Strategy', 'Board Game', 'Physics'],
    color: 'from-emerald-600 via-green-700 to-teal-800',
  },
  {
    id: 'flappybird',
    title: 'Flappy Bird',
    description: 'Tap to flap through an endless course of pipes. Master the rhythm, survive the shrinking gaps, and chase your best score.',
    route: '/games/flappybird',
    minPlayers: 1,
    maxPlayers: 1,
    tags: ['Arcade', 'Single Player', 'Reflex', 'Endless'],
    color: 'from-sky-400 via-cyan-500 to-emerald-500',
  },
  {
    id: '2048',
    title: '2048',
    description: 'Slide numbered tiles on a grid to combine them and reach the 2048 tile. A single-player puzzle of strategy and luck.',
    route: '/games/2048',
    minPlayers: 1,
    maxPlayers: 1,
    tags: ['Puzzle', 'Single Player', 'Strategy'],
    color: 'from-amber-500 to-orange-600',
  },
  {
    id: 'caro',
    title: 'Caro',
    description: 'A classic 5-in-a-row strategy game. Play locally with a friend or compete online in real-time.',
    route: '/games/caro',
    minPlayers: 2,
    maxPlayers: 2,
    tags: ['Strategy', 'Multiplayer', 'Board Game'],
    color: 'from-violet-500 to-purple-600',
  },
  {
    id: 'minesweeper',
    title: 'Minesweeper',
    description: 'Navigate a minefield by revealing safe cells. Use logic to flag mines and clear the board without exploding!',
    route: '/games/minesweeper',
    minPlayers: 1,
    maxPlayers: 1,
    tags: ['Puzzle', 'Single Player', 'Logic'],
    color: 'from-emerald-500 to-teal-600',
  },
  {
    id: 'wordle',
    title: 'Wordle',
    description: 'Guess the 5-letter word in 6 tries. Each guess reveals clues — green, yellow, or gray — to crack the code.',
    route: '/games/wordle',
    minPlayers: 1,
    maxPlayers: 1,
    tags: ['Word', 'Single Player', 'Puzzle'],
    color: 'from-rose-500 to-pink-600',
  },
  {
    id: 'sudoku',
    title: 'Sudoku',
    description: 'Fill the 9x9 grid so that each column, row, and 3x3 section contain all of the digits between 1 and 9.',
    route: '/games/sudoku',
    minPlayers: 1,
    maxPlayers: 1,
    tags: ['Number', 'Single Player', 'Logic'],
    color: 'from-sky-500 to-blue-600',
  },
  {
    id: 'trex',
    title: 'T-Rex Runner',
    description: "Chrome's classic offline dinosaur game. Jump over cacti, dodge pterodactyls, and chase your high score in this endless runner!",
    route: '/games/trex',
    minPlayers: 1,
    maxPlayers: 1,
    tags: ['Arcade', 'Single Player', 'Endless'],
    color: 'from-stone-500 to-zinc-700',
  },
  {
    id: 'wordchain',
    title: 'Word Chain',
    description:
      'A fast-paced multiplayer word game. Connect words where the next word starts with the last letter of the previous one. English and Vietnamese supported!',
    route: '/games/wordchain',
    minPlayers: 2,
    maxPlayers: 2,
    tags: ['Word', 'Multiplayer', 'Fast Paced'],
    color: 'from-emerald-400 to-teal-500',
  },
  {
    id: 'aimtrainer',
    title: 'Aim Trainer',
    description: 'Test your reflexes and precision. Hit as many targets as you can in 60 seconds and track your click accuracy.',
    route: '/games/aimtrainer',
    minPlayers: 1,
    maxPlayers: 1,
    tags: ['Action', 'Single Player', 'Reflex'],
    color: 'from-red-500 to-rose-600',
  },
  {
    id: 'battleship',
    title: 'Battleship',
    description: "Engage in tactical naval combat. Place your fleet strategically and sink the enemy's ships in this real-time multiplayer classic.",
    route: '/games/battleship',
    minPlayers: 2,
    maxPlayers: 2,
    tags: ['Strategy', 'Multiplayer', 'War'],
    color: 'from-blue-600 to-indigo-800',
  },
  {
    id: 'monopoly',
    title: 'Monopoly',
    description:
      'The classic property trading board game. Roll dice, buy properties, collect rent, and bankrupt your opponents in real-time 2-4 player multiplayer.',
    route: '/games/monopoly',
    minPlayers: 2,
    maxPlayers: 4,
    tags: ['Strategy', 'Multiplayer', 'Board Game'],
    color: 'from-amber-500 via-red-500 to-emerald-600',
  },
  {
    id: 'chess',
    title: 'Chess',
    description:
      'The royal game of strategy. Real-time 2-player multiplayer with standard chess rules, 15-minute game clocks, and FEN state synchronization.',
    route: '/games/chess',
    minPlayers: 2,
    maxPlayers: 2,
    tags: ['Strategy', 'Multiplayer', 'Board Game', 'Classic'],
    color: 'from-amber-600 via-stone-700 to-slate-900',
  },
  {
    id: 'pikachu',
    title: 'Pikachu',
    description:
      'The legendary 3-line animal tile connection classic. Link identical pairs with unobstructed pathlines, trigger combo lightning storms, and beat the ticking timer.',
    route: '/games/pikachu',
    minPlayers: 1,
    maxPlayers: 1,
    tags: ['Puzzle', 'Single Player', 'Classic', 'Reflex'],
    color: 'from-amber-400 via-yellow-500 to-orange-600',
  },
  {
    id: 'line98',
    title: 'Line 98',
    description:
      'Classic Color Lines puzzle. Move balls on a 9×9 grid to align 5+ of the same color. Score combos with intersecting lines and earn length bonuses!',
    route: '/games/line98',
    minPlayers: 1,
    maxPlayers: 1,
    tags: ['Puzzle', 'Single Player', 'Strategy', 'Classic'],
    color: 'from-violet-500 via-indigo-600 to-blue-700',
  },
  {
    id: 'neonsnake',
    title: 'Neon Snake',
    description:
      'A high-octane cyberpunk twist on the classic snake game. Slither across the neon grid, absorb glowing energy cells, and push your reflexes to the extreme.',
    route: '/games/neonsnake',
    minPlayers: 1,
    maxPlayers: 1,
    tags: ['Arcade', 'Single Player', 'Reflex', 'Cyberpunk'],
    color: 'from-cyan-500 via-blue-600 to-fuchsia-600',
  },
  {
    id: 'blockdrop',
    title: 'Retro Block Drop',
    description:
      'Classic falling-block puzzle with shiny 3D gems. Rotate pieces, align rows, clear lines, and beat escalating gravity drop speeds.',
    route: '/games/blockdrop',
    minPlayers: 1,
    maxPlayers: 1,
    tags: ['Puzzle', 'Retro', 'Arcade', 'Single Player'],
    color: 'from-amber-500 via-purple-600 to-cyan-500',
  },
  {
    id: 'eggpop',
    title: 'Dino Egg Pop',
    description:
      'Classic prehistoric bubble shooter. Aim and bounce off walls, match 3+ dino eggs to pop, and trigger cascading cluster drops before the eggs reach the ground!',
    route: '/games/eggpop',
    minPlayers: 1,
    maxPlayers: 1,
    tags: ['Arcade', 'Single Player', 'Puzzle', 'Classic', 'Reflex'],
    color: 'from-emerald-500 via-teal-600 to-cyan-700',
  },
  {
    id: 'nonogram',
    title: 'Neon Nonogram',
    description:
      'Classic Japanese picture logic puzzle. Deduce row and column number clues to fill neon cells, reveal hidden pixel art, and beat the clock without making mistakes.',
    route: '/games/nonogram',
    minPlayers: 1,
    maxPlayers: 1,
    tags: ['Puzzle', 'Single Player', 'Logic', 'Strategy'],
    color: 'from-sky-400 via-blue-600 to-indigo-700',
  },
  {
    id: 'spaceinvaders',
    title: 'Cyber Space Invaders',
    description:
      'Retro arcade space shooter. Defend Earth against waves of cyber alien fleets, dodge Galaga-style swooping dive-bombs, collect EMP power-ups, and annihilate Dreadnought Bosses.',
    route: '/games/spaceinvaders',
    minPlayers: 1,
    maxPlayers: 1,
    tags: ['Arcade', 'Single Player', 'Action', 'Reflex', 'Classic'],
    color: 'from-sky-500 to-sky-500',
  },
  {
    id: 'typecomet',
    title: 'Keystroke Comet',
    description:
      'Typing-defense arcade in orbit. Lock onto falling comets by their first letter, type the word to shoot them down, and protect your station through waves of heavy comets in English, Japanese (romaji) or Chinese (pinyin).',
    route: '/games/typecomet',
    minPlayers: 1,
    maxPlayers: 1,
    tags: ['Word', 'Single Player', 'Arcade', 'Reflex'],
    color: 'from-sky-500 to-sky-500',
  },
  {
    id: 'brickbreaker',
    title: 'Neon Brick Breaker',
    description:
      'High-octane arcade voxel block breaker. Deflect laser-charged spheres, collect multi-ball power-ups, unlock rocket blasters, and shatter indestructible brick bosses.',
    route: '/games/brickbreaker',
    minPlayers: 1,
    maxPlayers: 1,
    tags: ['Arcade', 'Single Player', 'Reflex', 'Classic', 'Action'],
    color: 'from-sky-400 via-indigo-500 to-rose-400',
  },
  {
    id: 'tankbattle',
    title: 'Cyber Tank',
    description:
      'Top-down hover-tank arena on a cyber grid. Capture uplinks, bank shells off steel and manage cannon heat against nine unit types, from shielded Bulwarks to blinking Phantoms, with a multi-phase boss core every 4th sector.',
    route: '/games/tankbattle',
    minPlayers: 1,
    maxPlayers: 1,
    tags: ['Arcade', 'Single Player', 'Action', 'Strategy'],
    color: 'from-sky-500 to-sky-500',
  },
  {
    id: 'mazemuncher',
    title: 'Neon Maze Muncher',
    description:
      'Steer a drone through a new procedural maze every stage. Chain data bits into streaks, slip past four shape-coded sentinels on patrol, and overcharge to take them down before they re-form.',
    route: '/games/mazemuncher',
    minPlayers: 1,
    maxPlayers: 1,
    tags: ['Arcade', 'Single Player', 'Action', 'Reflex'],
    color: 'from-sky-500 to-sky-500',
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

export const SCORE_GAMES = [
  '2048',
  'pikachu',
  'trex',
  'flappybird',
  'aimtrainer',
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
];

export function isScoreBasedGame(gameType: string): boolean {
  return SCORE_GAMES.includes(gameType);
}

export function isMultiplayerGame(gameType: string): boolean {
  return MULTIPLAYER_GAMES.includes(gameType);
}

export function getGameDisplayTitle(id: string): string {
  const game = GAMES.find((g) => g.id === id);
  if (game) return game.title;
  return id.charAt(0).toUpperCase() + id.slice(1);
}

