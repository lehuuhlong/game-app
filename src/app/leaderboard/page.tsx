'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { playerHref } from '@/components/profile/records';
import { ChampionStage } from '@/components/leaderboard/ChampionStage';
import { Rivalry } from '@/components/leaderboard/Rivalry';
import { Results } from '@/components/leaderboard/Results';
import { FOCUS } from '@/components/landing/observatory/ui';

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
  const reduce = useReducedMotion();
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
    <div className="relative min-h-screen bg-[#03050b] text-slate-100 selection:bg-blue-500/30 selection:text-white">
      <h1 className="sr-only">Leaderboard</h1>

      <div className="relative z-10 mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
        <nav aria-label="Leaderboard views" className="inline-flex rounded-full border border-white/[0.1] bg-[#04060c]/70 p-1">
          {VIEWS.map((v) => {
            const active = v.id === view;
            return (
              <Link
                key={v.id}
                href={hrefFor(v.id)}
                replace
                scroll={false}
                aria-current={active ? 'page' : undefined}
                className={`relative inline-flex h-10 items-center whitespace-nowrap rounded-full px-3 font-[family-name:var(--font-display)] text-[11px] uppercase tracking-[0.12em] transition-colors sm:px-5 sm:tracking-[0.24em] ${FOCUS} ${
                  active ? 'text-amber-100' : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="leaderboard-view"
                    transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 34 }}
                    className="absolute inset-0 rounded-full border border-amber-200/55 bg-amber-300/[0.07]"
                  />
                )}
                <span className="relative sm:hidden">{v.short}</span>
                <span className="relative hidden sm:inline">{v.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className={view === 'rankings' ? 'sm:-mt-16' : ''}>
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
    <Suspense fallback={<div className="min-h-screen bg-[#03050b]" />}>
      <LeaderboardContent />
    </Suspense>
  );
}
