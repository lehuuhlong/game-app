'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { playerHref } from '@/components/profile/records';
import { ChampionStage } from '@/components/leaderboard/ChampionStage';
import { Rivalry } from '@/components/leaderboard/Rivalry';
import { Results } from '@/components/leaderboard/Results';
import { HEADING, SEGMENTS, segment } from '@/components/wall/ui';
import { SegmentPill } from '@/components/wall/Segment';

type View = 'rankings' | 'h2h' | 'history';

const VIEWS: { id: View; label: string; short: string }[] = [
  { id: 'rankings', label: 'Rankings', short: 'Rankings' },
  { id: 'h2h', label: 'Head-to-head', short: 'Head-to-head' },
  { id: 'history', label: 'Match history', short: 'History' },
];

function LeaderboardContent() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const requested = params.get('view');
  const view: View = VIEWS.some((v) => v.id === requested) ? (requested as View) : 'rankings';

  // A profile's "Compare with me" links here with ?view=h2h&p1=&p2= to preload the pair.
  const [pair, setPair] = useState<{ p1?: string; p2?: string }>(() => ({
    p1: params.get('p1') ?? undefined,
    p2: params.get('p2') ?? undefined,
  }));
  const openPlayer = (name: string) => router.push(playerHref(name));

  // Views are plain URLs; other params (the selected game and level) carry across.
  const hrefFor = (next: View) => {
    const q = new URLSearchParams(params.toString());
    if (next === 'rankings') q.delete('view');
    else q.set('view', next);
    q.delete('p1');
    q.delete('p2');
    const qs = q.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  };
  const go = (next: View) => router.replace(hrefFor(next), { scroll: false });

  const compare = (p1: string, p2: string) => {
    setPair({ p1, p2 });
    go('h2h');
  };

  return (
    <div data-surface="wall" className="relative isolate min-h-screen">
      <div className="mx-auto flex max-w-5xl flex-wrap items-end justify-between gap-4 px-4 pt-8 sm:px-6 sm:pt-12 lg:px-8">
        <h1 className={`${HEADING} text-[clamp(2.25rem,5vw,3.25rem)] leading-none text-chalk`}>Leaderboard</h1>
        <nav aria-label="Leaderboard views" className={SEGMENTS}>
          {VIEWS.map((v) => {
            const active = v.id === view;
            return (
              <Link
                key={v.id}
                href={hrefFor(v.id)}
                replace
                scroll={false}
                aria-current={active ? 'page' : undefined}
                className={segment(active)}
              >
                {active && <SegmentPill id="leaderboard-view" />}
                <span className="relative sm:hidden">{v.short}</span>
                <span className="relative hidden sm:inline">{v.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div>
        {view === 'rankings' && <ChampionStage onOpenPlayer={openPlayer} />}
        {view === 'h2h' && (
          <Rivalry key={`${pair.p1 ?? ''}|${pair.p2 ?? ''}`} initialP1={pair.p1} initialP2={pair.p2} onOpenPlayer={openPlayer} />
        )}
        {view === 'history' && <Results onOpenPlayer={openPlayer} onCompare={compare} />}
      </div>
    </div>
  );
}

export default function LeaderboardPage() {
  return (
    <Suspense fallback={<div data-surface="wall" className="min-h-screen" />}>
      <LeaderboardContent />
    </Suspense>
  );
}
