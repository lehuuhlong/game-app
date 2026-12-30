/**
 * Seasonal events and their themes. Each holiday has its own look (theme), a short run of
 * event quests, a daily gift calendar, a featured-game leaderboard and a few limited
 * cosmetics. Dates are Vietnam calendar days (00:00 ICT); lunar holidays use a table.
 */

import { TET_ID, TET_RANKED, TET_END, DAY_MS, OPENING_GIFTS, tetCoins } from '@/config/tet2027';
import { vnDateToMs } from '@/lib/vnTime';
import { SCORE_TARGETS } from './quests';

export type ThemeId =
  | 'christmas'
  | 'newyear'
  | 'tet'
  | 'valentine'
  | 'womensday'
  | 'reunification'
  | 'summer'
  | 'nationalday'
  | 'midautumn'
  | 'halloween';

export type ParticleKind = 'snow' | 'spark' | 'petal' | 'heart' | 'flower' | 'star' | 'bubble' | 'lantern' | 'leaf';

export interface ThemeDef {
  id: ThemeId;
  /** Event accent (muted) and its soft tint. */
  accent: string;
  accentSoft: string;
  /** Second color used by banner art and particles. */
  secondary: string;
  particle: ParticleKind;
  /** Short label on the navbar chip. */
  chip: string;
  /** Cosmetics tied to this theme. */
  giftFrame?: string;
  shopItems: string[];
  questTitle: string;
}

export const THEMES: Record<ThemeId, ThemeDef> = {
  christmas: { id: 'christmas', accent: '#8fb3d9', accentSoft: 'rgba(143,179,217,0.14)', secondary: '#b45a5a', particle: 'snow', chip: 'Winter', giftFrame: 'frame-frost', shopItems: ['frame-holly', 'frame-stag'], questTitle: 'title-snow-runner' },
  newyear: { id: 'newyear', accent: '#b4a6e0', accentSoft: 'rgba(180,166,224,0.14)', secondary: '#d9c98a', particle: 'spark', chip: 'New Year', shopItems: ['frame-firework', 'frame-peacock'], questTitle: 'title-countdown' },
  tet: { id: 'tet', accent: '#d9b56a', accentSoft: 'rgba(217,181,106,0.14)', secondary: '#b5564e', particle: 'petal', chip: 'Tet', giftFrame: 'frame-blossom', shopItems: ['frame-envelope', 'frame-swallow', 'frame-peach'], questTitle: 'title-lucky-star' },
  valentine: { id: 'valentine', accent: '#d59aaa', accentSoft: 'rgba(213,154,170,0.14)', secondary: '#9b5e72', particle: 'heart', chip: 'Valentine', shopItems: ['frame-heart'], questTitle: 'title-sweetheart' },
  womensday: { id: 'womensday', accent: '#cf9ab3', accentSoft: 'rgba(207,154,179,0.14)', secondary: '#8fae8a', particle: 'flower', chip: "Women's Day", shopItems: ['frame-flower'], questTitle: 'title-bloom' },
  reunification: { id: 'reunification', accent: '#d9b56a', accentSoft: 'rgba(217,181,106,0.14)', secondary: '#b5564e', particle: 'star', chip: '30/4', shopItems: ['frame-star'], questTitle: 'title-unity' },
  summer: { id: 'summer', accent: '#8fc1cf', accentSoft: 'rgba(143,193,207,0.14)', secondary: '#d9b56a', particle: 'bubble', chip: 'Summer', shopItems: ['frame-sun'], questTitle: 'title-summer' },
  nationalday: { id: 'nationalday', accent: '#d9b56a', accentSoft: 'rgba(217,181,106,0.14)', secondary: '#a9504a', particle: 'star', chip: '2/9', shopItems: ['frame-banner'], questTitle: 'title-patriot' },
  midautumn: { id: 'midautumn', accent: '#e2bd84', accentSoft: 'rgba(226,189,132,0.14)', secondary: '#c2704e', particle: 'lantern', chip: 'Mid-Autumn', giftFrame: 'frame-moon', shopItems: ['frame-lantern'], questTitle: 'title-lantern' },
  halloween: { id: 'halloween', accent: '#d39a64', accentSoft: 'rgba(211,154,100,0.14)', secondary: '#8a7aa8', particle: 'leaf', chip: 'Halloween', shopItems: ['frame-pumpkin'], questTitle: 'title-night-wanderer' },
};

export interface EventQuestDef {
  id: string;
  kind: 'plays' | 'checkins' | 'daily_quests' | 'featured_score';
  target: number;
  coins: number;
}

export interface SeasonalEvent {
  id: string;
  theme: ThemeId;
  name: string;
  tagline: string;
  /** Epoch ms, inclusive start and exclusive end (both Vietnam midnights). */
  start: number;
  end: number;
  /** Day (1-based within the event) whose gift is the theme's gift frame. */
  giftFrameDay?: number;
  featuredGame: string;
  featuredTarget: number;
  quests: EventQuestDef[];
}

/** Lunar holidays (day 1 of Tet, 15th of the 8th month), Vietnam calendar. */
const TET: Record<number, [number, number]> = {
  2026: [2, 17], 2027: [2, 6], 2028: [1, 26], 2029: [2, 13], 2030: [2, 3], 2031: [1, 23], 2032: [2, 11],
};
const MID_AUTUMN: Record<number, [number, number]> = {
  2026: [9, 25], 2027: [9, 15], 2028: [10, 3], 2029: [9, 22], 2030: [9, 12], 2031: [10, 1], 2032: [9, 19],
};

const DAY = 86400000;
const FEATURED_POOL = ['flappybird', 'trex', 'neonsnake', 'blockdrop', 'spaceinvaders', 'brickbreaker', 'mazemuncher', 'tankbattle', 'eggpop', 'latticeburst', 'typecomet', '2048'];

function makeEvent(
  theme: ThemeId,
  year: number,
  name: string,
  tagline: string,
  start: number,
  end: number,
  giftFrameDay?: number,
): SeasonalEvent {
  // In 2027 the Tết board takes the first three Valentine dates. Size quests to the
  // playable window without moving its calendar, gift days or leaderboard deadline.
  const scoringStart = theme === 'valentine' && year === 2027 ? Math.max(start, TET_END) : start;
  const days = Math.max(1, Math.round((end - scoringStart) / DAY));
  const featuredGame = theme === 'tet' && year === 2027 ? 'tettreats' : FEATURED_POOL[(year * 7 + Object.keys(THEMES).indexOf(theme) * 3) % FEATURED_POOL.length];
  const featuredTarget = SCORE_TARGETS[featuredGame]?.[1] ?? 1000;
  return {
    id: `${theme}-${year}`,
    theme,
    name,
    tagline,
    start,
    end,
    giftFrameDay,
    featuredGame,
    featuredTarget,
    quests: [
      { id: 'ev-plays', kind: 'plays', target: Math.min(20, days * 3), coins: 150 },
      { id: 'ev-checkins', kind: 'checkins', target: Math.min(7, Math.max(2, Math.ceil(days * 0.6))), coins: 200 },
      { id: 'ev-daily', kind: 'daily_quests', target: Math.min(8, Math.max(2, days)), coins: 200 },
      { id: 'ev-featured', kind: 'featured_score', target: featuredTarget, coins: 250 },
    ],
  };
}

export function eventsForYear(y: number): SeasonalEvent[] {
  const out: SeasonalEvent[] = [];
  const d = (m: number, day: number, year = y) => vnDateToMs(year, m, day);
  const tet = TET[y];
  if (tet) {
    const t0 = d(tet[0], tet[1]);
    // Keep New Year's final two days and all other years' rotations intact.
    const start = y === 2027 ? TET_RANKED : t0 - 7 * DAY;
    const end = y === 2027 ? TET_END : t0 + 8 * DAY;
    out.push(makeEvent('tet', y, 'Lunar New Year', 'Open a lucky envelope every day and chase the spring leaderboard.',
      start, end, 1 + (t0 - start) / DAY_MS));
  }
  const ma = MID_AUTUMN[y];
  if (ma) {
    const m0 = d(ma[0], ma[1]);
    out.push(makeEvent('midautumn', y, 'Mid-Autumn Festival', 'Lanterns up: collect mooncake gifts under the full moon.', m0 - 6 * DAY, m0 + 3 * DAY, 7));
  }
  out.push(makeEvent('newyear', y, 'New Year Countdown', 'Ring in the new year with a burst of rewards.', d(12, 28), d(1, 5, y + 1)));
  out.push(makeEvent('christmas', y, 'Winter Lights', 'A gift behind every door of the advent calendar, all December long.', d(12, 1), d(12, 28), 25));
  out.push(makeEvent('valentine', y, 'Valentine Week', 'Share the arcade with someone special.', d(2, 11), d(2, 16)));
  out.push(makeEvent('womensday', y, "Women's Day", 'Flowers for every player on 8 March.', d(3, 6), d(3, 10)));
  out.push(makeEvent('reunification', y, 'Reunification & Labour Day', 'A long weekend of games for 30/4 and 1/5.', d(4, 27), d(5, 5)));
  out.push(makeEvent('summer', y, 'Summer Break', 'School is out: a fortnight of sunny bonuses.', d(6, 1), d(6, 15)));
  out.push(makeEvent('nationalday', y, 'National Day', 'Celebrate 2/9 with golden-star rewards.', d(8, 30), d(9, 5)));
  out.push(makeEvent('womensday', y, "Vietnamese Women's Day", 'Flowers for every player on 20 October.', d(10, 18), d(10, 22)));
  out.push(makeEvent('halloween', y, 'Harvest Night', 'A spooky week of autumn leaves and night games.', d(10, 26), d(11, 2)));
  // The Vietnamese Women's Day event shares the theme id; give it a distinct id.
  const oct = out.find((e) => e.theme === 'womensday' && e.start === d(10, 18));
  if (oct) oct.id = `womensday-oct-${y}`;
  return out;
}

/** Priority when two events overlap (earlier wins). */
const PRIORITY: ThemeId[] = ['tet', 'midautumn', 'newyear', 'christmas', 'nationalday', 'reunification', 'valentine', 'womensday', 'halloween', 'summer'];

export function getActiveEvent(at: number = Date.now()): SeasonalEvent | null {
  const y = new Date(at + 7 * 3600000).getUTCFullYear();
  const all = [...eventsForYear(y - 1), ...eventsForYear(y)].filter((e) => at >= e.start && at < e.end);
  if (!all.length) return null;
  all.sort((a, b) => PRIORITY.indexOf(a.theme) - PRIORITY.indexOf(b.theme));
  return all[0];
}

/** The next event to start after `at` (for "coming soon" teasers). */
export function getNextEvent(at: number = Date.now()): SeasonalEvent | null {
  const y = new Date(at + 7 * 3600000).getUTCFullYear();
  const upcoming = [...eventsForYear(y), ...eventsForYear(y + 1)].filter((e) => e.start > at).sort((a, b) => a.start - b.start);
  return upcoming[0] ?? null;
}

export function getEventById(id: string): SeasonalEvent | null {
  const m = /-(\d{4})$/.exec(id);
  if (!m) return null;
  const y = Number(m[1]);
  return eventsForYear(y).find((e) => e.id === id) ?? null;
}

/** 1-based day number within an event. */
export function eventDayNumber(ev: SeasonalEvent, at: number = Date.now()): number {
  return Math.floor((at - ev.start) / DAY) + 1;
}

export function eventLength(ev: SeasonalEvent): number {
  return Math.round((ev.end - ev.start) / DAY);
}

/** Coins in the daily gift for a given event day (seeded, 20–60, bigger on the last day). */
export function eventGiftCoins(ev: SeasonalEvent, day: number): number {
  if (ev.id === TET_ID) return tetCoins(day + OPENING_GIFTS.length);
  const base = 20 + ((day * 37 + Math.floor(ev.start / DAY)) % 9) * 5;
  return day === eventLength(ev) ? base + 60 : base;
}

/** The running event with this theme, else its next occurrence (theme previews). */
export function findEventByTheme(theme: ThemeId, at: number = Date.now()): SeasonalEvent | null {
  const y = new Date(at + 7 * 3600000).getUTCFullYear();
  const all = [...eventsForYear(y - 1), ...eventsForYear(y), ...eventsForYear(y + 1)].filter((e) => e.theme === theme && e.end > at);
  all.sort((a, b) => a.start - b.start);
  return all[0] ?? null;
}
