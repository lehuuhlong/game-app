/**
 * Avatars live in the User document (a small data URL), but API responses never inline
 * them: they hand out `/api/users/<id>/avatar?v=<avatarVersion>` instead, an immutable,
 * browser-cacheable URL. Lists of matches or leaderboard rows then stay a few KB no matter
 * how many players have a picture.
 *
 * Queries select `avatarVersion` (a number) instead of `avatarUrl` (the image itself);
 * `avatarVersion` changes on every upload, which busts the cache. Pictures uploaded before
 * `avatarVersion` existed get version 1 from scripts/migrate-audit-2026-12.mjs.
 */

/** Largest stored data URL we accept (~150 KB image). The client resizes before upload. */
export const MAX_AVATAR_CHARS = 200_000;

export function avatarSrc(user: { _id?: unknown; id?: unknown; avatarVersion?: number | null } | null | undefined): string | null {
  if (!user || !user.avatarVersion) return null;
  const id = String(user._id ?? user.id ?? '');
  if (!id) return null;
  return `/api/users/${id}/avatar?v=${user.avatarVersion}`;
}
