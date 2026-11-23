/**
 * Cyber Tank — boss behaviour. One boss per boss sector (every 4th), driven by a per-phase attack
 * script (config.ts BOSS_DEFS). Every attack has a wind-up telegraph that render.ts draws from
 * `boss.step` + `boss.windup`:
 *   fan      dashed lanes for each shell, aim tracks the player then freezes
 *   barrage  mortar target rings (same reading as the Mortar unit)
 *   spiral   pulsing ring around the hull, then rotating arms of slow shells
 *   lance    a single aim line, then a fast three-shell burst
 *   beam     thin tracking line that freezes, then a thick beam until the first solid tile
 *   summon   warp rings at the portals
 *   mines    mines arm visibly around the player
 *   blink    ghost outline at the destination anchor
 * Damage, phase shifts and defeat live in combat.ts (damageBoss).
 */

import { BOSS_DEFS, BOSS_WINDUP, CONFIG, V_HEIGHT, V_WIDTH, cycleOf } from './config';
import { DANGER, addShake, burst, damagePlayer, fireEnemyShell, ring } from './combat';
import { dropMine, launchStrike } from './hazards';
import { dist2, distToSegment2, moveCircle, rayEnd, rotateToward } from './physics';
import type { Boss, BossKind, BossStep, Vec2, World } from './types';

const FALLBACK_FAN: BossStep = { attack: 'fan', n: 5 };
const FALLBACK_LANCE: BossStep = { attack: 'lance' };
const FAN_STEP = 0.19; // rad between fan lanes
const TRACK_RATE: Partial<Record<BossStep['attack'], number>> = { fan: 2.2, lance: 1.3, beam: 0.9 };
const beamEnd: Vec2 = { x: 0, y: 0 };

export function createBoss(world: World, kind: BossKind, spawn: Vec2, anchors: Vec2[]): Boss {
  const def = BOSS_DEFS[kind];
  const loop = cycleOf(world.sector);
  const hp = Math.round(def.hp * (1 + CONFIG.bossHpPerLoop * loop));
  return {
    kind,
    name: def.name,
    subtitle: def.subtitle,
    x: spawn.x,
    y: spawn.y,
    hp,
    maxHp: hp,
    radius: def.radius,
    phase: 1,
    phases: def.thresholds.length + 1,
    speed: def.speeds[0] ?? 0,
    angle: Math.PI / 2,
    turretAngle: Math.PI / 2,
    aimAngle: Math.PI / 2,
    step: null,
    windup: 0,
    windupMax: 1,
    active: 0,
    emitTimer: 0,
    shotsLeft: 0,
    spin: 0,
    orbit: 0,
    shards: def.shards[0] ?? 0,
    cooldown: 1,
    cooldownScale: Math.max(CONFIG.bossCooldownMin, 1 - CONFIG.bossCooldownPerLoop * loop),
    scriptIndex: 0,
    homeY: spawn.y,
    anchors: anchors.length > 0 ? anchors : [spawn],
    anchorIndex: 0,
    targetX: spawn.x,
    targetY: spawn.y,
    intro: CONFIG.bossIntroTime,
    shift: 0,
    dying: 0,
    hitFlash: 0,
    stun: 0,
    dead: false,
  };
}

/** Position of shield shard k (Prism). Writes into `out`. */
export function shardPosition(b: Boss, k: number, out: Vec2): Vec2 {
  const a = b.orbit + (k / Math.max(1, b.shards)) * Math.PI * 2;
  const r = b.radius + CONFIG.bossShardOrbit;
  out.x = b.x + Math.cos(a) * r;
  out.y = b.y + Math.sin(a) * r;
  return out;
}

/** True while the boss is untouchable (intro, phase shift, destruction). */
export function bossShielded(b: Boss): boolean {
  return b.intro > 0 || b.shift > 0 || b.dying > 0;
}

function clampToArena(v: Vec2): void {
  v.x = Math.max(24, Math.min(V_WIDTH - 24, v.x));
  v.y = Math.max(24, Math.min(V_HEIGHT - 24, v.y));
}

function chooseBlinkAnchor(world: World, b: Boss): boolean {
  const p = world.player;
  let pick = -1;
  let pickScore = -Infinity;
  for (let i = 0; i < b.anchors.length; i++) {
    if (i === b.anchorIndex) continue;
    const a = b.anchors[i];
    const d = Math.sqrt(dist2(a, p));
    if (d < 150) continue; // never re-materialize on top of the player
    const score = Math.random() * 120 + Math.min(d, 320);
    if (score > pickScore) {
      pickScore = score;
      pick = i;
    }
  }
  if (pick < 0) return false;
  b.anchorIndex = pick;
  b.targetX = b.anchors[pick].x;
  b.targetY = b.anchors[pick].y;
  return true;
}

function startNextStep(world: World, b: Boss): void {
  const script = BOSS_DEFS[b.kind].scripts[b.phase - 1] ?? BOSS_DEFS[b.kind].scripts[0];
  let step = script[b.scriptIndex % script.length];
  b.scriptIndex += 1;
  if (
    step.attack === 'summon' &&
    world.enemies.length + world.warps.length + (step.kinds?.length ?? 0) > CONFIG.bossMaxAdds
  ) {
    step = FALLBACK_FAN; // never push the arena past the add cap
  }
  if (step.attack === 'blink' && !chooseBlinkAnchor(world, b)) step = FALLBACK_LANCE;
  const p = world.player;
  b.step = step;
  b.windup = BOSS_WINDUP[step.attack];
  b.windupMax = b.windup;
  b.active = 0;
  b.aimAngle = Math.atan2(p.y - b.y, p.x - b.x);
  world.events.push({ type: 'bossTelegraph', attack: step.attack, x: b.x });
}

function finishStep(b: Boss): void {
  const def = BOSS_DEFS[b.kind];
  b.step = null;
  b.active = 0;
  b.cooldown = (def.cooldowns[b.phase - 1] ?? 1.2) * b.cooldownScale;
}

function execute(world: World, b: Boss, step: BossStep): void {
  const p = world.player;
  switch (step.attack) {
    case 'fan': {
      const n = step.n ?? 5;
      for (let i = 0; i < n; i++) {
        const a = b.aimAngle + (i - (n - 1) / 2) * FAN_STEP;
        fireEnemyShell(world, b.x, b.y, b.radius, a, CONFIG.bossShellSpeed, true);
      }
      finishStep(b);
      return;
    }
    case 'barrage': {
      const n = step.n ?? 3;
      for (let i = 0; i < n; i++) {
        const target = { x: p.x, y: p.y };
        if (i > 0) {
          const a = Math.random() * Math.PI * 2;
          const r = 55 + Math.random() * 65;
          target.x += Math.cos(a) * r;
          target.y += Math.sin(a) * r;
        }
        clampToArena(target);
        launchStrike(world, target.x, target.y, b.x, b.y, 1.25 + i * 0.15);
      }
      world.events.push({ type: 'mortarLaunch', x: b.x });
      finishStep(b);
      return;
    }
    case 'spiral':
      b.active = CONFIG.bossSpiralTime;
      b.emitTimer = 0;
      b.spin = b.aimAngle;
      return;
    case 'lance':
      b.active = 0.4;
      b.shotsLeft = 3;
      b.emitTimer = 0;
      return;
    case 'beam':
      b.active = CONFIG.bossBeamTime;
      world.events.push({ type: 'bossBeam', x: b.x });
      addShake(world, 4);
      return;
    case 'summon': {
      const used: Vec2[] = [];
      for (const kind of step.kinds ?? ['skitter']) {
        let best: Vec2 | null = null;
        let bestD = -1;
        for (const pt of world.portals) {
          if (used.includes(pt)) continue;
          const d = dist2(pt, p);
          if (d > bestD) {
            bestD = d;
            best = pt;
          }
        }
        if (!best) break;
        used.push(best);
        world.warps.push({
          x: best.x,
          y: best.y,
          kind,
          minion: true,
          timer: CONFIG.warpTime,
          maxTimer: CONFIG.warpTime,
          dead: false,
        });
        world.events.push({ type: 'warp', x: best.x });
      }
      finishStep(b);
      return;
    }
    case 'mines': {
      const n = step.n ?? 4;
      const base = Math.random() * Math.PI * 2;
      for (let i = 0; i < n; i++) {
        const a = base + (i / n) * Math.PI * 2;
        const r = 78 + Math.random() * 22;
        const spot = { x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r };
        clampToArena(spot);
        if (dropMine(world, spot.x, spot.y)) world.events.push({ type: 'mineDrop', x: spot.x });
      }
      finishStep(b);
      return;
    }
    case 'blink':
      burst(world, b.x, b.y, '#e879f9', 14, 180);
      b.x = b.targetX;
      b.y = b.targetY;
      b.homeY = b.y;
      burst(world, b.x, b.y, '#e879f9', 14, 180);
      ring(world, b.x, b.y, b.radius + 26, '#e879f9', 0.4);
      world.events.push({ type: 'blink', x: b.x });
      finishStep(b);
      return;
  }
}

function runActive(world: World, b: Boss, step: BossStep, dt: number): void {
  b.active -= dt;
  switch (step.attack) {
    case 'spiral': {
      const arms = Math.max(1, step.n ?? 2);
      b.emitTimer -= dt;
      while (b.emitTimer <= 0) {
        b.emitTimer += CONFIG.bossSpiralInterval;
        for (let k = 0; k < arms; k++) {
          fireEnemyShell(world, b.x, b.y, b.radius, b.spin + (k / arms) * Math.PI * 2, CONFIG.bossSpiralSpeed, true);
        }
        b.spin += b.phase % 2 === 0 ? -0.3 : 0.3;
      }
      break;
    }
    case 'lance':
      b.emitTimer -= dt;
      if (b.shotsLeft > 0 && b.emitTimer <= 0) {
        fireEnemyShell(world, b.x, b.y, b.radius, b.aimAngle, CONFIG.bossLanceSpeed, true);
        b.shotsLeft -= 1;
        b.emitTimer = 0.12;
      }
      if (b.shotsLeft > 0) b.active = Math.max(b.active, 0.01);
      break;
    case 'beam': {
      const p = world.player;
      const end = rayEnd(world.tiles, b.x, b.y, b.aimAngle, 760, beamEnd);
      const reach = CONFIG.bossBeamHalfWidth + p.radius * 0.7;
      if (p.alive && distToSegment2(p.x, p.y, b.x, b.y, end.x, end.y) < reach * reach) damagePlayer(world);
      break;
    }
    default:
      b.active = 0;
  }
  if (b.active <= 0) finishStep(b);
}

function moveBoss(world: World, b: Boss, dt: number): void {
  const p = world.player;
  const beamLocked = b.step?.attack === 'beam' || b.step?.attack === 'lance';
  switch (b.kind) {
    case 'bastion': {
      b.angle = Math.PI / 2;
      if (beamLocked || b.speed <= 0) break;
      const target = Math.max(64, Math.min(V_WIDTH - 64, p.x));
      const dx = target - b.x;
      const mx = Math.abs(dx) > 4 ? Math.sign(dx) * Math.min(Math.abs(dx), b.speed * dt) : 0;
      const my = Math.max(-b.speed * dt, Math.min(b.speed * dt, b.homeY - b.y));
      moveCircle(world.tiles, b, mx, my);
      break;
    }
    case 'prism': {
      b.angle = b.orbit;
      if (beamLocked || b.speed <= 0 || !p.alive) break;
      const dx = p.x - b.x;
      const dy = p.y - b.y;
      const d = Math.hypot(dx, dy);
      if (d > 150) moveCircle(world.tiles, b, (dx / d) * b.speed * dt, (dy / d) * b.speed * dt);
      break;
    }
    case 'archivist':
      b.angle += dt * (0.6 + b.phase * 0.3);
      break;
  }
  if (!Number.isFinite(b.x) || !Number.isFinite(b.y)) {
    b.x = b.anchors[0].x;
    b.y = b.anchors[0].y;
  }
}

export function updateBoss(world: World, dt: number): void {
  const b = world.boss;
  if (!b) return;
  b.hitFlash = Math.max(0, b.hitFlash - dt);
  b.orbit += dt * (0.9 + 0.35 * b.phase);

  if (b.dying > 0) {
    b.dying -= dt;
    if (Math.random() < dt * 14) {
      burst(world, b.x + (Math.random() - 0.5) * b.radius * 2, b.y + (Math.random() - 0.5) * b.radius * 2, DANGER, 8, 170);
      addShake(world, 4);
    }
    if (b.dying <= 0) {
      b.dead = true;
      world.boss = null;
      ring(world, b.x, b.y, 160, DANGER, 0.8);
      burst(world, b.x, b.y, '#e2e8f0', 26, 260);
      addShake(world, 12);
      world.events.push({ type: 'blast', x: b.x, big: true });
    }
    return;
  }

  const p = world.player;
  const toPlayer = Math.atan2(p.y - b.y, p.x - b.x);
  b.turretAngle = rotateToward(b.turretAngle, toPlayer, 2.5 * dt);
  if (b.intro > 0) {
    b.intro -= dt;
    return;
  }
  if (b.shift > 0) {
    b.shift -= dt;
    return;
  }
  if (b.stun > 0) {
    b.stun -= dt;
    return;
  }

  moveBoss(world, b, dt);

  const step = b.step;
  if (!step) {
    b.cooldown -= dt;
    if (b.cooldown <= 0 && p.alive) startNextStep(world, b);
    return;
  }
  if (b.windup > 0) {
    b.windup -= dt;
    const rate = TRACK_RATE[step.attack];
    const lockAt = step.attack === 'beam' ? 0.45 : 0.3;
    if (rate !== undefined && b.windup > lockAt) b.aimAngle = rotateToward(b.aimAngle, toPlayer, rate * dt);
    if (b.windup <= 0) execute(world, b, step);
    return;
  }
  runActive(world, b, step, dt);
}

/** EMP: interrupts the current attack and freezes the boss briefly. */
export function stunBoss(b: Boss): void {
  if (bossShielded(b)) return;
  b.stun = CONFIG.empBossStun;
  if (b.step) finishStep(b);
}
