/**
 * Cosmetics: avatar frames and profile titles. Purely visual — nothing here changes gameplay.
 * Frame ornaments share one renderer across the catalog, profile and game boards.
 */

export type FrameOrnament = 'bronze' | 'silver' | 'kitsune' | 'celestial' | 'stainedglass' | 'mushroom' | 'clockwork' | 'origami' | 'sakura' | 'solstice' | 'maple' | 'koi' | 'lotus' | 'lion' | 'dragon' | 'swallow' | 'peach' | 'stag' | 'peacock' | 'morpho' | 'rose' | 'luna' | 'shell' | 'fan' | 'knot' | 'jade' | 'crane' | 'peony' | 'azure' | 'phoenix' | 'imperial' | 'none' | 'goat' | 'snow' | 'holly' | 'spark' | 'blossom' | 'envelope' | 'heart' | 'star' | 'lantern' | 'moon' | 'leaf' | 'flower' | 'sun' | 'laurel';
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
  frame({ id: 'frame-bronze', name: 'Bronze Ring', ring: '#a8774f', accent: '#c99a72', pattern: 'double', ornament: 'bronze', source: 'shop', price: 600 }),
  frame({ id: 'frame-silver', name: 'Silver Ring', ring: '#aab4c3', accent: '#d5dbe4', pattern: 'double', ornament: 'silver', source: 'shop', price: 1000 }),
  frame({ id: 'frame-gold', name: 'Gold Ring', ring: '#c9a44c', accent: '#e3c77f', pattern: 'double', ornament: 'laurel', source: 'shop', price: 1500 }),
  frame({ id: 'frame-morpho', name: 'Blue Morpho', ring: '#28205e', accent: '#849aff', pattern: 'double', ornament: 'morpho', source: 'shop', price: 1200 }),
  frame({ id: 'frame-rose', name: 'Tea Roses', ring: '#835232', accent: '#ffdca3', pattern: 'double', ornament: 'rose', source: 'shop', price: 800 }),
  frame({ id: 'frame-luna', name: 'Starry Crescent', ring: '#332864', accent: '#a69afc', pattern: 'double', ornament: 'luna', source: 'shop', price: 1000 }),
  frame({ id: 'frame-shell', name: 'Ocean Pearl', ring: '#196783', accent: '#7df3df', pattern: 'double', ornament: 'shell', source: 'shop', price: 1400 }),
  frame({ id: 'frame-kitsune', name: 'Spirit Kitsune', ring: '#591c34', accent: '#ffb266', pattern: 'double', ornament: 'kitsune', source: 'shop', price: 1500 }),
  frame({ id: 'frame-celestial', name: 'Astral Orrery', ring: '#1a274f', accent: '#e8c468', pattern: 'double', ornament: 'celestial', source: 'shop', price: 1400 }),
  frame({ id: 'frame-stainedglass', name: 'Rose Window', ring: '#2a2240', accent: '#f0b84e', pattern: 'double', ornament: 'stainedglass', source: 'shop', price: 1600 }),
  frame({ id: 'frame-mushroom', name: 'Firefly Grove', ring: '#244232', accent: '#a6e676', pattern: 'double', ornament: 'mushroom', source: 'shop', price: 1100 }),
  frame({ id: 'frame-clockwork', name: 'Chrono Gear', ring: '#5c351e', accent: '#dfa94a', pattern: 'double', ornament: 'clockwork', source: 'shop', price: 1300 }),
  frame({ id: 'frame-origami', name: 'Prism Origami', ring: '#30365e', accent: '#ffd27d', pattern: 'double', ornament: 'origami', source: 'shop', price: 900 }),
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
  title({ id: 'title-first-guest', name: 'First Guest', source: 'event', theme: 'tet' }),
  frame({ id: 'frame-goat', name: 'Little Goat Ring', ring: '#26379a', accent: '#d49a48', pattern: 'double', ornament: 'goat', source: 'event', theme: 'tet' }),
  frame({ id: 'frame-blossom', name: 'Apricot Blossom Ring', ring: '#c9a54f', accent: '#e8cf86', pattern: 'solid', ornament: 'blossom', source: 'event', theme: 'tet' }),
  frame({ id: 'frame-envelope', name: 'Lucky Envelope Ring', ring: '#b5564e', accent: '#d9b56a', pattern: 'double', ornament: 'envelope', source: 'event', price: 500, theme: 'tet' }),
  title({ id: 'title-lucky-star', name: 'Lucky Star', source: 'event', theme: 'tet' }),
  frame({ id: 'frame-fan', name: 'Spring Fan', ring: '#bc1d22', accent: '#eeb851', pattern: 'double', ornament: 'fan', source: 'event', theme: 'tet' }),
  frame({ id: 'frame-knot', name: 'Fortune Knot', ring: '#991821', accent: '#ffd35a', pattern: 'solid', ornament: 'knot', source: 'event', theme: 'tet' }),
  frame({ id: 'frame-koi', name: 'Twin Koi', ring: '#1a6381', accent: '#7ee7dd', pattern: 'double', ornament: 'koi', source: 'event', theme: 'tet' }),
  frame({ id: 'frame-lotus', name: 'White Lotus', ring: '#246065', accent: '#a2efe4', pattern: 'double', ornament: 'lotus', source: 'event', theme: 'tet' }),
  frame({ id: 'frame-lion', name: 'Lucky Lion', ring: '#941838', accent: '#ffb639', pattern: 'double', ornament: 'lion', source: 'event', theme: 'tet' }),
  frame({ id: 'frame-dragon', name: 'Cloud Dragon', ring: '#103d51', accent: '#28c0a7', pattern: 'double', ornament: 'dragon', source: 'event', theme: 'tet' }),
  frame({ id: 'frame-swallow', name: 'Spring Swallows', ring: '#355840', accent: '#afdf79', pattern: 'double', ornament: 'swallow', source: 'event', theme: 'tet', price: 420 }),
  frame({ id: 'frame-peach', name: 'Peach Lanterns', ring: '#852443', accent: '#ffa39c', pattern: 'double', ornament: 'peach', source: 'event', theme: 'tet', price: 550 }),
  frame({ id: 'frame-stag', name: 'Frost Stag', ring: '#384781', accent: '#c9faff', pattern: 'double', ornament: 'stag', source: 'event', theme: 'christmas', price: 500 }),
  frame({ id: 'frame-peacock', name: 'Royal Peacock', ring: '#27215e', accent: '#58dfde', pattern: 'double', ornament: 'peacock', source: 'event', theme: 'newyear', price: 600 }),
  // Exclusive to first place on a specific weekly board. Never sold.
  frame({ id: 'frame-jade', name: 'Jade Scepter', ring: '#146d64', accent: '#52dec6', pattern: 'double', ornament: 'jade', source: 'trophy', theme: 'tet' }),
  frame({ id: 'frame-crane', name: 'Cloud Crane', ring: '#475279', accent: '#fffede', pattern: 'double', ornament: 'crane', source: 'trophy', theme: 'tet' }),
  frame({ id: 'frame-peony', name: 'Royal Peony', ring: '#a92362', accent: '#ff9ba7', pattern: 'double', ornament: 'peony', source: 'trophy', theme: 'tet' }),
  frame({ id: 'frame-azure', name: 'Azure Star', ring: '#272697', accent: '#57d7f5', pattern: 'double', ornament: 'azure', source: 'trophy', theme: 'tet' }),
  frame({ id: 'frame-phoenix', name: 'Fire Phoenix', ring: '#c2263a', accent: '#ff902b', pattern: 'double', ornament: 'phoenix', source: 'trophy', theme: 'tet' }),
  frame({ id: 'frame-imperial', name: 'Imperial Crown', ring: '#822994', accent: '#ffe372', pattern: 'double', ornament: 'imperial', source: 'trophy', theme: 'tet' }),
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

const SEASON_FRAME_STYLES: ReadonlyArray<{ ring: string; accent: string; ornament: FrameOrnament }> = [
  { ring: '#6d7fb8', accent: '#b7c4e8', ornament: 'spark' },
  { ring: '#7a344c', accent: '#ffc4d4', ornament: 'sakura' },
  { ring: '#14667a', accent: '#ffe06b', ornament: 'solstice' },
  { ring: '#6e2220', accent: '#f2b64c', ornament: 'maple' },
];

/** Season pass cosmetics are generated per season: `s<n>-frame`, `s<n>-title`. */
export function getCosmetic(id: string | null | undefined): CosmeticDef | null {
  if (!id) return null;
  const fixed = BY_ID.get(id);
  if (fixed) return fixed;
  const m = /^s(\d{1,3})-(frame|title|champion)$/.exec(id);
  if (!m) return null;
  const n = Number(m[1]);
  if (m[2] === 'frame') {
    const len = SEASON_FRAME_STYLES.length;
    const style = SEASON_FRAME_STYLES[((n - 1) % len + len) % len];
    return { id, kind: 'frame', name: `Season ${n} Ring`, pattern: 'double', source: 'season', ...style };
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

// Rarity reflects the unlock requirement. Availability is a separate label.
export const FRAME_TIERS = ['common', 'rare', 'epic', 'legendary', 'mythic'] as const;
export type FrameTier = typeof FRAME_TIERS[number];

export function frameTier(frame: FrameDef): FrameTier {
  if (frame.source === 'trophy') return 'mythic';
  if (frame.source === 'event') return frame.price ? 'epic' : 'legendary';
  if (frame.source === 'season') return 'epic';
  if (frame.source === 'milestone' || (frame.price ?? 0) >= 800) return 'rare';
  return 'common';
}

/** Items always for sale. */
export const SHOP_PERMANENT = COSMETICS.filter((c) => c.source === 'shop').map((c) => c.id);
