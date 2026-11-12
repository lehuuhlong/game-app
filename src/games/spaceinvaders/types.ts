export type GameStatus = 'IDLE' | 'PLAYING' | 'PAUSED' | 'GAME_OVER' | 'VICTORY';

export type EnemyType = 'scout' | 'cruiser' | 'dreadnought' | 'mothership' | 'boss';

export type PowerUpType = 'triple' | 'shield' | 'emp' | 'rapid' | 'life';

export type WaveType = 'classic_grid' | 'convoy_sweep' | 'asteroid_belt' | 'dive_squadron' | 'boss_dreadnought';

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

export interface BossData {
  active: boolean;
  name: string;
  x: number;
  y: number;
  vx: number;
  width: number;
  height: number;
  hp: number;
  maxHp: number;
  attackTimer: number;
  pattern: number;
  aimWarningTimer: number;
  phase: 1 | 2 | 3;
  phaseTimer: number;
  beamActive: boolean;
  beamAngle: number;
  beamWarning: boolean;
}

export interface SpaceInvadersState {
  status: GameStatus;
  score: number;
  highScore: number;
  wave: number;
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
  activePowerups: {
    rapidFire: boolean;
    rapidFireTimer: number; // Remaining seconds with decimals
    tripleShot: boolean;
    tripleShotTimer: number; // Remaining seconds with decimals
  };
  bossHealth: {
    visible: boolean;
    hp: number;
    maxHp: number;
    phase: number;
    name: string;
  } | null;
}

export interface ActionLogItem {
  t: number;
  type: 'shoot' | 'kill' | 'wave_clear' | 'powerup' | 'emp' | 'hit';
  score?: number;
  wave?: number;
}
