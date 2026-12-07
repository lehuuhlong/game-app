'use client';

/**
 * Rewards on a public profile: level, equipped title and frame (shown in the header),
 * plus a strip of unlocked achievements and trophies.
 */

import { useEffect, useState } from 'react';
import { ACHIEVEMENT_BY_ID } from '@/config/progression/achievements';
import { StarIcon, FlameIcon } from '@/components/progress';
import { PrizeDoodle } from '@/components/notebook/Prize';
import { HEADING } from '@/components/wall/ui';

export interface PublicProgress {
  level: number;
  frame: string | null;
  title: string | null;
  streak: number;
  bestStreak: number;
  achievements: { id: string; at: number }[];
  trophies: { label: string; rank: number }[];
}

export function usePublicProgress(username: string | null | undefined) {
  const [data, setData] = useState<PublicProgress | null>(null);
  useEffect(() => {
    if (!username) return;
    let cancelled = false;
    const load = () =>
      fetch(`/api/progress/public?username=${encodeURIComponent(username)}`, { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => !cancelled && setData(d?.progress ?? null))
        .catch(() => {});
    load();
    window.addEventListener('userProfileUpdated', load);
    return () => {
      cancelled = true;
      window.removeEventListener('userProfileUpdated', load);
    };
  }, [username]);
  return data;
}

// Tier pencils, dark enough to read on paper (same as the rewards page).
const TIER: Record<string, string> = { bronze: '#a0622f', silver: '#66717f', gold: '#a77c0d', secret: '#6a5bb5' };

export function ProfileRewards({ data }: { data: PublicProgress | null }) {
  if (!data || (!data.achievements.length && !data.trophies.length)) return null;
  const recent = [...data.achievements].sort((a, b) => b.at - a.at).slice(0, 18);
  const gold = data.achievements.filter((a) => ACHIEVEMENT_BY_ID.get(a.id)?.tier === 'gold').length;
  return (
    <section aria-labelledby="profile-rewards" className="sheet relative mt-6 rounded-[6px] p-5 sm:p-7">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="profile-rewards" className={`${HEADING} text-[21px] leading-tight`}>
          Achievements
        </h2>
        <p className="flex items-center gap-4 font-hand text-[15px] tabular-nums text-foreground-muted">
          <span>
            <span className="font-bold text-pen">{data.achievements.length}</span> unlocked
          </span>
          <span>
            <span className="font-bold text-pen">{gold}</span> gold
          </span>
          <span className="inline-flex items-center gap-1">
            <FlameIcon size={14} className="text-pen" /> best streak <span className="font-bold text-pen">{data.bestStreak}</span>
          </span>
        </p>
      </div>
      {data.trophies.length > 0 && (
        <ul className="mt-5 flex flex-wrap gap-3">
          {data.trophies.map((t, i) => (
            <li key={i} className="inline-flex items-center gap-2.5 rounded-[6px] border border-border bg-surface py-1.5 pl-2 pr-3.5 shadow-surface-sm">
              <PrizeDoodle place={t.rank} className="h-9 w-8" />
              <span className="font-hand text-[15px] font-bold text-accent">{t.label}</span>
              <span className="font-hand text-[14px] font-bold text-pen">#{t.rank}</span>
            </li>
          ))}
        </ul>
      )}
      <ul className="mt-5 grid grid-cols-1 gap-x-4 sm:grid-cols-2 lg:grid-cols-3">
        {recent.map((a, i) => {
          const def = ACHIEVEMENT_BY_ID.get(a.id);
          if (!def) return null;
          return (
            <li key={a.id} className="flex items-center gap-3 border-b border-[color:var(--rule-major)] py-2.5">
              {/* A round sticker in the tier's pencil, stuck on crooked */}
              <span
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-paper text-paper shadow-surface-sm"
                style={{ backgroundColor: TIER[def.tier], outline: `1.5px solid ${TIER[def.tier]}`, rotate: `${i % 2 ? 8 : -8}deg` }}
              >
                <StarIcon size={15} />
              </span>
              <div className="min-w-0">
                <p className="truncate font-hand text-[15px] font-bold text-accent">{def.name}</p>
                <p className="truncate text-[12.5px] text-foreground-muted">{def.description}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
