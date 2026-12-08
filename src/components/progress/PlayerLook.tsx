"use client";

/**
 * A player's look as everyone sees it (src/lib/progression/looks.ts): pinned badges as small
 * tier stickers and the equipped title, next to the name on leaderboards, friend lists and
 * profiles. The frame itself is drawn by FramedAvatar.
 */

import { ACHIEVEMENT_BY_ID } from "@/config/progression/achievements";
import { useProgressText } from "@/i18n/progressText";
import type { PlayerLook } from "@/lib/progression/looks";
import { StarIcon } from "./icons";

export type { PlayerLook };

/** Tier pencils, dark enough to read on paper (the rewards page uses the same). */
export const TIER_COLOR: Record<string, string> = { bronze: "#a0622f", silver: "#66717f", gold: "#a77c0d", secret: "#6a5bb5" };

/** One achievement as a round sticker in its tier's pencil, named for screen readers. */
export function BadgeSticker({ id, size = 18, tilt = 0 }: { id: string; size?: number; tilt?: number }) {
  const text = useProgressText();
  const def = ACHIEVEMENT_BY_ID.get(id);
  if (!def) return null;
  const color = TIER_COLOR[def.tier] ?? TIER_COLOR.bronze;
  const name = text.achievementName(id);
  return (
    <span
      role="img"
      aria-label={name}
      title={name}
      className="inline-flex shrink-0 items-center justify-center rounded-full border-[1.5px] border-paper text-paper"
      style={{ width: size, height: size, backgroundColor: color, outline: `1.2px solid ${color}`, rotate: `${tilt}deg` }}
    >
      <StarIcon size={Math.max(8, Math.round(size * 0.55))} />
    </span>
  );
}

/** The pinned badges in order (nothing when none are pinned). */
export function PlayerBadges({ ids, size = 18, className = "" }: { ids: string[] | null | undefined; size?: number; className?: string }) {
  if (!ids?.length) return null;
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 ${className}`}>
      {ids.map((id, i) => (
        <BadgeSticker key={id} id={id} size={size} tilt={i % 2 ? 6 : -6} />
      ))}
    </span>
  );
}

/** The equipped title, written small under or beside the name. */
export function PlayerTitle({ id, className = "" }: { id: string | null | undefined; className?: string }) {
  const text = useProgressText();
  const name = text.cosmetic(id);
  if (!name) return null;
  return (
    <span className={`truncate font-hand text-[12px] font-bold uppercase tracking-[0.1em] text-foreground-muted ${className}`}>{name}</span>
  );
}
