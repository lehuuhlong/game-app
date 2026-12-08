/**
 * Cosmetics: avatar frames and profile titles. Purely visual — nothing here changes gameplay.
 * Colors stay in the muted palette of DESIGN.md; holiday frames carry a small ornament.
 */

export type FrameOrnament = 'none' | 'snow' | 'holly' | 'spark' | 'blossom' | 'envelope' | 'heart' | 'star' | 'lantern' | 'moon' | 'leaf' | 'flower' | 'sun' | 'laurel';
export type CosmeticSource = 'shop' | 'event' | 'season' | 'milestone' | 'trophy' | 'default';

export interface FrameDef {
  id: string;
  kind: 'frame';
  name: string;
  ring: string;
  accent: string;
  pattern: 'solid' | 'dashed' | 'double' | 'dotted';
  ornament: FrameOrnament;
  source: CosmeticSource;
  price?: number;
  /** Event theme this frame belongs to (sold only while that event runs). */
  theme?: string;
}

export interface TitleDef {
  id: string;
  kind: 'title';
  name: string;
  source: CosmeticSource;
  price?: number;
  theme?: string;
}

export type CosmeticDef = FrameDef | TitleDef;

const frame = (f: Omit<FrameDef, 'kind'>): FrameDef => ({ kind: 'frame', ...f });
const title = (t: Omit<TitleDef, 'kind'>): TitleDef => ({ kind: 'title', ...t });

export const COSMETICS: CosmeticDef[] = [
  // Permanent shop
  frame({ id: 'frame-steel', name: 'Steel Ring', ring: '#7d8fb0', accent: '#a9b8d4', pattern: 'solid', ornament: 'none', source: 'shop', price: 150 }),
  frame({ id: 'frame-orbit', name: 'Orbit Ring', ring: '#5070b8', accent: '#93a9de', pattern: 'dashed', ornament: 'none', source: 'shop', price: 250 }),
  frame({ id: 'frame-bronze', name: 'Bronze Ring', ring: '#a8774f', accent: '#c99a72', pattern: 'double', ornament: 'none', source: 'shop', price: 400 }),
  frame({ id: 'frame-silver', name: 'Silver Ring', ring: '#aab4c3', accent: '#d5dbe4', pattern: 'double', ornament: 'none', source: 'shop', price: 800 }),
  frame({ id: 'frame-gold', name: 'Gold Ring', ring: '#c9a44c', accent: '#e3c77f', pattern: 'double', ornament: 'laurel', source: 'shop', price: 1600 }),
  title({ id: 'title-enthusiast', name: 'Arcade Enthusiast', source: 'shop', price: 200 }),
  title({ id: 'title-strategist', name: 'Strategist', source: 'shop', price: 350 }),
  title({ id: 'title-speedrunner', name: 'Speedrunner', source: 'shop', price: 350 }),
  title({ id: 'title-high-roller', name: 'High Roller', source: 'shop', price: 2500 }),
  // Free / milestones
  title({ id: 'title-rookie', name: 'Rookie', source: 'default' }),
  frame({ id: 'frame-calendar', name: 'Faithful Ring', ring: '#6f8f8a', accent: '#9fbdb7', pattern: 'dotted', ornament: 'none', source: 'milestone' }),
  title({ id: 'title-regular', name: 'Regular', source: 'milestone' }),
  // Trophies
  title({ id: 'title-weekly-champion', name: 'Weekly Champion', source: 'trophy' }),
  // Christmas
  frame({ id: 'frame-frost', name: 'Frost Ring', ring: '#8fb3d9', accent: '#dbe8f5', pattern: 'solid', ornament: 'snow', source: 'event', theme: 'christmas' }),
  frame({ id: 'frame-holly', name: 'Holly Ring', ring: '#5f8a6a', accent: '#b45a5a', pattern: 'solid', ornament: 'holly', source: 'event', price: 450, theme: 'christmas' }),
  title({ id: 'title-snow-runner', name: 'Snow Runner', source: 'event', theme: 'christmas' }),
  // New Year
  frame({ id: 'frame-firework', name: 'Firework Ring', ring: '#8d84c9', accent: '#d9c98a', pattern: 'dotted', ornament: 'spark', source: 'event', price: 450, theme: 'newyear' }),
  title({ id: 'title-countdown', name: 'Countdown Hero', source: 'event', theme: 'newyear' }),
  // Tet
  frame({ id: 'frame-blossom', name: 'Apricot Blossom Ring', ring: '#c9a54f', accent: '#e8cf86', pattern: 'solid', ornament: 'blossom', source: 'event', theme: 'tet' }),
  frame({ id: 'frame-envelope', name: 'Lucky Envelope Ring', ring: '#b5564e', accent: '#d9b56a', pattern: 'double', ornament: 'envelope', source: 'event', price: 500, theme: 'tet' }),
  title({ id: 'title-lucky-star', name: 'Lucky Star', source: 'event', theme: 'tet' }),
  // Valentine
  frame({ id: 'frame-heart', name: 'Sweetheart Ring', ring: '#c07a8c', accent: '#e3b3bf', pattern: 'solid', ornament: 'heart', source: 'event', price: 350, theme: 'valentine' }),
  title({ id: 'title-sweetheart', name: 'Sweetheart', source: 'event', theme: 'valentine' }),
  // Women's Day (8/3 and 20/10)
  frame({ id: 'frame-flower', name: 'Rose Ring', ring: '#b97a96', accent: '#e0b9c9', pattern: 'solid', ornament: 'flower', source: 'event', price: 350, theme: 'womensday' }),
  title({ id: 'title-bloom', name: 'In Full Bloom', source: 'event', theme: 'womensday' }),
  // Reunification & Labour Day / National Day
  frame({ id: 'frame-star', name: 'Golden Star Ring', ring: '#b5564e', accent: '#d9b56a', pattern: 'solid', ornament: 'star', source: 'event', price: 400, theme: 'reunification' }),
  title({ id: 'title-unity', name: 'Unity', source: 'event', theme: 'reunification' }),
  frame({ id: 'frame-banner', name: 'National Day Ring', ring: '#a9504a', accent: '#d8b45f', pattern: 'double', ornament: 'star', source: 'event', price: 400, theme: 'nationalday' }),
  title({ id: 'title-patriot', name: 'Star of the Nation', source: 'event', theme: 'nationalday' }),
  // Summer
  frame({ id: 'frame-sun', name: 'Sunny Ring', ring: '#c7a053', accent: '#8fb8c9', pattern: 'dotted', ornament: 'sun', source: 'event', price: 350, theme: 'summer' }),
  title({ id: 'title-summer', name: 'Summer Breeze', source: 'event', theme: 'summer' }),
  // Mid-Autumn
  frame({ id: 'frame-lantern', name: 'Lantern Ring', ring: '#c28a4e', accent: '#e2bd84', pattern: 'solid', ornament: 'lantern', source: 'event', price: 450, theme: 'midautumn' }),
  frame({ id: 'frame-moon', name: 'Full Moon Ring', ring: '#c9b98a', accent: '#efe4bf', pattern: 'double', ornament: 'moon', source: 'event', theme: 'midautumn' }),
  title({ id: 'title-lantern', name: 'Lantern Bearer', source: 'event', theme: 'midautumn' }),
  // Halloween
  frame({ id: 'frame-pumpkin', name: 'Harvest Ring', ring: '#b8794a', accent: '#8a7aa8', pattern: 'dashed', ornament: 'leaf', source: 'event', price: 400, theme: 'halloween' }),
  title({ id: 'title-night-wanderer', name: 'Night Wanderer', source: 'event', theme: 'halloween' }),
];

const BY_ID = new Map(COSMETICS.map((c) => [c.id, c]));

/** Season pass cosmetics are generated per season: `s<n>-frame`, `s<n>-title`. */
export function getCosmetic(id: string | null | undefined): CosmeticDef | null {
  if (!id) return null;
  const fixed = BY_ID.get(id);
  if (fixed) return fixed;
  const m = /^s(\d{1,3})-(frame|title|champion)$/.exec(id);
  if (!m) return null;
  const n = Number(m[1]);
  if (m[2] === 'frame') {
    return { id, kind: 'frame', name: `Season ${n} Ring`, ring: '#6d7fb8', accent: '#b7c4e8', pattern: 'double', ornament: 'spark', source: 'season' };
  }
  if (m[2] === 'champion') return { id, kind: 'title', name: `Season ${n} Champion`, source: 'trophy' };
  return { id, kind: 'title', name: `Season ${n} Veteran`, source: 'season' };
}

export function getFrame(id: string | null | undefined): FrameDef | null {
  const c = getCosmetic(id);
  return c && c.kind === 'frame' ? c : null;
}

export function getTitle(id: string | null | undefined): TitleDef | null {
  const c = getCosmetic(id);
  return c && c.kind === 'title' ? c : null;
}

/** Items always for sale. */
export const SHOP_PERMANENT = COSMETICS.filter((c) => c.source === 'shop').map((c) => c.id);
