export const LEVELS_PER_LOOP = 50;

export type GameStatus = 'IDLE' | 'PLAYING' | 'PAUSED' | 'GAME_OVER' | 'VICTORY';

export type EnemyType =
  | 'scout'
  | 'cruiser'
  | 'dreadnought'
  | 'bastion'
  | 'bomber'
  | 'sniper'
  | 'mothership'
  | 'boss';

export type PowerUpType = 'triple' | 'shield' | 'emp' | 'rapid' | 'speed' | 'life';

export type WaveType =
  | 'classic_grid'
  | 'v_wedge'
  | 'diamond_fortress'
  | 'twin_columns'
  | 'sine_serpent'
  | 'ring_vortex'
  | 'sniper_corridor'
  | 'fortress_wall'
  | 'splitter_hive'
  | 'meteor_crossfire'
  | 'convoy_sweep'
  | 'asteroid_belt'
  | 'dive_squadron'
  | 'swarm_ambush'
  | 'ufo_rush'
  | 'mini_boss'
  | 'boss_dreadnought';

export interface SectorInfo {
  sector: 1 | 2 | 3 | 4 | 5;
  name: string;
  accentColor: string;
  secondaryColor: string;
}

export interface Asteroid {
  id: string;
  tier: 'large' | 'medium' | 'small';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  angle: number;
  rotationSpeed: number;
  vertices: Array<{ x: number; y: number }>;
  color: string;
  scoreValue: number;
}

export interface InputKeys {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  fire?: boolean;
}

export interface BezierCurve {
  p0: { x: number; y: number };
  p1: { x: number; y: number };
  p2: { x: number; y: number };
  p3: { x: number; y: number };
}

export interface PlayerShip {
  x: number;
  y: number;
  width: number;
  height: number;
  speed: number;
  lives: number;
  maxLives: number;
  shield: number;
  maxShield: number;
  invulnerableTimer: number;
  rapidFireTimer: number;
  tripleShotTimer: number;
  speedBoostTimer: number;
  hyperLaserTimer: number;
  weaponLevel: 1 | 2 | 3;
  empCharges: number;
  tilt: number; // Current banking roll angle in radians (-0.35 to 0.35)
  muzzleFlashTimer: number;
}

export interface Enemy {
  id: string;
  type: EnemyType;
  x: number;
  y: number;
  width: number;
  height: number;
  hp: number;
  maxHp: number;
  points: number;
  color: string;
  gridRow: number;
  gridCol: number;
  formationOffsetX: number;
  formationOffsetY: number;
  state: 'in_formation' | 'peel_off' | 'swooping' | 'returning';
  swoopProgress: number;
  swoopDuration: number;
  swoopCurve?: BezierCurve;
  shootTimer: number;
  shootInterval: number;
  angle: number; // Orientation angle in radians
  vx?: number; // Horizontal velocity (for UFO motherships)
  hitFlashTimer?: number;
  sniperCharge?: number; // Telegraph lock-on timer for sniper units
  sniperTargetX?: number;
  sniperTargetY?: number;
  sinePhase?: number; // Phase offset for sine_serpent convoy motion
  orbitRadius?: number;
  orbitAngle?: number;
  orbitSpeed?: number;
}

export interface Projectile {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  isPlayer: boolean;
  damage: number;
  angle: number;
  isHoming?: boolean;
  clusterTimer?: number;
  clusterCount?: number;
  clusterColor?: string;
}

export interface PowerUp {
  id: string;
  x: number;
  y: number;
  vy: number;
  type: PowerUpType;
  color: string;
  label: string;
  bobTimer: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  type?: 'spark' | 'thrust' | 'ring' | 'shockwave';
}

export interface FloatingText {
  id: string;
  text: string;
  x: number;
  y: number;
  vy: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  scale?: number;
}

export interface Star {
  x: number;
  y: number;
  speed: number;
  size: number;
  brightness: number;
  layer: number;
  color: string;
}

export interface BossSubNode {
  id: string;
  x: number;
  y: number;
  offsetX: number;
  offsetY: number;
  hp: number;
  maxHp: number;
  color: string;
  active: boolean;
  angle?: number;
}

export interface BossData {
  active: boolean;
  bossTier: 'mini' | 'main';
  sectorVariant: 1 | 2 | 3 | 4 | 5;
  name: string;
  x: number;
  y: number;
  vx: number;
  width: number;
  height: number;
  hp: number;
  maxHp: number;
  attackTimer: number;
  skillTimer: number;
  pattern: number;
  aimWarningTimer: number;
  phase: 1 | 2 | 3;
  phaseTimer: number;
  beamActive: boolean;
  beamAngle: number;
  beamWarning: boolean;
  // Specialized skill states
  beamActive2?: boolean;
  beamAngle2?: number;
  beamWarning2?: boolean;
  specialTimer?: number;
  diveTimer?: number;
  orbitalStrikeTimer?: number;
  orbitalStrikeX?: number[];
  orbitalStrikeActive?: boolean;
  orbitalStrikeWarn?: boolean;
  mirageX1?: number;
  mirageX2?: number;
  shieldActive?: boolean;
  shieldAngle?: number;
  teleportTimer?: number;
  teleportAlpha?: number;
  teleportTargetX?: number;
  singularityActive?: boolean;
  singularityIntensity?: number;
  cloakTimer?: number;
  isCloaked?: boolean;
  subNodes?: BossSubNode[];
  skillTitle?: string;
}

export interface SpaceInvadersState {
  status: GameStatus;
  score: number;
  highScore: number;
  wave: number;
  loop: number;
  sector: number;
  sectorName: string;
  stageLabel: string;
  waveType?: WaveType;
  combo: number;
  comboMultiplier: number;
  comboProgress: number; // 0.0 to 1.0 time left on combo
  kills: number;
  isMuted: boolean;
  isEcoMode: boolean;
  fps: number;
  screenShake: number;
  empAvailable: number;
  empFlash: number;
  lives: number;
  shield: number;
  weaponLevel: 1 | 2 | 3;
  asteroidQuota?: {
    current: number;
    target: number;
  } | null;
  activePowerups: {
    rapidFire: boolean;
    rapidFireTimer: number; // Remaining seconds with decimals
    tripleShot: boolean;
    tripleShotTimer: number; // Remaining seconds with decimals
    speedBoost: boolean;
    speedBoostTimer: number; // Remaining seconds with decimals
    hyperLaser: boolean;
    hyperLaserTimer: number; // Remaining seconds with decimals
  };
  bossHealth: {
    visible: boolean;
    hp: number;
    maxHp: number;
    phase: number;
    name: string;
    bossTier: 'mini' | 'main';
    skillTitle?: string;
  } | null;
}

export interface ActionLogItem {
  t: number;
  type: 'shoot' | 'kill' | 'wave_clear' | 'powerup' | 'emp' | 'hit';
  score?: number;
  wave?: number;
}
