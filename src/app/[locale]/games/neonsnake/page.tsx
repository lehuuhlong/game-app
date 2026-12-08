import { GameNeonSnake } from "@/games/neonsnake";
import { gameMetadata } from "@/i18n/metadata";

export const generateMetadata = gameMetadata("neonsnake");

export default function NeonSnakePage() {
  return (
    <div className="w-full min-h-[calc(100vh-4rem)] flex flex-col items-center justify-center px-4 py-8">
      <GameNeonSnake />
    </div>
  );
}
