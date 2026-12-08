import { GameBrickBreaker } from '@/games/brickbreaker';
import { gameMetadata } from "@/i18n/metadata";

export const generateMetadata = gameMetadata("brickbreaker", { keywords: ['neon brick breaker', 'arkanoid', 'breakout', 'arcade', 'retro game', 'browser game', 'physics action', 'multi-ball'] });

export default function BrickBreakerPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-6 sm:py-8">
      <GameBrickBreaker />
    </main>
  );
}
