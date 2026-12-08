import { GameMazeMuncher } from '@/games/mazemuncher';
import { gameMetadata } from "@/i18n/metadata";

export const generateMetadata = gameMetadata("mazemuncher", { keywords: ['maze chase', 'maze game', 'procedural maze', 'browser game', 'arcade', 'single player'] });

// The root layout already renders <main>; use a <div> here (no nested <main>).
export default function MazeMuncherPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:py-8">
      <GameMazeMuncher />
    </div>
  );
}
