'use client';

/**
 * The owner's look, edited on their own profile: frame, title and up to three pinned badges
 * (unlocked achievements). Everyone sees the result on the profile, the leaderboards and friend
 * lists (src/lib/progression/looks.ts). Frames and titles are bought or won on /rewards.
 */

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { BadgeSticker, CheckIcon, FramedAvatar, useProgress } from '@/components/progress';
import { SegmentPill } from '@/components/wall/Segment';
import { useAuth } from '@/components/auth';
import { BTN_PRIMARY, BTN_SMALL, FOCUS, HEADING, LABEL } from '@/components/wall/ui';
import { ErrorNote, useAction } from '@/components/rewards/ui';

const MAX_BADGES = 3;
const CHIP = `relative inline-flex min-h-11 items-center gap-2 rounded-[8px] border px-3 text-[13px] font-semibold transition-colors duration-200 ${FOCUS}`;
const chipTone = (on: boolean) =>
  on ? 'border-transparent text-foreground' : 'border-border bg-surface text-foreground-secondary hover:border-border-hover hover:text-foreground';

/** Tell the profile (and anything else showing the look) to reload it. */
const announce = () => window.dispatchEvent(new Event('userProfileUpdated'));

export function LookEditor() {
  const { user } = useAuth();
  const { progress, act } = useProgress();
  const { busy, error, run } = useAction();
  const t = useTranslations('profile.look');
  const [picked, setPicked] = useState<string[] | null>(null);

  if (!user || !progress) return null;

  const owned = progress.cosmetics.owned;
  const frames = owned.filter((c) => c.kind === 'frame');
  const titles = owned.filter((c) => c.kind === 'title');
  const unlocked = progress.achievements.filter((a) => a.unlockedAt !== null);
  const saved = progress.cosmetics.badges ?? [];
  const badges = picked ?? saved;
  const dirty = picked !== null && (picked.length !== saved.length || picked.some((id, i) => id !== saved[i]));

  const equip = (slot: 'frame' | 'title', id: string | null) =>
    run(slot, async () => {
      const r = await act({ action: 'equip', slot, id });
      if (!r.error) announce();
      return r;
    });

  const toggle = (id: string) => {
    const now = badges.includes(id) ? badges.filter((x) => x !== id) : badges.length < MAX_BADGES ? [...badges, id] : badges;
    setPicked(now);
  };

  const saveBadges = () =>
    run('badges', async () => {
      const r = await act({ action: 'showcase', ids: badges });
      if (!r.error) {
        setPicked(null);
        announce();
      }
      return r;
    });

  return (
    <section aria-labelledby="look-editor" className="sheet taped relative mt-6 rounded-[6px] p-5 [--tape-rot:-2deg] [--tape-w:88px] sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="look-editor" className={`${HEADING} text-[24px]`}>
            {t('heading')}
          </h2>
          <p className="mt-1 font-hand text-[15px] text-foreground-secondary">{t('note')}</p>
        </div>
        <Link href="/rewards?tab=shop" className={BTN_SMALL}>
          {t('shop')}
        </Link>
      </div>

      <div className="mt-5 grid gap-5 divide-y divide-dashed divide-border-hover lg:grid-cols-2 lg:divide-x lg:divide-y-0">
        <div className="space-y-5">
          <div>
            <p className={LABEL}>{t('frame')}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                aria-pressed={!progress.cosmetics.frame}
                disabled={busy !== null}
                onClick={() => equip('frame', null)}
                className={`${CHIP} ${chipTone(!progress.cosmetics.frame)}`}
              >
                {!progress.cosmetics.frame && <SegmentPill id="look-frame" className="rounded-[8px]" />}
                <span className="relative">{t('none')}</span>
              </button>
              {frames.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={progress.cosmetics.frame === f.id}
                  disabled={busy !== null}
                  onClick={() => equip('frame', f.id)}
                  className={`${CHIP} py-1.5 pl-1.5 ${chipTone(progress.cosmetics.frame === f.id)}`}
                >
                  {progress.cosmetics.frame === f.id && <SegmentPill id="look-frame" className="rounded-[8px]" />}
                  <span className="relative flex">
                    <FramedAvatar frameId={f.id} avatarUrl={user.avatarUrl} username={user.username} size={32} />
                  </span>
                  <span className="relative">{f.name}</span>
                </button>
              ))}
            </div>
            {!frames.length && <p className="mt-2 font-hand text-[15px] text-foreground-muted">{t('noFrames')}</p>}
          </div>

          <div>
            <p className={LABEL}>{t('title')}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                aria-pressed={!progress.cosmetics.title}
                disabled={busy !== null}
                onClick={() => equip('title', null)}
                className={`${CHIP} ${chipTone(!progress.cosmetics.title)}`}
              >
                {!progress.cosmetics.title && <SegmentPill id="look-title" className="rounded-[8px]" />}
                <span className="relative">{t('none')}</span>
              </button>
              {titles.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={progress.cosmetics.title === c.id}
                  disabled={busy !== null}
                  onClick={() => equip('title', c.id)}
                  className={`${CHIP} ${chipTone(progress.cosmetics.title === c.id)}`}
                >
                  {progress.cosmetics.title === c.id && <SegmentPill id="look-title" className="rounded-[8px]" />}
                  <span className="relative">{c.name}</span>
                </button>
              ))}
            </div>
            {!titles.length && <p className="mt-2 font-hand text-[15px] text-foreground-muted">{t('noTitles')}</p>}
          </div>
        </div>

        <div className="pt-5 lg:pl-5 lg:pt-0">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className={LABEL}>
              {t('badges')}{' '}
              <span className="font-mono tabular-nums text-pen">
                {badges.length}/{MAX_BADGES}
              </span>
            </p>
            <div className="flex gap-2">
              {picked !== null && (
                <button type="button" className={BTN_SMALL} disabled={busy !== null} onClick={() => setPicked(null)}>
                  {t('undo')}
                </button>
              )}
              <button
                type="button"
                className={`${BTN_PRIMARY} h-9 min-h-9 px-3.5 text-[13px]`}
                disabled={!dirty || busy !== null}
                onClick={saveBadges}
              >
                {busy === 'badges' ? t('saving') : t('save')}
              </button>
            </div>
          </div>
          <p className="mt-1 font-hand text-[14px] text-foreground-muted">{t('badgesNote', { max: MAX_BADGES })}</p>
          {unlocked.length ? (
            <ul className="mt-3 grid max-h-72 grid-cols-1 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
              {unlocked.map((a) => {
                const on = badges.includes(a.id);
                const full = !on && badges.length >= MAX_BADGES;
                return (
                  <li key={a.id}>
                    <button
                      type="button"
                      aria-pressed={on}
                      disabled={full || busy !== null}
                      onClick={() => toggle(a.id)}
                      className={`flex min-h-11 w-full items-center gap-2.5 rounded-[6px] border px-2.5 py-1.5 text-left text-[13px] transition-colors duration-200 disabled:opacity-50 ${FOCUS} ${
                        on ? 'border-accent bg-[rgb(255_219_51/0.34)] text-foreground' : 'border-border bg-surface text-foreground-secondary hover:border-border-hover'
                      }`}
                    >
                      <BadgeSticker id={a.id} size={22} />
                      <span className="min-w-0 flex-1 truncate font-semibold">{a.name}</span>
                      {on && (
                        <span className="flex items-center gap-1 font-mono text-[12px] font-bold tabular-nums text-pen">
                          <CheckIcon size={13} />
                          {badges.indexOf(a.id) + 1}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-3 font-hand text-[15px] text-foreground-muted">{t('noBadges')}</p>
          )}
        </div>
      </div>
      <ErrorNote error={error} />
    </section>
  );
}
