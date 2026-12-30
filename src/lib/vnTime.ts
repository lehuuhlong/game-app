/**
 * Calendar helpers pinned to Vietnam time (UTC+7, no daylight saving).
 * Every daily/weekly reset (Daily Challenge, Weekly Tournament, quests, check-in, the monthly
 * check-in calendar) uses these keys, on the server and in the UI, so a game day always starts
 * at RESET_HOUR:00 ICT and a game week on Monday at RESET_HOUR:00, whatever the browser's time
 * zone is. Between 00:00 and the reset hour it is still the previous game day.
 * Seasons change at the same reset hour. Event dates use the plain calendar (00:00 ICT).
 */

export const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
/** Hour of the Vietnam clock when a game day (and, on Monday, a game week) begins. */
export const RESET_HOUR = 9;
const RESET_MS = RESET_HOUR * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** A Date whose UTC fields read the game day: the Vietnam clock moved back by the reset hour. */
function vnShift(at: number | Date = Date.now()): Date {
  const t = typeof at === 'number' ? at : at.getTime();
  return new Date(t + VN_OFFSET_MS - RESET_MS);
}

const pad = (n: number) => String(n).padStart(2, '0');

/** "YYYY-MM-DD" of the game day (Vietnam date, starting at RESET_HOUR:00). */
export function vnDayKey(at: number | Date = Date.now()): string {
  const d = vnShift(at);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

/** "YYYY-MM" of the game day's month. */
export function vnMonthKey(at: number | Date = Date.now()): string {
  return vnDayKey(at).slice(0, 7);
}

/** Whole game days since 1970-01-01 (day index for streak math). */
export function vnDayIndex(at: number | Date = Date.now()): number {
  return Math.floor(vnShift(at).getTime() / DAY_MS);
}

export function dayIndexFromKey(key: string): number {
  const [y, m, d] = key.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / DAY_MS);
}

/** "YYYY-MM-DD" of a day index (the inverse of `dayIndexFromKey`). */
export function dayKeyFromIndex(index: number): string {
  const d = new Date(index * DAY_MS);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

/** Epoch ms when the game day `key` begins (RESET_HOUR:00 ICT on that date). */
export function vnDayStartMs(key: string): number {
  return dayIndexFromKey(key) * DAY_MS - VN_OFFSET_MS + RESET_MS;
}

/** Game day-of-month (1–31) and month (1–12). */
export function vnDateParts(at: number | Date = Date.now()) {
  const d = vnShift(at);
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    weekday: d.getUTCDay(), // 0 = Sunday
    daysInMonth: new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate(),
  };
}

/** Monday-based week key "YYYY-MM-DD" (the Monday that starts the game week). */
export function vnWeekKey(at: number | Date = Date.now()): string {
  const idx = vnDayIndex(at);
  const weekday = (new Date(idx * DAY_MS).getUTCDay() + 6) % 7; // 0 = Monday
  return dayKeyFromIndex(idx - weekday);
}

/** Epoch ms of the next daily reset (RESET_HOUR:00 ICT). */
export function nextVnReset(at: number = Date.now()): number {
  return (vnDayIndex(at) + 1) * DAY_MS - VN_OFFSET_MS + RESET_MS;
}

/** Epoch ms of the next weekly reset (Monday RESET_HOUR:00 ICT). */
export function nextVnWeekStart(at: number = Date.now()): number {
  const idx = vnDayIndex(at);
  const weekday = (new Date(idx * DAY_MS).getUTCDay() + 6) % 7;
  return (idx - weekday + 7) * DAY_MS - VN_OFFSET_MS + RESET_MS;
}

/** Epoch ms of a Vietnam calendar date at 00:00 (event and season dates, not resets). */
export function vnDateToMs(year: number, month: number, day: number): number {
  return Date.UTC(year, month - 1, day) - VN_OFFSET_MS;
}

/** Small deterministic hash for seeded daily picks. */
export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Mulberry32 PRNG seeded from a string. */
export function seededRandom(seed: string): () => number {
  let a = hashString(seed);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
