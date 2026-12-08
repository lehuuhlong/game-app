'use client';

import { Link } from '@/i18n/navigation';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { dailyRuleFor } from '@/config/daily';
import { getGameDisplayTitle } from '@/config/games';
import { vnDayKey } from '@/lib/vnTime';
import { FOCUS } from './ui';
import { useTranslations } from 'next-intl';
import { useAuth } from '@/components/auth/AuthProvider';

const noSubscribe = () => () => {};

/**
 * /games: the way into today's Daily Challenge. The page is prerendered, so the day's game is
 * named only in the browser (the server snapshot is null and the line reads generically).
 * A signed-in player who has already used today's ranked attempt doesn't see it.
 */
export function DailyBanner() {
  const day = useSyncExternalStore(noSubscribe, () => vnDayKey(), () => null);
  const title = day ? getGameDisplayTitle(dailyRuleFor(day).id) : null;
  const t = useTranslations('dailyBanner');
  const { user } = useAuth();
  const userId = user?.id ?? null;
  // "<userId>:<day>" of a player who has played that day, so a switch of account or day shows it again.
  const [playedKey, setPlayedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    fetch('/api/daily?mine=1', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { day?: string; played?: boolean } | null) => {
        if (!cancelled && data?.played && data.day) setPlayedKey(`${userId}:${data.day}`);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [userId]);

  if (userId && day && playedKey === `${userId}:${day}`) return null;

  return (
    <section
      aria-label={t('label')}
      className="sticky-note taped mt-9 flex flex-col gap-3 px-5 pb-4 pt-5 [--note-rot:-0.5deg] [--tape-w:96px] sm:flex-row sm:items-center sm:justify-between sm:px-6"
    >
      <div className="min-w-0">
        <p className="font-hand text-sm font-bold uppercase tracking-[0.12em] text-pen">{t('label')}</p>
        <p className="mt-1 text-[15px] leading-snug">
          {title ? (
            t.rich('today', { game: title, b: (chunks) => <span className="font-hand text-[19px] font-bold">{chunks}</span> })
          ) : (
            t('generic')
          )}
        </p>
      </div>
      <Link href="/daily" className={`btn-ink h-11 shrink-0 self-start px-5 text-[14px] sm:self-auto ${FOCUS}`}>
        {t('play')}
      </Link>
    </section>
  );
}
