import type { Metadata } from 'next';
import { GameLatticeBurst } from '@/games/latticeburst';

const TITLE = 'Lattice Burst — Game Portal';
const DESCRIPTION =
  'Play Lattice Burst free in your browser: drag pieces onto an 8×8 grid, burst full rows and columns, chain streak multipliers and resume your saved run any time.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: ['block puzzle', 'grid puzzle', 'line clear', 'browser game', 'single player'],
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: 'website',
  },
};

// The root layout already renders <main>; use a <div> here (no nested <main>).
export default function LatticeBurstPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:py-8">
      <GameLatticeBurst />
    </div>
  );
}
