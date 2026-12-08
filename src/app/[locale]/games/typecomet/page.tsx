import { GameTypeComet } from '@/games/typecomet';
import { gameMetadata } from "@/i18n/metadata";

export const generateMetadata = gameMetadata("typecomet", { keywords: ['typing game', 'typing practice', 'romaji', 'pinyin', 'browser game', 'arcade', 'single player'] });

// The root layout already renders <main>; use a <div> here (no nested <main>).
export default function TypeCometPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:py-8">
      <GameTypeComet />
    </div>
  );
}
