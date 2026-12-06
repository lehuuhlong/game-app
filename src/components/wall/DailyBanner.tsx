'use client';

import Link from 'next/link';
import { useSyncExternalStore } from 'react';
import { dailyRuleFor } from '@/config/daily';
import { getGameDisplayTitle } from '@/config/games';
import { vnDayKey } from '@/lib/vnTime';
import { FOCUS } from './ui';

const noSubscribe = () => () => {};

/**
 * /games: the way into today's Daily Challenge. The page is prerendered, so the day's game is
 * named only in the browser (the server snapshot is null and the line reads generically).
 */
export function DailyBanner() {
  const day = useSyncExternalStore(noSubscribe, () => vnDayKey(), () => null);
  const title = day ? getGameDisplayTitle(dailyRuleFor(day).id) : null;

  return (
    <section
      aria-label="Daily Challenge"
      className="mt-6 flex flex-col gap-3 rounded-2xl border wall-glass p-4 shadow-wall-card sm:flex-row sm:items-center sm:justify-between sm:p-5"
    >
      <div className="min-w-0">
        <p className="font-mono text-[12px] uppercase tracking-[0.16em] text-chalk-3">Daily Challenge</p>
        <p className="mt-1 text-[15px] text-chalk">
          {title ? (
            <>
              Today: <span className="font-bold">{title}</span>. Same board for everyone, one ranked attempt.
            </>
          ) : (
            <>One shared board a day, one ranked attempt, a streak to keep.</>
          )}
        </p>
      </div>
      <Link
        href="/daily"
        className={`inline-flex h-10 shrink-0 items-center justify-center rounded-xl bg-cta px-4 text-[14px] font-bold text-cta-foreground transition-colors duration-200 hover:bg-cta-hover ${FOCUS}`}
      >
        Play today’s board
      </Link>
    </section>
  );
}
