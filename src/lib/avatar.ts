/**
 * Avatars live in the User document (a small data URL), but API responses never inline
 * them: they hand out `/api/users/<id>/avatar?v=<avatarVersion>` instead, an immutable,
 * browser-cacheable URL. Lists of matches or leaderboard rows then stay a few KB no matter
 * how many players have a picture.
 *
 * Queries select `avatarVersion` (a number) instead of `avatarUrl` (the image itself);
 * `avatarVersion` changes on every upload, which busts the cache.
 */

import User from '@/models/User';

/** Largest stored data URL we accept (~150 KB image). The client resizes before upload. */
export const MAX_AVATAR_CHARS = 200_000;

export function avatarSrc(user: { _id?: unknown; id?: unknown; avatarVersion?: number | null } | null | undefined): string | null {
  if (!user || !user.avatarVersion) return null;
  const id = String(user._id ?? user.id ?? '');
  if (!id) return null;
  return `/api/users/${id}/avatar?v=${user.avatarVersion}`;
}

let backfill: Promise<void> | null = null;

/**
 * Accounts that uploaded a picture before `avatarVersion` existed get version 1, once per
 * server process (idempotent; a no-op after the first run). Call after `dbConnect()` in any
 * route that reports avatars.
 */
export function ensureAvatarVersions(): Promise<void> {
  if (!backfill) {
    backfill = User.updateMany(
      { avatarUrl: { $type: 'string', $ne: '' }, avatarVersion: { $exists: false } },
      { $set: { avatarVersion: 1 } }
    )
      .then(() => undefined)
      .catch((err) => {
        backfill = null; // retry on the next request
        console.error('Avatar version backfill failed:', err);
      });
  }
  return backfill;
}
