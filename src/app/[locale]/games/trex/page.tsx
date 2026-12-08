import { GameTrex } from "@/games/trex";
import { gameMetadata } from "@/i18n/metadata";

export const generateMetadata = gameMetadata("trex");

export default function TrexPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:py-12">
      <GameTrex />
    </div>
  );
}
