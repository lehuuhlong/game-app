'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/components/auth';
import { BTN_GHOST, FOCUS } from '@/components/landing/observatory/ui';
import { ProfileHeader } from '@/components/profile/ProfileHeader';
import { DuelLedger, Overview, RecordGrid, WordleChart } from '@/components/profile/ProfileRecords';
import { MatchHistory } from '@/components/profile/MatchHistory';
import {
  buildRecords,
  formatNumber,
  mergeOwnProfile,
  playerHref,
  wordleDistribution,
  type ProfileData,
} from '@/components/profile/records';

type Status = 'loading' | 'ready' | 'missing' | 'error';

const sameName = (a?: string | null, b?: string | null) =>
  Boolean(a && b && a.trim().toLowerCase() === b.trim().toLowerCase());

export default function PlayerPage() {
  const params = useParams<{ username: string }>();
  const username = decodeURIComponent(params.username ?? '');
  const router = useRouter();
  const { user, logout } = useAuth();
  const isOwner = sameName(user?.username, username);

  const [fetched, setFetched] = useState<{ name: string; data: ProfileData | null; status: Status } | null>(null);
  const [matchTotal, setMatchTotal] = useState<number | null>(null);

  const load = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const res = await fetch(`/api/users?username=${encodeURIComponent(username)}`, { signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const found: ProfileData | undefined =
          data.user ?? data.users?.find((u: ProfileData) => sameName(u.username, username));
        setFetched({ name: username, data: found ?? null, status: found ? 'ready' : 'missing' });
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
        setFetched({ name: username, data: null, status: 'error' });
      }
    },
    [username]
  );

  useEffect(() => {
    const ctrl = new AbortController();
    // Loading the profile for the current URL is this effect's job.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load(ctrl.signal);
    const refresh = () => load();
    window.addEventListener('userProfileUpdated', refresh);
    return () => {
      ctrl.abort();
      window.removeEventListener('userProfileUpdated', refresh);
    };
  }, [load]);

  // Own profile: show the session copy at once, and keep any best score the client saved
  // this session even if the server response is a beat behind.
  const current = fetched?.name === username ? fetched : null;
  const profile: ProfileData | null = useMemo(() => {
    const own = isOwner && user ? (user as unknown as ProfileData) : null;
    if (current?.data) return own ? mergeOwnProfile(current.data, own) : current.data;
    return own;
  }, [current, isOwner, user]);
  const status: Status = profile ? 'ready' : (current?.status ?? 'loading');

  const records = useMemo(() => (profile ? buildRecords(profile) : []), [profile]);
  const profileIds = useMemo(() => [profile?._id, profile?.id].filter((v): v is string => Boolean(v)).map(String), [profile]);

  const overview = useMemo(() => {
    const played = records.filter((r) => r.played).length;
    const duels = records.filter((r) => r.kind === 'duel');
    const wins = duels.reduce((a, d) => a + (d.wins ?? 0), 0);
    const total = duels.reduce((a, d) => a + (d.total ?? 0), 0);
    return [
      { label: 'Games played', value: `${played}`, hint: `of ${records.length} with a record` },
      { label: 'Duel record', value: total > 0 ? `${wins}–${total - wins}` : '—', hint: `${formatNumber(total)} duels` },
      { label: 'Duel win rate', value: total > 0 ? `${Math.round((wins / total) * 100)}%` : '—', hint: 'across all duel games' },
      { label: 'Matches', value: matchTotal === null ? '…' : formatNumber(matchTotal), hint: 'recorded, all games' },
    ];
  }, [records, matchTotal]);

  const wordle = records.find((r) => r.id === 'wordle');
  const wordlePlayed = profile ? Math.max(profile.wordleTotal ?? 0, profile.wordleWins ?? 0) : 0;

  return (
    <div className="relative min-h-screen bg-[#03050b] text-slate-100 selection:bg-blue-500/30 selection:text-white">
      <div className="mx-auto max-w-7xl px-4 pb-24 pt-8 sm:px-6 sm:pt-12 lg:px-8">
        <Link
          href="/leaderboard"
          className={`inline-flex h-10 items-center gap-2 rounded-full pr-3 text-[11px] uppercase tracking-[0.22em] text-slate-400 transition-colors hover:text-white ${FOCUS}`}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <path d="M19 12H5M11 18l-6-6 6-6" />
          </svg>
          Leaderboard
        </Link>

        {status === 'loading' ? (
          <div className="mt-10 flex items-center gap-8" aria-busy="true" aria-label="Loading player profile">
            <span className="h-28 w-28 rounded-full bg-white/[0.05] sm:h-32 sm:w-32" />
            <div className="space-y-4">
              <span className="block h-3 w-40 rounded bg-white/[0.05]" />
              <span className="block h-10 w-72 rounded bg-white/[0.05]" />
            </div>
          </div>
        ) : status === 'missing' || status === 'error' || !profile ? (
          <div className="mt-16 max-w-xl">
            <h1 className="font-[family-name:var(--font-display)] text-3xl font-extralight uppercase tracking-[0.06em] text-white">
              {status === 'error' ? 'Profile unavailable' : 'Player not found'}
            </h1>
            <p className="mt-4 text-pretty text-slate-400">
              {status === 'error'
                ? 'The profile could not load right now. Check your connection and try again.'
                : `No player is called “${username}”. They may have changed their name.`}
            </p>
            <div className="mt-8 flex gap-3">
              {status === 'error' && (
                <button type="button" onClick={() => load()} className={BTN_GHOST}>
                  Try again
                </button>
              )}
              <Link href="/leaderboard" className={BTN_GHOST}>
                Browse the leaderboard
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="mt-8 sm:mt-10">
              <ProfileHeader
                profile={profile}
                isOwner={isOwner}
                compareHref={
                  user && !isOwner
                    ? `/leaderboard?view=h2h&p1=${encodeURIComponent(user.username)}&p2=${encodeURIComponent(profile.username)}`
                    : undefined
                }
                onRenamed={(name) => router.replace(playerHref(name))}
                onAvatar={() => window.dispatchEvent(new Event('userProfileUpdated'))}
                onLogout={() => {
                  logout();
                  router.push('/');
                }}
              />
            </div>

            <Overview items={overview} />

            <RecordGrid records={records} />

            <section aria-label="Breakdowns" className="mt-16 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
              <DuelLedger records={records} />
              {wordle && <WordleChart distribution={wordleDistribution(profile)} played={wordlePlayed} />}
            </section>

            <MatchHistory username={profile.username} profileIds={profileIds} onTotal={setMatchTotal} />
          </>
        )}
      </div>
    </div>
  );
}
