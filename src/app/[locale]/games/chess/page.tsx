import { GameChess } from "@/games/chess";
import { gameMetadata } from "@/i18n/metadata";

export const generateMetadata = gameMetadata("chess");

export default function ChessPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:py-12">
      <GameChess />
    </div>
  );
}
