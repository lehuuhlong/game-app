/**
 * Canvas drawing for Keystroke Comet. Pure functions of the frame state: no game logic here.
 * Palette: neutral slate surfaces + the single blue accent; red only for damage/mistakes,
 * amber only to mark the heavy comet.
 */

import type { Comet, FloatingText, GameStatus, Particle, Shot, Star } from './types';
import { displayParts } from './typing';
import type { Language } from './words';

export const V_WIDTH = 480;
export const V_HEIGHT = 450;
export const STATION = { x: V_WIDTH / 2, y: V_HEIGHT - 46, radius: 20, shieldRadius: 31 } as const;

export const COLORS = {
  background: '#050a18',
  surface: '#111827',
  border: '#1e293b',
  rock: '#334155',
  rockEdge: '#64748b',
  crater: '#1e293b',
  text: '#e2e8f0',
  textMuted: '#94a3b8',
  accent: '#60a5fa',
  accentDim: 'rgba(96, 165, 250, 0.35)',
  danger: '#f87171',
  heavy: '#f59e0b',
} as const;

const MONO_FALLBACK = 'ui-monospace, SFMono-Regular, Menlo, monospace';
let monoFamily: string | null = null;

/** The site's mono face (Geist Mono via next/font), so canvas numerals match the HUD cards. */
function mono(size: number, weight = 700): string {
  if (monoFamily === null && typeof document !== 'undefined') {
    const fromVar = getComputedStyle(document.body).getPropertyValue('--font-geist-mono').trim();
    monoFamily = fromVar ? `${fromVar}, ${MONO_FALLBACK}` : MONO_FALLBACK;
  }
  return `${weight} ${size}px ${monoFamily ?? MONO_FALLBACK}`;
}

// System CJK faces only (no font files). Separate stacks so each language gets its own glyph forms.
const CJK_STACK: Record<Exclude<Language, 'en'>, string> = {
  ja: '"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans JP", "Noto Sans CJK JP", "Yu Gothic", Meiryo, sans-serif',
  zh: '"PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Noto Sans CJK SC", "Microsoft YaHei", sans-serif',
};

export interface RenderState {
  status: GameStatus;
  lang: Language;
  comets: readonly Comet[];
  shots: readonly Shot[];
  particles: readonly Particle[];
  texts: readonly FloatingText[];
  stars: readonly Star[];
  lockedId: number | null;
  shields: number;
  maxShields: number;
  score: number;
  wave: number;
  combo: number;
  multiplier: number;
  pulses: number;
  shake: number;
  wrongFlash: number; // seconds left
  shieldFlash: number; // seconds left
  pulseRing: number; // 0 = none, else radius in px
  bannerTimer: number; // seconds left on the wave intro banner
  heavyWave: boolean;
  clearBonus: number;
  clearAccuracy: number;
  time: number; // seconds, for idle animation
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStars(ctx: CanvasRenderingContext2D, stars: readonly Star[]) {
  ctx.fillStyle = COLORS.textMuted;
  for (const s of stars) {
    ctx.globalAlpha = s.alpha;
    ctx.fillRect(s.x, s.y, s.size, s.size);
  }
  ctx.globalAlpha = 1;
}

function drawComet(ctx: CanvasRenderingContext2D, c: Comet, locked: boolean) {
  // Tail: a few fading discs behind the direction of travel (no gradients)
  const speed = Math.hypot(c.vx, c.vy) || 1;
  const ux = -c.vx / speed;
  const uy = -c.vy / speed;
  for (let i = 4; i >= 1; i--) {
    ctx.globalAlpha = 0.07 * (5 - i);
    ctx.fillStyle = locked ? COLORS.accent : COLORS.rockEdge;
    ctx.beginPath();
    ctx.arc(c.x + ux * c.radius * 0.75 * i, c.y + uy * c.radius * 0.75 * i, c.radius * (1 - i * 0.16), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Body
  ctx.fillStyle = COLORS.rock;
  ctx.strokeStyle = c.kind === 'heavy' ? COLORS.heavy : locked ? COLORS.accent : COLORS.rockEdge;
  ctx.lineWidth = c.kind === 'heavy' ? 2.5 : 1.5;
  ctx.beginPath();
  ctx.arc(c.x, c.y, c.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Craters (deterministic from the id so they don't flicker)
  ctx.fillStyle = COLORS.crater;
  const seed = c.id * 2.399;
  for (let i = 0; i < (c.kind === 'heavy' ? 4 : 2); i++) {
    const a = seed + i * 2.1;
    const d = c.radius * 0.45;
    ctx.beginPath();
    ctx.arc(c.x + Math.cos(a) * d, c.y + Math.sin(a) * d, c.radius * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }

  if (c.hitFlash > 0) {
    ctx.globalAlpha = Math.min(0.7, c.hitFlash * 8);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  if (locked) {
    ctx.strokeStyle = COLORS.accent;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.radius + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

/**
 * Word label above a comet: an optional native-script line (ja/zh) over a pill with the Latin
 * line to type; the typed part is drawn in the accent.
 */
function drawLabel(ctx: CanvasRenderingContext2D, c: Comet, lang: Language, locked: boolean, wrongFlash: number) {
  if (c.doomed) return;
  const { typed, rest } = displayParts(c.target, c.state);
  const native = lang === 'en' ? null : c.target.native;
  const romanSize = native ? 16 : 18;
  ctx.font = mono(romanSize);
  const typedW = ctx.measureText(typed).width;
  const restW = ctx.measureText(rest).width;
  const w = typedW + restW + 18;
  const h = native ? 25 : 27;
  const nativeH = native ? 28 : 0;
  const x = Math.max(4, Math.min(V_WIDTH - w - 4, c.x - w / 2));
  const y = Math.max(4 + nativeH, c.y - c.radius - h - 6);

  if (native) {
    ctx.font = `700 23px ${CJK_STACK[lang === 'ja' ? 'ja' : 'zh']}`;
    const nw = ctx.measureText(native).width;
    const nx = Math.max(6 + nw / 2, Math.min(V_WIDTH - 6 - nw / 2, c.x));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    // A dark outline keeps glyphs legible over stars, tails and other labels
    ctx.lineJoin = 'round';
    ctx.lineWidth = 4;
    ctx.strokeStyle = COLORS.background;
    ctx.strokeText(native, nx, y - 6);
    ctx.fillStyle = locked ? COLORS.accent : c.kind === 'heavy' ? '#fde68a' : COLORS.text;
    ctx.fillText(native, nx, y - 6);
    ctx.font = mono(romanSize);
  }

  ctx.globalAlpha = 0.92;
  ctx.fillStyle = locked ? '#0f1a33' : COLORS.surface;
  roundRect(ctx, x, y, w, h, 6);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.lineWidth = locked ? 1.5 : 1;
  ctx.strokeStyle = locked && wrongFlash > 0 ? COLORS.danger : locked ? COLORS.accent : COLORS.border;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.accent;
  ctx.fillText(typed, x + 9, y + h / 2 + 1);
  ctx.fillStyle = c.kind === 'heavy' && !locked ? '#fde68a' : COLORS.text;
  ctx.fillText(rest, x + 9 + typedW, y + h / 2 + 1);
}

function drawStation(ctx: CanvasRenderingContext2D, s: RenderState, aimAngle: number) {
  const { x, y, radius, shieldRadius } = STATION;

  // Orbit ring
  ctx.strokeStyle = COLORS.border;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(x, y + 6, 120, 22, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Shields: three arcs across the upper half
  const centers = [-150, -90, -30];
  for (let i = 0; i < s.maxShields; i++) {
    const active = i < s.shields;
    const c = (centers[i] * Math.PI) / 180;
    ctx.strokeStyle = s.shieldFlash > 0 && i === s.shields ? COLORS.danger : active ? COLORS.accent : COLORS.rock;
    ctx.globalAlpha = active ? 0.85 : 0.45;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, shieldRadius, c - 0.42, c + 0.42);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Barrel aims at the locked comet
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(aimAngle);
  ctx.fillStyle = COLORS.rockEdge;
  ctx.fillRect(0, -3, radius + 8, 6);
  ctx.restore();

  // Hull
  ctx.fillStyle = COLORS.border;
  ctx.strokeStyle = s.shieldFlash > 0 ? COLORS.danger : COLORS.textMuted;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i + Math.PI / 6;
    const px = x + Math.cos(a) * radius;
    const py = y + Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = COLORS.accent;
  ctx.beginPath();
  ctx.arc(x, y, 5.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawHud(ctx: CanvasRenderingContext2D, s: RenderState) {
  ctx.font = mono(12);
  ctx.textBaseline = 'top';

  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.textMuted;
  ctx.fillText(`WAVE ${s.wave}`, 10, 10);
  ctx.fillStyle = COLORS.text;
  ctx.fillText(s.score.toLocaleString('en-US'), 10, 26);

  ctx.textAlign = 'right';
  ctx.fillStyle = s.multiplier > 1 ? COLORS.accent : COLORS.textMuted;
  ctx.fillText(`x${s.multiplier}`, V_WIDTH - 10, 10);
  ctx.fillStyle = COLORS.textMuted;
  ctx.fillText(`COMBO ${s.combo}`, V_WIDTH - 10, 26);

  // Pulse charges (bottom-right): small diamonds
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.textMuted;
  const by = V_HEIGHT - 16;
  ctx.fillText('PULSE', V_WIDTH - 10 - 3 * 14, by);
  for (let i = 0; i < 3; i++) {
    const cx = V_WIDTH - 16 - i * 14;
    ctx.fillStyle = i < s.pulses ? COLORS.accent : COLORS.rock;
    ctx.beginPath();
    ctx.moveTo(cx, by - 5);
    ctx.lineTo(cx + 5, by);
    ctx.lineTo(cx, by + 5);
    ctx.lineTo(cx - 5, by);
    ctx.closePath();
    ctx.fill();
  }
}

function drawBanner(ctx: CanvasRenderingContext2D, title: string, subtitle: string, alpha: number, subColor: string) {
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.text;
  ctx.font = mono(30, 800);
  ctx.fillText(title, V_WIDTH / 2, V_HEIGHT * 0.36);
  ctx.font = mono(13, 600);
  ctx.fillStyle = subColor;
  ctx.fillText(subtitle, V_WIDTH / 2, V_HEIGHT * 0.36 + 30);
  ctx.globalAlpha = 1;
}

export function renderFrame(ctx: CanvasRenderingContext2D, s: RenderState) {
  ctx.save();
  if (s.shake > 0) ctx.translate((Math.random() - 0.5) * s.shake, (Math.random() - 0.5) * s.shake);

  ctx.fillStyle = COLORS.background;
  ctx.fillRect(-12, -12, V_WIDTH + 24, V_HEIGHT + 24);
  drawStars(ctx, s.stars);

  const locked = s.lockedId !== null ? s.comets.find((c) => c.id === s.lockedId && !c.dead) : undefined;

  // Targeting line
  if (locked) {
    ctx.strokeStyle = COLORS.accentDim;
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 6]);
    ctx.beginPath();
    ctx.moveTo(STATION.x, STATION.y);
    ctx.lineTo(locked.x, locked.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  for (const c of s.comets) if (!c.dead) drawComet(ctx, c, c.id === s.lockedId);

  // Shots
  ctx.strokeStyle = COLORS.accent;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (const sh of s.shots) {
    if (sh.dead) continue;
    const dx = sh.tx - sh.x;
    const dy = sh.ty - sh.y;
    const d = Math.hypot(dx, dy) || 1;
    ctx.beginPath();
    ctx.moveTo(sh.x, sh.y);
    ctx.lineTo(sh.x - (dx / d) * 10, sh.y - (dy / d) * 10);
    ctx.stroke();
  }
  ctx.lineCap = 'butt';

  const aim = locked
    ? Math.atan2(locked.y - STATION.y, locked.x - STATION.x)
    : -Math.PI / 2 + Math.sin(s.time * 0.8) * 0.25;
  drawStation(ctx, s, aim);

  // Labels last so they stay readable above tails, shots and the station
  for (const c of s.comets) if (!c.dead && c.id !== s.lockedId) drawLabel(ctx, c, s.lang, false, 0);
  if (locked) drawLabel(ctx, locked, s.lang, true, s.wrongFlash);

  if (s.pulseRing > 0) {
    ctx.strokeStyle = COLORS.accent;
    ctx.globalAlpha = Math.max(0, 1 - s.pulseRing / 260);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(STATION.x, STATION.y, s.pulseRing, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  for (const p of s.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, p.size, p.size);
  }
  ctx.globalAlpha = 1;

  ctx.font = mono(14);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const t of s.texts) {
    ctx.globalAlpha = Math.max(0, t.life / t.maxLife);
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.globalAlpha = 1;

  if (s.status !== 'IDLE') drawHud(ctx, s);

  if (s.status === 'PLAYING' && s.bannerTimer > 0) {
    drawBanner(
      ctx,
      `WAVE ${s.wave}`,
      s.heavyWave ? 'Heavy comet incoming' : 'Type to lock on',
      s.bannerTimer / 0.4,
      s.heavyWave ? COLORS.heavy : COLORS.textMuted,
    );
  }
  if (s.status === 'WAVE_CLEAR') {
    drawBanner(
      ctx,
      `WAVE ${s.wave} CLEAR`,
      `+${s.clearBonus.toLocaleString('en-US')}  ·  ${s.clearAccuracy.toFixed(1)}% accuracy`,
      1,
      COLORS.accent,
    );
  }

  if (s.wrongFlash > 0) {
    ctx.globalAlpha = Math.min(0.8, s.wrongFlash * 4);
    ctx.strokeStyle = COLORS.danger;
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, V_WIDTH - 3, V_HEIGHT - 3);
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}
