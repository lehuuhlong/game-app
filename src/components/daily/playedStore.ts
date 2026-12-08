/**
 * Has this browser's player used today's Daily Challenge attempt? The /games banner reads it
 * synchronously, so coming back to the page never shows the banner and then takes it away.
 *
 * "played" is kept in localStorage as "<userId>:<day>" (the daily reset changes the day key, so
 * it expires by itself, and no request is made for the rest of the day). "open" (not played yet)
 * lives only in this tab's memory: it is refreshed in the background after FRESH_MS and dropped
 * as soon as an attempt starts.
 */

const KEY = 'gp_daily_played';
const FRESH_MS = 60_000;

export type PlayedStatus = 'played' | 'open' | 'unknown';

let open: { key: string; at: number } | null = null;
let inflight: { key: string; promise: Promise<void> } | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

export function subscribePlayed(onChange: () => void) {
  listeners.add(onChange);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) onChange();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener('storage', onStorage);
  };
}

export function playedStatus(userId: string, day: string): PlayedStatus {
  const key = `${userId}:${day}`;
  try {
    if (localStorage.getItem(KEY) === key) return 'played';
  } catch {
    /* storage blocked: fall back to memory */
  }
  return open?.key === key ? 'open' : 'unknown';
}

/** Whether the answer for this player and day should be asked from the server again. */
export function needsCheck(userId: string, day: string): boolean {
  const status = playedStatus(userId, day);
  if (status === 'played') return false;
  return status === 'unknown' || !open || Date.now() - open.at >= FRESH_MS;
}

/** Ask the server once (requests for the same player and day share one fetch). */
export function checkPlayed(userId: string, day: string): Promise<void> {
  const key = `${userId}:${day}`;
  if (inflight?.key === key) return inflight.promise;
  const promise = fetch('/api/daily?mine=1', { cache: 'no-store' })
    .then((res) => (res.ok ? res.json() : null))
    .then((data: { day?: string; played?: boolean } | null) => {
      if (!data || data.day !== day) return;
      if (data.played) {
        try {
          localStorage.setItem(KEY, key);
        } catch {
          /* ignore */
        }
        open = null;
      } else {
        open = { key, at: Date.now() };
      }
      emit();
    })
    .catch(() => {})
    .finally(() => {
      if (inflight?.key === key) inflight = null;
    });
  inflight = { key, promise };
  return promise;
}

/** An attempt is starting: the next visit to /games must not trust the "open" copy. */
export function forgetOpenDaily() {
  if (!open) return;
  open = null;
  emit();
}
