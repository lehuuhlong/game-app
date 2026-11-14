/**
 * High-End Procedural 3D Supercar, Wheels, Lighting, Drift Smoke & Crash Sparks for Neon Drift.
 * Built 100% procedurally with Three.js primitives — zero external models.
 * Follows Dark Sanctuary design: dark surfaces (#050a18, #0c1425, #111827) + solid blue accent (#60a5fa).
 */

import * as THREE from 'three';

export interface PlayerCarElements {
  carGroup: THREE.Group;
  frontLeftWheel: THREE.Group;
  frontRightWheel: THREE.Group;
  rearLeftWheel: THREE.Group;
  rearRightWheel: THREE.Group;
  taillightMesh: THREE.Mesh;
  exhaustLeft: THREE.Mesh;
  exhaustRight: THREE.Mesh;
  underglowMesh: THREE.Mesh;
  smokeParticles: THREE.Points;
  sparkParticles: THREE.Points;
  triggerCrashSparks: (hitSide: number) => void;
  updateCarVisuals: (params: {
    speed: number;
    steeringAngle: number;
    isBraking: boolean;
    isAccelerating: boolean;
    isDrifting: boolean;
    roll: number;
    pitch: number;
    dt: number;
  }) => void;
}

/**
 * Builds the high-detail Cyber GT Supercar for 3rd-Person Chase Cam.
 */
export function buildPlayerCar3D(): PlayerCarElements {
  const carGroup = new THREE.Group();

  // Materials
  const matBody = new THREE.MeshStandardMaterial({
    color: '#0f172a', // Deep dark slate body
    roughness: 0.35,
    metalness: 0.8,
  });

  const matCarbon = new THREE.MeshStandardMaterial({
    color: '#080d1a',
    roughness: 0.7,
    metalness: 0.3,
  });

  const matCanopy = new THREE.MeshStandardMaterial({
    color: '#050a18',
    roughness: 0.1,
    metalness: 0.9,
    transparent: true,
    opacity: 0.88,
  });

  const matAccent = new THREE.MeshBasicMaterial({
    color: '#60a5fa', // Blue accent
  });

  const matHeadlight = new THREE.MeshBasicMaterial({
    color: '#e0f2fe', // Piercing ice-white headlight
  });

  const matTaillightOff = new THREE.MeshBasicMaterial({
    color: '#3b82f6',
  });

  const matTaillightBrake = new THREE.MeshBasicMaterial({
    color: '#93c5fd', // Brighter flare when braking
  });

  const matExhaustFlame = new THREE.MeshBasicMaterial({
    color: '#60a5fa',
    transparent: true,
    opacity: 0.85,
  });

  const matUnderglow = new THREE.MeshBasicMaterial({
    color: '#60a5fa',
    transparent: true,
    opacity: 0.45,
  });

  const matTire = new THREE.MeshStandardMaterial({
    color: '#020617',
    roughness: 0.9,
  });

  const matRim = new THREE.MeshStandardMaterial({
    color: '#334155',
    roughness: 0.25,
    metalness: 0.85,
  });

  const matCaliper = new THREE.MeshBasicMaterial({
    color: '#60a5fa',
  });

  // ── 1. Aerodynamic Main Chassis Body ─────────────────────────
  const bodyRoot = new THREE.Group();
  bodyRoot.position.y = 0.32; // Suspended slightly above ground
  carGroup.add(bodyRoot);

  // Main lower tub (aerodynamic wedge)
  const tubGeom = new THREE.BoxGeometry(1.85, 0.38, 4.3);
  const tubMesh = new THREE.Mesh(tubGeom, matBody);
  tubMesh.position.set(0, 0.12, 0);
  bodyRoot.add(tubMesh);

  // Tapered front nose hood (sloped downward)
  const hoodGeom = new THREE.BoxGeometry(1.7, 0.22, 1.6);
  const hoodMesh = new THREE.Mesh(hoodGeom, matBody);
  hoodMesh.position.set(0, 0.22, 1.25);
  hoodMesh.rotation.x = 0.08;
  bodyRoot.add(hoodMesh);

  // Front Aerodynamic Splitter (Carbon fiber)
  const splitterGeom = new THREE.BoxGeometry(1.95, 0.06, 0.6);
  const splitterMesh = new THREE.Mesh(splitterGeom, matCarbon);
  splitterMesh.position.set(0, -0.05, 2.15);
  bodyRoot.add(splitterMesh);

  // Front Splitter Winglets (Canards)
  const canardGeom = new THREE.BoxGeometry(0.06, 0.18, 0.3);
  const leftCanard = new THREE.Mesh(canardGeom, matAccent);
  leftCanard.position.set(-1.0, 0.05, 2.1);
  const rightCanard = new THREE.Mesh(canardGeom, matAccent);
  rightCanard.position.set(1.0, 0.05, 2.1);
  bodyRoot.add(leftCanard);
  bodyRoot.add(rightCanard);

  // Side Skirts (Ground effect aero boards)
  const skirtGeom = new THREE.BoxGeometry(0.12, 0.1, 2.8);
  const leftSkirt = new THREE.Mesh(skirtGeom, matCarbon);
  leftSkirt.position.set(-0.98, -0.03, -0.1);
  const rightSkirt = new THREE.Mesh(skirtGeom, matCarbon);
  rightSkirt.position.set(0.98, -0.03, -0.1);
  bodyRoot.add(leftSkirt);
  bodyRoot.add(rightSkirt);

  // ── 2. Sculpted Greenhouse Cabin / Cockpit Canopy ────────────
  const canopyGeom = new THREE.BoxGeometry(1.35, 0.44, 2.0);
  const canopyMesh = new THREE.Mesh(canopyGeom, matCanopy);
  canopyMesh.position.set(0, 0.48, -0.22);
  canopyMesh.rotation.x = -0.06; // Raked teardrop profile
  bodyRoot.add(canopyMesh);

  // Roof Spine Center Fin
  const finGeom = new THREE.BoxGeometry(0.04, 0.14, 1.5);
  const finMesh = new THREE.Mesh(finGeom, matAccent);
  finMesh.position.set(0, 0.74, -0.3);
  bodyRoot.add(finMesh);

  // ── 3. Rear GT Aerodynamic Wing & Diffuser ───────────────────
  const pylonGeom = new THREE.BoxGeometry(0.05, 0.42, 0.25);
  const leftPylon = new THREE.Mesh(pylonGeom, matCarbon);
  leftPylon.position.set(-0.55, 0.45, -1.95);
  leftPylon.rotation.x = -0.15;
  const rightPylon = new THREE.Mesh(pylonGeom, matCarbon);
  rightPylon.position.set(0.55, 0.45, -1.95);
  rightPylon.rotation.x = -0.15;
  bodyRoot.add(leftPylon);
  bodyRoot.add(rightPylon);

  const wingGeom = new THREE.BoxGeometry(2.05, 0.06, 0.45);
  const wingMesh = new THREE.Mesh(wingGeom, matCarbon);
  wingMesh.position.set(0, 0.65, -2.02);
  bodyRoot.add(wingMesh);

  const endplateGeom = new THREE.BoxGeometry(0.04, 0.24, 0.48);
  const leftEndplate = new THREE.Mesh(endplateGeom, matAccent);
  leftEndplate.position.set(-1.04, 0.65, -2.02);
  const rightEndplate = new THREE.Mesh(endplateGeom, matAccent);
  rightEndplate.position.set(1.04, 0.65, -2.02);
  bodyRoot.add(leftEndplate);
  bodyRoot.add(rightEndplate);

  const diffuserGeom = new THREE.BoxGeometry(1.7, 0.18, 0.6);
  const diffuserMesh = new THREE.Mesh(diffuserGeom, matCarbon);
  diffuserMesh.position.set(0, 0.02, -2.12);
  diffuserMesh.rotation.x = -0.22;
  bodyRoot.add(diffuserMesh);

  // ── 4. Front & Rear Lighting ─────────────────────────────────
  const headGeom = new THREE.BoxGeometry(0.45, 0.08, 0.12);
  const leftHead = new THREE.Mesh(headGeom, matHeadlight);
  leftHead.position.set(-0.66, 0.18, 2.05);
  leftHead.rotation.y = -0.15;
  const rightHead = new THREE.Mesh(headGeom, matHeadlight);
  rightHead.position.set(0.66, 0.18, 2.05);
  rightHead.rotation.y = 0.15;
  bodyRoot.add(leftHead);
  bodyRoot.add(rightHead);

  const tailGeom = new THREE.BoxGeometry(1.74, 0.08, 0.08);
  const taillightMesh = new THREE.Mesh(tailGeom, matTaillightOff);
  taillightMesh.position.set(0, 0.26, -2.16);
  bodyRoot.add(taillightMesh);

  const exhaustGeom = new THREE.CylinderGeometry(0.07, 0.07, 0.18, 12);
  exhaustGeom.rotateX(Math.PI / 2);
  const leftExhaustTip = new THREE.Mesh(exhaustGeom, matRim);
  leftExhaustTip.position.set(-0.25, 0.08, -2.15);
  const rightExhaustTip = new THREE.Mesh(exhaustGeom, matRim);
  rightExhaustTip.position.set(0.25, 0.08, -2.15);
  bodyRoot.add(leftExhaustTip);
  bodyRoot.add(rightExhaustTip);

  const flameGeom = new THREE.ConeGeometry(0.07, 0.35, 8);
  flameGeom.rotateX(-Math.PI / 2);
  const exhaustLeft = new THREE.Mesh(flameGeom, matExhaustFlame);
  exhaustLeft.position.set(-0.25, 0.08, -2.35);
  exhaustLeft.visible = false;
  bodyRoot.add(exhaustLeft);

  const exhaustRight = new THREE.Mesh(flameGeom, matExhaustFlame);
  exhaustRight.position.set(0.25, 0.08, -2.35);
  exhaustRight.visible = false;
  bodyRoot.add(exhaustRight);

  const underglowGeom = new THREE.PlaneGeometry(1.6, 3.4);
  const underglowMesh = new THREE.Mesh(underglowGeom, matUnderglow);
  underglowMesh.rotation.x = -Math.PI / 2;
  underglowMesh.position.set(0, -0.18, 0);
  bodyRoot.add(underglowMesh);

  // ── 5. Detailed 3D Wheels & Calipers ─────────────────────────
  function createWheel(): { wheelGroup: THREE.Group; rollGroup: THREE.Group } {
    const wheelGroup = new THREE.Group();
    const rollGroup = new THREE.Group();
    wheelGroup.add(rollGroup);

    const tireGeom = new THREE.CylinderGeometry(0.38, 0.38, 0.32, 20);
    tireGeom.rotateZ(Math.PI / 2);
    const tireMesh = new THREE.Mesh(tireGeom, matTire);
    rollGroup.add(tireMesh);

    const rimGeom = new THREE.CylinderGeometry(0.26, 0.26, 0.33, 16);
    rimGeom.rotateZ(Math.PI / 2);
    const rimMesh = new THREE.Mesh(rimGeom, matRim);
    rollGroup.add(rimMesh);

    const capGeom = new THREE.CylinderGeometry(0.08, 0.08, 0.34, 10);
    capGeom.rotateZ(Math.PI / 2);
    const capMesh = new THREE.Mesh(capGeom, matAccent);
    rollGroup.add(capMesh);

    const caliperGeom = new THREE.BoxGeometry(0.12, 0.22, 0.12);
    const caliperMesh = new THREE.Mesh(caliperGeom, matCaliper);
    caliperMesh.position.set(0, 0.15, 0.16);
    wheelGroup.add(caliperMesh);

    return { wheelGroup, rollGroup };
  }

  const frontLeft = createWheel();
  frontLeft.wheelGroup.position.set(-1.0, 0.38, 1.35);
  carGroup.add(frontLeft.wheelGroup);

  const frontRight = createWheel();
  frontRight.wheelGroup.position.set(1.0, 0.38, 1.35);
  carGroup.add(frontRight.wheelGroup);

  const rearLeft = createWheel();
  rearLeft.wheelGroup.position.set(-1.0, 0.38, -1.35);
  carGroup.add(rearLeft.wheelGroup);

  const rearRight = createWheel();
  rearRight.wheelGroup.position.set(1.0, 0.38, -1.35);
  carGroup.add(rearRight.wheelGroup);

  // ── 6. Drift Smoke Particle System ───────────────────────────
  const SMOKE_COUNT = 50;
  const smokeGeom = new THREE.BufferGeometry();
  const smokePositions = new Float32Array(SMOKE_COUNT * 3);
  const smokeLifes = new Float32Array(SMOKE_COUNT);
  const smokeVelocities: THREE.Vector3[] = [];

  for (let i = 0; i < SMOKE_COUNT; i++) {
    smokePositions[i * 3 + 0] = 0;
    smokePositions[i * 3 + 1] = -100;
    smokePositions[i * 3 + 2] = 0;
    smokeLifes[i] = 0;
    smokeVelocities.push(new THREE.Vector3());
  }

  smokeGeom.setAttribute('position', new THREE.BufferAttribute(smokePositions, 3));

  const smokeMat = new THREE.PointsMaterial({
    color: '#60a5fa',
    size: 0.95,
    transparent: true,
    opacity: 0.4,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const smokeParticles = new THREE.Points(smokeGeom, smokeMat);
  carGroup.add(smokeParticles);

  // ── 7. Crash Sparks Particle System (High-Velocity Burst) ─────
  const SPARK_COUNT = 45;
  const sparkGeom = new THREE.BufferGeometry();
  const sparkPositions = new Float32Array(SPARK_COUNT * 3);
  const sparkLifes = new Float32Array(SPARK_COUNT);
  const sparkVelocities: THREE.Vector3[] = [];

  for (let i = 0; i < SPARK_COUNT; i++) {
    sparkPositions[i * 3 + 0] = 0;
    sparkPositions[i * 3 + 1] = -100;
    sparkPositions[i * 3 + 2] = 0;
    sparkLifes[i] = 0;
    sparkVelocities.push(new THREE.Vector3());
  }

  sparkGeom.setAttribute('position', new THREE.BufferAttribute(sparkPositions, 3));

  const sparkMat = new THREE.PointsMaterial({
    color: '#93c5fd', // Brilliant electric blue/white sparks
    size: 0.55,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const sparkParticles = new THREE.Points(sparkGeom, sparkMat);
  carGroup.add(sparkParticles);

  let wheelSpinAngle = 0;
  let smokeSpawnTimer = 0;

  return {
    carGroup,
    frontLeftWheel: frontLeft.wheelGroup,
    frontRightWheel: frontRight.wheelGroup,
    rearLeftWheel: rearLeft.wheelGroup,
    rearRightWheel: rearRight.wheelGroup,
    taillightMesh,
    exhaustLeft,
    exhaustRight,
    underglowMesh,
    smokeParticles,
    sparkParticles,
    triggerCrashSparks: (hitSide: number) => {
      // Spawn burst of high-velocity sparks at car boundary edge
      const sideX = hitSide * 1.05;
      for (let i = 0; i < SPARK_COUNT; i++) {
        sparkLifes[i] = 0.35 + Math.random() * 0.35; // 0.35s - 0.7s lifetime
        sparkPositions[i * 3 + 0] = sideX + (Math.random() - 0.5) * 0.2;
        sparkPositions[i * 3 + 1] = 0.32 + Math.random() * 0.4;
        sparkPositions[i * 3 + 2] = (Math.random() - 0.5) * 3.2;

        sparkVelocities[i].set(
          -hitSide * (6 + Math.random() * 14), // Spray inward away from wall
          3 + Math.random() * 8, // Upward bounce
          (Math.random() - 0.5) * 16 // Longitudinal scatter
        );
      }
      (sparkGeom.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    },
    updateCarVisuals: ({
      speed,
      steeringAngle,
      isBraking,
      isAccelerating,
      isDrifting,
      roll,
      pitch,
      dt,
    }) => {
      // 1. Wheel spin rotation proportional to travel distance (v * dt / r)
      const wheelRadius = 0.38;
      wheelSpinAngle += (speed * dt) / wheelRadius;

      frontLeft.rollGroup.rotation.x = wheelSpinAngle;
      frontRight.rollGroup.rotation.x = wheelSpinAngle;
      rearLeft.rollGroup.rotation.x = wheelSpinAngle;
      rearRight.rollGroup.rotation.x = wheelSpinAngle;

      // 2. Front wheel steering angle (rotate around Y)
      // Visual steering angle responds sharply to input
      const steerRad = -steeringAngle * 0.55; // Up to ~32 degrees
      frontLeft.wheelGroup.rotation.y = steerRad;
      frontRight.wheelGroup.rotation.y = steerRad;

      // 3. Body roll & pitch (suspension lean)
      bodyRoot.rotation.z = roll;
      bodyRoot.rotation.x = pitch;

      // 4. Brake light intensity
      if (isBraking && speed > 1) {
        taillightMesh.material = matTaillightBrake;
      } else {
        taillightMesh.material = matTaillightOff;
      }

      // 5. Exhaust Nitro Flame
      const showFlame = isAccelerating && speed > 15;
      exhaustLeft.visible = showFlame;
      exhaustRight.visible = showFlame;
      if (showFlame) {
        const flamePulse = 0.85 + Math.random() * 0.3;
        exhaustLeft.scale.set(1, 1, flamePulse);
        exhaustRight.scale.set(1, 1, flamePulse);
      }

      // 6. Drift Smoke Particles simulation
      smokeSpawnTimer += dt;
      if (isDrifting && Math.abs(speed) > 18 && smokeSpawnTimer > 0.035) {
        smokeSpawnTimer = 0;
        for (let i = 0; i < SMOKE_COUNT; i++) {
          if (smokeLifes[i] <= 0) {
            smokeLifes[i] = 0.6 + Math.random() * 0.35;
            const isLeft = Math.random() > 0.5;
            smokePositions[i * 3 + 0] = (isLeft ? -0.95 : 0.95) + (Math.random() - 0.5) * 0.3;
            smokePositions[i * 3 + 1] = 0.08 + Math.random() * 0.1;
            smokePositions[i * 3 + 2] = -1.35 + (Math.random() - 0.5) * 0.2;

            smokeVelocities[i].set(
              (Math.random() - 0.5) * 2,
              0.8 + Math.random() * 1.5,
              -speed * 0.12 + (Math.random() - 0.5) * 2.5
            );
            break;
          }
        }
      }

      // Update smoke particles
      const smokePosAttr = smokeGeom.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < SMOKE_COUNT; i++) {
        if (smokeLifes[i] > 0) {
          smokeLifes[i] -= dt;
          smokePositions[i * 3 + 0] += smokeVelocities[i].x * dt;
          smokePositions[i * 3 + 1] += smokeVelocities[i].y * dt;
          smokePositions[i * 3 + 2] += smokeVelocities[i].z * dt;

          if (smokeLifes[i] <= 0) {
            smokePositions[i * 3 + 1] = -100;
          }
        }
      }
      smokePosAttr.needsUpdate = true;

      // 7. Update Crash Spark Particles (Gravity + Fade)
      const sparkPosAttr = sparkGeom.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < SPARK_COUNT; i++) {
        if (sparkLifes[i] > 0) {
          sparkLifes[i] -= dt;
          // Apply gravity
          sparkVelocities[i].y -= 22 * dt;
          sparkPositions[i * 3 + 0] += sparkVelocities[i].x * dt;
          sparkPositions[i * 3 + 1] += sparkVelocities[i].y * dt;
          sparkPositions[i * 3 + 2] += sparkVelocities[i].z * dt;

          if (sparkPositions[i * 3 + 1] < 0) {
            sparkPositions[i * 3 + 1] = 0.05;
            sparkVelocities[i].y *= -0.4; // Bounce on road
          }

          if (sparkLifes[i] <= 0) {
            sparkPositions[i * 3 + 1] = -100;
          }
        }
      }
      sparkPosAttr.needsUpdate = true;
    },
  };
}

/**
 * Builds the 3D Holographic Ghost Supercar (Wireframe glowing cyber version).
 */
export function buildGhostCar3D(): THREE.Group {
  const ghost = new THREE.Group();

  const matWireframe = new THREE.MeshBasicMaterial({
    color: '#60a5fa',
    wireframe: true,
    transparent: true,
    opacity: 0.35,
  });

  const matGhostSolid = new THREE.MeshBasicMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.2,
  });

  const matGhostTail = new THREE.MeshBasicMaterial({
    color: '#93c5fd',
    transparent: true,
    opacity: 0.85,
  });

  const tubGeom = new THREE.BoxGeometry(1.85, 0.38, 4.3);
  const tubMesh = new THREE.Mesh(tubGeom, matWireframe);
  tubMesh.position.set(0, 0.44, 0);
  ghost.add(tubMesh);

  const canopyGeom = new THREE.BoxGeometry(1.35, 0.44, 2.0);
  const canopyMesh = new THREE.Mesh(canopyGeom, matGhostSolid);
  canopyMesh.position.set(0, 0.8, -0.22);
  ghost.add(canopyMesh);

  const wingGeom = new THREE.BoxGeometry(2.05, 0.06, 0.45);
  const wingMesh = new THREE.Mesh(wingGeom, matWireframe);
  wingMesh.position.set(0, 0.97, -2.02);
  ghost.add(wingMesh);

  const tailGeom = new THREE.BoxGeometry(1.74, 0.08, 0.08);
  const tailMesh = new THREE.Mesh(tailGeom, matGhostTail);
  tailMesh.position.set(0, 0.58, -2.16);
  ghost.add(tailMesh);

  const tireGeom = new THREE.CylinderGeometry(0.38, 0.38, 0.32, 12);
  tireGeom.rotateZ(Math.PI / 2);
  const wheelPositions = [
    [-1.0, 0.38, 1.35],
    [1.0, 0.38, 1.35],
    [-1.0, 0.38, -1.35],
    [1.0, 0.38, -1.35],
  ];

  wheelPositions.forEach(([x, y, z]) => {
    const tire = new THREE.Mesh(tireGeom, matWireframe);
    tire.position.set(x, y, z);
    ghost.add(tire);
  });

  return ghost;
}
