import { GameSpaceInvaders } from '@/games/spaceinvaders';
import { gameMetadata } from "@/i18n/metadata";

export const generateMetadata = gameMetadata("spaceinvaders", { keywords: ['space invaders', 'galaga', 'retro arcade', 'space shooter', 'bullet hell', 'neon game', 'single player game'] });

export default function SpaceInvadersPage() {
  return (
    <div className="mx-auto max-w-4xl px-2 py-4 sm:py-8">
      <GameSpaceInvaders />
    </div>
  );
}
