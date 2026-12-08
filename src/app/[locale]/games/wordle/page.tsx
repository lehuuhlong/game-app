import { GameWordle } from "@/games/wordle";
import { gameMetadata } from "@/i18n/metadata";

export const generateMetadata = gameMetadata("wordle");

export default function WordlePage() {
  return (
    <div className="mx-auto max-w-lg px-4 py-8 sm:py-12">
      <GameWordle />
    </div>
  );
}
