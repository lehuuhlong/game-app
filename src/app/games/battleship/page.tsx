import { GameBattleship } from "@/games/battleship";
import { gameMetadata } from "@/i18n/metadata";

export const generateMetadata = gameMetadata("battleship");

export default function BattleshipPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:py-12">
      <GameBattleship />
    </div>
  );
}
