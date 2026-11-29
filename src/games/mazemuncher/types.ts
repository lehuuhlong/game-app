/**
 * Type definitions for Neon Maze Muncher.
 * Keep everything serializable; per-frame state lives in the World object (world.ts) and in refs.
 */

import type { FieldCache } from './maze';

export type GameStatus = 'IDLE' | 'PLAYING' | 'PAUSED' | 'STAGE_CLEAR' | 'GAME_OVER';

/** Sub-phase while PLAYING: frozen 3-2-1 countdown, normal play, or the hit animation. */
export type PlayPhase = 'COUNTDOWN' | 'RUN' | 'DYING';

/** 0 = up, 1 = left, 2 = down, 3 = right. Only an index: no direction is ever preferred on ties. */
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
} as const;

export interface Point {
  x: number;
  y: number;
}

export interface Maze {
  cols: number;
  rows: number;
  /** Row-major Tile values. */
  tiles: Uint8Array;
  /** Row of the wrap passage (x = 0 and x = cols - 1 are open on this row). */
  tunnelRow: number;
  playerSpawn: Point;
  /** Four charging nodes, one per quadrant (0 top-left, 1 top-right, 2 bottom-left, 3 bottom-right). */
  nodes: Point[];
  /** Overcharge cores, one per quadrant, between the spawn and the nodes. */
  cores: Point[];
  /** Patrol loop per quadrant (same index as `nodes`), walked in order and wrapped. */
  patrols: Point[][];
}

/** Grid walker: sits on tile (tx, ty) and is `progress` (0..1) of the way to the next tile along `dir`. */
export interface Walker {
  tx: number;
  ty: number;
  dir: Dir;
  progress: number;
  moving: boolean;
}

export type SentinelKind = 'hunter' | 'warden' | 'pincer' | 'weaver';

/** CHARGING = forming on a node (harmless), ACTIVE = in the maze, DOWN = dissolved, waiting to re-form. */
export type SentinelState = 'CHARGING' | 'ACTIVE' | 'DOWN';

export interface Sentinel extends Walker {
  kind: SentinelKind;
  state: SentinelState;
  /** Seconds left in CHARGING / DOWN. */
  timer: number;
  /** Seconds the CHARGING state lasts in total (for the forming ring). */
  timerMax: number;
  /** Charging node it formed at; its patrol loop is that node's quadrant. */
  node: number;
  /** Index into the patrol loop. */
  waypoint: number;
  /** True while it can be taken down (overcharge active and not taken down yet this core). */
  vulnerable: boolean;
  /** Weaver only: seconds until the next static field. */
  dropTimer: number;
  /** Hunter only: locked on to the player during a patrol after a close pass. */
  locked: boolean;
}

export interface BonusShard {
  x: number;
  y: number;
  value: number;
  /** Seconds left on the board. */
  life: number;
}

export type WorldEvent =
  | { type: 'bit'; x: number; y: number; points: number }
  | { type: 'streak'; mult: number; x: number; y: number }
  | { type: 'streakLost' }
  | { type: 'core'; x: number; y: number; points: number }
  | { type: 'takedown'; x: number; y: number; points: number; chain: number }
  | { type: 'shardSpawn'; x: number; y: number }
  | { type: 'shard'; x: number; y: number; points: number }
  | { type: 'surge' }
  | { type: 'surgeEnd' }
  | { type: 'reform'; x: number; y: number }
  | { type: 'hit'; x: number; y: number }
  | { type: 'clear' };

/** Everything the simulation mutates. Created per stage, reset per life (world.ts). */
export interface World {
  maze: Maze;
  stage: number;
  /** Pickup layer: 0 empty, 1 data bit, 2 overcharge core. */
  pickups: Uint8Array;
  pickupsLeft: number;
  pickupsTotal: number;
  /** Seconds left on a static field tile (0 = none). Only slows the player, never blocks. */
  fields: Float32Array;
  player: Walker;
  queued: Dir | null;
  queuedAge: number;
  queuedTiles: number;
  /** Last junction the player passed (the Weaver trails it). */
  lastJunction: Point;
  sentinels: Sentinel[];
  fieldCache: FieldCache;
  random: () => number;

  overcharge: number;
  overchargeMax: number;
  chain: number;
  /** Seconds left in the current alert surge (0 = patrol). */
  surge: number;
  surgesFired: number;
  /** Seconds the player has spent near a charging node (telegraphed on the node). */
  linger: number;
  lingerNode: number;
  lingerCooldown: number;
  /** Tile the Warden currently guards; refreshed on a timer. */
  guard: Point;
  guardTimer: number;

  streak: number;
  streakTimer: number;
  shard: BonusShard | null;
  shardsSpawned: number;
  freeze: number;

  cleared: boolean;
  hit: boolean;
  events: WorldEvent[];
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
  /** Accent (hero-related) or neutral. */
  accent: boolean;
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
  /** 3, 2, 1 during the countdown, 0 otherwise. */
  countdown: number;
  /** Current streak multiplier (1–3). */
  multiplier: number;
  surge: boolean;
  bitsEaten: number; // whole run
  takedowns: number; // whole run
  coresEaten: number; // whole run
  shardsEaten: number; // whole run
  stagesCleared: number;
  /** Points awarded for the last stage clear (shown on the STAGE_CLEAR card). */
  lastClearBonus: number;
}

/** Final numbers of a run, handed to the component when a run ends or is abandoned. */
export interface RunSnapshot {
  runId: number;
  score: number;
  level: number;
  bits: number;
  takedowns: number;
  cores: number;
  shards: number;
  stagesCleared: number;
}
