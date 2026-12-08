import { GameNonogram } from '@/games/nonogram';
import { gameMetadata } from "@/i18n/metadata";

export const generateMetadata = gameMetadata("nonogram");

export default function NonogramPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:py-12">
      <GameNonogram />
    </main>
  );
}
