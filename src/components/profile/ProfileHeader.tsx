'use client';

import { useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { useAuth } from '@/components/auth';
import { BTN_PRIMARY, BTN_SECONDARY, BTN_SMALL, FOCUS, HEADING } from '@/components/wall/ui';
import { resizeAvatar } from '@/lib/resizeAvatar';
import type { ProfileData } from './records';


import { FrameRing } from '@/components/progress';
import type { PublicProgress } from './ProfileRewards';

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

  const joined = profile.createdAt
    ? new Date(profile.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : null;

  const saveName = async () => {
    setError('');
    const trimmed = name.normalize('NFC').trim().replace(/\s+/g, ' ');
    if (trimmed.length < 2 || trimmed.length > 20) {
      setError('Username must be between 2 and 20 characters');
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
            <img src={profile.avatarUrl} alt="" className="h-full w-full rounded-full border border-wall-line-strong object-cover shadow-wall-card" />
          ) : (
            <div
              aria-hidden="true"
              className="flex h-full w-full items-center justify-center rounded-full border border-wall-line-strong bg-wall-raised text-[34px] font-bold text-chalk shadow-wall-card sm:text-[46px]"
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
                className={`absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full border border-wall-line-strong bg-wall-card text-chalk-2 shadow-wall-card transition-colors duration-200 hover:border-chalk-3 hover:text-chalk disabled:opacity-60 sm:h-10 sm:w-10 ${FOCUS}`}
                aria-label="Change avatar"
                title="Change avatar"
              >
                {uploading ? (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-chalk border-t-transparent" aria-hidden="true" />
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
                New username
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
                className={`h-11 w-full max-w-64 rounded-xl border border-wall-line-strong bg-wall-well px-4 text-[17px] font-semibold text-chalk transition-colors focus:border-chalk-3 focus:outline-none sm:w-64 ${FOCUS}`}
              />
              <button type="submit" disabled={saving} className={`${BTN_PRIMARY} disabled:opacity-60`}>
                {saving ? 'Saving…' : 'Save'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditing(false);
                  setError('');
                }}
                className={BTN_SECONDARY}
              >
                Cancel
              </button>
            </form>
          ) : (
            <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
              <h1 className={`${HEADING} min-w-0 break-words text-[clamp(1.75rem,5vw,3.25rem)] leading-[1.05] text-chalk`}>
                {profile.username}
              </h1>
              {isOwner && (
                <span className="inline-flex h-[22px] items-center rounded-full bg-chalk px-2.5 text-[11px] font-bold text-[#0f131c]">You</span>
              )}
            </div>
          )}
          {rewards && !editing && (
            <p className="mt-2 flex flex-wrap items-center gap-2 text-[14px] text-chalk-2">
              <span className="inline-flex h-[22px] items-center rounded-full border border-wall-line-strong px-2.5 font-mono text-[12px] tabular-nums">Lv {rewards.level}</span>
              {rewards.title && <span className="text-[13px] uppercase tracking-[0.14em] text-chalk-3">{rewards.title}</span>}
            </p>
          )}
          {joined && !editing && <p className="mt-2 text-[14px] text-chalk-3">Joined {joined}</p>}
          {error && (
            <p role="alert" className="mt-2 text-[14px] text-genre-arcade">
              {error}
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {compareHref && (
          <Link href={compareHref} className={`${BTN_PRIMARY} !h-9 !rounded-lg !px-3.5 !text-[13px]`}>
            Compare with me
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
            Rename
          </button>
        )}
        <button type="button" className={BTN_SMALL} onClick={copyLink}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" />
            <path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" />
          </svg>
          <span aria-live="polite">{copied === 'ok' ? 'Copied' : copied === 'fail' ? 'Copy failed' : 'Copy link'}</span>
        </button>
        {isOwner && (
          <button type="button" className={`${BTN_SMALL} hover:!border-genre-arcade/60 hover:!text-genre-arcade`} onClick={onLogout}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            Log out
          </button>
        )}
      </div>
    </header>
  );
}
