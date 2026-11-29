/**
 * Keystroke Comet balance: wave ramp + scoring. Pure functions only.
 * If any number here changes, recalibrate `case 'typecomet'` in src/lib/gameSecurity.ts.
 */

/**
 * All points are additionally scaled by the run multiplier: word level (1.0 – 1.5, words/index.ts)
 * x assist (1.0 – 1.3, assist.ts), so 1.95 at most.
 */
export const SCORING = {
  pointsPerLetter: 10, // x combo multiplier
  wordBonusPerLetter: 15, // flat, not multiplied
  hintedLetterFactor: 0.5, // letters inside a rescue hint pay half (letter points + word bonus share)
  heavyWordBonusMultiplier: 2, // heavy comets pay double word bonus
  waveBonusPerWave: 100, // x accuracy (0..1)
  flawlessBonusPerWave: 50, // extra when the wave had no wrong keys
  maxMultiplier: 4,
} as const;

/** Combo -> multiplier ladder (x1 .. x4). */
export function comboMultiplier(combo: number): number {
  if (combo >= 50) return 4;
  if (combo >= 25) return 3;
  if (combo >= 10) return 2;
  return 1;
}

/** Next combo threshold, for the HUD progress hint (null at max). */
export function nextComboThreshold(combo: number): number | null {
  if (combo < 10) return 10;
  if (combo < 25) return 25;
  if (combo < 50) return 50;
  return null;
}

export interface WaveSpec {
  wave: number;
  /** Regular comets in the wave (fragments of a heavy comet come on top). */
  count: number;
  /** Seconds between spawns. */
  spawnInterval: number;
  /**
   * Base comet speed in px/s (each comet gets +-15 %). Tuned for the 640 x 480 field: ~10 % faster
   * than on the old 480 x 450 one, because the average path to the station is ~10 % longer, so travel
   * times (and difficulty) stay the same. Word length is handled by typing.pickTarget.
   */
  speed: number;
  /** Max comets alive at once. */
  maxAlive: number;
  /** Every 5th wave: one heavy comet with a long word that splits into fragments. */
  heavy: boolean;
  fragments: number;
}

export function waveSpec(wave: number): WaveSpec {
  const w = Math.max(1, Math.floor(wave));
  const heavy = w % 5 === 0;
  return {
    wave: w,
    count: Math.min(30, 6 + 2 * w),
    spawnInterval: Math.max(0.62, 2.2 - 0.13 * (w - 1)),
    speed: Math.min(77, 31 + 3.85 * (w - 1)),
    maxAlive: Math.min(10, 4 + Math.ceil(w / 2)),
    heavy,
    fragments: heavy ? (w >= 15 ? 3 : 2) : 0,
  };
}

/** Wave-clear bonus from the wave's keystroke accuracy. */
export function waveClearBonus(wave: number, correct: number, wrong: number): number {
  const total = correct + wrong;
  const accuracy = total > 0 ? correct / total : 1;
  const base = Math.round(SCORING.waveBonusPerWave * wave * accuracy);
  return wrong === 0 && correct > 0 ? base + SCORING.flawlessBonusPerWave * wave : base;
}

/** Standard WPM: (correct characters / 5) per minute of active typing time. */
export function computeWpm(correctLetters: number, activeSeconds: number): number {
  if (activeSeconds < 1 || correctLetters <= 0) return 0;
  return Math.round(correctLetters / 5 / (activeSeconds / 60));
}

export function computeAccuracy(correct: number, wrong: number): number {
  const total = correct + wrong;
  return total > 0 ? Math.round((correct / total) * 1000) / 10 : 100;
}
