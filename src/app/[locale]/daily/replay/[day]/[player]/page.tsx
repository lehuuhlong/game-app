import type { Metadata } from 'next';
import { ReplayViewer } from '@/components/replay/ReplayViewer';

type Params = Promise<{ day: string; player: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { day, player } = await params;
  return {
    title: `${decodeURIComponent(player)}’s Daily Challenge replay, ${day} — Game Portal`,
    description: 'Watch a replay-verified Daily Challenge run step by step.',
    robots: { index: false },
  };
}

export default async function DailyReplayPage({ params }: { params: Params }) {
  const { day, player } = await params;
  return <ReplayViewer day={day} player={decodeURIComponent(player)} />;
}
