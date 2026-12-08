import { GameAimTrainer } from "@/games/aimtrainer";
import { gameMetadata } from "@/i18n/metadata";

export const generateMetadata = gameMetadata("aimtrainer");

export default function AimTrainerPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:py-12">
      <GameAimTrainer />
    </div>
  );
}
