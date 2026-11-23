/**
 * Cyber Tank — enemy archetypes.
 *   Skitter   fast hover drone, 1 HP, wanders and snipes occasionally (ignores slow-fields)
 *   Bulwark   slow heavy unit with a frontal shield — flank it or bank a ricochet into its back
 *   Mortar    keeps its distance and lobs rounds; the target ring is telegraphed before impact
 *   Hunter    pathfinds toward the player, stops and charges a visible aim line before firing
 *   Ram       locks on (chevrons + lane line), then dashes; dodge it and it crashes into a wall, dazed
 *   Sapper    no cannon; seeds proximity mines that arm visibly and blink on a short fuse when triggered
 *   Splitter  mid-range twin-shot unit that breaks into two Skitter shards when destroyed
 *   Warden    unarmed support; tethers a ward to up to three nearby units that absorbs one shell each
 *   Phantom   phases out (ghost marker shows where it will reappear), then charges an aim line and snipes
 * Mutates the World in place and pushes GameEvents; never splices arrays.
 */

import { CONFIG, COLS, ENEMY_STATS, ROWS, TILE_SIZE, fireRamp } from './config';
import { addShake, burst, explode, fireEnemyShell } from './combat';
import { dropMine, launchStrike } from './hazards';
import {
  angleDiff,
  dist2,
  findPath,
  hasLineOfSight,
  moveCircle,
  rotateToward,
  tileAtPoint,
  tileIndexAt,
} from './physics';
import { TILE, type Enemy, type World } from './types';

const DIRS_8: readonly [number, number][] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [Math.SQRT1_2, Math.SQRT1_2],
  [-Math.SQRT1_2, Math.SQRT1_2],
  [Math.SQRT1_2, -Math.SQRT1_2],
  [-Math.SQRT1_2, -Math.SQRT1_2],
];

function enemyCooldown(world: World, e: Enemy): number {
  return ENEMY_STATS[e.kind].fireCooldown * fireRamp(world.sector);
}

function terrainFactor(world: World, e: Enemy): number {
  if (e.kind === 'skitter') return 1; // hover drone
  return tileAtPoint(world.tiles, e.x, e.y) === TILE.SLOW ? CONFIG.slowFieldFactor : 1;
}

function pickWanderDirection(e: Enemy, towardX: number, towardY: number, bias = 0.4): void {
  if (Math.random() < bias) {
    const d = Math.hypot(towardX, towardY) || 1;
    e.dirX = towardX / d;
    e.dirY = towardY / d;
  } else {
    const [dx, dy] = DIRS_8[Math.floor(Math.random() * DIRS_8.length)];
    e.dirX = dx;
    e.dirY = dy;
  }
  e.wanderTimer = 0.8 + Math.random() * 0.8;
}

function wander(world: World, e: Enemy, dt: number, dx: number, dy: number, bias: number, turnRate = 8): void {
  e.wanderTimer -= dt;
  if (e.wanderTimer <= 0) pickWanderDirection(e, dx, dy, bias);
  const step = e.speed * terrainFactor(world, e) * dt;
  if (moveCircle(world.tiles, e, e.dirX * step, e.dirY * step)) e.wanderTimer = 0;
  e.angle = rotateToward(e.angle, Math.atan2(e.dirY, e.dirX), turnRate * dt);
}

/** BFS toward the player within the per-frame search budget, then step along the path. */
function chase(world: World, e: Enemy, dt: number, canTarget: boolean, dx: number, dy: number, d: number, stopAt: number): void {
  const p = world.player;
  e.pathTimer -= dt;
  if (e.pathTimer <= 0) {
    if (!canTarget) {
      e.path = [];
      e.pathTimer = 0.6;
    } else if (world.pathBudget > 0) {
      world.pathBudget -= 1;
      e.pathTimer = 0.55 + Math.random() * 0.15;
      e.path = findPath(world.tiles, tileIndexAt(e.x, e.y), tileIndexAt(p.x, p.y)) ?? [];
    } else {
      e.pathTimer = 0.03 + Math.random() * 0.05; // budget spent this frame: retry shortly
    }
  }

  let mx = 0;
  let my = 0;
  if (d <= stopAt) {
    // close enough: hold position
  } else if (e.path.length > 0) {
    const next = e.path[0];
    const tx = (next % COLS) * TILE_SIZE + TILE_SIZE / 2;
    const ty = Math.floor(next / COLS) * TILE_SIZE + TILE_SIZE / 2;
    const ddx = tx - e.x;
    const ddy = ty - e.y;
    const dd = Math.hypot(ddx, ddy);
    if (dd < 3) {
      e.path.shift();
    } else {
      mx = ddx / dd;
      my = ddy / dd;
    }
  } else {
    mx = dx / (d || 1);
    my = dy / (d || 1);
  }
  if (mx !== 0 || my !== 0) {
    const step = e.speed * terrainFactor(world, e) * dt;
    moveCircle(world.tiles, e, mx * step, my * step);
    e.angle = rotateToward(e.angle, Math.atan2(my, mx), 7 * dt);
  }
}

function canSeePlayer(world: World, e: Enemy): boolean {
  return hasLineOfSight(world.tiles, e.x, e.y, world.player.x, world.player.y);
}

// ── Original four ─────────────────────────────────────────────────────────────

function updateSkitter(world: World, e: Enemy, dt: number, canTarget: boolean, dx: number, dy: number, d: number) {
  wander(world, e, dt, dx, dy, 0.4);
  e.turretAngle = Math.atan2(dy, dx);
  if (canTarget && e.fireTimer <= 0 && d < 360 && canSeePlayer(world, e)) {
    fireEnemyShell(world, e.x, e.y, e.radius, e.turretAngle + (Math.random() - 0.5) * 0.24, CONFIG.enemyShellSpeed);
    e.fireTimer = enemyCooldown(world, e) * (0.85 + Math.random() * 0.35);
  }
}

function updateBulwark(world: World, e: Enemy, dt: number, canTarget: boolean, dx: number, dy: number, d: number) {
  const toPlayer = Math.atan2(dy, dx);
  e.angle = rotateToward(e.angle, toPlayer, 1.1 * dt);
  e.turretAngle = e.angle; // fixed forward cannon behind the shield
  const facing = Math.abs(angleDiff(e.angle, toPlayer));
  if (d > 150 && facing < 0.6) {
    const step = e.speed * terrainFactor(world, e) * dt;
    moveCircle(world.tiles, e, Math.cos(e.angle) * step, Math.sin(e.angle) * step);
  }
  if (canTarget && e.fireTimer <= 0 && facing < 0.25 && d < 380 && canSeePlayer(world, e)) {
    fireEnemyShell(world, e.x, e.y, e.radius, e.angle, CONFIG.enemyShellSpeed);
    e.fireTimer = enemyCooldown(world, e);
  }
}

function updateMortar(world: World, e: Enemy, dt: number, canTarget: boolean, dx: number, dy: number, d: number) {
  const p = world.player;
  if (!e.settled) {
    let mx = 0;
    let my = 0;
    if (d < 170) {
      mx = -dx / (d || 1);
      my = -dy / (d || 1);
    } else if (d > 300) {
      mx = dx / (d || 1);
      my = dy / (d || 1);
    } else {
      e.settled = true;
      e.wanderTimer = 4 + Math.random() * 2;
    }
    if (mx !== 0 || my !== 0) {
      const step = e.speed * terrainFactor(world, e) * dt;
      if (moveCircle(world.tiles, e, mx * step, my * step)) {
        e.settled = true; // cornered: deploy where it stands
        e.wanderTimer = 2.5;
      }
      e.angle = rotateToward(e.angle, Math.atan2(my, mx), 6 * dt);
    }
  } else {
    e.wanderTimer -= dt;
    if (e.wanderTimer <= 0 || d < 110) e.settled = false;
  }
  e.turretAngle = Math.atan2(dy, dx);
  if (canTarget && e.settled && e.fireTimer <= 0 && d < 380) {
    const x = p.x + (Math.random() - 0.5) * 24;
    const y = p.y + (Math.random() - 0.5) * 24;
    if (launchStrike(world, x, y, e.x, e.y, CONFIG.mortarFlightTime)) {
      world.events.push({ type: 'mortarLaunch', x: e.x });
    }
    e.fireTimer = enemyCooldown(world, e) * (0.9 + Math.random() * 0.3);
  }
}

function updateHunter(world: World, e: Enemy, dt: number, canTarget: boolean, dx: number, dy: number, d: number) {
  const toPlayer = Math.atan2(dy, dx);
  if (e.chargeTimer > 0) {
    // Telegraph: the aim line is drawn while charging; the turret tracks slowly so sidestepping works
    e.chargeTimer -= dt;
    e.turretAngle = rotateToward(e.turretAngle, toPlayer, 1.6 * dt);
    if (e.chargeTimer <= 0) {
      e.chargeTimer = 0;
      if (canTarget) fireEnemyShell(world, e.x, e.y, e.radius, e.turretAngle, CONFIG.hunterShellSpeed);
      e.fireTimer = enemyCooldown(world, e);
    }
    return;
  }
  e.turretAngle = rotateToward(e.turretAngle, toPlayer, 5 * dt);
  if (canTarget && e.fireTimer <= 0 && d < 320 && canSeePlayer(world, e)) {
    e.chargeTimer = CONFIG.hunterChargeTime;
    e.turretAngle = toPlayer;
    world.events.push({ type: 'charge', x: e.x });
    return;
  }
  chase(world, e, dt, canTarget, dx, dy, d, 60);
}

// ── New archetypes ────────────────────────────────────────────────────────────

function updateRam(world: World, e: Enemy, dt: number, canTarget: boolean, dx: number, dy: number, d: number) {
  const p = world.player;
  if (e.state === 2) {
    // Dash along the locked lane
    e.stateTimer -= dt;
    const step = CONFIG.ramDashSpeed * terrainFactor(world, e) * dt;
    const blocked = moveCircle(world.tiles, e, Math.cos(e.angle) * step, Math.sin(e.angle) * step);
    const reach = e.radius + p.radius + 2;
    if (p.alive && dist2(e, p) < reach * reach) {
      e.dead = true; // self-destructs on contact: no points
      explode(world, e.x, e.y, CONFIG.ramBlastRadius, 0, 0, true);
      return;
    }
    if (blocked) {
      e.state = 0;
      e.stun = CONFIG.ramCrashStun;
      e.fireTimer = enemyCooldown(world, e);
      burst(world, e.x, e.y, '#fb923c', 8, 130);
      addShake(world, 3);
      world.events.push({ type: 'ramCrash', x: e.x });
      return;
    }
    if (e.stateTimer <= 0) {
      e.state = 0;
      e.fireTimer = enemyCooldown(world, e);
    }
    return;
  }
  if (e.state === 1) {
    // Lock-on telegraph: the lane follows the player briefly, then freezes
    e.stateTimer -= dt;
    if (e.stateTimer > CONFIG.ramLockTime - CONFIG.ramTrackTime) {
      e.angle = rotateToward(e.angle, Math.atan2(dy, dx), 4 * dt);
    }
    e.turretAngle = e.angle;
    if (e.stateTimer <= 0) {
      if (canTarget) {
        e.state = 2;
        e.stateTimer = CONFIG.ramDashTime;
      } else {
        e.state = 0;
        e.fireTimer = 1;
      }
    }
    return;
  }
  e.turretAngle = e.angle;
  if (canTarget && e.fireTimer <= 0 && d < CONFIG.ramLockRange && canSeePlayer(world, e)) {
    e.state = 1;
    e.stateTimer = CONFIG.ramLockTime;
    e.angle = Math.atan2(dy, dx);
    world.events.push({ type: 'ramLock', x: e.x });
    return;
  }
  chase(world, e, dt, canTarget, dx, dy, d, 90);
}

function updateSapper(world: World, e: Enemy, dt: number, dx: number, dy: number, d: number) {
  wander(world, e, dt, dx, dy, 0.3, 6);
  e.turretAngle = e.angle;
  if (e.fireTimer > 0) return;
  const bx = e.x - Math.cos(e.angle) * (e.radius + 4);
  const by = e.y - Math.sin(e.angle) * (e.radius + 4);
  if (d > CONFIG.mineMinPlayerDist && dropMine(world, bx, by)) {
    world.events.push({ type: 'mineDrop', x: bx });
    e.fireTimer = enemyCooldown(world, e) * (0.9 + Math.random() * 0.3);
  } else {
    e.fireTimer = 0.5;
  }
}

function updateSplitter(world: World, e: Enemy, dt: number, canTarget: boolean, dx: number, dy: number, d: number) {
  const toPlayer = Math.atan2(dy, dx);
  e.turretAngle = rotateToward(e.turretAngle, toPlayer, 4 * dt);
  chase(world, e, dt, canTarget, dx, dy, d, 150);
  if (canTarget && e.fireTimer <= 0 && d < 340 && canSeePlayer(world, e)) {
    fireEnemyShell(world, e.x, e.y, e.radius, e.turretAngle - CONFIG.splitterSpread, CONFIG.enemyShellSpeed);
    fireEnemyShell(world, e.x, e.y, e.radius, e.turretAngle + CONFIG.splitterSpread, CONFIG.enemyShellSpeed);
    e.fireTimer = enemyCooldown(world, e) * (0.9 + Math.random() * 0.3);
  }
}

function updateWarden(world: World, e: Enemy, dt: number, dx: number, dy: number, d: number) {
  // Back off from the player, otherwise drift toward the nearest ally it can shield
  let tx = 0;
  let ty = 0;
  if (d < CONFIG.wardenKeepAway) {
    tx = -dx / (d || 1);
    ty = -dy / (d || 1);
  } else {
    let best = Infinity;
    for (const a of world.enemies) {
      if (a === e || a.dead || a.kind === 'warden') continue;
      const d2 = dist2(a, e);
      if (d2 < best) {
        best = d2;
        tx = a.x - e.x;
        ty = a.y - e.y;
      }
    }
    if (best < 60 * 60) {
      tx = 0;
      ty = 0;
    } else if (best < Infinity) {
      const m = Math.sqrt(best) || 1;
      tx /= m;
      ty /= m;
    }
  }
  if (tx !== 0 || ty !== 0) {
    const step = e.speed * terrainFactor(world, e) * dt;
    if (moveCircle(world.tiles, e, tx * step, ty * step)) wander(world, e, dt, dx, dy, 0);
    else e.angle = rotateToward(e.angle, Math.atan2(ty, tx), 5 * dt);
  } else {
    e.angle += dt * 0.8;
  }
  e.turretAngle = e.angle;
}

/** Random floor / slow-field tile 150–300 px from the player with a clear shot at it. */
function pickBlinkTarget(world: World, e: Enemy): boolean {
  const p = world.player;
  for (let attempt = 0; attempt < 10; attempt++) {
    const tx = 1 + Math.floor(Math.random() * (COLS - 2));
    const ty = 1 + Math.floor(Math.random() * (ROWS - 2));
    const tile = world.tiles[ty * COLS + tx];
    if (tile !== TILE.FLOOR && tile !== TILE.SLOW) continue; // never onto gates (they may close)
    const x = tx * TILE_SIZE + TILE_SIZE / 2;
    const y = ty * TILE_SIZE + TILE_SIZE / 2;
    const d2 = (x - p.x) * (x - p.x) + (y - p.y) * (y - p.y);
    if (d2 < 150 * 150 || d2 > 300 * 300) continue;
    if (!hasLineOfSight(world.tiles, x, y, p.x, p.y)) continue;
    e.targetX = x;
    e.targetY = y;
    return true;
  }
  return false;
}

function updatePhantom(world: World, e: Enemy, dt: number, canTarget: boolean, dx: number, dy: number, d: number) {
  const p = world.player;
  if (e.state === 1) {
    // Phasing: untouchable; the ghost marker at the destination is the telegraph
    e.stateTimer -= dt;
    if (e.stateTimer <= 0) {
      e.x = e.targetX;
      e.y = e.targetY;
      e.state = 2;
      e.chargeTimer = CONFIG.phantomAimTime;
      e.turretAngle = Math.atan2(p.y - e.y, p.x - e.x);
      world.events.push({ type: 'blink', x: e.x });
      world.events.push({ type: 'charge', x: e.x });
    }
    return;
  }
  if (e.state === 2) {
    e.chargeTimer -= dt;
    e.turretAngle = rotateToward(e.turretAngle, Math.atan2(dy, dx), 1.4 * dt);
    if (e.chargeTimer <= 0) {
      e.chargeTimer = 0;
      if (canTarget) fireEnemyShell(world, e.x, e.y, e.radius, e.turretAngle, CONFIG.phantomShellSpeed);
      e.state = 0;
      e.stateTimer = CONFIG.phantomVisibleTime; // vulnerable window
    }
    return;
  }
  wander(world, e, dt, dx, dy, 0.2, 5);
  e.turretAngle = rotateToward(e.turretAngle, Math.atan2(dy, dx), 4 * dt);
  e.stateTimer -= dt;
  if (e.stateTimer > 0 || !canTarget) return;
  if (pickBlinkTarget(world, e)) {
    e.state = 1;
    e.stateTimer = CONFIG.phantomPhaseTime;
    world.events.push({ type: 'blink', x: e.x });
  } else if (d < 360 && canSeePlayer(world, e)) {
    e.state = 2;
    e.chargeTimer = CONFIG.phantomAimTime;
    world.events.push({ type: 'charge', x: e.x });
  } else {
    e.stateTimer = 0.5;
  }
}

// ── Group behaviour ───────────────────────────────────────────────────────────

/** Recompute Warden links: each Warden shields up to CONFIG.wardLinks nearby non-Warden units. */
function updateWards(world: World, dt: number): void {
  let hasWarden = false;
  for (const e of world.enemies) {
    e.ward = null;
    if (e.wardBreak > 0) e.wardBreak -= dt;
    if (e.kind === 'warden' && !e.dead) hasWarden = true;
  }
  if (!hasWarden) return;
  const r2 = CONFIG.wardRadius * CONFIG.wardRadius;
  for (const w of world.enemies) {
    if (w.kind !== 'warden' || w.dead || w.stun > 0) continue;
    let links = 0;
    for (const a of world.enemies) {
      if (links >= CONFIG.wardLinks) break;
      if (a === w || a.dead || a.kind === 'warden' || a.ward || a.wardBreak > 0) continue;
      if (dist2(a, w) < r2) {
        a.ward = w;
        links += 1;
      }
    }
  }
}

/** Keep tanks from stacking on each other, the boss and the player. n <= 14, so O(n²) is fine. */
function separate(world: World): void {
  const list = world.enemies;
  const p = world.player;
  const b = world.boss && !world.boss.dead ? world.boss : null;
  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    if (a.dead) continue;
    for (let j = i + 1; j < list.length; j++) {
      const c = list[j];
      if (c.dead) continue;
      const dx = c.x - a.x;
      const dy = c.y - a.y;
      const min = a.radius + c.radius;
      const d2 = dx * dx + dy * dy;
      if (d2 >= min * min || d2 < 1e-6) continue;
      const d = Math.sqrt(d2);
      const push = (min - d) / 2;
      a.x -= (dx / d) * push;
      a.y -= (dy / d) * push;
      c.x += (dx / d) * push;
      c.y += (dy / d) * push;
    }
    if (p.alive) {
      const dx = p.x - a.x;
      const dy = p.y - a.y;
      const min = a.radius + p.radius;
      const d2 = dx * dx + dy * dy;
      if (d2 < min * min && d2 > 1e-6) {
        const d = Math.sqrt(d2);
        const push = min - d;
        // The player keeps its position; the enemy yields
        a.x -= (dx / d) * push;
        a.y -= (dy / d) * push;
      }
    }
    if (b) {
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      const min = a.radius + b.radius;
      const d2 = dx * dx + dy * dy;
      if (d2 < min * min && d2 > 1e-6) {
        const d = Math.sqrt(d2);
        a.x += (dx / d) * (min - d);
        a.y += (dy / d) * (min - d);
      }
    }
    moveCircle(world.tiles, a, 0, 0); // re-resolve walls after pushes
  }
  // The boss is immovable: it pushes the player out instead
  if (b && p.alive) {
    const dx = p.x - b.x;
    const dy = p.y - b.y;
    const min = b.radius + p.radius;
    const d2 = dx * dx + dy * dy;
    if (d2 < min * min && d2 > 1e-6) {
      const d = Math.sqrt(d2);
      p.x += (dx / d) * (min - d);
      p.y += (dy / d) * (min - d);
      moveCircle(world.tiles, p, 0, 0);
    }
  }
}

export function updateEnemies(world: World, dt: number): void {
  const p = world.player;
  const canTarget = p.alive;
  updateWards(world, dt);
  const n = world.enemies.length;
  for (let i = 0; i < n; i++) {
    const e = world.enemies[i];
    if (e.dead) continue;
    e.hitFlash = Math.max(0, e.hitFlash - dt);
    if (e.stun > 0) {
      e.stun -= dt;
      e.chargeTimer = 0;
      continue;
    }
    e.fireTimer -= dt;
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const d = Math.hypot(dx, dy);
    switch (e.kind) {
      case 'skitter':
        updateSkitter(world, e, dt, canTarget, dx, dy, d);
        break;
      case 'bulwark':
        updateBulwark(world, e, dt, canTarget, dx, dy, d);
        break;
      case 'mortar':
        updateMortar(world, e, dt, canTarget, dx, dy, d);
        break;
      case 'hunter':
        updateHunter(world, e, dt, canTarget, dx, dy, d);
        break;
      case 'ram':
        updateRam(world, e, dt, canTarget, dx, dy, d);
        break;
      case 'sapper':
        updateSapper(world, e, dt, dx, dy, d);
        break;
      case 'splitter':
        updateSplitter(world, e, dt, canTarget, dx, dy, d);
        break;
      case 'warden':
        updateWarden(world, e, dt, dx, dy, d);
        break;
      case 'phantom':
        updatePhantom(world, e, dt, canTarget, dx, dy, d);
        break;
    }
    if (!Number.isFinite(e.x) || !Number.isFinite(e.y)) e.dead = true; // NaN guard
  }
  separate(world);
}
