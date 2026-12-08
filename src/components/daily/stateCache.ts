/**
 * The last Daily Challenge / Weekly Tournament state this tab loaded, kept in memory across
 * client-side navigation. Coming back to the page shows it at once instead of the skeleton:
 * within FRESH_MS nothing is fetched, after that it is refreshed in the background.
 *
 * Each entry remembers the player it was loaded for (`undefined` until the account has been
 * read in this browser), so signing in or out never shows another player's attempt, and
 * `isCurrent` drops a state from a finished day or a closed week. Entries are written only
 * from the browser (after a fetch), so the server render never shares one between players.
 */

export const FRESH_MS = 60_000;

type Player = string | null | undefined;

export function stateCache<T>(isCurrent: (data: T, now: number) => boolean) {
  let entry: { at: number; player: Player; data: T } | null = null;
  return {
    /** The cached state for this player, if any, and whether it is still fresh. */
    get(player: string | null): { data: T; fresh: boolean } | null {
      const now = Date.now();
      if (!entry || entry.player !== player || !isCurrent(entry.data, now)) return null;
      return { data: entry.data, fresh: now - entry.at < FRESH_MS };
    },
    set(data: T, player: Player) {
      entry = { at: Date.now(), player, data };
    },
    /** Forget the copy: an attempt is starting, so the next visit must ask the server. */
    drop() {
      entry = null;
    },
    /** The account is now known: an entry loaded before that belongs to it. */
    claim(player: string | null) {
      if (entry && entry.player === undefined) entry.player = player;
    },
  };
}
