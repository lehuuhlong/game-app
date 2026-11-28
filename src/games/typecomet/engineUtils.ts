/**
 * Keystroke Comet engine helpers: balance config, storage, input guards, geometry and the
 * per-frame effect steps. Pure (no React), so the engine hook stays small.
 */

import type { FloatingText, HudState, Particle, Star } from './types';
import { STATION, V_HEIGHT, V_WIDTH } from './render';
import type { WordPool } from './typing';
import type { Language } from './words';

// Every balance number lives here or in waves.ts (see .claude/skills/balance-gameplay/SKILL.md).
export const CONFIG = {
  startShields: 3,
  startPulses: 1,
  maxPulses: 3,
  pulseEveryWaves: 3, // +1 pulse charge after clearing every 3rd wave
  pulseTargets: 3, // nearest comets cleared by one pulse
  maxDt: 0.05, // s — clamps tab-switch / GC spikes
  hudSyncInterval: 0.12, // s between throttled HUD syncs while playing
  restartCooldownMs: 750, // ignore restart input right after game over (protects the score save)
  waveBannerSeconds: 1.6,
  waveFirstSpawnDelay: 1.0,
  waveClearSeconds: 2.4,
  shotSpeed: 1500, // px/s
  maxParticles: 180,
  maxStars: 54,
  cometRadius: 14,
  heavyRadius: 24,
  fragmentRadius: 10,
  heavySpeedFactor: 0.6,
  fragmentSpeedFactor: 1.2,
  fragmentMinDist: 140, // px from the station centre: a heavy comet finished late never splits point-blank
  fragmentGrace: 0.6, // s at half speed without shield collision after a fragment spawns
  recentWordMemory: 40,
  keydownDedupeMs: 90, // input-event echo of a keydown we already handled
  swallowMs: 450, // window to ignore the optional "n" after a word ending in ん typed as "n"
} as const;

const HIGH_SCORE_KEY = 'typecomet-high-score';

export function readLocalHighScore(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const n = Number.parseInt(localStorage.getItem(HIGH_SCORE_KEY) || '0', 10);
    return Number.isFinite(n) ? n : 0;
  } catch {
    return 0;
  }
}

export function saveLocalHighScore(score: number): void {
  try {
    if (score > readLocalHighScore()) localStorage.setItem(HIGH_SCORE_KEY, String(score));
  } catch {
    /* storage unavailable (private mode) */
  }
}

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

export const panOf = (x: number) => Math.max(-1, Math.min(1, (x / V_WIDTH) * 2 - 1)) * 0.6;
export const distToStation = (c: { x: number; y: number }) => Math.hypot(c.x - STATION.x, c.y - STATION.y);

export function makeStars(): Star[] {
  return Array.from({ length: CONFIG.maxStars }, () => ({
    x: Math.random() * V_WIDTH,
    y: Math.random() * V_HEIGHT,
    size: Math.random() < 0.15 ? 2 : 1,
    alpha: 0.15 + Math.random() * 0.45,
    speed: 3 + Math.random() * 9,
  }));
}

/** The word list + level a run uses (chosen on the start screen). */
export interface WordSource {
  pool: WordPool;
  lang: Language;
  levelId: string;
  levelLabel: string;
  multiplier: number;
}

/** Background stars drift down slowly and wrap. */
export function stepStars(stars: Star[], dt: number): void {
  for (const s of stars) {
    s.y += s.speed * dt;
    if (s.y > V_HEIGHT) {
      s.y = -2;
      s.x = Math.random() * V_WIDTH;
    }
  }
}

/** Moves particles with soft drag (no gravity: we're in orbit); returns the survivors. */
export function stepParticles(particles: Particle[], dt: number): Particle[] {
  for (const p of particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 1 - 2.2 * dt;
    p.vy *= 1 - 2.2 * dt;
    p.life -= dt;
  }
  return particles.filter((p) => p.life > 0);
}

/** Floating score text rises and fades; returns the survivors. */
export function stepTexts(texts: FloatingText[], dt: number): FloatingText[] {
  for (const t of texts) {
    t.y -= 28 * dt;
    t.life -= dt;
  }
  return texts.filter((t) => t.life > 0);
}

/** HUD snapshot before the first run. */
export function initialHud(highScore: number): HudState {
  return {
    runId: 0,
    status: 'IDLE',
    score: 0,
    highScore,
    wave: 1,
    shields: CONFIG.startShields,
    combo: 0,
    multiplier: 1,
    bestCombo: 0,
    pulses: CONFIG.startPulses,
    locked: false,
    correctLetters: 0,
    wrongKeys: 0,
    wordsDestroyed: 0,
    wpm: 0,
    accuracy: 100,
    lang: 'en',
    levelId: 'a1',
    levelLabel: 'CEFR A1',
    levelMultiplier: 1,
    lastWaveBonus: 0,
    lastWaveAccuracy: 100,
    isMuted: false, // real value is hydrated on the first animation frame (avoids SSR mismatch)
  };
}
