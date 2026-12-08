import { PikachuSaveData } from './types';

const STORAGE_KEY_PREFIX = 'pikachu_saved_progress';

export function getPikachuSaveKey(userId?: string | null): string {
  return userId ? `${STORAGE_KEY_PREFIX}_${userId}` : `${STORAGE_KEY_PREFIX}_guest`;
}

/**
 * Persists Pikachu checkpoint progress to localStorage. The cloud copy is written by the
 * checkpoint score save (PATCH /api/users/[id]/score with `savedGame`), which carries the
 * run token the server needs to vouch for its play time.
 */
export function savePikachuProgress(data: PikachuSaveData): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const serialized = JSON.stringify(data);
    if (data.userId) {
      localStorage.setItem(getPikachuSaveKey(data.userId), serialized);
    }
    localStorage.setItem(STORAGE_KEY_PREFIX, serialized);
    return true;
  } catch (e) {
    console.error('Failed to save Pikachu progress:', e);
    return false;
  }
}

/**
 * Loads a saved Pikachu checkpoint from localStorage.
 * Checks user-specific slot first, then falls back to generic slot.
 */
export function loadPikachuProgress(userId?: string | null): PikachuSaveData | null {
  if (typeof window === 'undefined') return null;
  try {
    // 1. Try user-specific save if userId is known
    if (userId) {
      const userSave = localStorage.getItem(getPikachuSaveKey(userId));
      if (userSave) {
        const parsed = JSON.parse(userSave);
        if (isValidSaveData(parsed)) return parsed;
      }
    }

    // 2. Check general slot
    const genericSave = localStorage.getItem(STORAGE_KEY_PREFIX);
    if (genericSave) {
      const parsed = JSON.parse(genericSave);
      if (isValidSaveData(parsed)) {
        // If save belongs to another specific user, avoid cross-user conflict
        if (!parsed.userId || !userId || parsed.userId === userId) {
          return parsed;
        }
      }
    }

    // 3. Check guest slot as fallback
    const guestSave = localStorage.getItem(getPikachuSaveKey(null));
    if (guestSave) {
      const parsed = JSON.parse(guestSave);
      if (isValidSaveData(parsed)) return parsed;
    }

    return null;
  } catch (e) {
    console.error('Failed to load Pikachu progress:', e);
    return null;
  }
}

/**
 * Clears saved checkpoint from localStorage and MongoDB (e.g. on Game Over or upon resume).
 * `sessionToken`: the token of the run that resumes the checkpoint; the server hands the
 * checkpoint's vouched play time to that run (src/lib/pikachuSave.ts).
 */
export function clearPikachuProgress(userId?: string | null, sessionToken?: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (userId) {
      localStorage.removeItem(getPikachuSaveKey(userId));
      // Asynchronously delete from MongoDB so other devices cannot reuse it
      clearPikachuDbProgress(userId, sessionToken).catch((err) =>
        console.error('Failed to clear save in DB:', err)
      );
    }
    localStorage.removeItem(STORAGE_KEY_PREFIX);
    localStorage.removeItem(getPikachuSaveKey(null));
  } catch (e) {
    console.error('Failed to clear Pikachu progress:', e);
  }
}

/**
 * Asynchronously fetches cloud saved game from MongoDB.
 */
export async function fetchPikachuDbProgress(userId: string): Promise<PikachuSaveData | null> {
  try {
    const res = await fetch(`/api/users/${userId}/save?game=pikachu`);
    if (!res.ok) return null;
    const json = await res.json();
    if (json && json.savedGame && isValidSaveData(json.savedGame)) {
      return {
        ...json.savedGame,
        userId,
      };
    }
    return null;
  } catch (err) {
    console.error('fetchPikachuDbProgress error:', err);
    return null;
  }
}

/**
 * Asynchronously deletes cloud saved game in MongoDB.
 */
export async function clearPikachuDbProgress(userId: string, sessionToken?: string | null): Promise<boolean> {
  try {
    const res = await fetch(`/api/users/${userId}/save`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        game: 'pikachu',
        action: 'clear',
        ...(sessionToken ? { sessionToken } : {}),
      }),
    });
    return res.ok;
  } catch (err) {
    console.error('clearPikachuDbProgress error:', err);
    return false;
  }
}

export function isValidSaveData(data: unknown): data is PikachuSaveData {
  if (!data || typeof data !== 'object') return false;
  const d = data as Record<string, unknown>;
  return (
    typeof d.nextLevelIdx === 'number' &&
    d.nextLevelIdx >= 0 &&
    typeof d.currentLevel === 'number' &&
    typeof d.score === 'number' &&
    d.score >= 0 &&
    typeof d.hintsLeft === 'number'
  );
}

/**
 * Human-friendly English relative or formatted date for UI displays.
 */
export function formatSavedTime(timestamp: number, locale: string, justNow: string): string {
  if (!timestamp) return justNow;
  const diffSec = Math.max(0, Math.round((Date.now() - timestamp) / 1000));
  if (diffSec < 60) return justNow;
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto', style: 'narrow' });
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return rtf.format(-diffMin, 'minute');
  const diffHours = Math.round(diffMin / 60);
  if (diffHours < 24) return rtf.format(-diffHours, 'hour');
  const date = new Date(timestamp);
  return date.toLocaleDateString(locale, { month: 'short', day: 'numeric' });
}
