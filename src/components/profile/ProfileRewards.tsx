'use client';

/**
 * Rewards on a public profile: level, equipped title and frame (shown in the header),
 * plus a strip of unlocked achievements and trophies.
 */

import { useEffect, useState } from 'react';
import { ACHIEVEMENT_BY_ID } from '@/config/progression/achievements';
import { StarIcon, TrophyIcon, FlameIcon } from '@/components/progress';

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

const TIER: Record<string, string> = { bronze: '#a8774f', silver: '#aab4c3', gold: '#c9a44c', secret: '#8d84c9' };

export function ProfileRewards({ data }: { data: PublicProgress | null }) {
  if (!data || (!data.achievements.length && !data.trophies.length)) return null;
  const recent = [...data.achievements].sort((a, b) => b.at - a.at).slice(0, 18);
  const gold = data.achievements.filter((a) => ACHIEVEMENT_BY_ID.get(a.id)?.tier === 'gold').length;
  return (
    <section aria-labelledby="profile-rewards" className="wall-glass mt-4 rounded-[22px] p-5 sm:p-7">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="profile-rewards" className="text-[18px] font-semibold text-chalk">
          Achievements
        </h2>
        <p className="flex items-center gap-4 font-mono text-[13px] tabular-nums text-chalk-3">
          <span>{data.achievements.length} unlocked</span>
          <span>{gold} gold</span>
          <span className="inline-flex items-center gap-1">
            <FlameIcon size={13} /> best streak {data.bestStreak}
          </span>
        </p>
      </div>
      {data.trophies.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-2">
          {data.trophies.map((t, i) => (
            <li key={i} className="inline-flex items-center gap-2 rounded-full border border-wall-line-strong px-3 py-1.5 text-[13px] text-chalk-2">
              <TrophyIcon size={15} className={t.rank === 1 ? 'text-tape-gold' : t.rank === 2 ? 'text-tape-silver' : 'text-tape-bronze'} />
              {t.label} · #{t.rank}
            </li>
          ))}
        </ul>
      )}
      <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {recent.map((a) => {
          const def = ACHIEVEMENT_BY_ID.get(a.id);
          if (!def) return null;
          return (
            <li key={a.id} className="flex items-center gap-3 rounded-xl border border-wall-line px-3 py-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border" style={{ borderColor: TIER[def.tier], color: TIER[def.tier] }}>
                <StarIcon size={14} />
              </span>
              <div className="min-w-0">
                <p className="truncate text-[14px] font-semibold text-chalk">{def.name}</p>
                <p className="truncate text-[12px] text-chalk-3">{def.description}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
