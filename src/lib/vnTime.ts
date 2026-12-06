/**
 * Calendar helpers pinned to Vietnam time (UTC+7, no daylight saving).
 * Every daily/weekly reset in the progression system uses these keys, on the server and in
 * the UI, so a day always starts at 00:00 ICT whatever the browser's time zone is.
 */

export const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** A Date whose UTC fields read as the wall clock in Vietnam. */
function vnShift(at: number | Date = Date.now()): Date {
  const t = typeof at === 'number' ? at : at.getTime();
  return new Date(t + VN_OFFSET_MS);
}

const pad = (n: number) => String(n).padStart(2, '0');

/** "YYYY-MM-DD" of the Vietnam calendar day. */
export function vnDayKey(at: number | Date = Date.now()): string {
  const d = vnShift(at);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

/** "YYYY-MM" of the Vietnam calendar month. */
export function vnMonthKey(at: number | Date = Date.now()): string {
  return vnDayKey(at).slice(0, 7);
}

/** Whole days since 1970-01-01 in Vietnam time (day index for streak math). */
export function vnDayIndex(at: number | Date = Date.now()): number {
  return Math.floor(vnShift(at).getTime() / DAY_MS);
}

export function dayIndexFromKey(key: string): number {
  const [y, m, d] = key.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / DAY_MS);
}

/** Vietnam day-of-month (1–31) and month (1–12). */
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

/** Monday-based week key "YYYY-MM-DD" (the Monday that starts the Vietnam week). */
export function vnWeekKey(at: number | Date = Date.now()): string {
  const idx = vnDayIndex(at);
  const weekday = (new Date(idx * DAY_MS).getUTCDay() + 6) % 7; // 0 = Monday
  const monday = new Date((idx - weekday) * DAY_MS);
  return `${monday.getUTCFullYear()}-${pad(monday.getUTCMonth() + 1)}-${pad(monday.getUTCDate())}`;
}

/** Epoch ms of the next 00:00 in Vietnam. */
export function nextVnMidnight(at: number = Date.now()): number {
  return (vnDayIndex(at) + 1) * DAY_MS - VN_OFFSET_MS;
}

/** Epoch ms of the next Monday 00:00 in Vietnam. */
export function nextVnWeekStart(at: number = Date.now()): number {
  const idx = vnDayIndex(at);
  const weekday = (new Date(idx * DAY_MS).getUTCDay() + 6) % 7;
  return (idx - weekday + 7) * DAY_MS - VN_OFFSET_MS;
}

/** Epoch ms of a Vietnam wall-clock date at 00:00. */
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
