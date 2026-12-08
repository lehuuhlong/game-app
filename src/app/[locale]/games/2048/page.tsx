import { Game2048 } from "@/games/2048";
import { gameMetadata } from "@/i18n/metadata";

export const generateMetadata = gameMetadata("2048");

export default function Game2048Page() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:py-12">
      <Game2048 />
    </div>
  );
}
