/**
 * Type definitions for Neon Maze Muncher.
 * Keep everything serializable; per-frame state lives in refs inside the engine hook.
 */

export type GameStatus = 'IDLE' | 'PLAYING' | 'PAUSED' | 'STAGE_CLEAR' | 'GAME_OVER';

/** Sub-phase while PLAYING: frozen "Ready" countdown, normal play, or the death animation. */
export type PlayPhase = 'READY' | 'RUN' | 'DYING';

/** 0 = up, 1 = left, 2 = down, 3 = right (this order is also the BFS tie-break priority). */
export type Dir = 0 | 1 | 2 | 3;

export const DIRS: readonly Dir[] = [0, 1, 2, 3];
export const DX: readonly number[] = [0, -1, 0, 1];
export const DY: readonly number[] = [-1, 0, 1, 0];

export function opposite(d: Dir): Dir {
  return ((d + 2) % 4) as Dir;
}

export const TILE = {
  Floor: 0,
  Wall: 1,
  /** Sentinel pen interior: only sentinels that are leaving or returning may enter. */
  Pen: 2,
  /** Pen door: same rule as Pen. */
  Gate: 3,
} as const;

export interface Maze {
  cols: number;
  rows: number;
  /** Row-major Tile values. */
  tiles: Uint8Array;
  /** Row of the wrap tunnel (x = 0 and x = cols - 1 are open on this row). */
  tunnelRow: number;
  playerSpawn: { x: number; y: number };
  /** Tile just above the gate where sentinels enter the maze. */
  penExit: { x: number; y: number };
  /** Pen interior centre (returning sentinels head here). */
  penCenter: { x: number; y: number };
  powerCores: { x: number; y: number }[];
}

/** Grid walker: sits on tile (tx, ty) and is `progress` (0..1) of the way to the next tile along `dir`. */
export interface Walker {
  tx: number;
  ty: number;
  dir: Dir;
  progress: number;
  moving: boolean;
}

export type SentinelKind = 'hunter' | 'interceptor' | 'flanker' | 'drifter';

/** PEN = waiting inside, EXIT = walking out through the gate, ACTIVE = in the maze, EATEN = core returning to the pen. */
export type SentinelState = 'PEN' | 'EXIT' | 'ACTIVE' | 'EATEN';

export interface Sentinel extends Walker {
  kind: SentinelKind;
  state: SentinelState;
  /** Seconds left before a PEN sentinel starts to leave. */
  releaseIn: number;
  /** True while vulnerable (power core active and not yet eaten this time). */
  frightened: boolean;
  /** Flank side for the flanker (+1 / -1), flipped on a timer. */
  side: number;
}

export interface BonusItem {
  x: number;
  y: number;
  value: number;
  /** Seconds left on the board. */
  life: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number; // seconds remaining
  maxLife: number;
  size: number;
  color: string;
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  life: number; // seconds remaining
  maxLife: number;
}

/** Snapshot rendered by React (HUD + overlays). Everything else stays in refs. */
export interface HudState {
  runId: number; // increments on every new run; drives session renewal + save de-duplication
  status: GameStatus;
  score: number;
  highScore: number;
  /** Best score known when the current run started (for the "New best" badge). */
  runStartBest: number;
  /** Current stage (on STAGE_CLEAR: the stage just cleared). */
  level: number;
  lives: number;
  isMuted: boolean;
  pelletsEaten: number; // whole run
  sentinelsEaten: number; // whole run
  coresEaten: number; // whole run
  bonusesEaten: number; // whole run
  stagesCleared: number;
  /** Points awarded for the last stage clear (shown on the STAGE_CLEAR card). */
  lastClearBonus: number;
}
