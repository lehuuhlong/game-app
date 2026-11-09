/**
 * Types and interfaces for Neon Snake engine.
 */

export type Direction = "UP" | "DOWN" | "LEFT" | "RIGHT";

export interface Point {
  x: number;
  y: number;
}

export type GameStatus = "IDLE" | "PLAYING" | "PAUSED" | "GAME_OVER";

export type GameOverReason = "WALL_COLLISION" | "SELF_COLLISION" | "VICTORY";

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  alpha: number;
  maxLife: number;
  life: number;
}

export interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  alpha: number;
}

export interface FloatingScore {
  id: string;
  text: string;
  x: number;
  y: number;
  color?: string;
}

export interface SnakeGameState {
  score: number;
  highScore: number;
  status: GameStatus;
  speed: number;
  length: number;
  level: number;
  foodEaten: number;
  combo: number;
  gameOverReason?: GameOverReason | null;
}

export interface SnakeEngineConfig {
  gridSize: number;
  tileSize: number;
  initialTickRate: number;
  minTickRate: number;
  speedStep: number;
}
