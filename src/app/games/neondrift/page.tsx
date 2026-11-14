import type { Metadata } from 'next';
import { GameNeonDrift } from '@/games/neondrift';

export const metadata: Metadata = {
  title: 'Neon Drift 3D — Cyber GT Racing & Ghost Replay — Game Portal',
  description:
    'High-octane 3D third-person cyber GT racing. Pilot a sleek supercar with animated wheels, carve drift lines across glowing neon curves, and race against your 3D Holographic Ghost in real time.',
  openGraph: {
    title: 'Neon Drift 3D — Cyber GT Racing & Ghost Replay — Game Portal',
    description:
      'High-octane 3D third-person cyber GT racing. Pilot a sleek supercar with animated wheels, carve drift lines across glowing neon curves, and race against your 3D Holographic Ghost in real time.',
  },
  keywords: [
    'neon drift 3d',
    'cyber racing',
    'drift game',
    'three.js racing',
    'webgl racer',
    'ghost car replay',
    'time trial',
    'browser 3d game',
    'game portal',
  ],
};

export default function NeonDriftPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:py-8">
      <GameNeonDrift />
    </main>
  );
}
