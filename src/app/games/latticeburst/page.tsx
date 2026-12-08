import { GameLatticeBurst } from '@/games/latticeburst';
import { gameMetadata } from "@/i18n/metadata";

export const generateMetadata = gameMetadata("latticeburst", { keywords: ['block puzzle', 'grid puzzle', 'line clear', 'browser game', 'single player'] });

// The root layout already renders <main>; use a <div> here (no nested <main>).
export default function LatticeBurstPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:py-8">
      <GameLatticeBurst />
    </div>
  );
}
