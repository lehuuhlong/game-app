/**
 * Type definitions for Neon Brick Breaker.
 * All interfaces are serializable and strictly typed.
 */

export type GameStatus = 'IDLE' | 'PLAYING' | 'PAUSED' | 'GAME_OVER' | 'VICTORY' | 'STAGE_CLEAR';

export type PowerUpType = 'laser' | 'multiball' | 'expand' | 'fireball' | 'slow' | 'life' | 'bomb';

export type BrickType = 'normal' | 'reinforced' | 'unbreakable' | 'explosive' | 'powerup';

export interface Point {
  x: number;
  y: number;
}

export interface Velocity {
  vx: number;
  vy: number;
}

export interface Paddle {
  x: number;
  y: number;
  width: number;
  height: number;
  speed: number;
  laserTimer: number;
  fireCooldown: number;
  expandTimer: number;
  sticky: boolean;
}

export interface Ball {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  speed: number;
  isFireball: boolean;
  fireballTimer: number;
  trail: Point[];
  stuckToPaddle?: boolean;
  stuckOffset?: number;
}

export interface Brick {
  id: string;
  row: number;
  col: number;
  x: number;
  y: number;
  width: number;
  height: number;
  type: BrickType;
  health: number;
  maxHealth: number;
  color: string;
  glowColor: string;
  glassFill?: string;
  borderColor?: string;
  powerUp?: PowerUpType;
  cracked?: boolean;
}

export interface AmbientStar {
  x: number;
  y: number;
  size: number;
  alpha: number;
  speed: number;
  pulsePhase: number;
}

export interface PowerUpItem {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  type: PowerUpType;
  vy: number;
  color: string;
  icon: string;
  label: string;
}

export interface LaserBolt {
  id: string;
  x: number;
  y: number;
  vy: number;
  width: number;
  height: number;
  color: string;
}

export interface Particle {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  decay: number;
  life: number;
  maxLife: number;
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
  scale: number;
}

export interface BrickBreakerState {
  runId: number;
  status: GameStatus;
  score: number;
  highScore: number;
  level: number;
  lives: number;
  combo: number;
  maxCombo: number;
  bricksBroken: number;
  isMuted: boolean;
  activePowerups: {
    laser: number;
    expand: number;
    fireball: number;
    slow: number;
  };
}
