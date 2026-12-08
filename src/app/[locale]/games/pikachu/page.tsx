import { GamePikachu } from '@/games/pikachu';
import { gameMetadata } from "@/i18n/metadata";

export const generateMetadata = gameMetadata("pikachu");

export default function PikachuPage() {
  return (
    <main className="mx-auto max-w-5xl px-2 sm:px-4 py-4 sm:py-6">
      <GamePikachu />
    </main>
  );
}
