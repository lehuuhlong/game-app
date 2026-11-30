/**
 * Type definitions for Keystroke Comet.
 * Keep everything serializable; per-frame state lives in refs inside the engine hook.
 */

import type { AssistId } from './assist';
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
  /** Matcher progress. Kept while the lock moves to another comet; Backspace rewinds it. */
  state: TypingState;
  /** Highest keystroke count already scored on this comet, so erase + retype never pays twice. */
  paid: number;
  /** Paid keystrokes that were inside the rescue hint (they score half). */
  hintedPaid: number;
  /** Slots revealed so far: a typed letter appears only once its shot lands. */
  landed: number;
  /** Slot index of the last reveal + seconds left on its spark. */
  sparkIndex: number;
  sparkTimer: number;
  /** Seconds left on the red flash of the current slot after a wrong key. */
  missFlash: number;
  /** Rescue hint shown (first syllable in grey): the comet crossed mid-field untouched. */
  hint: boolean;
  /** Seconds since spawn. */
  age: number;
  /** Estimated label width (logical px) used to keep new spawns from overlapping it. */
  labelW: number;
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
  /** Word complete: frozen, showing "native · romanization" until it explodes. */
  doomed: boolean;
  doomTimer: number;
  /** Duel: sent by the opponent (heavy, never splits, sends nothing back when destroyed). */
  attack: boolean;
  /** Mark-for-removal flag. Arrays are compacted once per frame; never splice mid-iteration. */
  dead: boolean;
}

export interface Shot extends Vec2 {
  targetId: number; // -1 for a miss
  tx: number;
  ty: number;
  speed: number;
  /** Typed length this shot reveals when it lands (1-based slot count). */
  keyIndex: number;
  /** Wrong key: veers off toward (tx, ty) and fizzles there. */
  miss: boolean;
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
  /** Run score multiplier: word level x assist. */
  levelMultiplier: number;
  assist: AssistId;
  assistLabel: string;
  /** Last wave-clear bonus (shown on the WAVE_CLEAR banner). */
  lastWaveBonus: number;
  lastWaveAccuracy: number;
  /** The current / last run is an online duel (no pause, no solo score). */
  duel: boolean;
  isMuted: boolean;
}
