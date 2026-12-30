'use client';

import { useRef, useState } from 'react';
import { useFormatter, useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { useProgressText } from '@/i18n/progressText';
import { useAuth } from '@/components/auth';
import { EventEmblem } from '@/components/seasonal';
import { QuestCalendar } from './QuestCalendar';
import { FrameRing, FramedAvatar } from '@/components/progress/AvatarFrame';
import { FrameBadge } from '@/components/progress/FrameTier';
import { FRAME_TIERS, frameTier, getCosmetic, type FrameDef } from '@/config/progression/cosmetics';
import { THEMES } from '@/config/progression/events';
import {
  DAY_MS,
  OPENING_GIFTS,
  TET_CHAMPIONS,
  TET_GIFT_FRAMES,
  TET_ID,
  TET_OPEN,
  TRAILS_OPEN,
  tetDay,
} from '@/config/tet2027';
import { VN_OFFSET_MS } from '@/lib/vnTime';
import type { EventOverview } from '@/app/api/admin/events/route';
import { BTN_PRIMARY, BTN_SECONDARY, CARD, INPUT, LABEL, gameName } from './ui';

type Entry = EventOverview['schedule'][number];

function useDateLabel() {
  const format = useFormatter();
  return (at: number) =>
    format.dateTime(at, { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Asia/Ho_Chi_Minh' });
}

function status(ev: Entry, data: EventOverview) {
  if (data.activeId === ev.id || (ev.id === TET_ID && tetDay(data.now))) return 'active';
  if (data.now < ev.visibleFrom) return 'upcoming';
  return data.now >= ev.end ? 'past' : 'waiting';
}

function EventDetails({ ev, state, onFrames }: { ev: Entry; state: ReturnType<typeof status>; onFrames: () => void }) {
  const t = useTranslations('admin.events');
  const spring = useTranslations('tet');
  const rewards = useTranslations('rewards.event');
  const text = useProgressText();
  const date = useDateLabel();
  const theme = THEMES[ev.theme];
  const tet = ev.id === TET_ID;
  const gifts: [number, string][] = tet
    ? [
        [TET_OPEN, OPENING_GIFTS[0]],
        ...Object.entries(TET_GIFT_FRAMES).flatMap(([day, id]): [number, string][] =>
          id ? [[TET_OPEN + (Number(day) - 1) * DAY_MS, id]] : [],
        ),
      ]
    : theme.giftFrame && ev.giftFrameDay
      ? [[ev.start + (ev.giftFrameDay - 1) * DAY_MS, theme.giftFrame]]
      : [];
  return (
    <section className={`${CARD} min-w-0 p-4 sm:p-6`} aria-live="polite">
      <div className="flex items-center gap-4">
        <div className="shrink-0">
          <EventEmblem theme={ev.theme} size={82} />
        </div>
        <div>
          <h2 className="text-xl font-bold">{text.eventName(ev)}</h2>
          <p className="mt-1 text-sm text-foreground-secondary">{text.eventTagline(ev)}</p>
          <p className="mt-1 text-xs text-foreground-muted">
            <code>{ev.id}</code> · {t(state)}
          </p>
        </div>
      </div>
      <dl className="my-5 grid gap-4 text-sm sm:grid-cols-2">
        <div>
          <dt className={LABEL}>{t('theme')}</dt>
          <dd className="mt-1 font-medium">
            {date(ev.visibleFrom)} – {date(ev.end - 1)}
          </dd>
        </div>
        <div>
          <dt className={LABEL}>{t('board')}</dt>
          <dd className="mt-1">
            {gameName(ev.featuredGame)} · {ev.scoringStart ? date(ev.scoringStart) : t('none')} – {date(ev.end - 1)}
          </dd>
        </div>
        <div>
          <dt className={LABEL}>{t('appearance')}</dt>
          <dd className="mt-1 flex flex-wrap items-center gap-2">
            {[theme.accent, theme.secondary].map((c) => (
              <span key={c} className="inline-flex items-center gap-1 font-mono text-xs">
                <span className="size-4 rounded-full border border-black/10" style={{ backgroundColor: c }} />
                {c}
              </span>
            ))}
            {t(`particles.${theme.particle}`)}
          </dd>
        </div>
        <div>
          <dt className={LABEL}>{t('total')}</dt>
          <dd className="mt-1">{spring('coins', { count: ev.giftCoins })}</dd>
        </div>
      </dl>
      {ev.overlaps.map(({ id, start, end, board, theme: visible }) => (
        <div key={id} className="mb-4 rounded-xl border border-[#ddbb6f] bg-[#fff5d9] p-3 text-sm text-[#754214]">
          <strong>
            {t('overlap')} · {text.eventName({ id })} · {date(start)} – {date(end - 1)}
          </strong>
          <p>
            {t('theme')} · {visible && text.eventName({ id: visible })}
          </p>
          <p>
            {t('board')} · {board && text.eventName({ id: board })}
          </p>
        </div>
      ))}
      <div className="grid gap-5 border-t border-border pt-4 text-sm sm:grid-cols-2">
        <div>
          <h3 className="font-semibold">{t('gifts')}</h3>
          {tet && (
            <p className="mt-2">
              Tet Treats · {date(TET_OPEN)}
              <br />
              Goat Trails · {date(TRAILS_OPEN)}
            </p>
          )}
          {gifts.map(([at, id]) => (
            <p className="mt-2 flex items-center gap-2" key={id}>
              {id.startsWith('frame-') && (
                <span className="relative size-9 shrink-0">
                  <FrameRing frameId={id} size={36} />
                </span>
              )}
              <span>
                {text.cosmetic(id)} · {date(at)}
              </span>
            </p>
          ))}
          {theme.shopItems.map((id) => (
            <p key={id} className="mt-2">
              {t('sources.shop')} · {text.cosmetic(id)} · {spring('coins', { count: getCosmetic(id)?.price ?? 0 })}
            </p>
          ))}
        </div>
        <div>
          <h3 className="font-semibold">{rewards('quests')}</h3>
          <ul className="mt-2 space-y-2">
            {ev.quests.map((q) => (
              <li key={q.id}>
                {text.eventQuest(q, ev.featuredGame, q.id)} · <strong>{spring('coins', { count: q.coins })}</strong>
              </li>
            ))}
          </ul>
          <p className="mt-2 font-medium text-accent">{text.cosmetic(theme.questTitle)}</p>
        </div>
      </div>
      <div className="mt-5 flex flex-wrap gap-2">
        <Link className={BTN_SECONDARY} target="_blank" rel="noopener noreferrer" href={`/?event=${ev.theme}`}>
          {t('preview')} ↗
        </Link>
        <button className={BTN_PRIMARY} onClick={onFrames}>
          {t('library')}
        </button>
      </div>
    </section>
  );
}

function FrameTile({ frame, portrait }: { frame: FrameDef; portrait: boolean }) {
  const { user } = useAuth();
  const t = useTranslations('admin.events');
  const text = useProgressText();
  const spring = useTranslations('tet');
  const date = useDateLabel();
  const week = TET_CHAMPIONS.find(([, id]) => id === frame.id)?.[0];
  const gift = Object.entries(TET_GIFT_FRAMES).find(([, id]) => id === frame.id)?.[0];
  return (
    <li className={`${CARD} flex min-w-0 flex-col items-center gap-1.5 p-3 text-center`}>
      {portrait ? (
        <FramedAvatar frameId={frame.id} username={user?.username ?? 'GP'} avatarUrl={user?.avatarUrl} size={112} />
      ) : (
        <span className="relative size-28">
          <FrameRing frameId={frame.id} size={112} />
        </span>
      )}
      <h3 className="font-semibold">{text.cosmetic(frame.id)}</h3>
      <FrameBadge id={frame.id} />
      <span className="text-xs text-foreground-secondary">
        {t(`sources.${frame.source}`)}
        {frame.price ? ` · ${spring('coins', { count: frame.price })}` : null}
        {week && ` · ${date(Date.parse(week))}`}
        {gift && ` · ${date(TET_OPEN + (Number(gift) - 1) * DAY_MS)}`}
      </span>
      <code className="mt-auto break-all text-xs text-foreground-muted">{frame.id}</code>
    </li>
  );
}

export function EventCatalog({ data, refresh }: { data: EventOverview; refresh: () => void }) {
  const t = useTranslations('admin.events');
  const admin = useTranslations('admin');
  const rarity = useTranslations('frames');
  const text = useProgressText();
  const date = useDateLabel();
  const [selected, setSelected] = useState('');
  const [query, setQuery] = useState('');
  const [tier, setTier] = useState('');
  const [theme, setTheme] = useState('');
  const [source, setSource] = useState('');
  const [portrait, setPortrait] = useState(false);
  const library = useRef<HTMLElement>(null);
  const { now, schedule, frames } = data;
  const ev =
    schedule.find((e) => e.id === selected) ??
    schedule.find((e) => e.id === (tetDay(now) ? TET_ID : data.activeId)) ??
    schedule.find((e) => e.visibleFrom > now) ??
    schedule[schedule.length - 1];
  const visible = frames.filter(
    (f) =>
      (!tier || frameTier(f) === tier) &&
      (!theme || theme === f.theme) &&
      (!source || source === f.source) &&
      `${f.id} ${text.cosmetic(f.id)}`.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const year = new Date(now + VN_OFFSET_MS).getUTCFullYear();
  const showFrames = (filter: string) => {
    setTheme(filter);
    setSource('');
    setQuery('');
    setTier('');
    library.current?.scrollIntoView({ block: 'start' });
  };
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <Link className="inline-flex min-h-11 items-center text-sm font-semibold text-accent" href="/admin">
        ← {admin('title')}
      </Link>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">{t('title')}</h1>
          <p className="mt-1 text-sm text-foreground-secondary">
            {t('subtitle')} · {date(now)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className={BTN_SECONDARY} onClick={refresh}>
            {admin('refresh')}
          </button>
          <button className={BTN_PRIMARY} onClick={() => showFrames('')}>
            {t('library')} · {frames.length}
          </button>
        </div>
      </header>
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <div className={`${CARD} min-w-0 p-4`}>
          <h2 className="mb-3 font-bold">{t('calendar')}</h2>
          <select
            aria-label={t('calendar')}
            className={INPUT}
            value={ev.id}
            onChange={(e) => setSelected(e.target.value)}
          >
            {[year - 1, year, year + 1].map((y) => (
              <optgroup key={y} label={String(y)}>
                {schedule
                  .filter((e) => e.id.endsWith(`-${y}`))
                  .map((e) => (
                    <option value={e.id} key={e.id}>
                      {text.eventName(e)} · {date(e.visibleFrom)}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
          <div className="mt-3 flex max-h-48 lg:max-h-[24rem] flex-col gap-1 overflow-y-auto">
            {schedule
              .filter((e) => e.end > now)
              .map((e) => (
                <button
                  key={e.id}
                  className="rounded-xl border border-transparent px-3 py-2.5 text-left hover:bg-surface-hover aria-pressed:border-accent aria-pressed:bg-accent-light"
                  aria-pressed={e.id === ev.id}
                  onClick={() => setSelected(e.id)}
                >
                  <span className="block font-semibold">{text.eventName(e)}</span>
                  <span className="text-xs text-foreground-secondary">
                    {t(status(e, data))} · {date(e.visibleFrom)}
                  </span>
                </button>
              ))}
          </div>
        </div>
        <EventDetails ev={ev} state={status(ev, data)} onFrames={() => showFrames(ev.theme)} />
      </div>
      <QuestCalendar data={data} />
      <section ref={library} className="mt-10 scroll-mt-24" id="frames">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold">
            {t('library')}{' '}
            <span className="font-mono text-sm" aria-live="polite">
              {visible.length} / {frames.length}
            </span>
          </h2>
          <label className="inline-flex min-h-11 items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={portrait}
              onChange={(e) => setPortrait(e.target.checked)}
              className="size-4 accent-accent"
            />
            {t('mine')}
          </label>
        </div>
        <div className="mb-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1.2fr_1fr]">
          <input
            className={INPUT}
            type="search"
            aria-label={t('search')}
            placeholder={t('search')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select className={INPUT} aria-label={rarity('guide')} value={tier} onChange={(e) => setTier(e.target.value)}>
            <option value="">
              {rarity('guide')} · {t('all')}
            </option>
            {FRAME_TIERS.map((k) => (
              <option key={k} value={k}>
                {rarity(k)}
              </option>
            ))}
          </select>
          <select className={INPUT} aria-label={t('theme')} value={theme} onChange={(e) => setTheme(e.target.value)}>
            <option value="">
              {t('theme')} · {t('all')}
            </option>
            {Object.keys(THEMES).map((id) => (
              <option key={id} value={id}>
                {text.eventName({ id })}
              </option>
            ))}
          </select>
          <select className={INPUT} aria-label={t('source')} value={source} onChange={(e) => setSource(e.target.value)}>
            <option value="">
              {t('source')} · {t('all')}
            </option>
            {Array.from(new Set(frames.map((f) => f.source))).map((k) => (
              <option key={k} value={k}>
                {t(`sources.${k}`)}
              </option>
            ))}
          </select>
        </div>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {visible.map((f) => (
            <FrameTile key={f.id} frame={f} portrait={portrait} />
          ))}
        </ul>
        {!visible.length && <p className={`${CARD} p-6 text-center`}>{t('noMatch')}</p>}
      </section>
    </div>
  );
}
