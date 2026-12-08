import { GameBilliards } from "@/games/billiards";
import { gameMetadata } from "@/i18n/metadata";

export const generateMetadata = gameMetadata("billiards");

export default function BilliardsPage() {
  return (
    <main className="mx-auto max-w-7xl px-3 sm:px-6 py-6 sm:py-10">
      <GameBilliards />
    </main>
  );
}
