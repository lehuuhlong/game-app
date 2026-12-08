import { GameLine98 } from "@/games/line98";
import { gameMetadata } from "@/i18n/metadata";

export const generateMetadata = gameMetadata("line98");

export default function Line98Page() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-8 sm:py-12">
      <GameLine98 />
    </main>
  );
}
