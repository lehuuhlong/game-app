/**
 * Type definitions for Cyber Tank.
 * Keep everything serializable; per-frame state lives in a mutable World held by a ref in the engine hook.
 */

export type GameStatus = 'IDLE' | 'PLAYING' | 'PAUSED' | 'SECTOR_CLEAR' | 'GAME_OVER';

/** Tile codes stored in World.tiles (Uint8Array, row-major). */
export const TILE = {
  FLOOR: 0,
  BLOCK: 1, // destructible data-block (absorbs shells)
  STEEL: 2, // indestructible pylon (shells ricochet)
  SLOW: 3, // slow-field (tanks move at half speed)
  GATE: 4, // firewall gate, closed (solid, shells ricochet)
  GATE_OPEN: 5, // firewall gate, open (behaves like floor)
  CAPACITOR: 6, // explosive capacitor (solid; one hit arms a short fuse, then it detonates)
} as const;

export type EnemyKind =
  | 'skitter'
  | 'bulwark'
  | 'mortar'
  | 'hunter'
  | 'ram'
  | 'sapper'
  | 'splitter'
  | 'warden'
  | 'phantom';
export type BossKind = 'bastion' | 'prism' | 'archivist';
export type BossAttack = 'fan' | 'barrage' | 'spiral' | 'lance' | 'beam' | 'summon' | 'mines' | 'blink';
export type PowerUpKind = 'overclock' | 'ricochet' | 'repair' | 'emp' | 'barrier' | 'scatter';

export interface Vec2 {
  x: number;
  y: number;
}

export interface PlayerTank extends Vec2 {
  radius: number;
  hull: number;
  bodyAngle: number;
  turretAngle: number;
  heat: number; // 0..100
  overheated: boolean;
  fireCooldown: number; // s
  invuln: number; // s of damage immunity left
  alive: boolean;
  respawnTimer: number; // s until respawn while !alive
  hitFlash: number;
}

export interface Enemy extends Vec2 {
  id: number;
  kind: EnemyKind;
  hp: number;
  maxHp: number;
  radius: number;
  speed: number; // px/s (already scaled by sector)
  angle: number; // body facing (rad)
  turretAngle: number;
  fireTimer: number; // s until the next shot / ability is allowed
  chargeTimer: number; // > 0 while telegraphing a shot (Hunter, Phantom)
  stun: number; // s left (EMP, Ram wall crash)
  hitFlash: number;
  // Movement AI
  dirX: number;
  dirY: number;
  wanderTimer: number;
  path: number[]; // tile indices (path-finding archetypes)
  pathTimer: number;
  settled: boolean; // Mortar: deployed in place
  /** Archetype state machine. Ram: 0 seek / 1 lock-on / 2 dash. Phantom: 0 visible / 1 phasing / 2 aiming. */
  state: number;
  stateTimer: number;
  targetX: number; // Phantom blink destination
  targetY: number;
  minion: boolean; // boss add or Splitter shard: half points, half drop chance
  ward: Enemy | null; // Warden currently shielding this unit (absorbs one shell)
  wardBreak: number; // s before a Warden can shield this unit again
  dead: boolean;
}

/** Boss attack step in a phase script. */
export interface BossStep {
  attack: BossAttack;
  n?: number; // shells in a fan, strikes in a barrage, arms of a spiral, mines in a ring
  kinds?: EnemyKind[]; // summon: units to warp in
}

export interface Boss extends Vec2 {
  kind: BossKind;
  name: string;
  subtitle: string;
  hp: number;
  maxHp: number;
  radius: number;
  phase: number; // 1-based
  phases: number;
  speed: number; // px/s
  angle: number; // body facing
  turretAngle: number;
  aimAngle: number; // telegraphed attack direction
  step: BossStep | null; // attack being telegraphed or performed
  windup: number; // s of telegraph left (attack fires at 0)
  windupMax: number;
  active: number; // s left of the attack's active part (spiral, beam, lance burst)
  emitTimer: number;
  shotsLeft: number;
  spin: number; // spiral emitter angle
  orbit: number; // shield-shard rotation (Prism)
  shards: number; // shield shards orbiting (Prism)
  cooldown: number; // s until the next attack starts
  cooldownScale: number; // loop scaling (< 1 = faster)
  scriptIndex: number;
  homeY: number;
  anchors: Vec2[]; // blink / spawn anchors from the arena layout
  anchorIndex: number;
  targetX: number; // blink destination
  targetY: number;
  intro: number; // s of the intro (invulnerable, idle)
  shift: number; // s of a phase shift (invulnerable)
  dying: number; // s of the destruction sequence
  hitFlash: number;
  stun: number;
  dead: boolean;
}

export interface Shell extends Vec2 {
  vx: number;
  vy: number;
  radius: number;
  bounces: number;
  owner: 'player' | 'enemy';
  heavy: boolean; // boss round: larger, cannot be shot down (player shells pass through it)
  life: number;
  dead: boolean;
}

/**
 * A telegraphed detonation: a lobbed Mortar / boss barrage round (target ring shown before impact) or a
 * capacitor whose fuse is burning (`tile` >= 0).
 */
export interface MortarStrike extends Vec2 {
  kind: 'mortar' | 'capacitor';
  tile: number; // capacitor tile index, -1 for mortar rounds
  fromX: number;
  fromY: number;
  timer: number;
  maxTimer: number;
  radius: number;
  dead: boolean;
}

/** Sapper proximity mine: arms, then a short visible fuse once the player comes close. */
export interface Mine extends Vec2 {
  arm: number; // s until armed
  fuse: number; // -1 idle, otherwise s until detonation
  dead: boolean;
}

/** Enemy materialization ring shown before a unit appears at a portal. */
export interface SpawnWarp extends Vec2 {
  kind: EnemyKind;
  minion: boolean;
  timer: number;
  maxTimer: number;
  dead: boolean;
}

export interface PowerUp extends Vec2 {
  kind: PowerUpKind;
  life: number;
  dead: boolean;
}

export interface UplinkNode extends Vec2 {
  progress: number; // 0..1
  captured: boolean;
  contested: boolean;
}

export interface Particle extends Vec2 {
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

export interface FloatingText extends Vec2 {
  text: string;
  life: number;
  maxLife: number;
  color: string;
}

/** Expanding ring effect (EMP pulse, node capture, respawn, blasts). */
export interface Ring extends Vec2 {
  life: number;
  maxLife: number;
  radius: number; // final radius
  color: string;
}

export interface SectorSummary {
  sector: number;
  kills: number;
  seconds: number;
  clearBonus: number;
  timeBonus: number;
  noDamageBonus: number;
  bossBonus: number; // boss destroyed this sector (0 on regular sectors)
}

/** Discrete things that happened during a simulation step; the hook turns them into sounds / status changes. */
export type GameEvent =
  | { type: 'fire'; x: number }
  | { type: 'enemyFire'; x: number }
  | { type: 'ricochet'; x: number }
  | { type: 'blockHit'; x: number }
  | { type: 'blockBreak'; x: number }
  | { type: 'enemyHit'; x: number }
  | { type: 'deflect'; x: number }
  | { type: 'kill'; x: number; combo: number }
  | { type: 'playerHit' }
  | { type: 'shieldBlock' }
  | { type: 'lifeLost' }
  | { type: 'gameOver' }
  | { type: 'overheat' }
  | { type: 'pickup'; kind: PowerUpKind }
  | { type: 'nodeCapture' }
  | { type: 'sectorClear' }
  | { type: 'mortarLaunch'; x: number }
  | { type: 'mortarImpact'; x: number }
  | { type: 'charge'; x: number }
  | { type: 'warp'; x: number }
  | { type: 'blast'; x: number; big: boolean }
  | { type: 'fuse'; x: number }
  | { type: 'mineDrop'; x: number }
  | { type: 'mineTrigger'; x: number }
  | { type: 'ramLock'; x: number }
  | { type: 'ramCrash'; x: number }
  | { type: 'blink'; x: number }
  | { type: 'split'; x: number }
  | { type: 'wardBlock'; x: number }
  | { type: 'gateShift'; closing: boolean }
  | { type: 'bossIntro' }
  | { type: 'bossTelegraph'; attack: BossAttack; x: number }
  | { type: 'bossBeam'; x: number }
  | { type: 'bossHit'; x: number }
  | { type: 'bossPhase'; phase: number }
  | { type: 'bossDefeat' };

/** Player intent for one frame, merged from keyboard, mouse and touch sticks. */
export interface InputState {
  moveX: number; // -1..1
  moveY: number; // -1..1
  aimAngle: number | null; // desired turret angle, null = keep current
  firing: boolean;
}

export interface World {
  sector: number;
  sectorName: string;
  isBossSector: boolean;
  tiles: Uint8Array;
  blockHp: Uint8Array; // data-block HP; for capacitors 1 = intact, 0 = fuse burning
  gates: number[]; // tile indices of firewall gates
  gatesClosed: boolean;
  gateTimer: number; // s until the gates toggle
  player: PlayerTank;
  spawn: Vec2;
  portals: Vec2[];
  enemies: Enemy[];
  boss: Boss | null;
  shells: Shell[];
  strikes: MortarStrike[];
  mines: Mine[];
  warps: SpawnWarp[];
  powerUps: PowerUp[];
  nodes: UplinkNode[];
  particles: Particle[];
  texts: FloatingText[];
  rings: Ring[];
  roster: EnemyKind[]; // units still to spawn this sector
  spawnTimer: number;
  maxAlive: number;
  spawnInterval: number;
  pathBudget: number; // BFS searches still allowed this frame
  // Run stats
  score: number;
  lives: number;
  kills: number;
  combo: number;
  comboTimer: number;
  maxCombo: number;
  bossesDefeated: number;
  // Sector stats
  sectorTime: number;
  sectorKills: number;
  damagedThisSector: boolean;
  bossBonus: number;
  summary: SectorSummary | null;
  // Timed power-ups (s left)
  overclock: number;
  ricochet: number;
  barrier: number;
  scatter: number;
  // Flow
  gameOverTimer: number; // > 0 while the final explosion plays
  finished: boolean; // game over emitted
  cleared: boolean; // sector clear emitted
  shake: number;
  reducedMotion: boolean; // halves particles, disables screen shake
  time: number; // s since the sector loaded (animation clock)
  nextId: number;
  events: GameEvent[];
}

/** Boss snapshot for the HUD (null outside boss sectors and after the boss is destroyed). */
export interface BossHud {
  name: string;
  subtitle: string;
  hp: number;
  maxHp: number;
  phase: number; // 1-based
  phases: number;
  thresholds: readonly number[]; // HP fractions that start phase 2, 3, ... (HUD bar ticks)
  state: 'intro' | 'fighting' | 'shifting' | 'destroyed';
}

/** Snapshot rendered by React (HUD + overlays). Everything else stays in refs. */
export interface HudState {
  runId: number; // increments on every new run; drives session renewal + save de-duplication
  status: GameStatus;
  score: number;
  highScore: number;
  level: number; // sector reached
  sectorName: string;
  isBossSector: boolean;
  lives: number;
  hull: number;
  heat: number;
  overheated: boolean;
  combo: number;
  nodesCaptured: number;
  nodesTotal: number;
  hostilesLeft: number;
  overclock: number;
  ricochet: number;
  barrier: number;
  scatter: number;
  boss: BossHud | null;
  bossesDefeated: number;
  kills: number;
  maxCombo: number;
  summary: SectorSummary | null;
  isMuted: boolean;
}
