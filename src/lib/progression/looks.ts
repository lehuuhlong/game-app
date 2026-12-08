/**
 * A player's look as everyone sees it: the equipped avatar frame and title and the pinned
 * badges (achievement ids), read in one query for a list of players (leaderboards, friends).
 * Ids only: the client draws the frame and names the title and badges in its own language.
 */

import PlayerProgress from '@/models/PlayerProgress';
import { getCosmetic } from '@/config/progression/cosmetics';
import { showcaseOf } from './serialize';

export interface PlayerLook {
  frame: string | null;
  title: string | null;
  badges: string[];
}

export const EMPTY_LOOK: PlayerLook = { frame: null, title: null, badges: [] };

export async function looksOf(userIds: (string | null | undefined)[]): Promise<Map<string, PlayerLook>> {
  const ids = [...new Set(userIds.filter((id): id is string => typeof id === 'string' && /^[0-9a-f]{24}$/.test(id)))];
  const out = new Map<string, PlayerLook>();
  if (!ids.length) return out;
  const docs = await PlayerProgress.find({ userId: { $in: ids } })
    .select('userId cosmetics.frame cosmetics.title cosmetics.badges achievements.id')
    .lean();
  for (const d of docs) {
    const cosmetics = d.cosmetics ?? { owned: [], frame: null, title: null, badges: [] };
    out.set(String(d.userId), {
      frame: getCosmetic(cosmetics.frame)?.kind === 'frame' ? cosmetics.frame : null,
      title: getCosmetic(cosmetics.title)?.kind === 'title' ? cosmetics.title : null,
      badges: showcaseOf({ cosmetics, achievements: d.achievements ?? [] }),
    });
  }
  return out;
}
