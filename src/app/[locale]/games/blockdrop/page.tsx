import { GameBlockDrop } from '@/games/blockdrop';
import { gameMetadata } from "@/i18n/metadata";

export const generateMetadata = gameMetadata("blockdrop");

export default function BlockDropPage() {
  return (
    <div className="mx-auto max-w-4xl px-2 py-4 sm:py-8">
      <GameBlockDrop />
    </div>
  );
}
