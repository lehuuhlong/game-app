import { GameEggPop } from '@/games/eggpop';
import { gameMetadata } from "@/i18n/metadata";

export const generateMetadata = gameMetadata("eggpop");

export default function EggPopPage() {
  return (
    <div className="mx-auto max-w-4xl px-2 py-4 sm:py-8">
      <GameEggPop />
    </div>
  );
}
