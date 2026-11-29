import type { Metadata } from 'next';
import { GameMazeMuncher } from '@/games/mazemuncher';

const TITLE = 'Neon Maze Muncher — Game Portal';
const DESCRIPTION =
  'Maze runner with a new procedurally generated labyrinth every stage. Chain data bits into ×3 streaks, dodge four sentinels that patrol until an alert surge, and overcharge to take them down for up to 1,000 points each.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: ['maze chase', 'maze game', 'procedural maze', 'browser game', 'arcade', 'single player'],
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: 'website',
  },
};

// The root layout already renders <main>; use a <div> here (no nested <main>).
export default function MazeMuncherPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:py-8">
      <GameMazeMuncher />
    </div>
  );
}
