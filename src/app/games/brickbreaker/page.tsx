import type { Metadata } from 'next';
import { GameBrickBreaker } from '@/games/brickbreaker';

export const metadata: Metadata = {
  title: 'Neon Brick Breaker — Game Portal',
  description:
    'High-octane arcade brick breaker with neon visual juice. Deflect laser-charged spheres, collect multi-ball power-ups, unlock rocket blasters, and shatter cybernetic stages.',
  openGraph: {
    title: 'Neon Brick Breaker — Game Portal',
    description:
      'High-octane arcade brick breaker with neon visual juice. Deflect laser-charged spheres, collect multi-ball power-ups, unlock rocket blasters, and shatter cybernetic stages.',
    images: ['/games/brickbreaker/thumbnail.svg'],
  },
  keywords: [
    'neon brick breaker',
    'arkanoid',
    'breakout',
    'arcade',
    'retro game',
    'browser game',
    'physics action',
    'multi-ball',
  ],
};

export default function BrickBreakerPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-6 sm:py-10">
      <GameBrickBreaker />
    </main>
  );
}
