'use client';

import { useArcadeLive } from '@/components/landing/observatory/useArcadeLive';
import { EventBanner } from '@/components/seasonal';
import { HomeHero } from '@/components/home/HomeHero';
import {
  ComingSoon,
  Homework,
  HotGames,
  NewArrivals,
  OpenRooms,
  YourMove,
  type UpcomingGame,
} from '@/components/home/HomeSections';

// The six games passed around the class on the home page.
const HOT_GAME_IDS = ['blockdrop', 'brickbreaker', 'pikachu', 'flappybird', 'neonsnake', 'chess'];

// Upcoming teaser game profiles (the section hides itself while this is empty).
// Remove an entry when the game graduates into GAMES.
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

  return (
    <div className="relative overflow-x-clip">
      <HomeHero live={live} />
      <EventBanner />
      <Homework />
      <HotGames ids={HOT_GAME_IDS} />
      <OpenRooms live={live} />
      <NewArrivals />
      <ComingSoon games={COMING_SOON_GAMES} />
      <YourMove />
    </div>
  );
}
