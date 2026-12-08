import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { ReplayViewer } from '@/components/replay/ReplayViewer';

type Params = Promise<{ day: string; player: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { day, player } = await params;
  const t = await getTranslations('replay.meta');
  return {
    title: t('title', { player: decodeURIComponent(player), day }),
    description: t('description'),
    robots: { index: false },
  };
}

export default async function DailyReplayPage({ params }: { params: Params }) {
  const { day, player } = await params;
  return <ReplayViewer day={day} player={decodeURIComponent(player)} />;
}
