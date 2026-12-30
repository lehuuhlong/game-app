'use client';

import { useState } from 'react';
import { useFormatter, useTranslations } from 'next-intl';
import { useAuth } from '@/components/auth';
import { FramedAvatar, useProgress, CheckIcon } from '@/components/progress';
import { useSeasonal } from '@/components/seasonal';
import { FrameBadge } from '@/components/progress/FrameTier';
import { TitleArt } from '@/components/tet/GiftArt';
import { Packet } from '@/components/tet/Art';
import { Link } from '@/i18n/navigation';
import { useProgressText } from '@/i18n/progressText';
import { THEMES } from '@/config/progression/events';
import { getFrame } from '@/config/progression/cosmetics';
import { VN_OFFSET_MS } from '@/lib/vnTime';
import { useVietnamDate } from '@/hooks/useVietnamDate';
import {
  DAY_MS,
  OPENING_GIFTS,
  TET_CHAMPIONS,
  TET_GIFT_FRAMES,
  TET_ID,
  TET_OPEN,
  TET_RANKED,
  tetCoins,
  tetDay,
} from '@/config/tet2027';
import { BTN, BTN_GHOST, CARD, ErrorNote, Section, useAction } from './ui';

const FRAMES = [
  ...Object.values(TET_GIFT_FRAMES).filter((id): id is string => !!id),
  ...THEMES.tet.shopItems.filter((id) => getFrame(id)),
];

export function TetCalendar({ onLogin }: { onLogin?: () => void }) {
  const { progress } = useProgress();
  const { theme } = useSeasonal();
  const now = useVietnamDate();
  const day = progress?.tet?.day ?? tetDay(now);
  if (!day && !(theme === 'tet' && now && now < TET_OPEN)) return null;
  return <Calendar key={day} day={day} onLogin={onLogin} />;
}

function Calendar({ day, onLogin }: { day: number; onLogin?: () => void }) {
  const { user } = useAuth();
  const { progress, act, refresh } = useProgress();
  const t = useTranslations('tet');
  const event = useTranslations('rewards.event');
  const frames = useTranslations('frames');
  const text = useProgressText();
  const format = useFormatter();
  const gift = useAction();
  const [week, setWeek] = useState(Math.max(0, Math.floor((day - 1) / 7)));
  const [preview, setPreview] = useState<string | null>(null);
  const opened = progress?.tet?.opened ?? [];
  const todayId = day ? (TET_GIFT_FRAMES[day] ?? OPENING_GIFTS[day - 1]) : OPENING_GIFTS[1];
  const item = preview ?? todayId;
  const owned = progress?.cosmetics.owned.find((c) => c.id === item);
  const equipped = owned && progress?.cosmetics[owned.kind] === item;
  const ev = progress?.event;
  const date = (d: number) =>
    format.dateTime(TET_OPEN + (d - 1) * DAY_MS, {
      day: '2-digit',
      month: 'short',
      timeZone: 'Asia/Ho_Chi_Minh',
    });

  const claim = () =>
    gift.run('gift', async () => {
      const response = await act(
        day <= 2
          ? { action: 'claimOpeningGift', day }
          : { action: 'claimEventGift', eventId: TET_ID, day: day - OPENING_GIFTS.length },
      );
      if (response.error) await refresh();
      return response;
    });

  const board = TET_CHAMPIONS.find(([, id]) => id === item);
  const giftDay = Object.entries(TET_GIFT_FRAMES).find(([, id]) => id === item)?.[0];
  const frameHint = board
    ? frames('weekly', {
        date: format.dateTime(new Date(board[0]), {
          day: 'numeric',
          month: 'short',
          timeZone: 'Asia/Ho_Chi_Minh',
        }),
      })
    : giftDay
      ? t('giftDate', { date: date(Number(giftDay)) })
      : t('inShop', { price: getFrame(item)?.price ?? 0 });
  return (
    <Section
      title={t('calendar')}
      aside={
        <span className="stamp h-auto w-auto rounded-md border-2 px-2 py-1 text-sm tabular-nums">
          {day ? t('day', { day }) : t('preview')}
        </span>
      }
    >
      <div
        data-calendar
        className={`${CARD} taped-corners grid scroll-mt-20 items-center gap-6 p-4 text-center sm:p-6 md:grid-cols-2`}
      >
        <div className="flex flex-col items-center gap-2" aria-live="polite">
          {item?.startsWith('frame-') ? (
            <FramedAvatar frameId={item} avatarUrl={user?.avatarUrl} username={user?.username ?? 'GP'} size={172} />
          ) : (
            <svg aria-hidden="true" viewBox="-68 -66 136 125" className="w-32">
              <TitleArt />
            </svg>
          )}
          <h3 className="font-hand text-2xl font-bold text-accent">
            {item ? text.cosmetic(item) : t('coins', { count: tetCoins(day) })}
          </h3>
          {item?.startsWith('frame-') && <FrameBadge id={item} />}
          {preview ? (
            <>
              <p className="text-sm text-foreground-secondary">
                {board ? (
                  <Link href="/weekly" className="scribble-link">
                    {frameHint}
                  </Link>
                ) : (
                  frameHint
                )}
              </p>
              <button className={BTN_GHOST} onClick={() => setPreview(null)}>
                {day ? t('today') : t('preview')}
              </button>
            </>
          ) : !day ? (
            <p>{frameHint}</p>
          ) : onLogin ? (
            <button className={BTN} onClick={onLogin}>
              {t('signIn')}
            </button>
          ) : !opened.includes(day) ? (
            <button type="button" disabled={gift.busy !== null} className={BTN} onClick={claim}>
              {day <= 2 ? event('claim') : event('openGift', { coins: tetCoins(day) })}
            </button>
          ) : (
            <span className="inline-flex min-h-11 items-center gap-2 font-semibold text-pen">
              <CheckIcon size={16} />
              {event('giftOpened')}
            </span>
          )}
          {owned && (
            <button
              disabled={!!equipped || !!gift.busy}
              className={BTN}
              onClick={() => gift.run('equip', () => act({ action: 'equip', slot: owned.kind, id: item }))}
            >
              {equipped ? t('equipped') : t('equip')}
            </button>
          )}
          <ErrorNote error={gift.error} />
        </div>
        <div className="min-w-0">
          <div className="flex items-center justify-between">
            {[-1, 1].map((dir) => (
              <button
                key={dir}
                type="button"
                className={`${BTN_GHOST} w-11 !px-0 last-of-type:order-2 disabled:opacity-40`}
                aria-label={dir === -1 ? t('previous') : t('next')}
                disabled={week + dir < 0 || week + dir >= 6}
                onClick={() => setWeek(week + dir)}
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 20 20"
                  aria-hidden="true"
                  className={dir === 1 ? 'rotate-180' : ''}
                >
                  <path d="M13 4L7 10l6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </button>
            ))}
            <span className="order-1 font-hand text-lg font-bold tabular-nums text-accent" aria-live="polite">
              {t('week', { week: week + 1 })}
            </span>
          </div>
          <ol aria-label={event('calendar')} className="my-3 grid grid-cols-7 gap-1 sm:gap-2">
            {Array.from({ length: 7 }, (_, index) => {
              const d = week * 7 + index + 1;
              const got = opened.includes(d);
              const state = got ? 'received' : d === day ? 'today' : d < day ? 'missed' : 'later';
              return (
                <li
                  key={d}
                  aria-current={d === day ? 'date' : undefined}
                  className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-md border font-mono text-sm font-semibold tabular-nums ${d === day ? 'border-2 border-accent bg-sticky' : got ? 'border-pen bg-pen-light text-pen' : d < day ? 'border-border bg-background-secondary text-foreground-muted' : 'border-dashed border-border-hover'}`}
                >
                  <span className="sr-only">
                    {date(d)} · {t(state)}
                  </span>
                  <span aria-hidden="true">{new Date(TET_OPEN + (d - 1) * DAY_MS + VN_OFFSET_MS).getUTCDate()}</span>
                  {got ? (
                    <CheckIcon size={16} />
                  ) : d < day ? (
                    <span aria-hidden="true" className="my-[7px] w-3 border-b-2" />
                  ) : TET_GIFT_FRAMES[d] ? (
                    <span
                      aria-label={text.cosmetic(TET_GIFT_FRAMES[d]) ?? undefined}
                      className="size-4 rounded-full border-[3px] border-amber-600"
                    />
                  ) : (
                    <svg width="14" height="16" aria-hidden="true" viewBox="-18 -21 36 42">
                      <Packet />
                    </svg>
                  )}
                </li>
              );
            })}
          </ol>
          <p className="text-sm text-foreground-secondary">{t('reset')}</p>
          <div className="mt-5 border-t border-dashed border-border-hover pt-3">
            <p className="font-hand font-bold text-accent">{t('tryFrames')}</p>
            {[FRAMES, TET_CHAMPIONS.map(([, id]) => id)].map((ids, index) => (
              <div key={index} className="mt-2">
                <p className="text-xs font-semibold text-foreground-secondary">
                  {index ? frames('winners') : t('gifts')}
                </p>
                <div className="mx-auto mt-1 flex max-w-[372px] flex-wrap justify-center gap-1">
                  {ids.map((id) => (
                    <button
                      key={id}
                      type="button"
                      title={text.cosmetic(id) ?? id}
                      aria-label={text.cosmetic(id) ?? id}
                      aria-pressed={item === id}
                      className="flex size-11 items-center justify-center rounded-full outline-offset-1 hover:bg-accent-light aria-pressed:outline-2 aria-pressed:outline-accent sm:size-[58px] [&>span]:scale-[.78] sm:[&>span]:scale-100"
                      onClick={(event) => {
                        setPreview(id === preview || id === todayId ? null : id);
                        const card = event.currentTarget.closest('[data-calendar]');
                        if (card && card.getBoundingClientRect().top < 64) card.scrollIntoView({ block: 'start' });
                      }}
                    >
                      <FramedAvatar
                        frameId={id}
                        avatarUrl={user?.avatarUrl}
                        username={user?.username ?? 'GP'}
                        size={52}
                      />
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-4 border-t border-dashed border-border-hover pt-4 md:col-span-2">
          {day > 0 && day <= 2 && ev?.id === 'newyear-2026' && (
            <a className="btn-pencil" href="#new-year">
              {t('newYear')}
            </a>
          )}
          {day > 0 && (
            <Link className="btn-pencil" href="/games/tettreats">
              Tet Treats
            </Link>
          )}
          {day >= 2 && (
            <Link className="btn-pencil" href="/games/goattrails">
              Goat Trails
            </Link>
          )}
          {day > 0 && day <= 2 && (
            <p className="text-sm">
              {t('ranked', {
                date: format.dateTime(TET_RANKED, {
                  month: 'short',
                  day: 'numeric',
                  timeZone: 'Asia/Ho_Chi_Minh',
                }),
              })}
            </p>
          )}
          {ev?.id === TET_ID && (
            <a className="btn-pencil" href="#tet-board">
              {t('board')}
            </a>
          )}
        </div>
      </div>
    </Section>
  );
}
