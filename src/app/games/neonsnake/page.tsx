import { GameNeonSnake } from "@/games/neonsnake";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Classic Snake — Garden Arcade | Game Portal",
  description:
    "Play the beloved classic Snake game. Guide the friendly green serpent across a lush garden meadow, munch on crisp red apples, and beat your high score.",
  openGraph: {
    title: "Classic Snake — Garden Arcade",
    description: "Beloved classic Snake game with smooth slithering mechanics and crisp red apples.",
    type: "website",
  },
};

export default function NeonSnakePage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:py-12">
      <GameNeonSnake />
    </div>
  );
}
