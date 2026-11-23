/**
 * Cyber Tank — shared combat helpers used by the AI, the bosses, hazards and the main step:
 * effects (particles, rings, texts, shake), spawning, damage, kills, blasts and boss phase logic.
 * Pure game logic over the mutable World; never splices arrays (entities are flagged `dead`).
 */

import {
  BOSS_DEFS,
  CONFIG,
  COLS,
  ENEMY_STATS,
  ROWS,
  TILE_SIZE,
  comboMultiplier,
  cycleOf,
  fireRamp,
  sectorMultiplier,
  speedRamp,
} from './config';
import { TILE, type Boss, type Enemy, type EnemyKind, type PowerUpKind, type World } from './types';

export const ACCENT = '#60a5fa';
export const DANGER = '#f87171';
export const REWARD = '#fbbf24';
export const NEUTRAL = '#94a3b8';
export const WARD = '#2dd4bf';

// ── Effects ───────────────────────────────────────────────────────────────────

export function burst(world: World, x: number, y: number, color: string, count: number, speed = 160): void {
  const wanted = world.reducedMotion ? Math.ceil(count / 2) : count;
  const room = Math.max(0, CONFIG.maxParticles - world.particles.length);
  for (let i = 0; i < Math.min(wanted, room); i++) {
    const angle = Math.random() * Math.PI * 2;
    const v = speed * (0.35 + Math.random() * 0.75);
    const life = 0.3 + Math.random() * 0.35;
    world.particles.push({
      x,
      y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v,
      life,
      maxLife: life,
      size: 1.5 + Math.random() * 2.5,
      color,
    });
  }
}

export function floatText(world: World, text: string, x: number, y: number, color = ACCENT, life = 0.9): void {
  if (world.texts.length > 24) return;
  world.texts.push({ text, x, y, life, maxLife: life, color });
}

export function ring(world: World, x: number, y: number, radius: number, color: string, life = 0.5): void {
  if (world.rings.length > 40) return;
  world.rings.push({ x, y, radius, color, life, maxLife: life });
}

export function addShake(world: World, amount: number): void {
  if (!world.reducedMotion) world.shake = Math.max(world.shake, amount);
}

export function round5(n: number): number {
  return Math.round(n / 5) * 5;
}

// ── Spawning & shells ─────────────────────────────────────────────────────────

export function spawnEnemy(world: World, kind: EnemyKind, x: number, y: number, minion = false): Enemy | null {
  if (world.enemies.length >= CONFIG.maxEnemies) return null;
  const stats = ENEMY_STATS[kind];
  const facing = Math.atan2(world.player.y - y, world.player.x - x);
  const hp = stats.hp + (kind === 'skitter' ? 0 : Math.min(CONFIG.loopHpBonusMax, cycleOf(world.sector)));
  const enemy: Enemy = {
    id: world.nextId++,
    kind,
    x,
    y,
    hp,
    maxHp: hp,
    radius: stats.radius,
    speed: stats.speed * speedRamp(world.sector),
    angle: facing,
    turretAngle: facing,
    fireTimer: stats.fireCooldown * fireRamp(world.sector) * (0.6 + Math.random() * 0.5),
    chargeTimer: 0,
    stun: 0,
    hitFlash: 0,
    dirX: 0,
    dirY: 1,
    wanderTimer: 0,
    path: [],
    pathTimer: Math.random() * 0.3,
    settled: false,
    state: 0,
    stateTimer: kind === 'phantom' ? CONFIG.phantomVisibleTime * (0.5 + Math.random() * 0.4) : 0,
    targetX: x,
    targetY: y,
    minion,
    ward: null,
    wardBreak: 0,
    dead: false,
  };
  world.enemies.push(enemy);
  return enemy;
}

/** Fire an enemy shell from a hull of the given radius centred on (x, y). Boss rounds are `heavy`. */
export function fireEnemyShell(
  world: World,
  x: number,
  y: number,
  hullRadius: number,
  angle: number,
  speed: number,
  heavy = false,
): void {
  if (world.shells.length >= CONFIG.maxShells) return;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  world.shells.push({
    x: x + cos * (hullRadius - 2),
    y: y + sin * (hullRadius - 2),
    vx: cos * speed,
    vy: sin * speed,
    radius: heavy ? CONFIG.heavyShellRadius : CONFIG.shellRadius,
    bounces: 0,
    owner: 'enemy',
    heavy,
    life: CONFIG.shellLife,
    dead: false,
  });
  world.events.push({ type: 'enemyFire', x });
}

// ── Power-ups ─────────────────────────────────────────────────────────────────

function pickPowerUp(world: World): PowerUpKind {
  const repairWeight = world.player.hull < CONFIG.maxHull ? 35 : 15;
  const table: [PowerUpKind, number][] = [
    ['overclock', 26],
    ['ricochet', 20],
    ['repair', repairWeight],
    ['emp', 18],
    ['barrier', 14],
    ['scatter', 16],
  ];
  const total = table.reduce((s, [, w]) => s + w, 0);
  let roll = Math.random() * total;
  for (const [kind, w] of table) {
    roll -= w;
    if (roll <= 0) return kind;
  }
  return 'overclock';
}

export function maybeDrop(world: World, x: number, y: number, chance: number, forced?: PowerUpKind): void {
  if (world.powerUps.length >= CONFIG.maxPowerUps || Math.random() >= chance) return;
  // Keep drops inside the arena so they can always be collected
  const cx = Math.max(TILE_SIZE / 2, Math.min(COLS * TILE_SIZE - TILE_SIZE / 2, x));
  const cy = Math.max(TILE_SIZE / 2, Math.min(ROWS * TILE_SIZE - TILE_SIZE / 2, y));
  world.powerUps.push({ x: cx, y: cy, kind: forced ?? pickPowerUp(world), life: CONFIG.powerUpLife, dead: false });
}

// ── Damage & kills ────────────────────────────────────────────────────────────

export function killEnemy(world: World, e: Enemy): void {
  if (e.dead) return;
  e.dead = true;
  world.combo = world.comboTimer > 0 ? world.combo + 1 : 1;
  world.comboTimer = CONFIG.comboWindow;
  world.maxCombo = Math.max(world.maxCombo, world.combo);
  const mult = comboMultiplier(world.combo);
  const stats = ENEMY_STATS[e.kind];
  const base = stats.points * (e.minion ? CONFIG.minionPointsFactor : 1);
  const points = round5(base * mult * sectorMultiplier(world.sector));
  world.score += points;
  world.kills += 1;
  world.sectorKills += 1;
  floatText(world, world.combo > 1 ? `+${points} x${mult.toFixed(2)}` : `+${points}`, e.x, e.y - 12);
  burst(world, e.x, e.y, DANGER, 14, 200);
  burst(world, e.x, e.y, NEUTRAL, 8, 120);
  addShake(world, stats.heavy ? 6 : 4);
  world.events.push({ type: 'kill', x: e.x, combo: world.combo });

  if (e.kind === 'splitter') {
    // Breaks into Skitter shards; they hesitate briefly so the split itself is the telegraph
    const away = Math.atan2(e.y - world.player.y, e.x - world.player.x);
    for (let i = 0; i < CONFIG.splitterShards; i++) {
      const a = away + (i === 0 ? 1.3 : -1.3);
      const shard = spawnEnemy(world, 'skitter', e.x + Math.cos(a) * 10, e.y + Math.sin(a) * 10, true);
      if (shard) {
        shard.stun = 0.45;
        shard.fireTimer = Math.max(shard.fireTimer, 1.2);
      }
    }
    ring(world, e.x, e.y, 30, '#a78bfa', 0.35);
    world.events.push({ type: 'split', x: e.x });
  }

  const chance = stats.heavy ? CONFIG.dropChanceHeavyKill : CONFIG.dropChanceKill;
  maybeDrop(world, e.x, e.y, e.minion ? chance / 2 : chance);
}

/** Apply damage that bypasses shields (blasts). Returns true when the unit was destroyed. */
export function damageEnemy(world: World, e: Enemy, dmg: number): boolean {
  if (e.dead) return false;
  e.hp -= dmg;
  e.hitFlash = 0.12;
  if (e.hp <= 0) {
    killEnemy(world, e);
    return true;
  }
  world.events.push({ type: 'enemyHit', x: e.x });
  return false;
}

/** Remove a unit without awarding anything (Ram self-destruct, boss defeat cleanup). */
export function disintegrate(world: World, e: Enemy): void {
  if (e.dead) return;
  e.dead = true;
  burst(world, e.x, e.y, NEUTRAL, 10, 140);
}

export function damagePlayer(world: World): void {
  const p = world.player;
  if (!p.alive || p.invuln > 0) return;
  if (world.barrier > 0) {
    p.invuln = 0.25; // one blast never eats the barrier and the hull in the same frame
    burst(world, p.x, p.y, ACCENT, 6, 120);
    world.events.push({ type: 'shieldBlock' });
    return;
  }
  p.hull -= 1;
  p.invuln = CONFIG.hitInvuln;
  p.hitFlash = 0.25;
  world.damagedThisSector = true;
  addShake(world, 7);
  burst(world, p.x, p.y, DANGER, 10, 150);
  world.events.push({ type: 'playerHit' });
  if (p.hull > 0) return;

  p.alive = false;
  world.lives -= 1;
  world.combo = 0;
  world.comboTimer = 0;
  burst(world, p.x, p.y, ACCENT, 24, 240);
  addShake(world, 10);
  world.events.push({ type: 'lifeLost' });
  if (world.lives <= 0) {
    world.gameOverTimer = CONFIG.gameOverDelay;
  } else {
    p.respawnTimer = CONFIG.respawnDelay;
  }
}

// ── Capacitors & blasts ───────────────────────────────────────────────────────

/** Light a capacitor's fuse (no-op if it is already burning or gone). */
export function fuseCapacitor(world: World, index: number, delay: number): void {
  if (world.tiles[index] !== TILE.CAPACITOR || world.blockHp[index] === 0) return;
  world.blockHp[index] = 0;
  const tx = index % COLS;
  const ty = (index - tx) / COLS;
  const x = tx * TILE_SIZE + TILE_SIZE / 2;
  const y = ty * TILE_SIZE + TILE_SIZE / 2;
  world.strikes.push({
    kind: 'capacitor',
    tile: index,
    x,
    y,
    fromX: x,
    fromY: y,
    timer: delay,
    maxTimer: delay,
    radius: CONFIG.capacitorBlastRadius,
    dead: false,
  });
  world.events.push({ type: 'fuse', x });
}

/**
 * Area blast. Hurts units (bypassing shields), the boss and/or the player, pops mines and chains
 * into nearby capacitors.
 */
export function explode(
  world: World,
  x: number,
  y: number,
  radius: number,
  enemyDamage: number,
  bossDamage: number,
  hurtsPlayer: boolean,
): void {
  burst(world, x, y, DANGER, 18, 210);
  burst(world, x, y, REWARD, 6, 150);
  ring(world, x, y, radius, DANGER, 0.35);
  addShake(world, radius >= 50 ? 8 : 5);
  world.events.push({ type: 'blast', x, big: radius >= 50 });

  if (enemyDamage > 0) {
    const n = world.enemies.length; // shards spawned by this blast are not hit by it
    for (let i = 0; i < n; i++) {
      const e = world.enemies[i];
      if (e.dead || (e.kind === 'phantom' && e.state === 1)) continue;
      const r = radius + e.radius;
      const dx = e.x - x;
      const dy = e.y - y;
      if (dx * dx + dy * dy < r * r) damageEnemy(world, e, enemyDamage);
    }
  }
  const b = world.boss;
  if (bossDamage > 0 && b && !b.dead) {
    const r = radius + b.radius;
    const dx = b.x - x;
    const dy = b.y - y;
    if (dx * dx + dy * dy < r * r) damageBoss(world, bossDamage, b.x, b.y);
  }
  const p = world.player;
  if (hurtsPlayer && p.alive) {
    const r = radius + p.radius * 0.5;
    const dx = p.x - x;
    const dy = p.y - y;
    if (dx * dx + dy * dy < r * r) damagePlayer(world);
  }
  const r2 = radius * radius;
  for (const m of world.mines) {
    if (m.dead) continue;
    const dx = m.x - x;
    const dy = m.y - y;
    if (dx * dx + dy * dy < r2) {
      m.dead = true;
      burst(world, m.x, m.y, DANGER, 5, 100);
    }
  }
  // Chain into capacitors whose centre lies inside the blast
  const minTx = Math.max(0, Math.floor((x - radius) / TILE_SIZE));
  const maxTx = Math.min(COLS - 1, Math.floor((x + radius) / TILE_SIZE));
  const minTy = Math.max(0, Math.floor((y - radius) / TILE_SIZE));
  const maxTy = Math.min(ROWS - 1, Math.floor((y + radius) / TILE_SIZE));
  for (let ty = minTy; ty <= maxTy; ty++) {
    for (let tx = minTx; tx <= maxTx; tx++) {
      const i = ty * COLS + tx;
      if (world.tiles[i] !== TILE.CAPACITOR || world.blockHp[i] === 0) continue;
      const cx = tx * TILE_SIZE + TILE_SIZE / 2 - x;
      const cy = ty * TILE_SIZE + TILE_SIZE / 2 - y;
      if (cx * cx + cy * cy < (radius + TILE_SIZE / 2) * (radius + TILE_SIZE / 2)) {
        fuseCapacitor(world, i, CONFIG.capacitorChainDelay);
      }
    }
  }
}

// ── Boss damage, phases, defeat ───────────────────────────────────────────────

function phaseFor(boss: Boss): number {
  const frac = boss.hp / boss.maxHp;
  let phase = 1;
  for (const t of BOSS_DEFS[boss.kind].thresholds) if (frac <= t) phase += 1;
  return phase;
}

function shiftPhase(world: World, b: Boss, phase: number): void {
  const def = BOSS_DEFS[b.kind];
  b.phase = phase;
  b.shift = CONFIG.bossShiftTime;
  b.step = null;
  b.windup = 0;
  b.active = 0;
  b.shotsLeft = 0;
  b.cooldown = 0.6;
  b.scriptIndex = 0;
  b.shards = def.shards[phase - 1] ?? 0;
  b.speed = def.speeds[phase - 1] ?? 0;
  // Fair reset: the shockwave wipes hostile shells and pending mortar rounds
  for (const s of world.shells) if (s.owner === 'enemy') s.dead = true;
  for (const m of world.strikes) if (m.kind === 'mortar') m.dead = true;
  ring(world, b.x, b.y, 140, DANGER, 0.7);
  burst(world, b.x, b.y, DANGER, 24, 240);
  addShake(world, 9);
  floatText(world, `PHASE ${phase}`, b.x, b.y - b.radius - 14, DANGER, 1.4);
  world.events.push({ type: 'bossPhase', phase });
  // A supply drop between the boss and the player rewards breaking the phase
  const p = world.player;
  const a = Math.atan2(p.y - b.y, p.x - b.x);
  maybeDrop(world, b.x + Math.cos(a) * (b.radius + 50), b.y + Math.sin(a) * (b.radius + 50), 1);
}

function defeatBoss(world: World, b: Boss): void {
  const def = BOSS_DEFS[b.kind];
  const points = round5(def.points * sectorMultiplier(world.sector));
  b.hp = 0;
  b.dying = CONFIG.bossDeathTime;
  b.step = null;
  b.windup = 0;
  b.active = 0;
  world.score += points;
  world.bossBonus += points;
  world.kills += 1;
  world.sectorKills += 1;
  world.bossesDefeated += 1;
  // The arena powers down: adds, warps, hostile shells, rounds and mines vanish (no extra points)
  for (const e of world.enemies) disintegrate(world, e);
  for (const w of world.warps) w.dead = true;
  world.roster = [];
  for (const s of world.shells) if (s.owner === 'enemy') s.dead = true;
  for (const m of world.strikes) if (m.kind === 'mortar') m.dead = true;
  for (const m of world.mines) m.dead = true;
  floatText(world, `${def.name} DOWN +${points.toLocaleString('en-US')}`, b.x, b.y - b.radius - 16, REWARD, 2);
  burst(world, b.x, b.y, DANGER, 30, 260);
  burst(world, b.x, b.y, REWARD, 16, 200);
  addShake(world, 12);
  world.events.push({ type: 'bossDefeat' });
}

/** Damage the boss (ignored during the intro, phase shifts and the destruction sequence). */
export function damageBoss(world: World, dmg: number, x: number, y: number): void {
  const b = world.boss;
  if (!b || b.dead || b.dying > 0) return;
  if (b.intro > 0 || b.shift > 0) {
    burst(world, x, y, '#e2e8f0', 4, 120);
    world.events.push({ type: 'deflect', x });
    return;
  }
  b.hp -= dmg;
  b.hitFlash = 0.1;
  burst(world, x, y, '#fca5a5', 4, 110);
  world.events.push({ type: 'bossHit', x });
  if (b.hp <= 0) {
    defeatBoss(world, b);
    return;
  }
  const phase = phaseFor(b);
  if (phase > b.phase) shiftPhase(world, b, phase);
}
