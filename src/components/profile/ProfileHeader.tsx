'use client';

import { useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { Link } from '@/i18n/navigation';
import { useAuth } from '@/components/auth';
import { BTN_PRIMARY, BTN_SECONDARY, BTN_SMALL, FOCUS, HEADING, INPUT } from '@/components/wall/ui';
import { resizeAvatar } from '@/lib/resizeAvatar';
import type { ProfileData } from './records';


import { FrameRing, PlayerBadges } from '@/components/progress';
import type { PublicProgress } from './ProfileRewards';
import { useLocale, useTranslations } from 'next-intl';
import { useErrorText } from '@/i18n/errorText';

interface ProfileHeaderProps {
  rewards?: PublicProgress | null;
  profile: ProfileData;
  isOwner: boolean;
  /** Rivalry link when a signed-in visitor views someone else. */
  compareHref?: string;
  /** Friend request / status button when a signed-in visitor views someone else. */
  friendSlot?: ReactNode;
  onRenamed: (name: string) => void;
  onAvatar: (url: string) => void;
  onLogout: () => void;
}

export function ProfileHeader({ profile, isOwner, compareHref, friendSlot, onRenamed, onAvatar, onLogout, rewards }: ProfileHeaderProps) {
  const { changeUsername, updateAvatar } = useAuth();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [copied, setCopied] = useState<'ok' | 'fail' | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const t = useTranslations('profile.header');
  const locale = useLocale();
  const errorText = useErrorText();

  const joined = profile.createdAt
    ? new Date(profile.createdAt).toLocaleDateString(locale, { month: 'long', year: 'numeric' })
    : null;

  const saveName = async () => {
    setError('');
    const trimmed = name.normalize('NFC').trim().replace(/\s+/g, ' ');
    if (trimmed.length < 2 || trimmed.length > 20) {
      setError('Username must be 2–20 characters');
      return;
    }
    setSaving(true);
    const result = await changeUsername(trimmed);
    setSaving(false);
    if (result.error) setError(result.error);
    else {
      setEditing(false);
      onRenamed(trimmed);
    }
  };

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    setUploading(true);
    try {
      // Square-cropped 256 px WebP: a few KB to store and to serve.
      const dataUrl = await resizeAvatar(file);
      const result = await updateAvatar(dataUrl);
      if (result.error) setError(result.error);
      else onAvatar(dataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update the avatar');
    } finally {
      setUploading(false);
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied('ok');
    } catch {
      setCopied('fail');
    }
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <header className="flex flex-col gap-6 p-5 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex min-w-0 items-center gap-5 sm:gap-7">
        <div className={`relative h-20 w-20 shrink-0 sm:h-28 sm:w-28 ${rewards?.frame ? 'p-2 sm:p-3' : ''}`}>
          {rewards?.frame && (
            <span className="pointer-events-none absolute inset-0 [&>svg]:h-full [&>svg]:w-full">
              <FrameRing frameId={rewards.frame} size={112} />
            </span>
          )}
          {profile.avatarUrl ? (
            // User-uploaded data URL; next/image adds nothing for inline base64.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={profile.avatarUrl} alt="" className="h-full w-full rounded-full border-[2.5px] border-accent object-cover shadow-surface-md" />
          ) : (
            <div
              aria-hidden="true"
              className="flex h-full w-full items-center justify-center rounded-full border-[2.5px] border-accent bg-paper font-hand text-[38px] font-bold text-accent shadow-surface-md sm:text-[52px]"
            >
              {profile.username[0]?.toUpperCase()}
            </div>
          )}
          {isOwner && (
            <>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className={`absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full border-[1.5px] border-border-hover bg-surface text-accent shadow-surface-md transition-colors duration-200 hover:border-accent disabled:opacity-60 sm:h-10 sm:w-10 ${FOCUS}`}
                aria-label={t('changeAvatar')}
                title={t('changeAvatar')}
              >
                {uploading ? (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-accent border-t-transparent" aria-hidden="true" />
                ) : (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                    <circle cx="12" cy="13" r="4" />
                  </svg>
                )}
              </button>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onFile} />
            </>
          )}
        </div>

        <div className="min-w-0">
          {editing ? (
            <form
              className="flex flex-wrap items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                saveName();
              }}
            >
              <label className="sr-only" htmlFor="profile-name">
                {t('newName')}
              </label>
              <input
                id="profile-name"
                autoFocus
                value={name}
                maxLength={20}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setEditing(false);
                    setError('');
                  }
                }}
                className={`${INPUT} max-w-64 font-hand text-[18px] font-bold sm:w-64`}
              />
              <button type="submit" disabled={saving} className={`${BTN_PRIMARY} disabled:opacity-60`}>
                {saving ? t('saving') : t('save')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditing(false);
                  setError('');
                }}
                className={BTN_SECONDARY}
              >
                {t('cancel')}
              </button>
            </form>
          ) : (
            <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
              <h1 className={`${HEADING} min-w-0 break-words text-[clamp(1.75rem,5vw,3.25rem)] leading-[1.05]`}>
                {profile.username}
              </h1>
              {isOwner && <span className="hl font-hand text-[16px] font-bold text-foreground">{t('you')}</span>}
            </div>
          )}
          {rewards && !editing && (
            <p className="mt-2.5 flex flex-wrap items-center gap-2.5">
              <span className="stamp h-auto w-auto rounded-[6px] border-2 px-2 py-0.5 text-[14px] tabular-nums [--stamp-rot:-4deg]">{t('level', { level: rewards.level })}</span>
              {rewards.title && <span className="font-hand text-[14px] font-bold uppercase tracking-[0.12em] text-foreground-secondary">{rewards.title}</span>}
              <PlayerBadges ids={rewards.badges} size={24} />
            </p>
          )}
          {joined && !editing && <p className="mt-2 font-hand text-[15px] text-foreground-muted">{t('joined', { date: joined })}</p>}
          {error && (
            <p role="alert" className="mt-2 text-[14px] font-semibold text-pen">
              {errorText(error)}
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {compareHref && (
          <Link href={compareHref} className={`${BTN_PRIMARY} h-9 min-h-9 px-3.5 text-[13px]`}>
            {t('compare')}
          </Link>
        )}
        {friendSlot}
        {isOwner && !editing && (
          <button
            type="button"
            className={BTN_SMALL}
            onClick={() => {
              setEditing(true);
              setName(profile.username);
              setError('');
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
            </svg>
            {t('rename')}
          </button>
        )}
        <button type="button" className={BTN_SMALL} onClick={copyLink}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" />
            <path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" />
          </svg>
          <span aria-live="polite">{copied === 'ok' ? t('copied') : copied === 'fail' ? t('copyFailed') : t('copyLink')}</span>
        </button>
        {isOwner && (
          <button type="button" className={`${BTN_SMALL} hover:border-pen hover:text-pen`} onClick={onLogout}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            {t('logout')}
          </button>
        )}
      </div>
    </header>
  );
}
