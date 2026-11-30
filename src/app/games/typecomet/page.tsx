import type { Metadata } from 'next';
import { GameTypeComet } from '@/games/typecomet';

const TITLE = 'Keystroke Comet — Game Portal';
const DESCRIPTION = 'Typing-defense arcade game: lock onto falling comets by their first letter and type each word to protect your orbital station. Type English words from their Vietnamese meaning and IPA, or Japanese romaji and Chinese pinyin, at your level.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: ['typing game', 'typing practice', 'romaji', 'pinyin', 'browser game', 'arcade', 'single player'],
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: 'website',
  },
};

// The root layout already renders <main>; use a <div> here (no nested <main>).
export default function TypeCometPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:py-8">
      <GameTypeComet />
    </div>
  );
}
