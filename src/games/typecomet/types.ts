/**
 * Type definitions for Keystroke Comet.
 * Keep everything serializable; per-frame state lives in refs inside the engine hook.
 */

import type { TypingState, TypingTarget } from './typing';
import type { Language } from './words';

export type GameStatus = 'IDLE' | 'PLAYING' | 'PAUSED' | 'WAVE_CLEAR' | 'GAME_OVER';

export interface Vec2 {
  x: number;
  y: number;
}

export type CometKind = 'normal' | 'heavy' | 'fragment';

export interface Comet extends Vec2 {
  id: number;
  kind: CometKind;
  /** What to type (chunks of accepted Latin spellings) and what to show (native script for ja/zh). */
  target: TypingTarget;
  /** Matcher progress. Reset when the lock is released. */
  state: TypingState;
  /** Highest keystroke count already scored on this comet, so release + retype never pays twice. */
  paid: number;
  /** Homing speed toward the station, px per second. */
  speed: number;
  vx: number; // px per second (current, used for the tail)
  vy: number; // px per second
  radius: number;
  /** Phase + amplitude of the sideways wobble (fades out near the station). */
  wobblePhase: number;
  wobbleAmp: number;
  /** Seconds of spawn grace left (fragments): half speed, no shield collision. */
  spawnGrace: number;
  /** Seconds of white "hit" flash left after a shot lands. */
  hitFlash: number;
  /** Word complete: frozen, waiting for the last shot to land before exploding. */
  doomed: boolean;
  doomTimer: number;
  /** Mark-for-removal flag. Arrays are compacted once per frame; never splice mid-iteration. */
  dead: boolean;
}

export interface Shot extends Vec2 {
  targetId: number;
  tx: number;
  ty: number;
  speed: number;
  dead: boolean;
}

export interface Particle extends Vec2 {
  vx: number;
  vy: number;
  life: number; // seconds remaining
  maxLife: number;
  size: number;
  color: string;
}

export interface FloatingText extends Vec2 {
  text: string;
  life: number; // seconds remaining
  maxLife: number;
  color: string;
}

export interface Star extends Vec2 {
  size: number;
  alpha: number;
  speed: number; // px/s parallax drift
}

/** Snapshot rendered by React (HUD + overlays). Everything else stays in refs. */
export interface HudState {
  runId: number; // increments on every new run; drives session renewal + save de-duplication
  status: GameStatus;
  score: number;
  highScore: number;
  wave: number;
  shields: number;
  combo: number;
  multiplier: number;
  bestCombo: number;
  pulses: number;
  locked: boolean;
  /** Totals for the game-over card and the score submission. */
  correctLetters: number; // correct keystrokes (romanized letters for ja/zh)
  wrongKeys: number;
  wordsDestroyed: number;
  wpm: number;
  accuracy: number; // percent, one decimal
  /** Word source of the current / last run. */
  lang: Language;
  levelId: string;
  levelLabel: string;
  levelMultiplier: number;
  /** Last wave-clear bonus (shown on the WAVE_CLEAR banner). */
  lastWaveBonus: number;
  lastWaveAccuracy: number;
  isMuted: boolean;
}
