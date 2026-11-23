import type { Metadata } from 'next';
import { GameTankBattle } from '@/games/tankbattle';

const TITLE = 'Cyber Tank — Game Portal';
const DESCRIPTION = 
  'Pilot a hover tank through cyber grid sectors: capture uplinks, bank shells off steel pylons, outgun nine hostile unit types and bring down multi-phase boss cores while managing cannon heat.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: ['tank game', 'top-down shooter', 'browser game', 'arcade', 'single player'],
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: 'website',
  },
};

// The root layout already renders <main>; use a <div> here (no nested <main>).
export default function TankBattlePage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:py-8">
      <GameTankBattle />
    </div>
  );
}
