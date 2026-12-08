import { GameMinesweeper } from "@/games/minesweeper";
import { gameMetadata } from "@/i18n/metadata";

export const generateMetadata = gameMetadata("minesweeper");

export default function MinesweeperPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:py-12">
      <GameMinesweeper />
    </div>
  );
}
