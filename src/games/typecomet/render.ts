/**
 * Canvas drawing for Keystroke Comet. Pure functions of the frame state: no game logic here.
 * Palette: neutral slate surfaces + the single blue accent; red only for damage/mistakes,
 * amber only to mark the heavy comet.
 */

import { showsIpa } from './assist';
import type { AssistId } from './assist';
import type { Comet, FloatingText, GameStatus, Particle, Shot, Star } from './types';
import { displayParts, slotParts } from './typing';
import type { Language } from './words';

export const V_WIDTH = 640;
export const V_HEIGHT = 480;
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

// System faces only (no font files). Separate stacks so each language gets its own glyph forms;
// English prompts are Vietnamese text, so they need Latin faces with full Vietnamese diacritics.
const PROMPT_STACK: Record<Language, string> = {
  en: 'Inter, "Segoe UI", "Helvetica Neue", Roboto, Arial, sans-serif',
  ja: '"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans JP", "Noto Sans CJK JP", "Yu Gothic", Meiryo, sans-serif',
  zh: '"PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Noto Sans CJK SC", "Microsoft YaHei", sans-serif',
};

/**
 * Label metrics in logical px at textScale 1 (the engine also uses them to space out spawns).
 * On narrow screens the engine raises textScale so labels keep a readable CSS size.
 */
/** IPA needs a face with the IPA Extensions block; these system faces all have it. */
const IPA_STACK = '"Segoe UI", "Noto Sans", "Lucida Sans Unicode", "Lucida Grande", "DejaVu Sans", Arial, sans-serif';

export const LABEL = {
  romanSize: 16, // romanized line / slots under a native word
  latinSize: 18, // English words
  nativeSize: 23,
  meaningSize: 19, // Vietnamese meaning over an English word (longer than CJK words)
  ipaSize: 13,
  ipaH: 17, // vertical room for the IPA line
  charW: 9.7, // mono advance at romanSize
  slotGap: 3,
  groupGap: 5,
  padX: 9,
} as const;

/** Canvas words in the player's interface language (the defaults are English). */
export interface CometLabels {
  wave: (n: number) => string;
  waveClear: (n: number) => string;
  clearLine: (bonus: number, accuracy: number) => string;
  heavy: string;
  lockOn: string;
  combo: (n: number) => string;
  pulse: string;
  attackSent: string;
  incoming: string;
  split: string;
  plusPulse: string;
}

export const EN_LABELS: CometLabels = {
  wave: (n) => `WAVE ${n}`,
  waveClear: (n) => `WAVE ${n} CLEAR`,
  clearLine: (bonus, accuracy) => `+${bonus.toLocaleString('en-US')}  ·  ${accuracy.toFixed(1)}% accuracy`,
  heavy: 'Heavy comet incoming',
  lockOn: 'Type to lock on',
  combo: (n) => `COMBO ${n}`,
  pulse: 'PULSE',
  attackSent: 'ATTACK SENT',
  incoming: 'INCOMING',
  split: 'SPLIT',
  plusPulse: '+1 PULSE',
};

export interface RenderState {
  /** Canvas words; English when omitted. */
  labels?: CometLabels;
  status: GameStatus;
  lang: Language;
  assist: AssistId;
  /** Hidden-answer slots instead of the romanized line (Hint / Master on ja/zh). */
  hidden: boolean;
  /** Text size factor (>= 1 on narrow arenas). */
  textScale: number;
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
    // Reticle: four corner brackets
    const r = c.radius + 7;
    const len = Math.max(5, r * 0.45);
    ctx.strokeStyle = COLORS.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
      ctx.moveTo(c.x + sx * r, c.y + sy * (r - len));
      ctx.lineTo(c.x + sx * r, c.y + sy * r);
      ctx.lineTo(c.x + sx * (r - len), c.y + sy * r);
    }
    ctx.stroke();
  }
}

function promptFont(lang: Language, size: number): string {
  return `700 ${size}px ${PROMPT_STACK[lang]}`;
}

const promptSize = (lang: Language) => (lang === 'en' ? LABEL.meaningSize : LABEL.nativeSize);

/** IPA line ("/ˈkæt/"), centred on the comet at `baseline`. */
function drawIpa(ctx: CanvasRenderingContext2D, c: Comet, baseline: number, ts: number): void {
  const text = `/${c.target.ipa ?? ''}/`;
  ctx.font = `500 ${LABEL.ipaSize * ts}px ${IPA_STACK}`;
  const w = ctx.measureText(text).width;
  const x = Math.max(6 + w / 2, Math.min(V_WIDTH - 6 - w / 2, c.x));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 3;
  ctx.strokeStyle = COLORS.background;
  ctx.strokeText(text, x, baseline);
  ctx.fillStyle = COLORS.textMuted;
  ctx.fillText(text, x, baseline);
}

/** Room above the pill for the prompt line and (English) the IPA line. */
function promptStack(c: Comet, s: RenderState, ts: number) {
  const native = c.target.native;
  const ipa = c.target.ipa && showsIpa(s.lang, s.assist) ? c.target.ipa : null;
  const ipaH = ipa ? LABEL.ipaH * ts : 0;
  const nativeH = native ? 28 * ts : 0;
  return { native, ipa, ipaH, height: nativeH + ipaH };
}

/** Native word, centred on the comet at `baseline`. */
function drawNative(
  ctx: CanvasRenderingContext2D,
  c: Comet,
  lang: Language,
  baseline: number,
  color: string,
  ts: number,
): void {
  const native = c.target.native ?? '';
  ctx.font = promptFont(lang, promptSize(lang) * ts);
  const nw = ctx.measureText(native).width;
  const nx = Math.max(6 + nw / 2, Math.min(V_WIDTH - 6 - nw / 2, c.x));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  // A dark outline keeps glyphs legible over stars, tails and other labels
  ctx.lineJoin = 'round';
  ctx.lineWidth = 4;
  ctx.strokeStyle = COLORS.background;
  ctx.strokeText(native, nx, baseline);
  ctx.fillStyle = color;
  ctx.fillText(native, nx, baseline);
}

function drawPill(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, locked: boolean, alert: boolean) {
  ctx.globalAlpha = 0.92;
  ctx.fillStyle = locked ? '#0f1a33' : COLORS.surface;
  roundRect(ctx, x, y, w, h, 6);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.lineWidth = locked ? 1.5 : 1;
  ctx.strokeStyle = alert ? COLORS.danger : locked ? COLORS.accent : COLORS.border;
  ctx.stroke();
}

function nativeColor(c: Comet, locked: boolean): string {
  return locked ? COLORS.accent : c.kind === 'heavy' ? '#fde68a' : COLORS.text;
}

/**
 * Learn mode / English: an optional native-script line (ja/zh) over a pill with the Latin line to
 * type; the typed part is drawn in the accent.
 */
function drawLabel(ctx: CanvasRenderingContext2D, c: Comet, s: RenderState, locked: boolean) {
  const ts = s.textScale;
  const { typed, rest } = displayParts(c.target, c.state);
  const stack = promptStack(c, s, ts);
  const native = stack.native;
  const romanSize = (native ? LABEL.romanSize : LABEL.latinSize) * ts;
  ctx.font = mono(romanSize);
  const typedW = ctx.measureText(typed).width;
  const restW = ctx.measureText(rest).width;
  const w = typedW + restW + 2 * LABEL.padX * ts;
  const h = (native ? 25 : 27) * ts;
  const x = Math.max(4, Math.min(V_WIDTH - w - 4, c.x - w / 2));
  const y = Math.max(4 + stack.height, c.y - c.radius - h - 6);

  if (stack.ipa) drawIpa(ctx, c, y - 5 * ts, ts);
  if (native) drawNative(ctx, c, s.lang, y - 6 - stack.ipaH, nativeColor(c, locked), ts);
  drawPill(ctx, x, y, w, h, locked, locked && c.missFlash > 0);

  ctx.font = mono(romanSize);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.accent;
  ctx.fillText(typed, x + LABEL.padX * ts, y + h / 2 + 1);
  ctx.fillStyle = c.kind === 'heavy' && !locked ? '#fde68a' : COLORS.text;
  ctx.fillText(rest, x + LABEL.padX * ts + typedW, y + h / 2 + 1);
}

/**
 * Hint / Master: native word over a row of blank slots. A typed letter shows as a pending dot
 * until its shot lands, then appears with a small spark. The cursor slot flashes red on a miss.
 * The rescue hint shows the first syllable's letters in grey.
 */
function drawSlotLabel(ctx: CanvasRenderingContext2D, c: Comet, s: RenderState, locked: boolean) {
  const ts = s.textScale;
  const { letters, typed, groups } = slotParts(c.target, c.state);
  const grouped = s.assist === 'hint' && s.lang !== 'en'; // English: one letter per chunk, nothing to group
  ctx.font = mono(LABEL.romanSize * ts);
  const charW = ctx.measureText('m').width;
  const pitch = charW + LABEL.slotGap * ts;
  const offsets: number[] = [];
  let run = 0;
  for (let i = 0; i < letters.length; i++) {
    if (i > 0 && grouped && groups[i] !== groups[i - 1]) run += LABEL.groupGap * ts;
    offsets.push(run);
    run += pitch;
  }
  const padX = LABEL.padX * ts;
  const w = run - LABEL.slotGap * ts + 2 * padX;
  const h = 25 * ts;
  const stack = promptStack(c, s, ts);
  const x = Math.max(4, Math.min(V_WIDTH - w - 4, c.x - w / 2));
  const y = Math.max(4 + stack.height, c.y - c.radius - h - 6);

  if (stack.ipa) drawIpa(ctx, c, y - 5 * ts, ts);
  if (stack.native) drawNative(ctx, c, s.lang, y - 6 - stack.ipaH, nativeColor(c, locked), ts);
  drawPill(ctx, x, y, w, h, locked, false);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const midY = y + h / 2;
  const lineY = y + h - 5 * ts;
  const landed = Math.min(c.landed, typed);
  for (let i = 0; i < letters.length; i++) {
    const cx = x + padX + offsets[i] + charW / 2;
    const isCursor = locked && i === typed;
    let line: string = COLORS.rockEdge;
    let lineAlpha = 0.7;
    if (i < landed) {
      ctx.fillStyle = COLORS.accent;
      ctx.fillText(letters[i], cx, midY - 1 * ts);
      line = COLORS.accent;
      lineAlpha = 0.45;
    } else if (i < typed) {
      ctx.fillStyle = COLORS.accent;
      ctx.beginPath();
      ctx.arc(cx, midY, 1.8 * ts, 0, Math.PI * 2);
      ctx.fill();
      line = COLORS.accent;
    } else if (c.hint && groups[i] === 0) {
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = COLORS.textMuted;
      ctx.fillText(letters[i], cx, midY - 1 * ts);
      ctx.globalAlpha = 1;
    }
    if (isCursor) {
      line = c.missFlash > 0 ? COLORS.danger : COLORS.accent;
      lineAlpha = 1;
    }
    ctx.globalAlpha = lineAlpha;
    ctx.strokeStyle = line;
    ctx.lineWidth = isCursor ? 2 * ts : 1.25 * ts;
    ctx.beginPath();
    ctx.moveTo(cx - charW / 2, lineY);
    ctx.lineTo(cx + charW / 2, lineY);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Spark on the slot that was just revealed
  if (c.sparkTimer > 0 && c.sparkIndex >= 0 && c.sparkIndex < letters.length) {
    const k = c.sparkTimer / 0.25; // 1 -> 0
    const cx = x + padX + offsets[c.sparkIndex] + charW / 2;
    const r0 = (4 + (1 - k) * 5) * ts;
    ctx.globalAlpha = k;
    ctx.strokeStyle = COLORS.accent;
    ctx.lineWidth = 1.25 * ts;
    ctx.beginPath();
    for (let a = 0; a < 4; a++) {
      const ang = Math.PI / 4 + (a * Math.PI) / 2;
      ctx.moveTo(cx + Math.cos(ang) * r0, midY + Math.sin(ang) * r0);
      ctx.lineTo(cx + Math.cos(ang) * (r0 + 3 * ts), midY + Math.sin(ang) * (r0 + 3 * ts));
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

/** Word finished: "prompt · answer" (native · romanization, or meaning · English word). */
function drawRevealLabel(ctx: CanvasRenderingContext2D, c: Comet, s: RenderState) {
  const ts = s.textScale;
  const native = c.target.native ?? '';
  const roman = c.target.canonical;
  const sep = '  ·  ';
  ctx.font = promptFont(s.lang, 18 * ts);
  const nw = ctx.measureText(native).width;
  ctx.font = mono(LABEL.romanSize * ts);
  const sw = ctx.measureText(sep).width;
  const rw = ctx.measureText(roman).width;
  const padX = LABEL.padX * ts;
  const w = nw + sw + rw + 2 * padX;
  const h = 27 * ts;
  const x = Math.max(4, Math.min(V_WIDTH - w - 4, c.x - w / 2));
  const y = Math.max(4, c.y - c.radius - h - 6);
  ctx.globalAlpha = Math.max(0, Math.min(1, c.doomTimer / 0.12));
  drawPill(ctx, x, y, w, h, true, false);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = promptFont(s.lang, 18 * ts);
  ctx.fillStyle = COLORS.text;
  ctx.fillText(native, x + padX, y + h / 2 + 1);
  ctx.font = mono(LABEL.romanSize * ts);
  ctx.fillStyle = COLORS.textMuted;
  ctx.fillText(sep, x + padX + nw, y + h / 2 + 1);
  ctx.fillStyle = COLORS.accent;
  ctx.fillText(roman, x + padX + nw + sw, y + h / 2 + 1);
  ctx.globalAlpha = 1;
}

function drawAnyLabel(ctx: CanvasRenderingContext2D, c: Comet, s: RenderState, locked: boolean) {
  if (c.doomed) {
    if (c.target.native) drawRevealLabel(ctx, c, s);
    return;
  }
  if (s.hidden) drawSlotLabel(ctx, c, s, locked);
  else drawLabel(ctx, c, s, locked);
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
  const ts = s.textScale;
  ctx.font = mono(12 * ts);
  ctx.textBaseline = 'top';
  const line2 = 10 + 16 * ts;

  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.textMuted;
  const L = s.labels ?? EN_LABELS;
  ctx.fillText(L.wave(s.wave), 10, 10);
  ctx.fillStyle = COLORS.text;
  ctx.fillText(s.score.toLocaleString('en-US'), 10, line2);

  ctx.textAlign = 'right';
  ctx.fillStyle = s.multiplier > 1 ? COLORS.accent : COLORS.textMuted;
  ctx.fillText(`x${s.multiplier}`, V_WIDTH - 10, 10);
  ctx.fillStyle = COLORS.textMuted;
  ctx.fillText(L.combo(s.combo), V_WIDTH - 10, line2);

  // Pulse charges (bottom-right): small diamonds
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.textMuted;
  const by = V_HEIGHT - 16;
  ctx.fillText(L.pulse, V_WIDTH - 12 - 3 * 14, by);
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

function drawBanner(
  ctx: CanvasRenderingContext2D,
  title: string,
  subtitle: string,
  alpha: number,
  subColor: string,
  ts: number,
) {
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.text;
  ctx.font = mono(30 * ts, 800);
  ctx.fillText(title, V_WIDTH / 2, V_HEIGHT * 0.36);
  ctx.font = mono(13 * ts, 600);
  ctx.fillStyle = subColor;
  ctx.fillText(subtitle, V_WIDTH / 2, V_HEIGHT * 0.36 + 30 * ts);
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

  // Shots (a miss veers off in red and fizzles)
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (const sh of s.shots) {
    if (sh.dead) continue;
    const dx = sh.tx - sh.x;
    const dy = sh.ty - sh.y;
    const d = Math.hypot(dx, dy) || 1;
    ctx.strokeStyle = sh.miss ? COLORS.danger : COLORS.accent;
    ctx.globalAlpha = sh.miss ? 0.75 : 1;
    ctx.beginPath();
    ctx.moveTo(sh.x, sh.y);
    ctx.lineTo(sh.x - (dx / d) * 10, sh.y - (dy / d) * 10);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.lineCap = 'butt';

  const aim = locked
    ? Math.atan2(locked.y - STATION.y, locked.x - STATION.x)
    : -Math.PI / 2 + Math.sin(s.time * 0.8) * 0.25;
  drawStation(ctx, s, aim);

  // Labels last so they stay readable above tails, shots and the station
  for (const c of s.comets) if (!c.dead && c.id !== s.lockedId) drawAnyLabel(ctx, c, s, false);
  if (locked) drawAnyLabel(ctx, locked, s, true);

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

  ctx.font = mono(14 * s.textScale);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const t of s.texts) {
    ctx.globalAlpha = Math.max(0, t.life / t.maxLife);
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.globalAlpha = 1;

  if (s.status !== 'IDLE') drawHud(ctx, s);

  const labels = s.labels ?? EN_LABELS;
  if (s.status === 'PLAYING' && s.bannerTimer > 0) {
    drawBanner(
      ctx,
      labels.wave(s.wave),
      s.heavyWave ? labels.heavy : labels.lockOn,
      s.bannerTimer / 0.4,
      s.heavyWave ? COLORS.heavy : COLORS.textMuted,
      s.textScale,
    );
  }
  if (s.status === 'WAVE_CLEAR') {
    drawBanner(
      ctx,
      labels.waveClear(s.wave),
      labels.clearLine(s.clearBonus, s.clearAccuracy),
      1,
      COLORS.accent,
      s.textScale,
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
