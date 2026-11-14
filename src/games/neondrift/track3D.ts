/**
 * 3D Spline Track & Procedural Scenery Generator for Neon Drift.
 * Circuit: "Neon Grand Metropolis GP 3D" (Expansive Technical Circuit)
 * Features:
 * - 3,200m+ Extended Grand Prix Circuit: High-speed straights, Dragon Esses, Mountain Chicane,
 *   Omega Carousel (270° banked drift sweep), and dual heavy-braking Hairpins.
 * - Dynamic 3D elevation profile (climbs, crests, rollercoaster drops).
 * - Distant Cyber Metropolis Skyline placed safely beyond track boundaries (zero track intersection).
 * - Trackside floodlight gantries, apex chevron turn indicators (>>>), and start gantry.
 * - Precomputed SVG mini-map data.
 * Built 100% procedurally with Three.js — zero external assets.
 */

import * as THREE from 'three';
import { Checkpoint3D } from './types';

export const ROAD_HALF_WIDTH = 14; // Half-width of track in Three.js world units
export const TOTAL_CHECKPOINTS = 12; // 12 sector checkpoints across longer circuit
export const MIN_LAP_TIME_MS = 22000; // Anti-cheat minimum theoretical lap time (~22s for 3200m+ at 175 km/h)

// 29 3D Control Points: Longer, twisty, and highly technical Grand Prix circuit
const CONTROL_POINTS: THREE.Vector3[] = [
  new THREE.Vector3(0, 0, 0),         // 0: Start / Finish Line (Main Straight)
  new THREE.Vector3(140, 2, 0),       // 1: High speed drag straight
  new THREE.Vector3(280, 4, -10),     // 2: Approach to Turn 1 (Fast Right)
  new THREE.Vector3(400, 3, -60),     // 3: Turn 1 Apex
  new THREE.Vector3(480, 1, -150),    // 4: Turn 2 Entry (Sweeping Right)
  new THREE.Vector3(510, -2, -260),   // 5: Turn 2 Exit downhill
  new THREE.Vector3(460, -4, -380),   // 6: Dragon Esses: Curve 1 (Left)
  new THREE.Vector3(380, -2, -440),   // 7: Dragon Esses: Curve 2 (Right)
  new THREE.Vector3(320, 0, -530),    // 8: Dragon Esses: Curve 3 (Left reversal)
  new THREE.Vector3(240, 2, -590),    // 9: Dragon Esses: Exit
  new THREE.Vector3(150, 4, -680),    // 10: High speed straight
  new THREE.Vector3(60, 2, -760),     // 11: Turn 6 Sharp Right into Mountain Pass
  new THREE.Vector3(-40, -1, -780),   // 12: Chicane Entry (Left)
  new THREE.Vector3(-110, -3, -830),  // 13: Chicane Apex (Right)
  new THREE.Vector3(-180, -2, -810),  // 14: Chicane Exit (Left)
  new THREE.Vector3(-290, 0, -740),   // 15: Approach to Omega Carousel
  new THREE.Vector3(-380, 2, -640),   // 16: Omega Carousel Entry (Left)
  new THREE.Vector3(-450, 4, -510),   // 17: Omega Apex 1 (Sweeping 270 deg)
  new THREE.Vector3(-470, 5, -370),   // 18: Omega Apex 2
  new THREE.Vector3(-430, 4, -250),   // 19: Omega Exit uphill
  new THREE.Vector3(-340, 2, -180),   // 20: Fast Straight towards Hairpin 1
  new THREE.Vector3(-280, 0, -100),   // 21: Heavy Braking Zone
  new THREE.Vector3(-260, -2, 10),    // 22: Hairpin 1 Apex (180 deg Right)
  new THREE.Vector3(-200, 0, 50),     // 23: Hairpin 1 Exit onto Lower Straight
  new THREE.Vector3(-130, 2, 120),    // 24: Lower Straight High Speed
  new THREE.Vector3(-40, 1, 150),     // 25: Hairpin 2 Approach
  new THREE.Vector3(40, -1, 140),     // 26: Hairpin 2 Apex (Left)
  new THREE.Vector3(70, -2, 80),      // 27: Final Chicane (Right-Left)
  new THREE.Vector3(20, 0, 20),       // 28: Final sweeper onto Main Straight
].map((v) => v.clone());

// Smooth closed spline curve
export const TRACK_CURVE = new THREE.CatmullRomCurve3(CONTROL_POINTS, true, 'centripetal');
export const TRACK_LENGTH = TRACK_CURVE.getLength();

// ── Mini-Map Coordinate Mapping & Precomputed SVG Data ──────
const MAP_MIN_X = -510;
const MAP_MAX_X = 550;
const MAP_MIN_Z = -880;
const MAP_MAX_Z = 200;

export function mapWorldToSvg(x: number, z: number): { sx: number; sy: number } {
  const sx = Number((12 + ((x - MAP_MIN_X) / (MAP_MAX_X - MAP_MIN_X)) * 136).toFixed(1));
  const sy = Number((12 + ((z - MAP_MIN_Z) / (MAP_MAX_Z - MAP_MIN_Z)) * 116).toFixed(1));
  return { sx, sy };
}

// Precomputed 120-point smooth SVG path for mini-map
const mapPoints = TRACK_CURVE.getSpacedPoints(120);
export const MINI_MAP_SVG_PATH =
  mapPoints
    .map((p, i) => {
      const { sx, sy } = mapWorldToSvg(p.x, p.z);
      return `${i === 0 ? 'M' : 'L'} ${sx.toFixed(1)} ${sy.toFixed(1)}`;
    })
    .join(' ') + ' Z';

// Start line SVG tick
const startPt = TRACK_CURVE.getPointAt(0);
const startTangent = TRACK_CURVE.getTangentAt(0).normalize();
const startBinormal = new THREE.Vector3(-startTangent.z, 0, startTangent.x).normalize();
const sL = mapWorldToSvg(startPt.x + startBinormal.x * 12, startPt.z + startBinormal.z * 12);
const sR = mapWorldToSvg(startPt.x - startBinormal.x * 12, startPt.z - startBinormal.z * 12);
export const START_LINE_SVG = {
  x1: Number(sL.sx.toFixed(1)),
  y1: Number(sL.sy.toFixed(1)),
  x2: Number(sR.sx.toFixed(1)),
  y2: Number(sR.sy.toFixed(1)),
};

// Precomputed checkpoints for mini-map
export const CHECKPOINT_SVG_POINTS = Array.from({ length: TOTAL_CHECKPOINTS }, (_, i) => {
  const pt = TRACK_CURVE.getPointAt(i / TOTAL_CHECKPOINTS);
  const m = mapWorldToSvg(pt.x, pt.z);
  return {
    sx: Number(m.sx.toFixed(1)),
    sy: Number(m.sy.toFixed(1)),
  };
});

export interface Track3DBuildResult {
  trackGroup: THREE.Group;
  checkpoints: Checkpoint3D[];
  checkpointsGroup: THREE.Group;
  startGantry: THREE.Group;
}

/**
 * Builds the complete 3D procedural track & surrounding Cyber Metropolis scene.
 */
export function buildTrack3D(): Track3DBuildResult {
  const trackGroup = new THREE.Group();
  const checkpointsGroup = new THREE.Group();
  const sceneryGroup = new THREE.Group();
  trackGroup.add(sceneryGroup);

  const SAMPLES = 480;
  const points = TRACK_CURVE.getSpacedPoints(SAMPLES);
  const frenetFrames = TRACK_CURVE.computeFrenetFrames(SAMPLES, true);

  // ── 1. Road Surface Mesh Geometry ───────────────────────────
  const roadPositions: number[] = [];
  const roadColors: number[] = [];
  const roadNormals: number[] = [];
  const roadIndices: number[] = [];

  const leftRailPoints: THREE.Vector3[] = [];
  const rightRailPoints: THREE.Vector3[] = [];

  const colTarmac = new THREE.Color('#0b1329');
  const colCurbBlue = new THREE.Color('#60a5fa');
  const colCurbDark = new THREE.Color('#050a18');

  for (let i = 0; i <= SAMPLES; i++) {
    const p = points[i];
    const normal = frenetFrames.normals[i];
    const binormal = frenetFrames.binormals[i];

    // Left and Right road edges
    const leftP = new THREE.Vector3().copy(p).addScaledVector(binormal, ROAD_HALF_WIDTH);
    const rightP = new THREE.Vector3().copy(p).addScaledVector(binormal, -ROAD_HALF_WIDTH);

    leftRailPoints.push(new THREE.Vector3().copy(leftP).add(new THREE.Vector3(0, 0.8, 0)));
    rightRailPoints.push(new THREE.Vector3().copy(rightP).add(new THREE.Vector3(0, 0.8, 0)));

    // 4 Vertices per cross-section: LeftCurb, LeftLane, RightLane, RightCurb
    const leftCurb = leftP;
    const leftLane = new THREE.Vector3().copy(p).addScaledVector(binormal, ROAD_HALF_WIDTH * 0.84);
    const rightLane = new THREE.Vector3().copy(p).addScaledVector(binormal, -ROAD_HALF_WIDTH * 0.84);
    const rightCurb = rightP;

    const isCurbStripe = Math.floor(i / 3) % 2 === 0;
    const curbColor = isCurbStripe ? colCurbBlue : colCurbDark;

    const verts = [leftCurb, leftLane, rightLane, rightCurb];
    const colors = [curbColor, colTarmac, colTarmac, curbColor];

    verts.forEach((v, vIdx) => {
      roadPositions.push(v.x, v.y, v.z);
      roadNormals.push(normal.x, normal.y, normal.z);
      roadColors.push(colors[vIdx].r, colors[vIdx].g, colors[vIdx].b);
    });

    if (i < SAMPLES) {
      const rowA = i * 4;
      const rowB = (i + 1) * 4;

      for (let quad = 0; quad < 3; quad++) {
        const a = rowA + quad;
        const b = rowA + quad + 1;
        const c = rowB + quad;
        const d = rowB + quad + 1;

        roadIndices.push(a, c, b);
        roadIndices.push(b, c, d);
      }
    }
  }

  const roadGeom = new THREE.BufferGeometry();
  roadGeom.setAttribute('position', new THREE.Float32BufferAttribute(roadPositions, 3));
  roadGeom.setAttribute('normal', new THREE.Float32BufferAttribute(roadNormals, 3));
  roadGeom.setAttribute('color', new THREE.Float32BufferAttribute(roadColors, 3));
  roadGeom.setIndex(roadIndices);

  const roadMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.8,
    metalness: 0.15,
  });

  const roadMesh = new THREE.Mesh(roadGeom, roadMat);
  roadMesh.receiveShadow = true;
  trackGroup.add(roadMesh);

  // ── 2. Neon Guardrail Ribbons ────────────────────────────────
  const leftRailCurve = new THREE.CatmullRomCurve3(leftRailPoints, true, 'centripetal');
  const rightRailCurve = new THREE.CatmullRomCurve3(rightRailPoints, true, 'centripetal');

  const railMat = new THREE.MeshBasicMaterial({ color: '#60a5fa' });
  const railBaseMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.7 });

  const leftRailGeom = new THREE.TubeGeometry(leftRailCurve, SAMPLES, 0.24, 6, true);
  const rightRailGeom = new THREE.TubeGeometry(rightRailCurve, SAMPLES, 0.24, 6, true);

  trackGroup.add(new THREE.Mesh(leftRailGeom, railMat));
  trackGroup.add(new THREE.Mesh(rightRailGeom, railMat));

  // Guardrail lower barrier plates (Dark carbon barrier under neon pipe)
  const leftBarrierGeom = new THREE.TubeGeometry(leftRailCurve, SAMPLES, 0.55, 4, true);
  const rightBarrierGeom = new THREE.TubeGeometry(rightRailCurve, SAMPLES, 0.55, 4, true);
  const leftBarrier = new THREE.Mesh(leftBarrierGeom, railBaseMat);
  const rightBarrier = new THREE.Mesh(rightBarrierGeom, railBaseMat);
  leftBarrier.position.y = -0.4;
  rightBarrier.position.y = -0.4;
  trackGroup.add(leftBarrier);
  trackGroup.add(rightBarrier);

  // ── 3. Centerline Dashed Laser Line ──────────────────────────
  const centerLineCurve = new THREE.CatmullRomCurve3(points, true, 'centripetal');
  const centerGeom = new THREE.TubeGeometry(centerLineCurve, SAMPLES, 0.1, 4, true);
  const centerMat = new THREE.MeshBasicMaterial({ color: '#1e293b' });
  trackGroup.add(new THREE.Mesh(centerGeom, centerMat));

  // ── 4. Cyber Ground Grid Horizon ─────────────────────────────
  const groundGeom = new THREE.PlaneGeometry(4200, 4200, 60, 60);
  const groundMat = new THREE.MeshBasicMaterial({
    color: '#030712',
    wireframe: true,
    transparent: true,
    opacity: 0.22,
  });
  const groundMesh = new THREE.Mesh(groundGeom, groundMat);
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.position.y = -8;
  trackGroup.add(groundMesh);

  // ── 5. Distant Cyber Metropolis Skyline (Safe Clearance) ─────
  buildMetropolisSkyline(sceneryGroup);

  // ── 6. Trackside Floodlights & Light Gantries ─────────────────
  buildTracksideLighting(sceneryGroup, points, frenetFrames, SAMPLES);

  // ── 7. Directional Turn Chevron Signs (>>>) ───────────────────
  buildTurnChevrons(sceneryGroup);

  // ── 8. Start/Finish Grand Prix Gantry & Pitwall ───────────────
  buildStartFinishInfrastructure(sceneryGroup, points[0], frenetFrames.normals[0], frenetFrames.binormals[0]);

  // ── 9. Ambient Cyber Dust Particles ───────────────────────────
  buildAmbientCyberParticles(sceneryGroup);

  // ── 10. Checkpoints & Cyber Arches ────────────────────────────
  const checkpoints: Checkpoint3D[] = [];

  for (let cpId = 0; cpId < TOTAL_CHECKPOINTS; cpId++) {
    const u = cpId / TOTAL_CHECKPOINTS;
    const pt = TRACK_CURVE.getPointAt(u);
    const tangent = TRACK_CURVE.getTangentAt(u).normalize();
    const binormal = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
    const normal = new THREE.Vector3(0, 1, 0);

    checkpoints.push({
      id: cpId,
      position: { x: pt.x, y: pt.y, z: pt.z },
      tangent: { x: tangent.x, y: tangent.y, z: tangent.z },
      normal: { x: normal.x, y: normal.y, z: normal.z },
      binormal: { x: binormal.x, y: binormal.y, z: binormal.z },
      trackDistance: u * TRACK_LENGTH,
    });

    const arch = buildCyberArch(pt, tangent, binormal, cpId === 0);
    checkpointsGroup.add(arch);
  }

  trackGroup.add(checkpointsGroup);

  return {
    trackGroup,
    checkpoints,
    checkpointsGroup,
    startGantry: checkpointsGroup.children[0] as THREE.Group,
  };
}

/**
 * Procedural Cyber Skyline of 50 distant skyscrapers.
 * Placed on an expansive outer perimeter with active track clearance checks
 * to strictly prevent any building from overlapping with the race track.
 */
function buildMetropolisSkyline(parent: THREE.Group) {
  const skylineGroup = new THREE.Group();

  const matTowerDark = new THREE.MeshStandardMaterial({
    color: '#0b1329',
    roughness: 0.6,
    metalness: 0.5,
  });

  const matTowerSlate = new THREE.MeshStandardMaterial({
    color: '#111827',
    roughness: 0.5,
    metalness: 0.6,
  });

  const matWindowGlow = new THREE.MeshBasicMaterial({
    color: '#60a5fa', // Blue accent windows
  });

  const matBeacon = new THREE.MeshBasicMaterial({
    color: '#93c5fd', // Top aviation beacon
  });

  // Sample points along track to test clearance
  const clearancePoints = TRACK_CURVE.getSpacedPoints(60);
  function isClearOfTrack(x: number, z: number, minDistance = 75): boolean {
    for (let i = 0; i < clearancePoints.length; i++) {
      const cp = clearancePoints[i];
      const dx = cp.x - x;
      const dz = cp.z - z;
      if (dx * dx + dz * dz < minDistance * minDistance) {
        return false;
      }
    }
    return true;
  }

  const TOWER_COUNT = 48;
  const centerX = 20;
  const centerZ = -340;

  for (let i = 0; i < TOWER_COUNT; i++) {
    const angle = (i / TOWER_COUNT) * Math.PI * 2;
    // Outer perimeter radius: 720m to 1100m (well outside the 470m-510m track boundary)
    const radius = 720 + (i % 6) * 65 + Math.sin(i * 2.3) * 50;
    const cx = centerX + Math.cos(angle) * radius;
    const cz = centerZ + Math.sin(angle) * radius;

    // Strict clearance verification
    if (!isClearOfTrack(cx, cz, 80)) continue;

    const width = 28 + ((i * 7) % 32);
    const depth = 28 + ((i * 11) % 32);
    const height = 90 + ((i * 19) % 160);

    const tower = new THREE.Group();
    tower.position.set(cx, height / 2 - 10, cz);

    // Main tower block
    const geom = new THREE.BoxGeometry(width, height, depth);
    const mesh = new THREE.Mesh(geom, i % 2 === 0 ? matTowerDark : matTowerSlate);
    tower.add(mesh);

    // Glowing window strips (Accent Blue)
    const windowStripGeom = new THREE.BoxGeometry(width * 1.01, 1.4, depth * 1.01);
    const bands = 4 + (i % 6);
    for (let b = 1; b <= bands; b++) {
      const bandMesh = new THREE.Mesh(windowStripGeom, matWindowGlow);
      bandMesh.position.y = -height / 2 + (b * height) / (bands + 1);
      tower.add(bandMesh);
    }

    // Top roof crown & spire for tall towers
    if (height > 130) {
      const spireHeight = 26 + (i % 18);
      const spireGeom = new THREE.CylinderGeometry(0.6, 2.8, spireHeight, 8);
      const spireMesh = new THREE.Mesh(spireGeom, matTowerSlate);
      spireMesh.position.y = height / 2 + spireHeight / 2;
      tower.add(spireMesh);

      // Flashing Beacon Tip
      const beaconGeom = new THREE.SphereGeometry(1.4, 8, 8);
      const beaconMesh = new THREE.Mesh(beaconGeom, matBeacon);
      beaconMesh.position.y = height / 2 + spireHeight + 0.8;
      tower.add(beaconMesh);
    }

    skylineGroup.add(tower);
  }

  parent.add(skylineGroup);
}

/**
 * Trackside floodlights spaced along the circuit.
 */
function buildTracksideLighting(
  parent: THREE.Group,
  points: THREE.Vector3[],
  frenet: { normals: THREE.Vector3[]; binormals: THREE.Vector3[] },
  totalSamples: number
) {
  const lightGroup = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.6 });
  const lampMat = new THREE.MeshBasicMaterial({ color: '#60a5fa' });

  for (let i = 0; i < totalSamples; i += 20) {
    const pt = points[i];
    const binormal = frenet.binormals[i];
    const side = (i / 20) % 2 === 0 ? 1 : -1;
    const polePos = new THREE.Vector3()
      .copy(pt)
      .addScaledVector(binormal, side * (ROAD_HALF_WIDTH + 3.8));

    const pole = new THREE.Group();
    pole.position.copy(polePos);

    const mastHeight = 12;
    const mastGeom = new THREE.CylinderGeometry(0.3, 0.45, mastHeight, 8);
    const mast = new THREE.Mesh(mastGeom, poleMat);
    mast.position.y = mastHeight / 2;
    pole.add(mast);

    const armGeom = new THREE.BoxGeometry(4.2, 0.3, 0.3);
    const arm = new THREE.Mesh(armGeom, poleMat);
    arm.position.set(-side * 1.8, mastHeight - 0.2, 0);
    pole.add(arm);

    const lampGeom = new THREE.BoxGeometry(2.2, 0.3, 0.8);
    const lamp = new THREE.Mesh(lampGeom, lampMat);
    lamp.position.set(-side * 3.2, mastHeight - 0.45, 0);
    pole.add(lamp);

    lightGroup.add(pole);
  }

  parent.add(lightGroup);
}

/**
 * Directional Turn Chevron Signs (>>>) positioned at critical apexes.
 */
function buildTurnChevrons(parent: THREE.Group) {
  const chevronsGroup = new THREE.Group();
  const matBoard = new THREE.MeshStandardMaterial({ color: '#0f172a' });
  const matArrow = new THREE.MeshBasicMaterial({ color: '#60a5fa' });

  // Strategic apex locations along the 29-point circuit
  const curveUs = [0.12, 0.22, 0.30, 0.42, 0.58, 0.64, 0.76, 0.90];

  curveUs.forEach((u) => {
    const pt = TRACK_CURVE.getPointAt(u);
    const tangent = TRACK_CURVE.getTangentAt(u).normalize();
    const binormal = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();

    const signPos = new THREE.Vector3().copy(pt).addScaledVector(binormal, ROAD_HALF_WIDTH + 3.0);
    signPos.y += 2.6;

    const boardGroup = new THREE.Group();
    boardGroup.position.copy(signPos);

    const angleY = Math.atan2(tangent.x, tangent.z);
    boardGroup.rotation.y = angleY + Math.PI / 2;

    const boardGeom = new THREE.BoxGeometry(9.5, 2.4, 0.4);
    const board = new THREE.Mesh(boardGeom, matBoard);
    boardGroup.add(board);

    for (let c = -1.5; c <= 1.5; c++) {
      const chevronGeom = new THREE.ConeGeometry(0.7, 1.4, 3);
      chevronGeom.rotateZ(-Math.PI / 2);
      const chevron = new THREE.Mesh(chevronGeom, matArrow);
      chevron.position.set(c * 2.2, 0, 0.25);
      boardGroup.add(chevron);
    }

    chevronsGroup.add(boardGroup);
  });

  parent.add(chevronsGroup);
}

/**
 * Start/Finish infrastructure: Paddock Pitwall & Race Starter Light Tree.
 */
function buildStartFinishInfrastructure(
  parent: THREE.Group,
  startPt: THREE.Vector3,
  normal: THREE.Vector3,
  binormal: THREE.Vector3
) {
  const infraGroup = new THREE.Group();
  const matWall = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.7 });
  const matAccent = new THREE.MeshBasicMaterial({ color: '#60a5fa' });

  const wallLength = 80;
  const wallGeom = new THREE.BoxGeometry(0.8, 2.2, wallLength);
  const wallMesh = new THREE.Mesh(wallGeom, matWall);
  wallMesh.position.copy(startPt).addScaledVector(binormal, -(ROAD_HALF_WIDTH + 2.5));
  wallMesh.position.y += 1.1;
  infraGroup.add(wallMesh);

  for (let p = -30; p <= 30; p += 15) {
    const antGeom = new THREE.CylinderGeometry(0.08, 0.08, 4.5, 6);
    const ant = new THREE.Mesh(antGeom, matAccent);
    ant.position.copy(wallMesh.position);
    ant.position.z += p;
    ant.position.y += 3.2;
    infraGroup.add(ant);
  }

  parent.add(infraGroup);
}

/**
 * Ambient floating cyber dust particles around the track.
 */
function buildAmbientCyberParticles(parent: THREE.Group) {
  const PARTICLE_COUNT = 320;
  const dustGeom = new THREE.BufferGeometry();
  const positions = new Float32Array(PARTICLE_COUNT * 3);

  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const u = Math.random();
    const pt = TRACK_CURVE.getPointAt(u);
    const spread = (Math.random() - 0.5) * 80;
    const height = 1 + Math.random() * 26;

    positions[i * 3 + 0] = pt.x + spread;
    positions[i * 3 + 1] = pt.y + height;
    positions[i * 3 + 2] = pt.z + (Math.random() - 0.5) * 80;
  }

  dustGeom.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const dustMat = new THREE.PointsMaterial({
    color: '#60a5fa',
    size: 0.65,
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
  });

  const dustPoints = new THREE.Points(dustGeom, dustMat);
  parent.add(dustPoints);
}

/**
 * Checkpoint Cyber Arch with glowing pillars and illuminated sector badge.
 */
function buildCyberArch(
  center: THREE.Vector3,
  tangent: THREE.Vector3,
  binormal: THREE.Vector3,
  isStartLine = false
): THREE.Group {
  const g = new THREE.Group();
  const height = isStartLine ? 10.5 : 8.5;
  const span = ROAD_HALF_WIDTH + 3.0;

  const colAccent = isStartLine ? '#60a5fa' : '#334155';
  const pillarMat = new THREE.MeshBasicMaterial({ color: colAccent });
  const beamMat = new THREE.MeshBasicMaterial({ color: isStartLine ? '#60a5fa' : '#1e293b' });
  const matSign = new THREE.MeshBasicMaterial({ color: isStartLine ? '#93c5fd' : '#60a5fa' });

  const pillarGeom = new THREE.BoxGeometry(0.9, height, 0.9);
  const leftPillar = new THREE.Mesh(pillarGeom, pillarMat);
  leftPillar.position.copy(center).addScaledVector(binormal, span).add(new THREE.Vector3(0, height / 2, 0));

  const rightPillar = new THREE.Mesh(pillarGeom, pillarMat);
  rightPillar.position.copy(center).addScaledVector(binormal, -span).add(new THREE.Vector3(0, height / 2, 0));

  const beamGeom = new THREE.BoxGeometry(span * 2 + 1.8, 1.0, 1.0);
  const beam = new THREE.Mesh(beamGeom, beamMat);
  beam.position.copy(center).add(new THREE.Vector3(0, height, 0));

  const signGeom = new THREE.BoxGeometry(7.5, 1.2, 0.3);
  const sign = new THREE.Mesh(signGeom, matSign);
  sign.position.copy(center).add(new THREE.Vector3(0, height - 1.0, 0));

  if (isStartLine) {
    for (let light = -2; light <= 2; light++) {
      const lightGeom = new THREE.SphereGeometry(0.42, 8, 8);
      const lightMesh = new THREE.Mesh(lightGeom, matSign);
      lightMesh.position.copy(center).add(new THREE.Vector3(0, height + 1.0, 0)).addScaledVector(binormal, light * 1.6);
      g.add(lightMesh);
    }
  }

  const angleY = Math.atan2(tangent.x, tangent.z);
  beam.rotation.y = angleY + Math.PI / 2;
  sign.rotation.y = angleY + Math.PI / 2;
  leftPillar.rotation.y = angleY;
  rightPillar.rotation.y = angleY;

  g.add(leftPillar);
  g.add(rightPillar);
  g.add(beam);
  g.add(sign);

  return g;
}

/**
 * Convert a 3D world position to nearest distance and parametric U on track curve
 */
export function getTrackProjectedState(pos: THREE.Vector3, lastU = 0): {
  u: number;
  lateralOffset: number; // Signed distance: -W (left) to +W (right)
  centerPoint: THREE.Vector3;
  tangent: THREE.Vector3;
} {
  let searchCenterU = lastU;

  // If initial or far away, perform quick coarse scan across entire circuit
  const testPt = TRACK_CURVE.getPointAt(lastU);
  if (testPt.distanceToSquared(pos) > 1200) {
    let globalBestDistSq = Infinity;
    const globalSteps = 50;
    for (let g = 0; g < globalSteps; g++) {
      const u = g / globalSteps;
      const pt = TRACK_CURVE.getPointAt(u);
      const d = pt.distanceToSquared(pos);
      if (d < globalBestDistSq) {
        globalBestDistSq = d;
        searchCenterU = u;
      }
    }
  }

  const searchRange = 0.06;
  const steps = 30;
  let bestU = searchCenterU;
  let minDistSq = Infinity;
  let bestCenter = new THREE.Vector3();

  for (let i = -steps / 2; i <= steps / 2; i++) {
    let testU = (searchCenterU + (i / steps) * searchRange) % 1.0;
    if (testU < 0) testU += 1.0;

    const pt = TRACK_CURVE.getPointAt(testU);
    const dSq = pt.distanceToSquared(pos);
    if (dSq < minDistSq) {
      minDistSq = dSq;
      bestU = testU;
      bestCenter = pt;
    }
  }

  const tangent = TRACK_CURVE.getTangentAt(bestU).normalize();
  const binormal = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
  const delta = new THREE.Vector3().subVectors(pos, bestCenter);
  const lateralOffset = delta.dot(binormal);

  return {
    u: bestU,
    lateralOffset,
    centerPoint: bestCenter,
    tangent,
  };
}
