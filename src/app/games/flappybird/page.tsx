import { GameFlappyBird } from "@/games/flappybird";
import { gameMetadata } from "@/i18n/metadata";

export const generateMetadata = gameMetadata("flappybird");

export default function FlappyBirdPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:py-12">
      <GameFlappyBird />
    </main>
  );
}

