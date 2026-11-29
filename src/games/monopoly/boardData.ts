/**
 * Business Tour Style Monopoly Board — 32 spaces (9×9 Grid).
 *
 * Layout (clockwise from START):
 *   Bottom row  :  0 (START) → 8 (Lost Island corner)
 *   Left column :  8 (Lost Island) → 16 (World Championships corner)
 *   Top row     : 16 (World Championships) → 24 (World Tour corner)
 *   Right column: 24 (World Tour) → 31 (wraps back to 0 START)
 *
 * Synced with backend: socket-server/src/data/monopoly-board.ts
 */

import type { MonopolyBoardSpace } from "@/types/socket";

export const MONOPOLY_BOARD: MonopolyBoardSpace[] = [
  // ── Bottom row (0-8) ────────────────────────────────────────────
  { index: 0, name: "START", type: "go", colorGroup: null, price: null, baseRent: null },
  { index: 1, name: "Granada", type: "property", colorGroup: "brown", price: 60, baseRent: 4, rentScale: [20, 60, 150, 300] },
  { index: 2, name: "Seville", type: "property", colorGroup: "brown", price: 60, baseRent: 4, rentScale: [25, 75, 180, 350] },
  { index: 3, name: "Madrid", type: "property", colorGroup: "brown", price: 80, baseRent: 6, rentScale: [30, 90, 220, 400] },
  { index: 4, name: "Bali", type: "beach", colorGroup: "beach", price: 200, baseRent: 50 },
  { index: 5, name: "Hong Kong", type: "property", colorGroup: "light_blue", price: 100, baseRent: 8, rentScale: [40, 120, 300, 550] },
  { index: 6, name: "Beijing", type: "property", colorGroup: "light_blue", price: 100, baseRent: 8, rentScale: [40, 120, 300, 550] },
  { index: 7, name: "Shanghai", type: "property", colorGroup: "light_blue", price: 120, baseRent: 10, rentScale: [50, 150, 360, 650] },

  // ── Left column (8-16) ──────────────────────────────────────────
  { index: 8, name: "Lost Island", type: "jail", colorGroup: null, price: null, baseRent: null },
  { index: 9, name: "Venice", type: "property", colorGroup: "pink", price: 140, baseRent: 12, rentScale: [60, 180, 420, 750] },
  { index: 10, name: "Milan", type: "property", colorGroup: "pink", price: 140, baseRent: 12, rentScale: [60, 180, 420, 750] },
  { index: 11, name: "Rome", type: "property", colorGroup: "pink", price: 160, baseRent: 14, rentScale: [70, 210, 480, 850] },
  { index: 12, name: "Chance", type: "chance", colorGroup: null, price: null, baseRent: null },
  { index: 13, name: "Hamburg", type: "property", colorGroup: "orange", price: 180, baseRent: 16, rentScale: [80, 240, 550, 950] },
  { index: 14, name: "Cyprus", type: "beach", colorGroup: "beach", price: 200, baseRent: 50 },
  { index: 15, name: "Berlin", type: "property", colorGroup: "orange", price: 200, baseRent: 18, rentScale: [90, 270, 600, 1050] },

  // ── Top row (16-24) ─────────────────────────────────────────────
  { index: 16, name: "World Cup", type: "world_cup", colorGroup: null, price: null, baseRent: null },
  { index: 17, name: "London", type: "property", colorGroup: "red", price: 220, baseRent: 20, rentScale: [100, 300, 700, 1200] },
  { index: 18, name: "Dubai", type: "beach", colorGroup: "beach", price: 200, baseRent: 50 },
  { index: 19, name: "Sydney", type: "property", colorGroup: "red", price: 240, baseRent: 22, rentScale: [110, 330, 750, 1300] },
  { index: 20, name: "Chance", type: "chance", colorGroup: null, price: null, baseRent: null },
  { index: 21, name: "Chicago", type: "property", colorGroup: "yellow", price: 260, baseRent: 24, rentScale: [120, 360, 800, 1400] },
  { index: 22, name: "Las Vegas", type: "property", colorGroup: "yellow", price: 260, baseRent: 24, rentScale: [120, 360, 800, 1400] },
  { index: 23, name: "New York", type: "property", colorGroup: "yellow", price: 280, baseRent: 26, rentScale: [130, 390, 900, 1550] },

  // ── Right column (24-31) ────────────────────────────────────────
  { index: 24, name: "World Tour", type: "world_tour", colorGroup: null, price: null, baseRent: null },
  { index: 25, name: "Nice", type: "beach", colorGroup: "beach", price: 200, baseRent: 50 },
  { index: 26, name: "Lyon", type: "property", colorGroup: "green", price: 300, baseRent: 30, rentScale: [150, 450, 1000, 1700] },
  { index: 27, name: "Paris", type: "property", colorGroup: "green", price: 320, baseRent: 32, rentScale: [160, 480, 1100, 1850] },
  { index: 28, name: "Chance", type: "chance", colorGroup: null, price: null, baseRent: null },
  { index: 29, name: "Osaka", type: "property", colorGroup: "dark_blue", price: 350, baseRent: 35, rentScale: [175, 525, 1200, 2000] },
  { index: 30, name: "Tax", type: "tax", colorGroup: null, price: null, baseRent: null },
  { index: 31, name: "Tokyo", type: "property", colorGroup: "dark_blue", price: 400, baseRent: 40, rentScale: [200, 600, 1400, 2400] },
];

/**
 * Business Tour colour groups: flat tile washes (no gradients), one hue per group.
 */
export const COLOR_GROUP_STYLES: Record<string, {
  bg: string;
  softBg: string;
  darkSoftBg: string;
  text: string;
  border: string;
  glow: string;
}> = {
  brown: {
    bg: "bg-amber-800",
    softBg: "bg-amber-100/95",
    darkSoftBg: "dark:bg-amber-950/85",
    text: "text-amber-950 dark:text-amber-100 font-black",
    border: "border-amber-400 dark:border-amber-700/70",
    glow: "shadow-amber-900/30",
  },
  light_blue: {
    bg: "bg-sky-500",
    softBg: "bg-sky-100/95",
    darkSoftBg: "dark:bg-sky-950/85",
    text: "text-sky-950 dark:text-sky-100 font-black",
    border: "border-sky-400 dark:border-sky-700/70",
    glow: "shadow-sky-500/30",
  },
  pink: {
    bg: "bg-pink-500",
    softBg: "bg-pink-100/95",
    darkSoftBg: "dark:bg-pink-950/85",
    text: "text-pink-950 dark:text-pink-100 font-black",
    border: "border-pink-400 dark:border-pink-700/70",
    glow: "shadow-pink-500/30",
  },
  orange: {
    bg: "bg-orange-500",
    softBg: "bg-orange-100/95",
    darkSoftBg: "dark:bg-orange-950/85",
    text: "text-orange-950 dark:text-orange-100 font-black",
    border: "border-orange-400 dark:border-orange-700/70",
    glow: "shadow-orange-500/30",
  },
  red: {
    bg: "bg-rose-600",
    softBg: "bg-rose-100/95",
    darkSoftBg: "dark:bg-rose-950/85",
    text: "text-rose-950 dark:text-rose-100 font-black",
    border: "border-rose-400 dark:border-rose-700/70",
    glow: "shadow-rose-500/30",
  },
  yellow: {
    bg: "bg-amber-400",
    softBg: "bg-yellow-100/95",
    darkSoftBg: "dark:bg-yellow-950/85",
    text: "text-yellow-950 dark:text-yellow-100 font-black",
    border: "border-yellow-400 dark:border-yellow-700/70",
    glow: "shadow-yellow-400/30",
  },
  green: {
    bg: "bg-emerald-600",
    softBg: "bg-emerald-100/95",
    darkSoftBg: "dark:bg-emerald-950/85",
    text: "text-emerald-950 dark:text-emerald-100 font-black",
    border: "border-emerald-400 dark:border-emerald-700/70",
    glow: "shadow-emerald-500/30",
  },
  dark_blue: {
    bg: "bg-indigo-600",
    softBg: "bg-indigo-100/95",
    darkSoftBg: "dark:bg-indigo-950/85",
    text: "text-indigo-950 dark:text-indigo-100 font-black",
    border: "border-indigo-400 dark:border-indigo-700/70",
    glow: "shadow-indigo-600/30",
  },
  beach: {
    bg: "bg-cyan-600",
    softBg: "bg-amber-100/95",
    darkSoftBg: "dark:bg-amber-950/60",
    text: "text-teal-950 dark:text-cyan-100 font-black",
    border: "border-cyan-400 dark:border-cyan-700/70",
    glow: "shadow-cyan-600/30",
  },
};

/**
 * Business Tour Character Tokens & Positions in 4 Corners:
 *  - Player 1 (Top-Left): 🤠 Red / Cowboy
 *  - Player 2 (Top-Right): 👑 Yellow / King
 *  - Player 3 (Bottom-Left): 🐲 Green / Dragon
 *  - Player 4 (Bottom-Right): 🐼 Blue / Panda
 */
export const TOKEN_STYLES: Record<string, { bg: string; ring: string; glow: string; badgeBg: string; text: string; emoji: string; avatar: string }> = {
  red:    { bg: "bg-rose-500", ring: "ring-rose-400", glow: "shadow-rose-500/50", badgeBg: "bg-rose-500/20 text-rose-300 border-rose-500/30", text: "text-rose-400", emoji: "🔴", avatar: "🤠" },
  blue:   { bg: "bg-sky-500", ring: "ring-sky-400", glow: "shadow-sky-500/50", badgeBg: "bg-sky-500/20 text-sky-300 border-sky-500/30", text: "text-sky-400", emoji: "🔵", avatar: "🐼" },
  green:  { bg: "bg-emerald-500", ring: "ring-emerald-400", glow: "shadow-emerald-500/50", badgeBg: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30", text: "text-emerald-400", emoji: "🟢", avatar: "🐲" },
  yellow: { bg: "bg-amber-400", ring: "ring-amber-300", glow: "shadow-amber-400/50", badgeBg: "bg-amber-400/20 text-amber-300 border-amber-400/30", text: "text-amber-400", emoji: "🟡", avatar: "👑" },
};

/**
 * Business Tour Special Corner & Space Icons.
 */
export const SPACE_ICONS: Record<string, string> = {
  go:         "🚩",
  jail:       "🏝️",
  world_cup:  "🏆",
  world_tour: "✈️",
  chance:     "☸️",
  tax:        "💸",
  beach:      "",
};

/**
 * House level display helpers.
 */
export const HOUSE_LEVEL_ICONS: Record<number, string> = {
  0: "",
  1: "🏠",
  2: "🏠🏠",
  3: "🏠🏠🏠",
  4: "🏨",
};

export const HOUSE_LEVEL_LABELS: Record<number, string> = {
  0: "Empty Lot",
  1: "House Lv.1",
  2: "House Lv.2",
  3: "House Lv.3",
  4: "Hotel",
};

/**
 * Cost to upgrade a property = 50% of purchase price per level.
 */
export function getUpgradeCost(price: number): number {
  return Math.floor(price * 0.5);
}

/**
 * Property resale value: 80% of base purchase price + 80% of any built houses.
 */
export function getSaleValue(price: number, houseLevel: number = 0): number {
  const baseValue = Math.floor(price * 0.8);
  const houseValue = Math.floor(houseLevel * (price * 0.5) * 0.8);
  return baseValue + houseValue;
}
