/**
 * Cyber Tank — world creation and the per-frame simulation step.
 * Pure game logic over a mutable World: no React, no audio. Discrete outcomes are pushed to
 * `world.events`; the engine hook drains them into sounds, HUD syncs and status changes.
 * Entities are flagged `dead` and compacted once at the end of the step.
 * Helpers: combat.ts (damage, kills, blasts), ai.ts (units), boss.ts (bosses), hazards.ts (terrain).
 */

import { updateEnemies } from './ai';
import { bossShielded, createBoss, shardPosition, stunBoss, updateBoss } from './boss';
import {
  ACCENT,
  NEUTRAL,
  REWARD,
  WARD,
  addShake,
  burst,
  damageBoss,
  damageEnemy,
  damagePlayer,
  floatText,
  fuseCapacitor,
  maybeDrop,
  ring,
  spawnEnemy,
} from './combat';
import { BOSS_DEFS, CONFIG, POWERUP_LABEL } from './config';
import { updateGates, updateMines, updateStrikes } from './hazards';
import { buildSector } from './levels';
import { angleDiff, dist2, moveCircle, rotateToward, stepShell, tileAtPoint } from './physics';
import { TILE, type BossHud, type EnemyKind, type InputState, type PowerUpKind, type Vec2, type World } from './types';

const shardScratch: Vec2 = { x: 0, y: 0 };

// ── World lifecycle ───────────────────────────────────────────────────────────

export function createWorld(reducedMotion: boolean): World {
  const world: World = {
    sector: 1,
    sectorName: '',
    isBossSector: false,
    tiles: new Uint8Array(0),
    blockHp: new Uint8Array(0),
    gates: [],
    gatesClosed: false,
    gateTimer: 0,
    player: {
      x: 0,
      y: 0,
      radius: CONFIG.playerRadius,
      hull: CONFIG.maxHull,
      bodyAngle: -Math.PI / 2,
      turretAngle: -Math.PI / 2,
      heat: 0,
      overheated: false,
      fireCooldown: 0,
      invuln: 0,
      alive: true,
      respawnTimer: 0,
      hitFlash: 0,
    },
    spawn: { x: 0, y: 0 },
    portals: [],
    enemies: [],
    boss: null,
    shells: [],
    strikes: [],
    mines: [],
    warps: [],
    powerUps: [],
    nodes: [],
    particles: [],
    texts: [],
    rings: [],
    roster: [],
    spawnTimer: 0,
    maxAlive: 3,
    spawnInterval: 2,
    pathBudget: CONFIG.pathBudgetPerFrame,
    score: 0,
    lives: CONFIG.startLives,
    kills: 0,
    combo: 0,
    comboTimer: 0,
    maxCombo: 0,
    bossesDefeated: 0,
    sectorTime: 0,
    sectorKills: 0,
    damagedThisSector: false,
    bossBonus: 0,
    summary: null,
    overclock: 0,
    ricochet: 0,
    barrier: 0,
    scatter: 0,
    gameOverTimer: 0,
    finished: false,
    cleared: false,
    shake: 0,
    reducedMotion,
    time: 0,
    nextId: 1,
    events: [],
  };
  loadSector(world, 1);
  return world;
}

/** Load a sector's map and roster (or boss), keeping run stats (score, lives, kills). */
export function loadSector(world: World, sector: number): void {
  const bp = buildSector(sector);
  world.sector = sector;
  world.sectorName = bp.name;
  world.isBossSector = bp.boss !== null;
  world.tiles = bp.tiles;
  world.blockHp = bp.blockHp;
  world.gates = bp.gates;
  world.gatesClosed = false;
  world.gateTimer = CONFIG.gateOpenTime + 1;
  world.spawn = bp.playerSpawn;
  world.portals = bp.portals;
  world.nodes = bp.nodes.map((n) => ({ x: n.x, y: n.y, progress: 0, captured: false, contested: false }));
  world.roster = bp.roster;
  world.maxAlive = bp.maxAlive;
  world.spawnInterval = bp.spawnInterval;
  world.spawnTimer = 1.5;
  world.enemies = [];
  world.boss = null;
  world.shells = [];
  world.strikes = [];
  world.mines = [];
  world.warps = [];
  world.powerUps = [];
  world.texts = [];
  world.rings = [];
  world.sectorTime = 0;
  world.sectorKills = 0;
  world.damagedThisSector = false;
  world.bossBonus = 0;
  world.summary = null;
  world.overclock = 0;
  world.ricochet = 0;
  world.barrier = 0;
  world.scatter = 0;
  world.combo = 0;
  world.comboTimer = 0;
  world.cleared = false;
  world.time = 0;
  world.events = [];

  const p = world.player;
  p.x = bp.playerSpawn.x;
  p.y = bp.playerSpawn.y;
  p.bodyAngle = -Math.PI / 2;
  p.turretAngle = -Math.PI / 2;
  p.heat = 0;
  p.overheated = false;
  p.fireCooldown = 0;
  p.invuln = 1;
  p.alive = true;
  p.respawnTimer = 0;
  if (sector > 1) p.hull = Math.min(CONFIG.maxHull, p.hull + 1); // field repair between sectors

  if (bp.boss && bp.bossSpawn) {
    world.boss = createBoss(world, bp.boss, bp.bossSpawn, bp.bossAnchors);
    world.events.push({ type: 'bossIntro' });
  }
}

// ── Player ────────────────────────────────────────────────────────────────────

/** Coin continue after the last life: one more tank at the sector spawn, run stats kept. */
export function revivePlayer(world: World): void {
  world.lives = 1;
  world.finished = false;
  world.gameOverTimer = 0;
  respawnPlayer(world);
}

function respawnPlayer(world: World): void {
  const p = world.player;
  p.x = world.spawn.x;
  p.y = world.spawn.y;
  p.hull = CONFIG.maxHull;
  p.heat = 0;
  p.overheated = false;
  p.invuln = CONFIG.respawnInvuln;
  p.alive = true;
  for (const s of world.shells) {
    if (s.owner === 'enemy' && dist2(s, p) < 110 * 110) s.dead = true;
  }
  for (const m of world.mines) if (dist2(m, p) < 90 * 90) m.dead = true;
  ring(world, p.x, p.y, 60, ACCENT, 0.6);
}

function applyPowerUp(world: World, kind: PowerUpKind, x: number, y: number): void {
  const p = world.player;
  switch (kind) {
    case 'overclock':
      world.overclock = CONFIG.overclockDuration;
      break;
    case 'ricochet':
      world.ricochet = CONFIG.ricochetDuration;
      break;
    case 'barrier':
      world.barrier = CONFIG.barrierDuration;
      break;
    case 'scatter':
      world.scatter = CONFIG.scatterDuration;
      break;
    case 'repair':
      if (p.hull < CONFIG.maxHull) {
        p.hull = Math.min(CONFIG.maxHull, p.hull + 2);
      } else {
        world.score += CONFIG.repairOverflowPoints;
        floatText(world, `+${CONFIG.repairOverflowPoints}`, x, y - 16, REWARD);
      }
      break;
    case 'emp': {
      const r2 = CONFIG.empRadius * CONFIG.empRadius;
      for (const e of world.enemies) {
        if (!e.dead && dist2(e, p) < r2) {
          e.stun = CONFIG.empStun;
          e.chargeTimer = 0;
          e.state = 0; // Rams drop their lock, Phantoms re-materialize in place
        }
      }
      for (const s of world.shells) if (s.owner === 'enemy' && dist2(s, p) < r2) s.dead = true;
      for (const m of world.strikes) if (m.kind === 'mortar' && dist2(m, p) < r2) m.dead = true;
      for (const m of world.mines) if (dist2(m, p) < r2) m.dead = true;
      const b = world.boss;
      if (b && !b.dead) {
        const reach = CONFIG.empRadius + b.radius;
        if (dist2(b, p) < reach * reach) stunBoss(b);
      }
      ring(world, p.x, p.y, CONFIG.empRadius, ACCENT, 0.55);
      addShake(world, 5);
      break;
    }
  }
  floatText(world, POWERUP_LABEL[kind], x, y - 4, REWARD);
  burst(world, x, y, REWARD, 10, 120);
  world.events.push({ type: 'pickup', kind });
}

function pushPlayerShell(world: World, angle: number, bounces: number): void {
  if (world.shells.length >= CONFIG.maxShells) return;
  const p = world.player;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  world.shells.push({
    x: p.x + cos * (p.radius - 2),
    y: p.y + sin * (p.radius - 2),
    vx: cos * CONFIG.shellSpeed,
    vy: sin * CONFIG.shellSpeed,
    radius: CONFIG.shellRadius,
    bounces,
    owner: 'player',
    heavy: false,
    life: CONFIG.shellLife,
    dead: false,
  });
}

function updatePlayer(world: World, input: InputState, dt: number): void {
  const p = world.player;
  p.invuln = Math.max(0, p.invuln - dt);
  p.hitFlash = Math.max(0, p.hitFlash - dt);
  p.heat = Math.max(0, p.heat - CONFIG.heatDecay * dt);
  if (p.overheated && p.heat <= CONFIG.overheatRecover) p.overheated = false;
  p.fireCooldown -= dt;

  if (!p.alive) {
    if (world.lives > 0) {
      p.respawnTimer -= dt;
      if (p.respawnTimer <= 0) respawnPlayer(world);
    }
    return;
  }

  // Movement (8-dir keys or analog stick), half speed on slow-fields
  let mx = Number.isFinite(input.moveX) ? input.moveX : 0;
  let my = Number.isFinite(input.moveY) ? input.moveY : 0;
  const mag = Math.hypot(mx, my);
  if (mag > 1) {
    mx /= mag;
    my /= mag;
  }
  if (mag > 0.1) {
    const terrain = tileAtPoint(world.tiles, p.x, p.y) === TILE.SLOW ? CONFIG.slowFieldFactor : 1;
    const speed = CONFIG.playerSpeed * terrain;
    moveCircle(world.tiles, p, mx * speed * dt, my * speed * dt);
    p.bodyAngle = rotateToward(p.bodyAngle, Math.atan2(my, mx), 10 * dt);
  }
  if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) {
    p.x = world.spawn.x;
    p.y = world.spawn.y;
  }

  if (input.aimAngle !== null && Number.isFinite(input.aimAngle)) {
    p.turretAngle = rotateToward(p.turretAngle, input.aimAngle, CONFIG.turretTurnRate * dt);
  }

  // Cannon: cooldown + heat. Overheating locks the cannon until heat drops to overheatRecover.
  if (input.firing && p.fireCooldown <= 0 && !p.overheated && world.shells.length < CONFIG.maxShells) {
    const overclocked = world.overclock > 0;
    const bounces = Math.min(CONFIG.maxBounces, CONFIG.baseBounces + (world.ricochet > 0 ? 1 : 0));
    pushPlayerShell(world, p.turretAngle, bounces);
    let heatFactor = overclocked ? CONFIG.overclockHeatFactor : 1;
    if (world.scatter > 0) {
      pushPlayerShell(world, p.turretAngle - CONFIG.scatterSpread, bounces);
      pushPlayerShell(world, p.turretAngle + CONFIG.scatterSpread, bounces);
      heatFactor *= CONFIG.scatterHeatFactor;
    }
    p.fireCooldown = overclocked ? CONFIG.overclockFireCooldown : CONFIG.fireCooldown;
    p.heat += CONFIG.heatPerShot * heatFactor;
    world.events.push({ type: 'fire', x: p.x });
    if (p.heat >= 100) {
      p.heat = 100;
      p.overheated = true;
      world.events.push({ type: 'overheat' });
    }
  }
}

// ── Spawning, shells, pickups, nodes ──────────────────────────────────────────

function updateSpawning(world: World, dt: number): void {
  world.spawnTimer -= dt;
  const alive = world.enemies.length + world.warps.length;
  if (world.spawnTimer > 0 || world.roster.length === 0 || alive >= world.maxAlive) return;
  world.spawnTimer = world.spawnInterval;
  // Prefer portals away from the player so units never materialize on top of them
  const p = world.player;
  const candidates = world.portals.filter((pt) => dist2(pt, p) > 140 * 140);
  const pool = candidates.length > 0 ? candidates : world.portals;
  if (pool.length === 0) return;
  const portal = pool[Math.floor(Math.random() * pool.length)];
  const kind = world.roster.shift() as EnemyKind;
  world.warps.push({
    x: portal.x,
    y: portal.y,
    kind,
    minion: false,
    timer: CONFIG.warpTime,
    maxTimer: CONFIG.warpTime,
    dead: false,
  });
  world.events.push({ type: 'warp', x: portal.x });
}

/** A player shell touched an enemy: shields / wards / phasing decide whether it lands. Returns true if consumed. */
function playerShellVsEnemies(world: World, sx: number, sy: number, sr: number): boolean {
  for (const e of world.enemies) {
    if (e.dead) continue;
    if (e.kind === 'phantom' && e.state === 1) continue; // phased out: shells pass through
    const r = e.radius + sr;
    const dx = sx - e.x;
    const dy = sy - e.y;
    if (dx * dx + dy * dy >= r * r) continue;
    if (e.kind === 'bulwark' && e.stun <= 0) {
      const incoming = Math.atan2(dy, dx);
      if (Math.abs(angleDiff(e.angle, incoming)) < CONFIG.bulwarkShieldArc) {
        burst(world, sx, sy, '#e2e8f0', 6, 140);
        world.events.push({ type: 'deflect', x: sx });
        return true;
      }
    }
    if (e.ward) {
      e.ward = null;
      e.wardBreak = CONFIG.wardBreak;
      burst(world, sx, sy, WARD, 7, 130);
      world.events.push({ type: 'wardBlock', x: sx });
      return true;
    }
    if (!damageEnemy(world, e, 1)) burst(world, sx, sy, '#fca5a5', 5, 110);
    return true;
  }
  return false;
}

/** A player shell vs the boss and its shield shards. Returns true if consumed. */
function playerShellVsBoss(world: World, sx: number, sy: number, sr: number): boolean {
  const b = world.boss;
  if (!b || b.dead || b.dying > 0) return false;
  for (let k = 0; k < b.shards; k++) {
    const s = shardPosition(b, k, shardScratch);
    const r = CONFIG.bossShardRadius + sr;
    if ((sx - s.x) * (sx - s.x) + (sy - s.y) * (sy - s.y) < r * r) {
      burst(world, sx, sy, '#e2e8f0', 5, 130);
      world.events.push({ type: 'deflect', x: sx });
      return true;
    }
  }
  const r = b.radius + sr;
  if ((sx - b.x) * (sx - b.x) + (sy - b.y) * (sy - b.y) >= r * r) return false;
  damageBoss(world, 1, sx, sy);
  return true;
}

function updateShells(world: World, dt: number): void {
  const p = world.player;
  for (const s of world.shells) {
    if (s.dead) continue;
    s.life -= dt;
    if (s.life <= 0) {
      s.dead = true;
      continue;
    }
    const res = stepShell(world.tiles, s, dt);
    if (!Number.isFinite(s.x) || !Number.isFinite(s.y)) {
      s.dead = true;
      continue;
    }
    if (res.type === 'expire') {
      s.dead = true;
      burst(world, s.x, s.y, NEUTRAL, 4, 90);
      continue;
    }
    if (res.type === 'ricochet') {
      burst(world, s.x, s.y, '#e2e8f0', 3, 80);
      world.events.push({ type: 'ricochet', x: s.x });
    } else if (res.type === 'block') {
      s.dead = true;
      const i = res.index;
      if (world.tiles[i] === TILE.CAPACITOR) {
        if (s.owner === 'player' && world.blockHp[i] > 0) world.score += CONFIG.blockPoints;
        fuseCapacitor(world, i, CONFIG.capacitorFuse);
        burst(world, s.x, s.y, REWARD, 4, 90);
        continue;
      }
      world.blockHp[i] = Math.max(0, world.blockHp[i] - 1);
      if (world.blockHp[i] === 0) {
        world.tiles[i] = TILE.FLOOR;
        burst(world, s.x, s.y, '#475569', 10, 140);
        world.events.push({ type: 'blockBreak', x: s.x });
        if (s.owner === 'player') {
          world.score += CONFIG.blockPoints;
          maybeDrop(world, s.x, s.y, CONFIG.dropChanceBlock);
        }
      } else {
        burst(world, s.x, s.y, '#334155', 4, 90);
        world.events.push({ type: 'blockHit', x: s.x });
      }
      continue;
    }

    if (s.owner === 'player') {
      if (playerShellVsEnemies(world, s.x, s.y, s.radius) || playerShellVsBoss(world, s.x, s.y, s.radius)) {
        s.dead = true;
        continue;
      }
      // Shooting a mine defuses it
      const mr = CONFIG.mineRadius + s.radius + 2;
      for (const m of world.mines) {
        if (m.dead || dist2(m, s) >= mr * mr) continue;
        m.dead = true;
        s.dead = true;
        burst(world, m.x, m.y, NEUTRAL, 6, 100);
        world.events.push({ type: 'blockHit', x: m.x });
        break;
      }
    } else if (p.alive) {
      const r = p.radius + s.radius;
      if (dist2(s, p) < r * r) {
        s.dead = true;
        damagePlayer(world); // handles barrier + invulnerability
      }
    }
  }

  // Shell-vs-shell: a player shell cancels a regular enemy shell (no points, just a spark).
  // Heavy boss rounds cannot be shot down, so they never soak up the player's fire either.
  for (const a of world.shells) {
    if (a.dead || a.owner !== 'player') continue;
    for (const b of world.shells) {
      if (b.dead || b.owner !== 'enemy' || b.heavy) continue;
      if (dist2(a, b) < 49) {
        a.dead = true;
        b.dead = true;
        burst(world, a.x, a.y, '#e2e8f0', 5, 100);
        break;
      }
    }
  }
}

function updateWarpsAndPickups(world: World, dt: number): void {
  const p = world.player;
  for (const w of world.warps) {
    if (w.dead) continue;
    w.timer -= dt;
    if (w.timer > 0) continue;
    if (world.enemies.length >= CONFIG.maxEnemies) {
      w.timer = 0.2; // arena full: hold the unit in the portal
      continue;
    }
    w.dead = true;
    spawnEnemy(world, w.kind, w.x, w.y, w.minion);
  }

  const pickR = CONFIG.pickupRadius + p.radius;
  for (const u of world.powerUps) {
    if (u.dead) continue;
    u.life -= dt;
    if (u.life <= 0) {
      u.dead = true;
      continue;
    }
    if (p.alive && dist2(u, p) < pickR * pickR) {
      u.dead = true;
      applyPowerUp(world, u.kind, u.x, u.y);
    }
  }
}

function updateNodes(world: World, dt: number): void {
  const p = world.player;
  const capR2 = CONFIG.nodeRadius * CONFIG.nodeRadius;
  const contestR2 = CONFIG.nodeContestRadius * CONFIG.nodeContestRadius;
  for (const n of world.nodes) {
    if (n.captured) continue;
    n.contested = world.enemies.some((e) => !e.dead && dist2(e, n) < contestR2);
    const onNode = p.alive && dist2(p, n) < capR2;
    if (onNode && !n.contested) {
      n.progress += dt / CONFIG.nodeCaptureTime;
      if (n.progress >= 1) {
        n.progress = 1;
        n.captured = true;
        world.score += CONFIG.nodePoints;
        floatText(world, `UPLINK +${CONFIG.nodePoints}`, n.x, n.y - 20);
        ring(world, n.x, n.y, 56, ACCENT, 0.6);
        world.events.push({ type: 'nodeCapture' });
      }
    } else if (!onNode) {
      n.progress = Math.max(0, n.progress - CONFIG.nodeDrainRate * dt);
    }
  }
}

function checkSectorClear(world: World): void {
  if (world.cleared || !world.player.alive) return;
  if (world.roster.length > 0 || world.warps.length > 0 || world.enemies.length > 0) return;
  if (world.boss !== null) return;
  if (world.nodes.some((n) => !n.captured)) return;
  const sector = world.sector;
  const clearBonus = Math.min(CONFIG.clearBonusMax, CONFIG.clearBonusPerSector * sector);
  const par = CONFIG.parSecondsBase + CONFIG.parSecondsPerSector * sector;
  const timeBonus = Math.max(
    0,
    Math.min(CONFIG.timeBonusMax, Math.round(par - world.sectorTime) * CONFIG.timeBonusPerSecond),
  );
  const noDamageBonus = world.damagedThisSector ? 0 : CONFIG.noDamageBonus;
  world.score += clearBonus + timeBonus + noDamageBonus;
  world.summary = {
    sector,
    kills: world.sectorKills,
    seconds: Math.round(world.sectorTime),
    clearBonus,
    timeBonus,
    noDamageBonus,
    bossBonus: world.bossBonus,
  };
  world.cleared = true;
  world.shells = [];
  world.strikes = []; // pending fuses would freeze under the summary card (stepWorld halts here)
  world.mines = [];
  world.events.push({ type: 'sectorClear' });
}

/** Advance the world by dt seconds (already clamped by the caller). */
export function stepWorld(world: World, input: InputState, dt: number): void {
  world.time += dt;
  world.sectorTime += dt;
  world.pathBudget = CONFIG.pathBudgetPerFrame;
  world.overclock = Math.max(0, world.overclock - dt);
  world.ricochet = Math.max(0, world.ricochet - dt);
  world.barrier = Math.max(0, world.barrier - dt);
  world.scatter = Math.max(0, world.scatter - dt);
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) world.combo = 0;
  }

  if (world.gameOverTimer > 0) {
    world.gameOverTimer -= dt;
    if (world.gameOverTimer <= 0 && !world.finished) {
      world.finished = true;
      world.events.push({ type: 'gameOver' });
    }
  }

  updateGates(world, dt);
  updatePlayer(world, input, dt);
  updateSpawning(world, dt);
  updateEnemies(world, dt);
  updateBoss(world, dt);
  updateShells(world, dt);
  updateStrikes(world, dt);
  updateMines(world, dt);
  updateWarpsAndPickups(world, dt);
  updateNodes(world, dt);

  // Compact once per frame
  world.enemies = world.enemies.filter((e) => !e.dead);
  world.shells = world.shells.filter((s) => !s.dead);
  world.strikes = world.strikes.filter((m) => !m.dead);
  world.mines = world.mines.filter((m) => !m.dead);
  world.warps = world.warps.filter((w) => !w.dead);
  world.powerUps = world.powerUps.filter((u) => !u.dead);

  checkSectorClear(world);
}

/** Cosmetic effects keep animating on the clear / game-over screens. */
export function updateFx(world: World, dt: number): void {
  const drag = Math.max(0, 1 - 3 * dt);
  for (const pt of world.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= drag;
    pt.vy *= drag;
    pt.life -= dt;
  }
  world.particles = world.particles.filter((pt) => pt.life > 0);
  for (const t of world.texts) {
    t.y -= 28 * dt;
    t.life -= dt;
  }
  world.texts = world.texts.filter((t) => t.life > 0);
  for (const r of world.rings) r.life -= dt;
  world.rings = world.rings.filter((r) => r.life > 0);
  world.shake = Math.max(0, world.shake - 40 * dt);
}

export function hostilesLeft(world: World): number {
  return world.roster.length + world.warps.length + world.enemies.length + (world.boss ? 1 : 0);
}

/** Boss snapshot for the HUD (allocates; called only from the throttled HUD sync). */
export function bossHud(world: World): BossHud | null {
  const b = world.boss;
  if (!b) return null;
  let state: BossHud['state'] = 'fighting';
  if (b.dying > 0 || b.hp <= 0) state = 'destroyed';
  else if (b.intro > 0) state = 'intro';
  else if (bossShielded(b)) state = 'shifting';
  return {
    name: b.name,
    subtitle: b.subtitle,
    hp: Math.max(0, b.hp),
    maxHp: b.maxHp,
    phase: b.phase,
    phases: b.phases,
    thresholds: BOSS_DEFS[b.kind].thresholds,
    state,
  };
}
