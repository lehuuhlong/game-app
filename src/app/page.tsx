'use client';

import { GAMES } from '@/config/games';
import { SmoothScroll } from '@/components/landing';
import { displayFont } from '@/components/landing/observatory/fonts';
import { useArcadeLive } from '@/components/landing/observatory/useArcadeLive';
import { ObservatoryHero } from '@/components/landing/observatory/ObservatoryHero';
import { LivePanel } from '@/components/landing/observatory/LivePanel';
import {
  DailyTarget,
  OpenRooms,
  FeaturedGames,
  Roadmap,
  ClosingCall,
} from '@/components/landing/observatory/Sections';

// Top 6 Hot & Trending games showcased on Home Page (2 wide featured + 4 standard = balanced 2-row Bento grid)
const HOT_GAME_IDS = [
  'brickbreaker',
  'blockdrop',
  'pikachu',
  'flappybird',
  'neonsnake',
  'aimtrainer',
];

// All completed browser games for the Arcade Bento Grid
const COMPLETED_GAME_IDS = [
  'brickbreaker',
  'pikachu',
  'chess',
  'caro',
  'monopoly',
  'battleship',
  '2048',
  'wordle',
  'aimtrainer',
  'minesweeper',
  'sudoku',
  'trex',
  'flappybird',
  'wordchain',
  'billiards',
  'line98',
  'neonsnake',
  'blockdrop',
  'eggpop',
  'nonogram',
  'spaceinvaders',
  'tankbattle',
];

// Upcoming teaser game profiles
const COMING_SOON_GAMES = [
  {
    id: 'mazemuncher',
    title: 'Neon Maze Muncher',
    category: 'Retro Arcade Labyrinth',
    description:
      'High-speed neon labyrinth chase. Devour glowing energy pellets, turn the tables on rogue cyber ghosts with power surges, and survive procedurally generated cyber mazes.',
    features: [
      'Smart AI ghost chasing algorithms',
      'Power pellets & chaser eating frenzy',
      'Dynamic neon corridor mazes',
      'Chiptune audio & combo multipliers',
    ],
    status: 'Alpha Testing',
  },
];

export default function HomePage() {
  const live = useArcadeLive();
  const total = COMPLETED_GAME_IDS.filter((id) => GAMES.some((g) => g.id === id)).length;

  return (
    <SmoothScroll>
      <div
        className={`${displayFont.variable} relative min-h-screen overflow-hidden bg-[#03050b] text-slate-100 selection:bg-blue-500/30 selection:text-white`}
      >
        <ObservatoryHero live={live} totalGames={total} />
        <LivePanel live={live} />
        <DailyTarget />
        <OpenRooms live={live} />
        <FeaturedGames ids={HOT_GAME_IDS} total={total} />
        <Roadmap games={COMING_SOON_GAMES} />
        <ClosingCall total={total} />
      </div>
    </SmoothScroll>
  );
}
