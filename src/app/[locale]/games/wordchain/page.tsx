import { GameWordChain } from "@/games/wordchain";
import { gameMetadata } from "@/i18n/metadata";

export const generateMetadata = gameMetadata("wordchain");

export default function WordChainPage() {
  return (
    <div className="mx-auto w-full px-4 py-8 sm:py-12">
      <GameWordChain />
    </div>
  );
}
