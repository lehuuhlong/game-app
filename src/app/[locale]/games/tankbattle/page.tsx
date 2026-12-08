import { GameTankBattle } from '@/games/tankbattle';
import { gameMetadata } from "@/i18n/metadata";

export const generateMetadata = gameMetadata("tankbattle", { keywords: ['tank game', 'top-down shooter', 'browser game', 'arcade', 'single player'] });

// The root layout already renders <main>; use a <div> here (no nested <main>).
export default function TankBattlePage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:py-8">
      <GameTankBattle />
    </div>
  );
}
