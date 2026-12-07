'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/components/auth';
import { BTN_PRIMARY, BTN_SECONDARY, FOCUS, HEADING } from '@/components/wall/ui';
import { WallBackdrop } from '@/components/wall/Backdrop';
import { ProfileHeader } from '@/components/profile/ProfileHeader';
import { ProfileRewards, usePublicProgress } from '@/components/profile/ProfileRewards';
import { DuelLedger, Overview, PROFILE_PANEL, RecordGrid, WordleChart } from '@/components/profile/ProfileRecords';
import { MatchHistory } from '@/components/profile/MatchHistory';
import { FriendButton } from '@/components/friends';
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
  const rewards = usePublicProgress(username);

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

  // The backdrop is tinted by the art of the games this player actually plays.
  const backdropIds = useMemo(() => {
    const played = records.filter((r) => r.played).map((r) => r.id);
    return played.length > 0 ? played : ['chess', 'wordle', 'typecomet'];
  }, [records]);

  const wordle = records.find((r) => r.id === 'wordle');
  const wordlePlayed = profile ? Math.max(profile.wordleTotal ?? 0, profile.wordleWins ?? 0) : 0;

  return (
    <div data-surface="wall" className="relative isolate min-h-screen">
      {status === 'ready' && <WallBackdrop ids={backdropIds} />}
      <div className="mx-auto max-w-7xl px-4 pb-24 pt-6 sm:px-6 sm:pt-10 lg:px-8">
        <Link
          href="/leaderboard"
          className={`-ml-1 inline-flex h-10 items-center gap-2 rounded-lg px-1 text-[14px] font-semibold text-chalk-3 transition-colors duration-200 hover:text-chalk ${FOCUS}`}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M19 12H5M11 18l-6-6 6-6" />
          </svg>
          Leaderboard
        </Link>

        {status === 'loading' ? (
          <div className={`${PROFILE_PANEL} mt-4 flex items-center gap-6 p-5 sm:p-8`} aria-busy="true" aria-label="Loading player profile">
            <span className="h-20 w-20 shrink-0 rounded-full bg-wall-raised/70 sm:h-28 sm:w-28" />
            <div className="space-y-3">
              <span className="block h-9 w-56 max-w-full rounded-lg bg-wall-raised/70" />
              <span className="block h-3 w-32 rounded bg-wall-raised/70" />
            </div>
          </div>
        ) : status === 'missing' || status === 'error' || !profile ? (
          <div className="mt-12 max-w-xl">
            <h1 className={`${HEADING} text-[clamp(2rem,4vw,2.75rem)] leading-tight text-chalk`}>
              {status === 'error' ? 'Profile unavailable' : 'Player not found'}
            </h1>
            <p className="mt-3 text-pretty text-[16px] text-chalk-2">
              {status === 'error'
                ? 'The profile could not load right now. Check your connection and try again.'
                : `No player is called “${username}”. They may have changed their name.`}
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              {status === 'error' && (
                <button type="button" onClick={() => load()} className={BTN_PRIMARY}>
                  Try again
                </button>
              )}
              <Link href="/leaderboard" className={BTN_SECONDARY}>
                Browse the leaderboard
              </Link>
            </div>
          </div>
        ) : (
          <>
            <section aria-label="Player summary" className={`${PROFILE_PANEL} mt-4`}>
              <ProfileHeader
                rewards={rewards}
                profile={profile}
                isOwner={isOwner}
                compareHref={
                  user && !isOwner
                    ? `/leaderboard?view=h2h&p1=${encodeURIComponent(user.username)}&p2=${encodeURIComponent(profile.username)}`
                    : undefined
                }
                friendSlot={
                  user && !isOwner && (profile._id ?? profile.id) ? (
                    <FriendButton userId={String(profile._id ?? profile.id)} username={profile.username} />
                  ) : undefined
                }
                onRenamed={(name) => router.replace(playerHref(name))}
                onAvatar={() => window.dispatchEvent(new Event('userProfileUpdated'))}
                onLogout={() => {
                  logout();
                  router.push('/');
                }}
              />
              <Overview items={overview} />
            </section>

            <ProfileRewards data={rewards} />

            <RecordGrid records={records} />

            <section aria-label="Breakdowns" className="mt-14 grid grid-cols-1 gap-4 sm:mt-16 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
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
