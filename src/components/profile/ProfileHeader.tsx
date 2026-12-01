'use client';

import { useRef, useState, type ChangeEvent } from 'react';
import Link from 'next/link';
import { useAuth } from '@/components/auth';
import { BTN_GHOST, BTN_PRIMARY, DISPLAY, FOCUS } from '@/components/landing/observatory/ui';
import { resizeAvatar } from '@/lib/resizeAvatar';
import type { ProfileData } from './records';

const ICON_BTN = `inline-flex h-10 items-center gap-2 rounded-full border border-white/15 px-4 text-[11px] uppercase tracking-[0.2em] text-slate-300 transition-colors hover:border-white/40 hover:text-white disabled:opacity-50 ${FOCUS}`;

interface ProfileHeaderProps {
  profile: ProfileData;
  isOwner: boolean;
  /** Rivalry link when a signed-in visitor views someone else. */
  compareHref?: string;
  onRenamed: (name: string) => void;
  onAvatar: (url: string) => void;
  onLogout: () => void;
}

export function ProfileHeader({ profile, isOwner, compareHref, onRenamed, onAvatar, onLogout }: ProfileHeaderProps) {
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
    <header className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-8">
        <div className="relative ml-3 mt-3 h-28 w-28 shrink-0 sm:m-0 sm:h-32 sm:w-32">
          <svg viewBox="0 0 140 140" className="pointer-events-none absolute -inset-[9%] h-[118%] w-[118%]" aria-hidden="true">
            <circle cx="70" cy="70" r="68" fill="none" stroke="rgba(203,213,225,0.18)" />
            <circle cx="70" cy="70" r="68" fill="none" stroke="rgba(147,197,253,0.55)" strokeWidth="1.4" strokeDasharray="60 368" strokeLinecap="round" />
          </svg>
          {profile.avatarUrl ? (
            // User-uploaded data URL; next/image adds nothing for inline base64.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={profile.avatarUrl} alt="" className="h-full w-full rounded-full border border-white/20 object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center rounded-full border border-white/20 bg-white/[0.03] font-[family-name:var(--font-display)] text-5xl font-extralight text-slate-100">
              {profile.username[0]?.toUpperCase()}
            </div>
          )}
          {isOwner && (
            <>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className={`absolute bottom-0 right-0 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-[#05070d] text-slate-200 transition-colors hover:border-white/45 hover:text-white ${FOCUS}`}
                aria-label="Change avatar"
                title="Change avatar"
              >
                {uploading ? (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" aria-hidden="true" />
                ) : (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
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
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-slate-500">
            Player profile{joined ? ` · Joined ${joined}` : ''}
          </p>
          {editing ? (
            <form
              className="mt-3 flex flex-wrap items-center gap-2"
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
                className={`h-12 w-64 rounded-full border border-white/20 bg-[#05070d] px-5 text-lg text-white ${FOCUS}`}
              />
              <button type="submit" disabled={saving} className={`${BTN_PRIMARY} !pr-7 disabled:opacity-50`}>
                {saving ? 'Saving…' : 'Save'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditing(false);
                  setError('');
                }}
                className={BTN_GHOST}
              >
                Cancel
              </button>
            </form>
          ) : (
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <h1 className={`${DISPLAY} break-all text-[clamp(2.25rem,6vw,4.5rem)] leading-[1] tracking-[0.06em] text-white`}>
                {profile.username}
              </h1>
              {isOwner && (
                <span className="rounded-full bg-cta px-2.5 py-1 font-[family-name:var(--font-display)] text-[10px] uppercase tracking-[0.22em] text-cta-foreground">
                  You
                </span>
              )}
            </div>
          )}
          {error && (
            <p role="alert" className="mt-3 text-sm text-rose-300">
              {error}
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {compareHref && (
          <Link href={compareHref} className={`${BTN_PRIMARY} !h-10 !pr-6 !pl-6 !text-[11px]`}>
            Compare with me
          </Link>
        )}
        {isOwner && !editing && (
          <button
            type="button"
            className={ICON_BTN}
            onClick={() => {
              setEditing(true);
              setName(profile.username);
              setError('');
            }}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
            </svg>
            Rename
          </button>
        )}
        <button type="button" className={ICON_BTN} onClick={copyLink}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" />
            <path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" />
          </svg>
          <span aria-live="polite">{copied === 'ok' ? 'Copied' : copied === 'fail' ? 'Copy failed' : 'Copy link'}</span>
        </button>
        {isOwner && (
          <button type="button" className={`${ICON_BTN} hover:!border-rose-400/50 hover:!text-rose-200`} onClick={onLogout}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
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
