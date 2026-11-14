/**
 * Type definitions for Neon Drift (3D Third-Person Cyber Racing & Ghost Replay).
 * All interfaces are strictly typed and serializable.
 */

export type GameStatus = 'IDLE' | 'COUNTDOWN' | 'RACING' | 'PAUSED' | 'LAP_FINISHED' | 'SESSION_OVER';

export type CameraMode = 'chase';

export interface Vector3D {
  x: number;
  y: number;
  z: number;
}

export interface Checkpoint3D {
  id: number;
  position: Vector3D;
  tangent: Vector3D;
  normal: Vector3D;
  binormal: Vector3D;
  trackDistance: number; // Distance along spline curve
}

export interface VehicleConfig3D {
  maxSpeed: number; // Max speed in units/s (~175 km/h)
  reverseMaxSpeed: number;
  acceleration: number;
  braking: number;
  naturalFriction: number;
  turnRate: number;
  gripLateral: number;
  driftLateral: number;
  minDriftSpeed: number;
  minDriftAngle: number;
  roadWidth: number; // Half width of track ribbon
}

export interface VehicleState3D {
  position: Vector3D;
  velocity: Vector3D;
  yaw: number; // Heading angle around Y axis
  pitch: number;
  roll: number; // Lean during cornering/drift
  speed: number; // Forward magnitude
  slipAngle: number;
  isDrifting: boolean;
  driftPointsCurrent: number;
  driftMultiplier: number;
  totalDriftScore: number;
  steeringAngle: number; // -1 to 1 for visual wheel steering
  trackU: number; // Parametric position [0..1] along closed spline loop
  trackLateralOffset: number; // Distance from centerline (-roadWidth to +roadWidth)
}

export interface InputState {
  throttle: boolean; // W / Up / Gas
  brake: boolean; // S / Down / Brake
  steerLeft: boolean; // A / Left
  steerRight: boolean; // D / Right
  handbrake: boolean; // Space / Shift / Drift
}

export interface GhostFrame3D {
  t: number; // ms elapsed since lap start
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  roll: number;
  speed: number;
  drift: boolean;
}

export interface GhostRun3D {
  trackId: string;
  lapTime: number; // ms
  driftScore: number;
  recordedAt: number;
  frames: GhostFrame3D[];
  checkpointTimes: number[];
}

export interface LapRecord {
  lapNumber: number;
  lapTime: number; // ms
  driftScore: number;
  isPersonalBest: boolean;
  cleanLap: boolean;
}

export interface HudState {
  status: GameStatus;
  currentLapTime: number; // ms
  bestLapTime: number; // ms, 0 = no PB recorded yet
  lastLapTime: number; // ms
  deltaGhostTime: number | null; // Delta in seconds compared to ghost (+0.12s / -0.05s)
  currentLap: number;
  totalLaps: number;
  speedKmh: number;
  rpm: number; // 0 to 100%
  isDrifting: boolean;
  driftScoreCurrent: number;
  driftMultiplier: number;
  totalDriftScore: number;
  countdownValue: number;
  cameraMode: CameraMode;
  runId: number;
  isMuted: boolean;
  hasGhost: boolean;
  trackProgress: number; // 0..1 player position on track spline
  ghostProgress: number | null; // 0..1 ghost position on track spline
}
