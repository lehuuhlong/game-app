'use client';

import { GAMES } from '@/config/games';
import { SmoothScroll } from '@/components/landing';
import { useArcadeLive } from '@/components/landing/observatory/useArcadeLive';
import { ObservatoryHero } from '@/components/landing/observatory/ObservatoryHero';
import { LivePanel } from '@/components/landing/observatory/LivePanel';
import { EventBanner } from '@/components/seasonal';
import {
  DailyTarget,
  FeaturedGames,
  NewArrivals,
  Roadmap,
  ClosingCall,
  type UpcomingGame,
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
  'typecomet',
  'tankbattle',
  'mazemuncher',
  'latticeburst',
];

// Upcoming teaser game profiles (the Roadmap section hides itself while this is empty).
// Remove an entry when the game graduates into GAMES; give a new id a schematic in Sections.tsx.
const COMING_SOON_GAMES: UpcomingGame[] = [
  {
    id: 'signalbastion',
    title: 'Signal Bastion',
    category: 'Strategy',
    status: 'In development',
    description:
      'Hold a hex-grid relay network against drone swarms. Place and link turrets, bend the swarm route with walls, and upgrade between waves.',
    features: ['Hex-grid placement with live pathing', 'Six turret types with linked upgrades', 'Endless mode with weekly seeds'],
  },
  {
    id: 'pulselanes',
    title: 'Pulse Lanes',
    category: 'Rhythm',
    status: 'Prototype',
    description:
      'Hit notes on four lanes to a synthesized soundtrack generated in your browser. Keep the streak alive as the tempo climbs.',
    features: ['Procedural Web Audio tracks', 'Timing windows tuned per difficulty', 'Score attack on the leaderboard'],
  },
  {
    id: 'driftsolitaire',
    title: 'Drift Solitaire',
    category: 'Cards',
    status: 'Planned',
    description:
      'A calm patience game in orbit: clear drifting card columns into four stations with as few moves as you can.',
    features: ['Daily deal shared by every player', 'Unlimited undo, scored by moves', 'Keyboard and touch drag'],
  },
];

export default function HomePage() {
  const live = useArcadeLive();
  const total = COMPLETED_GAME_IDS.filter((id) => GAMES.some((g) => g.id === id)).length;

  return (
    <SmoothScroll>
      <div
        className={`relative min-h-screen overflow-hidden bg-[#03050b] text-slate-100 selection:bg-blue-500/30 selection:text-white`}
      >
        <ObservatoryHero live={live} totalGames={total} />
        <EventBanner />
        <NewArrivals />
        <FeaturedGames ids={HOT_GAME_IDS} total={total} />
        <DailyTarget />
        <LivePanel live={live} />
        <Roadmap games={COMING_SOON_GAMES} />
        <ClosingCall total={total} />
      </div>
    </SmoothScroll>
  );
}
