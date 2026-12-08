import { GameCaro } from "@/games/caro";
import { gameMetadata } from "@/i18n/metadata";

export const generateMetadata = gameMetadata("caro");

export default function CaroPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:py-12">
      <GameCaro />
    </div>
  );
}
