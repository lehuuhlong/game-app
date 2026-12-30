'use client';

import { useState } from 'react';
import { useAuth } from '@/components/auth';
import { useFormatter, useTranslations } from 'next-intl';
import { COSMETICS, FRAME_TIERS, frameTier, getFrame, type FrameTier } from '@/config/progression/cosmetics';
import { championFrame, TET_CHAMPIONS } from '@/config/tet2027';
import { useProgressText } from '@/i18n/progressText';
import { FramedAvatar } from './AvatarFrame';

const ink: Record<FrameTier, string> = {
  common: 'bg-[#edf0ef] text-[#435568]',
  rare: 'bg-[#d7f5ed] text-[#136055]',
  epic: 'bg-[#eee6ff] text-[#603a9b]',
  legendary: 'bg-[#ffefbd] text-[#87430c]',
  mythic: 'bg-[#ffe1dc] text-[#a01333]',
};

function Grade({ tier }: { tier: FrameTier }) {
  const t = useTranslations('frames');
  return (
    <span
      className={`inline-flex w-fit items-center gap-1.5 rounded border border-current/25 px-1.5 py-0.5 text-xs font-bold ${ink[tier]}`}
    >
      <svg aria-hidden="true" width="12" height="14" viewBox="0 0 12 14" fill="currentColor">
        <path d="M6 0 12 7 6 14 0 7Z" />
        <path fill="white" fillOpacity=".7" d="M6 2 2 7H6Z" />
      </svg>
      {t(tier)}
    </span>
  );
}

export function FrameBadge({ id }: { id: string }) {
  const frame = getFrame(id);
  return frame ? <Grade tier={frameTier(frame)} /> : null;
}

export function FrameGuide({ season }: { season: number }) {
  const t = useTranslations('frames');
  const text = useProgressText();
  const format = useFormatter();
  const { user } = useAuth();
  const [selected, setSelected] = useState<FrameTier>('legendary');
  const [open, setOpen] = useState(false);
  const catalog = [...COSMETICS, ...Array.from({ length: season }, (_, i) => getFrame(`s${i + 1}-frame`))];
  const frames = catalog.filter((frame) => frame?.kind === 'frame' && frameTier(frame) === selected);

  return (
    <details
      className="mb-4 rounded-md border border-dashed border-border-hover bg-paper p-3"
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className="cursor-pointer py-2 font-hand font-bold text-accent">{t('guide')}</summary>
      {open && (
        <>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {FRAME_TIERS.map((tier) => (
              <button
                type="button"
                key={tier}
                className="min-h-11 rounded-md border-2 border-transparent px-1 hover:bg-accent-light aria-pressed:border-accent"
                aria-pressed={selected === tier}
                onClick={() => setSelected(tier)}
              >
                <Grade tier={tier} />
              </button>
            ))}
          </div>
          <p className="my-3 text-sm text-foreground-secondary" aria-live="polite">
            {t(`${selected}Hint`)}
          </p>
          <ul className="grid grid-cols-2 gap-x-3 gap-y-5 md:grid-cols-4 lg:grid-cols-6">
            {frames.map((f) => {
              if (!f) return null;
              const week = TET_CHAMPIONS.find(([, id]) => id === f.id)?.[0];
              return (
                <li key={f.id} className="flex flex-col items-center gap-1 text-center">
                  <FramedAvatar
                    frameId={f.id}
                    avatarUrl={user?.avatarUrl}
                    username={user?.username ?? 'GP'}
                    size={108}
                  />
                  <span className="font-hand font-bold text-accent">{text.cosmetic(f.id)}</span>
                  {week && (
                    <time className="text-xs text-foreground-secondary" dateTime={week}>
                      {format.dateTime(new Date(week), {
                        month: 'short',
                        day: 'numeric',
                        timeZone: 'Asia/Ho_Chi_Minh',
                      })}
                    </time>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </details>
  );
}

export function ChampionFrame({ week }: { week: string }) {
  const text = useProgressText();
  const id = championFrame(week);
  if (!id) return null;
  return (
    <span className="mt-2 flex items-center gap-2">
      <FramedAvatar frameId={id} username="1" size={64} />
      <span className="flex flex-col items-start gap-1 text-sm font-semibold">
        {text.cosmetic(id)}
        <FrameBadge id={id} />
      </span>
    </span>
  );
}
