/**
 * Cyber Tank — palette and small drawing helpers shared by render.ts and renderBoss.ts.
 * Neutral slate terrain, the portal's single blue accent for the player and uplinks, danger red
 * for hostile cores / telegraphs, gold for power-ups, and one muted trim colour per unit archetype.
 */

import { rayEnd } from './physics';
import type { Vec2, World } from './types';

export const BG = '#050a18';
export const GRID = '#0c1628';
export const ACCENT = '#60a5fa';
export const ACCENT_SOLID = '#2563eb';
export const DANGER = '#f87171';
export const REWARD = '#fbbf24';
export const SLATE_900 = '#0f172a';
export const SLATE_800 = '#1e293b';
export const SLATE_700 = '#334155';
export const SLATE_600 = '#475569';
export const SLATE_500 = '#64748b';
export const SLATE_400 = '#94a3b8';
export const SLATE_200 = '#e2e8f0';
export const HAZARD = '#f59e0b';
// Per-archetype trim colours so every unit reads at a glance (hostile cores stay red)
export const RAM = '#fb923c';
export const SAPPER = '#a3e635';
export const SPLITTER = '#a78bfa';
export const WARDEN = '#2dd4bf';
export const PHANTOM = '#e879f9';
export const FONT_MONO = 'ui-monospace, SFMono-Regular, Menlo, monospace';

export const rayScratch: Vec2 = { x: 0, y: 0 };

/**
 * Square-wave blink for urgency cues. With reduced motion the cue stays steadily "on" (the colour /
 * outline still communicates the state, it just doesn't flash).
 */
export function blinkOn(world: World, rate: number, phase = 0): boolean {
  return world.reducedMotion || Math.floor(world.time * rate + phase) % 2 === 0;
}
export const shardScratch: Vec2 = { x: 0, y: 0 };

export function drawAimLine(ctx: CanvasRenderingContext2D, world: World, x: number, y: number, angle: number, k: number, rgb: string): void {
  const end = rayEnd(world.tiles, x, y, angle, 420, rayScratch);
  ctx.strokeStyle = `rgba(${rgb},${0.25 + k * 0.6})`;
  ctx.lineWidth = 1 + k * 1.5;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(end.x, end.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.lineWidth = 1;
}

export function hexPath(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot = 0): void {
  ctx.beginPath();
  for (let k = 0; k < 6; k++) {
    const a = rot + (k / 6) * Math.PI * 2;
    if (k === 0) ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    else ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  ctx.closePath();
}
