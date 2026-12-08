'use client';

import { Link } from '@/i18n/navigation';
import { useEffect, useSyncExternalStore } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { dailyRuleFor } from '@/config/daily';
import { getGameDisplayTitle } from '@/config/games';
import { vnDayKey } from '@/lib/vnTime';
import { checkPlayed, needsCheck, playedStatus, subscribePlayed, type PlayedStatus } from '@/components/daily/playedStore';
import { FOCUS } from './ui';
import { useTranslations } from 'next-intl';
import { useAuth } from '@/components/auth/AuthProvider';

const noSubscribe = () => () => {};
const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * /games: the way into today's Daily Challenge. The page is prerendered and doesn't know the
 * player, so the banner appears only once the browser knows it should: at once for a guest or a
 * player this tab already knows hasn't played today, after `/api/daily?mine=1` otherwise (it then
 * opens smoothly instead of pushing the page). A player who has used today's ranked attempt never
 * sees it, and that answer is remembered (playedStore) so no request is made again that day.
 */
export function DailyBanner() {
  const day = useSyncExternalStore(noSubscribe, () => vnDayKey(), () => null);
  const t = useTranslations('dailyBanner');
  const reduceMotion = useReducedMotion();
  const { user, isLoading } = useAuth();
  const userId = user?.id ?? null;

  const status = useSyncExternalStore<PlayedStatus>(
    subscribePlayed,
    () => (userId && day ? playedStatus(userId, day) : 'unknown'),
    () => 'unknown'
  );

  useEffect(() => {
    if (isLoading || !userId || !day || !needsCheck(userId, day)) return;
    void checkPlayed(userId, day);
  }, [isLoading, userId, day]);

  const show = day !== null && !isLoading && (!userId || status === 'open');
  const title = day ? getGameDisplayTitle(dailyRuleFor(day).id) : null;

  return (
    <AnimatePresence initial={false}>
      {show && (
        <motion.div
          key="daily-banner"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={reduceMotion ? { duration: 0 } : { duration: 0.32, ease: EASE }}
          // Room for the tilt, tape and shadow while the height is clipped; the margins cancel it out.
          className="-mx-3 -mb-3 overflow-hidden px-3 pb-3"
        >
          <section
            aria-label={t('label')}
            className="sticky-note taped mt-9 flex flex-col gap-3 px-5 pb-4 pt-5 [--note-rot:-0.5deg] [--tape-w:96px] sm:flex-row sm:items-center sm:justify-between sm:px-6"
          >
            <div className="min-w-0">
              <p className="font-hand text-sm font-bold uppercase tracking-[0.12em] text-pen">{t('label')}</p>
              <p className="mt-1 text-[15px] leading-snug">
                {title
                  ? t.rich('today', { game: title, b: (chunks) => <span className="font-hand text-[19px] font-bold">{chunks}</span> })
                  : t('generic')}
              </p>
            </div>
            <Link href="/daily" className={`btn-ink h-11 shrink-0 self-start px-5 text-[14px] sm:self-auto ${FOCUS}`}>
              {t('play')}
            </Link>
          </section>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
