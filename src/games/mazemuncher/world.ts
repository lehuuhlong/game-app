/**
 * Simulation for Neon Maze Muncher: pickups, streaks, overcharge, alert surges, static fields,
 * sentinel charging / take-downs and collisions. No React, no audio, no drawing — the world is
 * mutated in place and pushes WorldEvents that the engine hook turns into score, sound and juice.
 *
 * Call order per frame (RUN phase only): stepWorld(w, dt) → engine drains w.events.
 */

import { chooseDirection, computeGuard, SENTINEL_ORDER } from './ai';
import {
  chargeDelay,
  CONFIG,
  overchargeSeconds,
  playerSpeed,
  sentinelSpeed,
  shardValue,
  streakMultiplier,
  surgeSeconds,
} from './config';
import { buildPickups, createRng, exits, FieldCache, isOpen } from './maze';
import { advanceWalker, canMove, reverseWalker } from './walker';
import { DIRS, DX, DY, opposite, type Dir, type Maze, type Sentinel, type Walker, type World } from './types';

// ── Setup ───────────────────────────────────────────────────────────────────────

export function createWorld(maze: Maze, stage: number, aiSeed: number, cache: FieldCache | null): World {
  const { pickups, count } = buildPickups(maze);
  let fieldCache: FieldCache;
  if (cache) {
    cache.reset(maze);
    fieldCache = cache;
  } else {
    fieldCache = new FieldCache(maze);
  }
  const w: World = {
    maze,
    stage,
    pickups,
    pickupsLeft: count,
    pickupsTotal: count,
    fields: new Float32Array(maze.cols * maze.rows),
    player: { tx: maze.playerSpawn.x, ty: maze.playerSpawn.y, dir: 3, progress: 0, moving: false },
    queued: null,
    queuedAge: 0,
    queuedTiles: 0,
    lastJunction: { ...maze.playerSpawn },
    sentinels: [],
    fieldCache,
    random: createRng(aiSeed),
    overcharge: 0,
    overchargeMax: overchargeSeconds(stage),
    chain: 0,
    surge: 0,
    surgesFired: 0,
    linger: 0,
    lingerNode: -1,
    lingerCooldown: 0,
    guard: { ...maze.playerSpawn },
    guardTimer: 0,
    streak: 0,
    streakTimer: 0,
    shard: null,
    shardsSpawned: 0,
    freeze: 0,
    cleared: false,
    hit: false,
    events: [],
  };
  resetActors(w);
  return w;
}

function openDir(w: World, x: number, y: number): Dir {
  const open = DIRS.filter((d) => isOpen(w.maze, x + DX[d], y + DY[d]));
  return open[Math.floor(w.random() * open.length)] ?? 3;
}

/** Drone back on the spawn, sentinels charging on shuffled nodes (new stage or after a lost life). */
export function resetActors(w: World): void {
  const { maze } = w;
  w.player = { tx: maze.playerSpawn.x, ty: maze.playerSpawn.y, dir: 3, progress: 0, moving: false };
  w.queued = null;
  w.lastJunction = { ...maze.playerSpawn };
  const nodes = [0, 1, 2, 3];
  for (let i = nodes.length - 1; i > 0; i--) {
    const j = Math.floor(w.random() * (i + 1));
    [nodes[i], nodes[j]] = [nodes[j], nodes[i]];
  }
  w.sentinels = SENTINEL_ORDER.map((kind, i): Sentinel => {
    const n = maze.nodes[nodes[i]];
    const delay = chargeDelay(i, w.stage);
    return {
      kind,
      tx: n.x,
      ty: n.y,
      dir: openDir(w, n.x, n.y),
      progress: 0,
      moving: false,
      state: 'CHARGING',
      timer: delay,
      timerMax: delay,
      node: nodes[i],
      waypoint: Math.floor(w.random() * 4),
      vulnerable: false,
      dropTimer: CONFIG.fieldDropPatrol,
      locked: false,
    };
  });
  w.overcharge = 0;
  w.chain = 0;
  w.surge = 0;
  w.linger = 0;
  w.lingerNode = -1;
  w.lingerCooldown = 0;
  w.streak = 0;
  w.streakTimer = 0;
  w.shard = null;
  w.freeze = 0;
  w.hit = false;
  w.fields.fill(0);
  w.guard = computeGuard(w, w.sentinels[1]);
  w.guardTimer = CONFIG.wardenRefreshSeconds;
}

/** Queue a turn (keyboard, swipe, D-pad). It is held until the corridor allows it, or expires. */
export function steerWorld(w: World, dir: Dir): void {
  w.queued = dir;
  w.queuedAge = 0;
  w.queuedTiles = 0;
}

// ── Helpers ─────────────────────────────────────────────────────────────────────

function startSurge(w: World): void {
  if (w.surge <= 0) w.events.push({ type: 'surge' });
  w.surge = surgeSeconds(w.stage);
  w.linger = 0;
}

function chebyshev(ax: number, ay: number, bx: number, by: number): number {
  return Math.max(Math.abs(ax - bx), Math.abs(ay - by));
}

function spawnShard(w: World): void {
  const { maze } = w;
  const field = w.fieldCache.get(w.player.tx, w.player.ty);
  let maxD = 0;
  for (let i = 0; i < field.length; i++) if (field[i] > maxD) maxD = field[i];
  const min = Math.max(1, Math.floor(maxD * CONFIG.shardFarShare));
  let pick = -1;
  let seen = 0;
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 1; x < maze.cols - 1; x++) {
      const i = y * maze.cols + x;
      if (field[i] < min || maze.nodes.some((n) => n.x === x && n.y === y)) continue;
      seen++;
      if (w.random() * seen < 1) pick = i; // uniform over the far tiles
    }
  }
  if (pick < 0) return;
  const x = pick % maze.cols;
  const y = (pick - x) / maze.cols;
  w.shard = { x, y, value: shardValue(w.stage), life: CONFIG.shardLifetime };
  w.events.push({ type: 'shardSpawn', x, y });
}

function collect(w: World, x: number, y: number): void {
  const i = y * w.maze.cols + x;
  const v = w.pickups[i];
  if (v === 0) return;
  w.pickups[i] = 0;
  w.pickupsLeft -= 1;
  if (v === 1) {
    const before = streakMultiplier(w.streak);
    w.streak += 1;
    w.streakTimer = CONFIG.streakGap;
    const mult = streakMultiplier(w.streak);
    w.events.push({ type: 'bit', x, y, points: CONFIG.bitPoints * mult });
    if (mult > before) w.events.push({ type: 'streak', mult, x, y });
  } else {
    w.events.push({ type: 'core', x, y, points: CONFIG.corePoints });
    w.overcharge = w.overchargeMax;
    w.chain = 0;
    for (const s of w.sentinels) if (s.state === 'ACTIVE') s.vulnerable = true;
  }

  const taken = w.pickupsTotal - w.pickupsLeft;
  while (w.surgesFired < CONFIG.surgeShares.length && taken >= CONFIG.surgeShares[w.surgesFired] * w.pickupsTotal) {
    w.surgesFired += 1;
    startSurge(w);
  }
  if (w.shardsSpawned < CONFIG.shardShares.length && taken >= CONFIG.shardShares[w.shardsSpawned] * w.pickupsTotal) {
    w.shardsSpawned += 1;
    if (w.pickupsLeft > 0) spawnShard(w);
  }
  if (w.pickupsLeft <= 0) {
    w.cleared = true;
    w.shard = null;
    w.events.push({ type: 'clear' });
  }
}

function pickReformNode(w: World): number {
  const field = w.fieldCache.get(w.player.tx, w.player.ty);
  const cols = w.maze.cols;
  let farthest = 0;
  let farD = -1;
  let pick = -1;
  let seen = 0;
  w.maze.nodes.forEach((n, i) => {
    const d = field[n.y * cols + n.x];
    if (d > farD) {
      farD = d;
      farthest = i;
    }
    if (d >= CONFIG.reformMinDistance) {
      seen++;
      if (w.random() * seen < 1) pick = i;
    }
  });
  return pick >= 0 ? pick : farthest;
}

// ── Per-frame timers ────────────────────────────────────────────────────────────

function updateTimers(w: World, dt: number): void {
  const { maze, player } = w;

  if (w.overcharge > 0) {
    w.overcharge -= dt;
    if (w.overcharge <= 0) {
      w.overcharge = 0;
      for (const s of w.sentinels) s.vulnerable = false;
    }
  }
  // A surge waits out an overcharge instead of being spent while the sentinels flee
  if (w.surge > 0 && w.overcharge <= 0) {
    w.surge -= dt;
    if (w.surge <= 0) {
      w.surge = 0;
      w.lingerCooldown = CONFIG.lingerCooldown;
      w.events.push({ type: 'surgeEnd' });
    }
  }

  // Lingering next to a charging node wakes the sentinels up (the node ring fills as a tell)
  if (w.lingerCooldown > 0) w.lingerCooldown -= dt;
  let near = -1;
  maze.nodes.forEach((n, i) => {
    if (chebyshev(n.x, n.y, player.tx, player.ty) <= CONFIG.lingerTiles) near = i;
  });
  if (near >= 0 && w.surge <= 0 && w.lingerCooldown <= 0) {
    w.lingerNode = near;
    w.linger += dt;
    if (w.linger >= CONFIG.lingerSeconds) startSurge(w);
  } else if (w.linger > 0) {
    w.linger = Math.max(0, w.linger - dt * 0.75);
    if (w.linger === 0) w.lingerNode = -1;
  }

  if (w.streakTimer > 0) {
    w.streakTimer -= dt;
    if (w.streakTimer <= 0) {
      const [x2, x3] = CONFIG.streakTiers;
      const before = streakMultiplier(w.streak);
      w.streak = w.streak >= x3 ? x2 : 0; // one tier per gap
      w.streakTimer = w.streak > 0 ? CONFIG.streakGap : 0;
      if (before > 1) w.events.push({ type: 'streakLost' });
    }
  }

  for (const s of w.sentinels) {
    if (s.kind === 'weaver' && s.dropTimer > 0) s.dropTimer -= dt;
    if (s.state === 'CHARGING') {
      if (s.timer > 0) s.timer -= dt;
      if (s.timer <= 0) {
        s.timer = 0;
        // Never finish charging on top of the player
        if (chebyshev(s.tx, s.ty, player.tx, player.ty) > CONFIG.chargeSafeTiles) {
          s.state = 'ACTIVE';
          s.moving = false;
          s.progress = 0;
        }
      }
    } else if (s.state === 'DOWN') {
      s.timer -= dt;
      if (s.timer <= 0) {
        const ni = pickReformNode(w);
        const n = maze.nodes[ni];
        s.tx = n.x;
        s.ty = n.y;
        s.node = ni;
        s.waypoint = 0;
        s.dir = openDir(w, n.x, n.y);
        s.progress = 0;
        s.moving = false;
        s.state = 'CHARGING';
        s.timer = CONFIG.reformChargeSeconds;
        s.timerMax = CONFIG.reformChargeSeconds;
        s.locked = false;
        w.events.push({ type: 'reform', x: n.x, y: n.y });
      }
    }
  }

  const fields = w.fields;
  for (let i = 0; i < fields.length; i++) {
    if (fields[i] > 0) fields[i] = Math.max(0, fields[i] - dt);
  }

  if (w.shard) {
    w.shard.life -= dt;
    if (w.shard.life <= 0) w.shard = null;
  }

  w.guardTimer -= dt;
  if (w.guardTimer <= 0) {
    w.guardTimer = CONFIG.wardenRefreshSeconds;
    w.guard = computeGuard(w, w.sentinels.find((s) => s.kind === 'warden'));
  }
}

// ── Movement (alloc-free callbacks: `active` is the world being stepped) ───────

let active: World | null = null;

function onPlayerCenter(p: Walker): void {
  const w = active;
  if (!w) return;
  collect(w, p.tx, p.ty);
  if (exits(w.maze, p.tx, p.ty) >= 3) {
    w.lastJunction.x = p.tx;
    w.lastJunction.y = p.ty;
  }
  const turn = w.queued;
  if (turn === null) return;
  w.queuedTiles += 1;
  if (canMove(w.maze, p.tx, p.ty, turn)) {
    p.dir = turn;
    w.queued = null;
  }
}

function onSentinelCenter(walker: Walker): void {
  const w = active;
  if (!w) return;
  const s = walker as Sentinel;
  if (s.kind === 'weaver' && !s.vulnerable && s.dropTimer <= 0) {
    const i = s.ty * w.maze.cols + s.tx;
    const onNode = w.maze.nodes.some((n) => n.x === s.tx && n.y === s.ty);
    if (!onNode && s.tx > 0 && s.tx < w.maze.cols - 1) {
      w.fields[i] = CONFIG.fieldSeconds;
      s.dropTimer = w.surge > 0 ? CONFIG.fieldDropSurge : CONFIG.fieldDropPatrol;
    }
  }
  const d = chooseDirection(s, w);
  if (d === null) s.moving = false;
  else s.dir = d;
}

function movePlayer(w: World, h: number): void {
  const p = w.player;
  const { maze } = w;
  if (w.queued !== null) {
    w.queuedAge += h;
    if (w.queuedAge > CONFIG.queueMaxSeconds || w.queuedTiles >= CONFIG.queueMaxTiles) w.queued = null;
  }
  const q = w.queued;
  if (q !== null) {
    if (p.moving && p.progress > 0 && q === opposite(p.dir)) {
      reverseWalker(p, maze);
      w.queued = null;
    } else if ((!p.moving || p.progress === 0) && canMove(maze, p.tx, p.ty, q)) {
      p.dir = q;
      p.moving = true;
      w.queued = null;
    }
  }
  const slow = w.fields[p.ty * maze.cols + p.tx] > 0 ? CONFIG.fieldSlowFactor : 1;
  advanceWalker(p, playerSpeed(w.stage) * slow * h, maze, onPlayerCenter);
}

function moveSentinels(w: World, h: number): void {
  const base = sentinelSpeed(w.stage);
  for (const s of w.sentinels) {
    if (s.state !== 'ACTIVE') continue;
    const factor = s.vulnerable ? CONFIG.vulnerableFactor : w.surge > 0 ? 1 : CONFIG.patrolFactor;
    if (!s.moving && s.progress === 0) {
      const d = chooseDirection(s, w);
      if (d === null) continue;
      s.dir = d;
      s.moving = true;
    }
    advanceWalker(s, base * factor * h, w.maze, onSentinelCenter);
  }
}

function posX(wk: Walker): number {
  return wk.tx + (wk.moving ? DX[wk.dir] * wk.progress : 0);
}

function posY(wk: Walker): number {
  return wk.ty + (wk.moving ? DY[wk.dir] * wk.progress : 0);
}

/** Returns true when the drone was hit (the engine then plays the hit sequence). */
function checkCollisions(w: World): boolean {
  const px = posX(w.player);
  const py = posY(w.player);
  const r2 = CONFIG.hitRadius * CONFIG.hitRadius;
  for (const s of w.sentinels) {
    if (s.state !== 'ACTIVE') continue;
    const sx = posX(s);
    const sy = posY(s);
    let dx = Math.abs(px - sx);
    if (dx > w.maze.cols / 2) dx = w.maze.cols - dx;
    const dy = py - sy;
    if (dx * dx + dy * dy > r2) continue;
    if (s.vulnerable) {
      const chain = Math.min(w.chain, CONFIG.takedownPoints.length - 1);
      w.chain += 1;
      s.state = 'DOWN';
      s.timer = CONFIG.reformDownSeconds;
      s.vulnerable = false;
      s.moving = false;
      s.progress = 0;
      w.freeze = CONFIG.takedownFreezeSeconds;
      w.events.push({ type: 'takedown', x: sx, y: sy, points: CONFIG.takedownPoints[chain], chain });
    } else {
      w.hit = true;
      w.events.push({ type: 'hit', x: px, y: py });
      return true;
    }
  }
  const b = w.shard;
  if (b && Math.abs(px - b.x) < 0.5 && Math.abs(py - b.y) < 0.5) {
    w.events.push({ type: 'shard', x: b.x, y: b.y, points: b.value });
    w.shard = null;
  }
  return false;
}

/** Advances the RUN phase by dt seconds (sub-stepped). Stops early on a clear or a hit. */
export function stepWorld(w: World, dt: number): void {
  if (w.cleared || w.hit) return;
  if (w.freeze > 0) {
    w.freeze -= dt;
    return;
  }
  updateTimers(w, dt);
  const steps = Math.max(1, Math.ceil(dt / CONFIG.subStep));
  const h = dt / steps;
  active = w;
  try {
    for (let i = 0; i < steps; i++) {
      movePlayer(w, h);
      if (w.cleared) return;
      moveSentinels(w, h);
      if (checkCollisions(w) || w.freeze > 0) return;
    }
  } finally {
    active = null;
  }
}
