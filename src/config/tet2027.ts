import { vnDateToMs } from '@/lib/vnTime';

export const TET_ID = 'tet-2027';
export const TET_OPEN = vnDateToMs(2027, 1, 3);
export const TRAILS_OPEN = vnDateToMs(2027, 1, 4);
export const TET_RANKED = vnDateToMs(2027, 1, 5);
export const ALL_GARDENS = vnDateToMs(2027, 1, 10);
export const TET_END = vnDateToMs(2027, 2, 14);
export const DAY_MS = 86_400_000;

// The first two gifts coexist with New Year. Their ownership survives the
// single active-event slot rolling over on January 5.
export const OPENING_GIFTS = ['title-first-guest', 'frame-goat'] as const;

// Public calendar days, including both opening gifts.
export const TET_GIFT_FRAMES: Partial<Record<number, string>> = {
  2: OPENING_GIFTS[1],
  7: 'frame-koi',
  14: 'frame-fan',
  21: 'frame-lotus',
  28: 'frame-knot',
  34: 'frame-lion',
  35: 'frame-blossom',
  42: 'frame-dragon',
};

// The board's Monday determines the prize, even when claimed after Tết.
export const TET_CHAMPIONS = [
  ['2027-01-04', 'frame-jade'],
  ['2027-01-11', 'frame-crane'],
  ['2027-01-18', 'frame-peony'],
  ['2027-01-25', 'frame-azure'],
  ['2027-02-01', 'frame-phoenix'],
  ['2027-02-08', 'frame-imperial'],
] as const;

export function championFrame(week: string) {
  return TET_CHAMPIONS.find(([start]) => start === week)?.[1];
}

export function tetDay(at: number) {
  return at >= TET_OPEN && at < TET_END ? Math.floor((at - TET_OPEN) / DAY_MS) + 1 : 0;
}

export function gameAvailable(id: string, at: number) {
  if (id === 'tettreats') return at >= TET_OPEN;
  if (id === 'goattrails') return at >= TRAILS_OPEN;
  return true;
}

export function tetCoins(day: number) {
  return day <= 2 ? 0 : day === 42 ? 105 : 15;
}
