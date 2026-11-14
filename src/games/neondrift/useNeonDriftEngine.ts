/**
 * Neon Drift — True 3D World Space Racing Engine Hook.
 * Powered by Three.js WebGL:
 * - Independent 3D physical vehicle: drives strictly along its forward heading in 3D world space
 * - NO auto-turning on straightaways: holding [W] drives straight; player MUST steer to navigate curves!
 * - Realistic steering kinematics: speed-sensitive turning rates, Ackerman front wheel angle, and suspension roll
 * - Full drift dynamics: handbrake initiation, lateral slip inertia, and counter-steer balance
 * - Guardrail collisions: elastic physical rebound (văng ra), collision cooldown, and high-velocity spark bursts
 * - 30 Hz 3D Holographic Ghost Car Replay & Live Delta Time (+/- 0.00s)
 * - Pure Web Audio API synthesized engine & drift sound
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  GameStatus,
  InputState,
  GhostFrame3D,
  GhostRun3D,
  HudState,
  LapRecord,
} from './types';
import {
  buildTrack3D,
  TRACK_CURVE,
  TRACK_LENGTH,
  ROAD_HALF_WIDTH,
  TOTAL_CHECKPOINTS,
  MIN_LAP_TIME_MS,
  getTrackProjectedState,
} from './track3D';
import {
  buildPlayerCar3D,
  buildGhostCar3D,
  PlayerCarElements,
} from './car3D';
import {
  initContinuousAudio,
  updateEngineSound,
  updateDriftSound,
  pauseContinuousAudio,
  stopAllAudio,
  playCrashSound,
  playCheckpointSound,
  playCountdownPip,
  playPersonalBestFanfare,
  getMuted,
  setMuted,
} from './sounds';

const GHOST_STORAGE_KEY_3D = 'neondrift_pb_ghost_metropolis_3d';

export function useNeonDriftEngine(initialDbBestLapMs = 0) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Three.js Scene References
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const playerCarRef = useRef<PlayerCarElements | null>(null);
  const ghostCarRef = useRef<THREE.Group | null>(null);

  // Smooth Chase Camera Spring Tracking
  const cameraSmoothPos = useRef(new THREE.Vector3());
  const cameraSmoothTarget = useRef(new THREE.Vector3());

  // Collision cooldown timer to prevent multiple crash penalties per frame
  const collisionCooldownRef = useRef<number>(0);

  // Vehicle Simulation State (True 3D World Coordinates)
  const carStateRef = useRef({
    pos: new THREE.Vector3(0, 0.32, 0), // 3D world position
    yaw: 1.709, // World heading angle (radians). At start line, aligns with main straight (+X)
    speed: 0, // Forward speed in m/s (0..82)
    maxSpeed: 82, // ~170 km/h
    reverseMaxSpeed: -22,
    accel: 48, // Acceleration rate
    braking: 70, // Braking rate
    lateralVelocity: 0, // Drift slide speed perpendicular to heading
    steeringAngle: 0, // Visual front wheel steer angle [-1..1]
    roll: 0, // Suspension lean on turns
    pitch: 0, // Acceleration squat / brake dive
    isDrifting: false,
    driftFactor: 0, // Continuous 0..1 drift transition
    driftPointsCurrent: 0,
    driftMultiplier: 1,
    totalDriftScore: 0,
    u: 0.002, // Parametric track position [0..1]
    lateralOffset: 0, // Signed distance from road centerline
  });

  const inputRef = useRef<InputState>({
    throttle: false,
    brake: false,
    steerLeft: false,
    steerRight: false,
    handbrake: false,
  });

  const statusRef = useRef<GameStatus>('IDLE');
  const runIdRef = useRef<number>(0);
  const nextCheckpointRef = useRef<number>(1);
  const lapStartTimeRef = useRef<number>(0);
  const currentLapTimeRef = useRef<number>(0);
  const lapCountRef = useRef<number>(1);
  const totalLapsRef = useRef<number>(3);
  const bestLapTimeRef = useRef<number>(initialDbBestLapMs);
  const lastLapTimeRef = useRef<number>(0);
  const deltaGhostTimeRef = useRef<number | null>(null);
  const countdownTimerRef = useRef<number>(3);
  const countdownIntervalRef = useRef<number | null>(null);
  const screenShakeRef = useRef<number>(0);

  // Ghost Car Recording & Playback refs (30 Hz)
  const currentLapFramesRef = useRef<GhostFrame3D[]>([]);
  const currentCheckpointTimesRef = useRef<number[]>([]);
  const lastSampleTimeRef = useRef<number>(0);
  const pbGhostRef = useRef<GhostRun3D | null>(null);
  const ghostProgressRef = useRef<number | null>(null);

  // Callback hooks for outside persistence
  const onNewPersonalBestRef = useRef<((record: LapRecord) => void) | null>(null);
  const onSessionCompleteRef = useRef<((records: LapRecord[]) => void) | null>(null);
  const lapHistoryRef = useRef<LapRecord[]>([]);

  // React State for HUD re-renders
  const [hudState, setHudState] = useState<HudState>({
    status: 'IDLE',
    currentLapTime: 0,
    bestLapTime: initialDbBestLapMs,
    lastLapTime: 0,
    deltaGhostTime: null,
    currentLap: 1,
    totalLaps: 3,
    speedKmh: 0,
    rpm: 0,
    isDrifting: false,
    driftScoreCurrent: 0,
    driftMultiplier: 1,
    totalDriftScore: 0,
    countdownValue: 3,
    cameraMode: 'chase',
    runId: 0,
    isMuted: getMuted(),
    hasGhost: false,
    trackProgress: 0.002,
    ghostProgress: null,
  });

  // Load saved 3D Ghost from LocalStorage
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const stored = localStorage.getItem(GHOST_STORAGE_KEY_3D);
      if (stored) {
        const parsed = JSON.parse(stored) as GhostRun3D;
        if (parsed && Array.isArray(parsed.frames) && parsed.lapTime > 0) {
          pbGhostRef.current = parsed;
          if (bestLapTimeRef.current === 0 || parsed.lapTime < bestLapTimeRef.current) {
            bestLapTimeRef.current = parsed.lapTime;
          }
          setHudState((prev) => ({
            ...prev,
            bestLapTime: bestLapTimeRef.current,
            hasGhost: true,
          }));
        }
      }
    } catch {
      /* ignore storage parse */
    }
  }, []);

  // Sync initial DB score
  useEffect(() => {
    if (initialDbBestLapMs > 0) {
      if (bestLapTimeRef.current === 0 || initialDbBestLapMs < bestLapTimeRef.current) {
        bestLapTimeRef.current = initialDbBestLapMs;
        setHudState((prev) => ({ ...prev, bestLapTime: initialDbBestLapMs }));
      }
    }
  }, [initialDbBestLapMs]);

  /** Set external callback handlers */
  const setOnNewPersonalBest = useCallback((cb: (record: LapRecord) => void) => {
    onNewPersonalBestRef.current = cb;
  }, []);

  const setOnSessionComplete = useCallback((cb: (records: LapRecord[]) => void) => {
    onSessionCompleteRef.current = cb;
  }, []);

  /** Reset car to starting grid aligned with main straight */
  const resetCarToGrid = useCallback(() => {
    const car = carStateRef.current;
    const startPt = TRACK_CURVE.getPointAt(0.002);
    const startTangent = TRACK_CURVE.getTangentAt(0.002).normalize();

    car.pos.set(startPt.x, startPt.y + 0.32, startPt.z);
    car.yaw = Math.atan2(startTangent.x, startTangent.z);
    car.speed = 0;
    car.lateralVelocity = 0;
    car.steeringAngle = 0;
    car.pitch = 0;
    car.roll = 0;
    car.isDrifting = false;
    car.driftFactor = 0;
    car.driftPointsCurrent = 0;
    car.driftMultiplier = 1;
    car.u = 0.002;
    car.lateralOffset = 0;
    collisionCooldownRef.current = 0;

    nextCheckpointRef.current = 1;
    currentLapFramesRef.current = [];
    currentCheckpointTimesRef.current = [];
    deltaGhostTimeRef.current = null;

    // Initialize camera position directly behind car in 3D world space
    const forward = new THREE.Vector3(Math.sin(car.yaw), 0, Math.cos(car.yaw));
    cameraSmoothPos.current.copy(car.pos).addScaledVector(forward, -7.5).add(new THREE.Vector3(0, 3.4, 0));
    cameraSmoothTarget.current.copy(car.pos).addScaledVector(forward, 12).add(new THREE.Vector3(0, 1.2, 0));
  }, []);

  /** Start race session with snappy countdown */
  const startSession = useCallback(() => {
    initContinuousAudio();
    runIdRef.current += 1;
    lapHistoryRef.current = [];
    lapCountRef.current = 1;
    statusRef.current = 'COUNTDOWN';
    countdownTimerRef.current = 3;
    resetCarToGrid();

    setHudState((prev) => ({
      ...prev,
      status: 'COUNTDOWN',
      currentLap: 1,
      currentLapTime: 0,
      countdownValue: 3,
      runId: runIdRef.current,
      deltaGhostTime: null,
      speedKmh: 0,
      rpm: 0,
      isDrifting: false,
      driftScoreCurrent: 0,
      totalDriftScore: 0,
      trackProgress: 0.002,
      ghostProgress: null,
    }));

    playCountdownPip(false);

    if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);

    countdownIntervalRef.current = window.setInterval(() => {
      countdownTimerRef.current -= 1;
      if (countdownTimerRef.current > 0) {
        playCountdownPip(false);
        setHudState((prev) => ({ ...prev, countdownValue: countdownTimerRef.current }));
      } else {
        if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
        countdownIntervalRef.current = null;
        playCountdownPip(true);

        statusRef.current = 'RACING';
        lapStartTimeRef.current = performance.now();
        setHudState((prev) => ({
          ...prev,
          status: 'RACING',
          countdownValue: 0,
        }));
      }
    }, 900);
  }, [resetCarToGrid]);

  const pauseGame = useCallback(() => {
    if (statusRef.current === 'RACING') {
      statusRef.current = 'PAUSED';
      pauseContinuousAudio();
      setHudState((prev) => ({ ...prev, status: 'PAUSED' }));
    } else if (statusRef.current === 'PAUSED') {
      statusRef.current = 'RACING';
      initContinuousAudio();
      setHudState((prev) => ({ ...prev, status: 'RACING' }));
    }
  }, []);

  const toggleMute = useCallback(() => {
    const next = !getMuted();
    setMuted(next);
    setHudState((prev) => ({ ...prev, isMuted: next }));
  }, []);

  /** Keyboard Input Listeners */
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }

      // Quick start race from IDLE or SESSION_OVER
      if (statusRef.current === 'IDLE' || statusRef.current === 'SESSION_OVER') {
        if ([' ', 'Enter', 'ArrowUp', 'w', 'W'].includes(e.key)) {
          startSession();
          if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
            inputRef.current.throttle = true;
          }
          return;
        }
      }

      if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
        pauseGame();
        return;
      }

      if (e.key === 'r' || e.key === 'R') {
        if (statusRef.current === 'RACING' || statusRef.current === 'SESSION_OVER') {
          startSession();
        }
        return;
      }

      const input = inputRef.current;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') input.throttle = true;
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') input.brake = true;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') input.steerLeft = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') input.steerRight = true;
      if (e.key === ' ' || e.key === 'Shift') input.handbrake = true;
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const input = inputRef.current;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') input.throttle = false;
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') input.brake = false;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') input.steerLeft = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') input.steerRight = false;
      if (e.key === ' ' || e.key === 'Shift') input.handbrake = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [pauseGame, startSession]);

  /** Virtual Touch Controls for Mobile */
  const setTouchInput = useCallback(
    (key: keyof InputState, pressed: boolean) => {
      initContinuousAudio();
      if ((statusRef.current === 'IDLE' || statusRef.current === 'SESSION_OVER') && pressed) {
        startSession();
      }
      inputRef.current[key] = pressed;
    },
    [startSession]
  );

  /** Initialize Three.js WebGL Scene & Game Loop */
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 960;
    const height = container.clientHeight || 600;

    // 1. Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#050a18'); // Dark Sanctuary
    scene.fog = new THREE.FogExp2('#050a18', 0.0022); // Atmospheric distance blend
    sceneRef.current = scene;

    // 2. Camera (Dedicated 3rd-Person Chase Cam)
    const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000);
    cameraRef.current = camera;

    // 3. Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = false;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // 4. Lighting (Soft Cyber Moonlight)
    const ambientLight = new THREE.AmbientLight('#1e293b', 2.4);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight('#60a5fa', 1.9);
    dirLight.position.set(40, 90, 50);
    scene.add(dirLight);

    // 5. Build Procedural Track & Enriched Cyber Metropolis Scenery
    const { trackGroup } = buildTrack3D();
    scene.add(trackGroup);

    // 6. Build High-End 3D Cyber Supercar
    const playerCar = buildPlayerCar3D();
    playerCarRef.current = playerCar;
    scene.add(playerCar.carGroup);

    // 7. Build 3D Holographic Ghost Car
    const ghostCar = buildGhostCar3D();
    ghostCarRef.current = ghostCar;
    ghostCar.visible = false;
    scene.add(ghostCar);

    // Initial camera positioning
    const initPt = TRACK_CURVE.getPointAt(0.002);
    const initTangent = TRACK_CURVE.getTangentAt(0.002).normalize();
    cameraSmoothPos.current.copy(initPt).addScaledVector(initTangent, -7.5).add(new THREE.Vector3(0, 3.4, 0));
    cameraSmoothTarget.current.copy(initPt).addScaledVector(initTangent, 12).add(new THREE.Vector3(0, 1.2, 0));
    camera.position.copy(cameraSmoothPos.current);
    camera.lookAt(cameraSmoothTarget.current);

    // Resize Handler
    const handleResize = () => {
      if (!container || !camera || !renderer) return;
      const w = container.clientWidth || 960;
      const h = container.clientHeight || 600;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // ── 60 FPS Animation & Simulation Loop ──────────────────────
    let animId: number;
    let lastTime = performance.now();
    let hudThrottle = 0;

    function gameLoop(now: number) {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      // 1. Physical Simulation Step
      if (statusRef.current === 'RACING') {
        updateSimulation(dt, now);
      }

      // 2. Update 3D Third-Person Chase Camera
      updateChaseCamera(dt);

      // 3. Update 3D Ghost Car Playback
      updateGhostPlayback(currentLapTimeRef.current);

      // 4. Render WebGL Frame
      renderer.render(scene, camera);

      // 5. Throttled React HUD updates (15 FPS)
      hudThrottle++;
      if (hudThrottle >= 4) {
        hudThrottle = 0;
        syncHudState();
      }

      animId = requestAnimationFrame(gameLoop);
    }

    /**
     * True 3D World Physical Simulation Step
     * Car moves independently in 3D world space — DOES NOT auto-turn on straightaways!
     */
    function updateSimulation(dt: number, now: number) {
      const car = carStateRef.current;
      const input = inputRef.current;

      currentLapTimeRef.current = now - lapStartTimeRef.current;

      // 1. Forward Throttle & Braking Dynamics
      const maxSpeed = 82; // ~170 km/h
      const reverseMaxSpeed = -22;
      const accel = 48;
      const braking = 70;

      if (input.throttle) {
        const speedRatio = Math.max(0, car.speed / maxSpeed);
        const powerCurve = Math.max(0.18, 1 - Math.pow(speedRatio, 1.3));
        car.speed += accel * powerCurve * dt;
        if (car.speed > maxSpeed) car.speed = maxSpeed;
        car.pitch = THREE.MathUtils.lerp(car.pitch, 0.045, dt * 8); // Squat on acceleration
      } else if (input.brake) {
        if (car.speed > 2) {
          car.speed -= braking * dt;
          car.pitch = THREE.MathUtils.lerp(car.pitch, -0.06, dt * 10); // Dive on braking
        } else {
          car.speed -= accel * 0.5 * dt;
          if (car.speed < reverseMaxSpeed) car.speed = reverseMaxSpeed;
        }
      } else {
        // Natural aerodynamic rolling resistance
        car.speed *= Math.pow(0.988, dt * 60);
        car.pitch = THREE.MathUtils.lerp(car.pitch, 0, dt * 6);
      }

      // 2. Active Steering (ONLY WHEN PLAYER PRESSES A / D!)
      // If player does not press steer, steerInput is ZERO and heading DOES NOT TURN!
      const steerInput = (input.steerLeft ? -1 : 0) + (input.steerRight ? 1 : 0);
      car.steeringAngle = THREE.MathUtils.lerp(car.steeringAngle, steerInput, dt * 14);

      // Steering rate scaling with vehicle speed
      const speedMag = Math.abs(car.speed);
      const speedTurnFactor = speedMag < 8
        ? speedMag / 8
        : THREE.MathUtils.clamp(1.2 - (speedMag / maxSpeed) * 0.45, 0.72, 1.2);

      // 3. Drifting Initiation (Handbrake or Sharp High-Speed Turn)
      const isHandbrake = input.handbrake && speedMag > 16;
      const isHardCorner = Math.abs(car.steeringAngle) > 0.8 && speedMag > 36;
      const wantsDrift = isHandbrake || isHardCorner;

      car.driftFactor = THREE.MathUtils.lerp(
        car.driftFactor,
        wantsDrift ? 1.0 : 0.0,
        wantsDrift ? dt * 7 : dt * 4.5
      );
      car.isDrifting = car.driftFactor > 0.35;

      // Steering angular velocity:
      // In Three.js, facing +X (yaw = pi/2):
      // SteerLeft (input=-1) -> yaw increases -> car turns left
      // SteerRight (input=+1) -> yaw decreases -> car turns right
      const baseTurnRate = THREE.MathUtils.lerp(1.9, 2.75, car.driftFactor) * speedTurnFactor;
      const yawRate = -car.steeringAngle * baseTurnRate;

      // Update car's world heading ONLY based on steering!
      car.yaw += yawRate * dt;

      // Normalize yaw to [-PI..PI]
      while (car.yaw > Math.PI) car.yaw -= Math.PI * 2;
      while (car.yaw < -Math.PI) car.yaw += Math.PI * 2;

      // 4. Direction Vectors in 3D World Space
      const forward = new THREE.Vector3(Math.sin(car.yaw), 0, Math.cos(car.yaw)).normalize();
      const right = new THREE.Vector3(Math.cos(car.yaw), 0, -Math.sin(car.yaw)).normalize();

      // 5. Lateral Drift Slip Velocity
      if (car.isDrifting) {
        // Inertia pushes car sideways during drift
        const driftSlideImpulse = car.steeringAngle * 26 * dt * car.driftFactor;
        car.lateralVelocity += driftSlideImpulse;
        car.lateralVelocity = THREE.MathUtils.clamp(car.lateralVelocity, -28, 28);

        // Accumulate drift points
        const slideIntensity = Math.abs(car.lateralVelocity) + speedMag / 10;
        car.driftMultiplier = Math.min(5.0, 1 + car.driftPointsCurrent / 280);
        car.driftPointsCurrent += Math.round(slideIntensity * 55 * dt * car.driftFactor);
      } else {
        // Normal tire grip decays sideways slide rapidly
        car.lateralVelocity *= Math.pow(0.80, dt * 60);

        if (car.driftPointsCurrent > 0) {
          car.totalDriftScore += Math.round(car.driftPointsCurrent * car.driftMultiplier);
          car.driftPointsCurrent = 0;
          car.driftMultiplier = 1;
        }
      }

      // 6. True 3D World Position Integration
      // Car travels strictly along forward vector + sideways drift slide!
      car.pos.addScaledVector(forward, car.speed * dt);
      car.pos.addScaledVector(right, car.lateralVelocity * dt);

      // 7. Track Surface Projection (Height, Lateral Offset, Lap Progress)
      const proj = getTrackProjectedState(car.pos, car.u);
      car.u = proj.u;
      car.lateralOffset = proj.lateralOffset;

      // Smoothly align vehicle elevation with 3D track surface
      car.pos.y = THREE.MathUtils.lerp(car.pos.y, proj.centerPoint.y + 0.32, dt * 16);

      // Suspension roll (chassis leans into/out of corners)
      car.roll = THREE.MathUtils.lerp(
        car.roll,
        car.steeringAngle * 0.1 - (car.lateralVelocity / 28) * 0.08,
        dt * 10
      );

      // 8. Track Boundary & Guardrail Collision (Rebound & Sticking Prevention)
      const maxOffset = ROAD_HALF_WIDTH - 1.5;
      if (Math.abs(car.lateralOffset) > maxOffset) {
        const hitSide = Math.sign(car.lateralOffset); // +1 right barrier, -1 left barrier
        const trackTangent = proj.tangent;
        const trackBinormal = new THREE.Vector3(-trackTangent.z, 0, trackTangent.x).normalize();

        // 1. Immediately pop car safely inside track so it NEVER gets stuck
        const targetOffset = hitSide * (maxOffset - 0.8);
        car.pos.copy(proj.centerPoint).addScaledVector(trackBinormal, targetOffset);
        car.pos.y = proj.centerPoint.y + 0.32;
        car.lateralOffset = targetOffset;

        // 2. Elastic rebound impulse away from wall (VĂNG RA!)
        const reboundSpeed = Math.max(16, Math.abs(car.lateralVelocity) * 0.95 + 10);
        car.lateralVelocity = -hitSide * reboundSpeed;

        // 3. Angular deflection: deflect heading inward along track
        const trackYaw = Math.atan2(trackTangent.x, trackTangent.z);
        car.yaw = THREE.MathUtils.lerp(car.yaw, trackYaw - hitSide * 0.35, 0.45);
        car.roll = -hitSide * 0.24;

        // 4. Collision cooldown & single speed penalty
        if (collisionCooldownRef.current <= 0) {
          collisionCooldownRef.current = 0.38;
          car.speed *= 0.82; // Moderate speed penalty on impact
          screenShakeRef.current = 0.5;
          playCrashSound();

          if (playerCarRef.current) {
            playerCarRef.current.triggerCrashSparks(hitSide);
          }
        }

        car.driftPointsCurrent = 0;
        car.driftMultiplier = 1;
      }

      // Unsticking guarantee: if near barrier and steering inward, give extra inward boost
      if (Math.abs(car.lateralOffset) > maxOffset - 1.4 && steerInput !== 0) {
        const hitSide = Math.sign(car.lateralOffset);
        if ((hitSide > 0 && steerInput < 0) || (hitSide < 0 && steerInput > 0)) {
          const trackBinormal = new THREE.Vector3(-proj.tangent.z, 0, proj.tangent.x).normalize();
          car.pos.addScaledVector(trackBinormal, -hitSide * 18 * dt);
        }
      }

      if (collisionCooldownRef.current > 0) {
        collisionCooldownRef.current -= dt;
      }

      // 9. Checkpoint Crossing & Lap Management
      const currentTrackDist = car.u * TRACK_LENGTH;
      const targetCheckpoint = nextCheckpointRef.current;
      const targetDist = (targetCheckpoint / TOTAL_CHECKPOINTS) * TRACK_LENGTH;

      if (Math.abs(currentTrackDist - targetDist) < 18) {
        currentCheckpointTimesRef.current[targetCheckpoint] = currentLapTimeRef.current;

        // Delta vs Ghost
        if (pbGhostRef.current && pbGhostRef.current.checkpointTimes[targetCheckpoint]) {
          const ghostTime = pbGhostRef.current.checkpointTimes[targetCheckpoint];
          deltaGhostTimeRef.current = (currentLapTimeRef.current - ghostTime) / 1000;
        }

        nextCheckpointRef.current = (targetCheckpoint + 1) % TOTAL_CHECKPOINTS;

        if (targetCheckpoint === 0) {
          finishLap(currentLapTimeRef.current, now);
        } else {
          playCheckpointSound();
        }
      }

      // 10. Ghost Recording (30 Hz)
      handleGhostRecording(now);

      // 11. Audio Engine Sync
      updateEngineSound(Math.abs(car.speed) / maxSpeed, input.throttle);
      updateDriftSound(car.isDrifting, Math.abs(car.lateralVelocity) / 22);

      // Decay screen shake
      if (screenShakeRef.current > 0) {
        screenShakeRef.current = Math.max(0, screenShakeRef.current - dt * 2.5);
      }
    }

    /** Smooth Third-Person Chase Camera & Visual Updates */
    function updateChaseCamera(dt: number) {
      const car = carStateRef.current;

      // Car forward heading vector in 3D world space
      const forward = new THREE.Vector3(Math.sin(car.yaw), 0, Math.cos(car.yaw)).normalize();

      // Update 3D Supercar Mesh & Animations
      if (playerCarRef.current) {
        const carGroup = playerCarRef.current.carGroup;
        carGroup.position.copy(car.pos);
        carGroup.rotation.y = car.yaw; // Exactly matches world heading!

        playerCarRef.current.updateCarVisuals({
          speed: car.speed,
          steeringAngle: car.steeringAngle,
          isBraking: inputRef.current.brake && car.speed > 2,
          isAccelerating: inputRef.current.throttle,
          isDrifting: car.isDrifting,
          roll: car.roll,
          pitch: car.pitch,
          dt,
        });
      }

      // Chase Camera Placement:
      // Follows smoothly behind car's position in 3D world space
      const camForward = forward.clone();
      if (Math.abs(car.lateralVelocity) > 2) {
        const slideDir = new THREE.Vector3(Math.cos(car.yaw), 0, -Math.sin(car.yaw));
        camForward.addScaledVector(slideDir, (car.lateralVelocity / 50) * 0.4).normalize();
      }

      const idealCamPos = new THREE.Vector3()
        .copy(car.pos)
        .addScaledVector(camForward, -7.5)
        .add(new THREE.Vector3(0, 3.4, 0));

      const idealLookTarget = new THREE.Vector3()
        .copy(car.pos)
        .addScaledVector(forward, 12.0)
        .add(new THREE.Vector3(0, 1.2, 0));

      // Damped spring following
      const camSpring = 0.16;
      cameraSmoothPos.current.lerp(idealCamPos, camSpring);
      cameraSmoothTarget.current.lerp(idealLookTarget, camSpring);

      // Screen shake offset
      const shakeX = (Math.random() - 0.5) * screenShakeRef.current;
      const shakeY = (Math.random() - 0.5) * screenShakeRef.current;

      camera.position.copy(cameraSmoothPos.current).add(new THREE.Vector3(shakeX, shakeY, 0));
      camera.lookAt(cameraSmoothTarget.current);

      // Dynamic Speed FOV Expansion
      const speedRatio = Math.abs(car.speed) / 82;
      const targetFov = 60 + speedRatio * 9 + (car.isDrifting ? 3.5 : 0);
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 0.1);
      camera.updateProjectionMatrix();
    }

    /** 3D Holographic Ghost Car Playback */
    function updateGhostPlayback(elapsedMs: number) {
      const ghost = ghostCarRef.current;
      const ghostRun = pbGhostRef.current;
      if (!ghost || !ghostRun || ghostRun.frames.length < 2) {
        if (ghost) ghost.visible = false;
        ghostProgressRef.current = null;
        return;
      }

      ghostProgressRef.current = Math.min(1.0, elapsedMs / ghostRun.lapTime);
      ghost.visible = true;
      const frames = ghostRun.frames;

      let i = 0;
      while (i < frames.length - 2 && frames[i + 1].t < elapsedMs) i++;

      const f1 = frames[i];
      const f2 = frames[i + 1];
      if (!f1 || !f2) return;

      const dur = f2.t - f1.t || 1;
      const alpha = THREE.MathUtils.clamp((elapsedMs - f1.t) / dur, 0, 1);

      ghost.position.set(
        THREE.MathUtils.lerp(f1.x, f2.x, alpha),
        THREE.MathUtils.lerp(f1.y, f2.y, alpha),
        THREE.MathUtils.lerp(f1.z, f2.z, alpha)
      );

      let diff = f2.yaw - f1.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      ghost.rotation.y = f1.yaw + diff * alpha;
    }

    /** Record 3D Ghost frame at 30 Hz */
    function handleGhostRecording(now: number) {
      const elapsed = now - lapStartTimeRef.current;
      if (elapsed - lastSampleTimeRef.current >= 33.33) {
        lastSampleTimeRef.current = elapsed;
        const car = carStateRef.current;

        currentLapFramesRef.current.push({
          t: Math.round(elapsed),
          x: Number(car.pos.x.toFixed(2)),
          y: Number(car.pos.y.toFixed(2)),
          z: Number(car.pos.z.toFixed(2)),
          yaw: Number(car.yaw.toFixed(3)),
          pitch: Number(car.pitch.toFixed(3)),
          roll: Number(car.roll.toFixed(3)),
          speed: Math.round(car.speed),
          drift: car.isDrifting,
        });
      }
    }

    /** Lap Completion */
    function finishLap(lapTimeMs: number, now: number) {
      lastLapTimeRef.current = lapTimeMs;
      const isClean = lapTimeMs >= MIN_LAP_TIME_MS;
      const isPb = isClean && (bestLapTimeRef.current === 0 || lapTimeMs < bestLapTimeRef.current);

      if (isPb) {
        bestLapTimeRef.current = lapTimeMs;
        playPersonalBestFanfare();

        const newGhost: GhostRun3D = {
          trackId: 'metropolis3d',
          lapTime: lapTimeMs,
          driftScore: carStateRef.current.totalDriftScore,
          recordedAt: Date.now(),
          frames: [...currentLapFramesRef.current],
          checkpointTimes: [...currentCheckpointTimesRef.current],
        };

        pbGhostRef.current = newGhost;
        try {
          localStorage.setItem(GHOST_STORAGE_KEY_3D, JSON.stringify(newGhost));
        } catch {
          /* ignore storage quota */
        }
      }

      const lapRecord: LapRecord = {
        lapNumber: lapCountRef.current,
        lapTime: lapTimeMs,
        driftScore: carStateRef.current.totalDriftScore,
        isPersonalBest: isPb,
        cleanLap: isClean,
      };

      lapHistoryRef.current.push(lapRecord);
      if (onNewPersonalBestRef.current && isPb) {
        onNewPersonalBestRef.current(lapRecord);
      }

      if (lapCountRef.current < totalLapsRef.current) {
        lapCountRef.current += 1;
        lapStartTimeRef.current = now;
        currentLapFramesRef.current = [];
        currentCheckpointTimesRef.current = [];
      } else {
        statusRef.current = 'SESSION_OVER';
        stopAllAudio();
        if (onSessionCompleteRef.current) {
          onSessionCompleteRef.current([...lapHistoryRef.current]);
        }
      }
    }

    /** Throttled HUD sync */
    function syncHudState() {
      const car = carStateRef.current;
      const speedKmh = Math.round(Math.abs(car.speed) * 2.1);
      const rpm = Math.min(100, Math.round((Math.abs(car.speed) / car.maxSpeed) * 100));

      setHudState((prev) => ({
        ...prev,
        status: statusRef.current,
        currentLapTime: currentLapTimeRef.current,
        bestLapTime: bestLapTimeRef.current,
        lastLapTime: lastLapTimeRef.current,
        deltaGhostTime: deltaGhostTimeRef.current,
        currentLap: lapCountRef.current,
        speedKmh,
        rpm,
        isDrifting: car.isDrifting,
        driftScoreCurrent: car.driftPointsCurrent,
        driftMultiplier: Number(car.driftMultiplier.toFixed(1)),
        totalDriftScore: car.totalDriftScore,
        hasGhost: pbGhostRef.current !== null,
        trackProgress: car.u,
        ghostProgress: ghostProgressRef.current,
      }));
    }

    animId = requestAnimationFrame(gameLoop);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
      stopAllAudio();
      renderer.dispose();
      if (container && renderer.domElement) {
        container.innerHTML = '';
      }
    };
  }, []);

  return {
    containerRef,
    hudState,
    startSession,
    pauseGame,
    toggleMute,
    setTouchInput,
    setOnNewPersonalBest,
    setOnSessionComplete,
  };
}
