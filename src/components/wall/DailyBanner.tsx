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
      className="sticky-note taped mt-9 flex flex-col gap-3 px-5 pb-4 pt-5 [--note-rot:-0.5deg] [--tape-w:96px] sm:flex-row sm:items-center sm:justify-between sm:px-6"
    >
      <div className="min-w-0">
        <p className="font-hand text-sm font-bold uppercase tracking-[0.12em] text-pen">Daily challenge</p>
        <p className="mt-1 text-[15px] leading-snug">
          {title ? (
            <>
              Today: <span className="font-hand text-[19px] font-bold">{title}</span>. Same board for everyone, one ranked try.
            </>
          ) : (
            <>One shared board a day, one ranked try, a streak to keep.</>
          )}
        </p>
      </div>
      <Link href="/daily" className={`btn-ink h-11 shrink-0 self-start px-5 text-[14px] sm:self-auto ${FOCUS}`}>
        Play today&apos;s board
      </Link>
    </section>
  );
}
