import { GameMonopoly } from "@/games/monopoly";
import { gameMetadata } from "@/i18n/metadata";

export const generateMetadata = gameMetadata("monopoly");

export default function MonopolyPage() {
  return (
    <div className="mx-auto max-w-7xl px-2 py-4 sm:py-8">
      <GameMonopoly />
    </div>
  );
}
