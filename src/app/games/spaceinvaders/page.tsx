import { GameSpaceInvaders } from '@/games/spaceinvaders';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Cyber Space Invaders — Retro Galaga Arcade Shooter | Game Portal',
  description:
    'Repel cybernetic alien fleets, dodge Galaga-style swooping dive-bombs, collect weapon modules, and defeat Dreadnought Bosses in this neon arcade space shooter.',
  keywords: [
    'space invaders',
    'galaga',
    'retro arcade',
    'space shooter',
    'bullet hell',
    'neon game',
    'single player game',
  ],
  openGraph: {
    title: 'Cyber Space Invaders — Retro Galaga Arcade Shooter',
    description:
      'Repel cybernetic alien fleets, dodge Galaga-style swooping dive-bombs, and defeat Dreadnought Bosses!',
    type: 'website',
  },
};

export default function SpaceInvadersPage() {
  return (
    <div className="mx-auto max-w-4xl px-2 py-4 sm:py-8">
      <GameSpaceInvaders />
    </div>
  );
}
