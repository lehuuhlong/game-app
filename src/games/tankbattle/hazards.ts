/**
 * Cyber Tank — terrain and placed hazards: firewall gates, mortar / capacitor detonations and
 * Sapper mines. Pure game logic over the mutable World.
 */

import { CONFIG } from './config';
import { DANGER, addShake, burst, damagePlayer, explode } from './combat';
import { circleOverlapsTile, dist2, tileAtPoint } from './physics';
import { TILE, type World } from './types';

// ── Firewall gates ────────────────────────────────────────────────────────────

function gateOccupied(world: World, index: number): boolean {
  const p = world.player;
  if (p.alive && circleOverlapsTile(p, index)) return true;
  for (const e of world.enemies) if (!e.dead && circleOverlapsTile(e, index)) return true;
  const b = world.boss;
  return b !== null && !b.dead && circleOverlapsTile(b, index);
}

/**
 * Gates cycle open → (flashing warning) → closed. A gate never closes on a tank: an occupied gate
 * stays open and shuts as soon as it is clear.
 */
export function updateGates(world: World, dt: number): void {
  if (world.gates.length === 0) return;
  world.gateTimer -= dt;
  if (world.gateTimer <= 0) {
    world.gatesClosed = !world.gatesClosed;
    world.gateTimer = world.gatesClosed ? CONFIG.gateClosedTime : CONFIG.gateOpenTime;
    world.events.push({ type: 'gateShift', closing: world.gatesClosed });
  }
  for (const i of world.gates) {
    const t = world.tiles[i];
    if (world.gatesClosed) {
      if (t === TILE.GATE_OPEN && !gateOccupied(world, i)) {
        world.tiles[i] = TILE.GATE;
        // Shells caught inside the closing gate fizzle instead of bouncing in place
        for (const s of world.shells) {
          if (!s.dead && tileAtPoint(world.tiles, s.x, s.y) === TILE.GATE) s.dead = true;
        }
      }
    } else if (t === TILE.GATE) {
      world.tiles[i] = TILE.GATE_OPEN;
    }
  }
}

// ── Mortar rounds & capacitor fuses ───────────────────────────────────────────

export function updateStrikes(world: World, dt: number): void {
  const p = world.player;
  const n = world.strikes.length; // chained capacitors added this frame start ticking next frame
  for (let k = 0; k < n; k++) {
    const m = world.strikes[k];
    if (m.dead) continue;
    m.timer -= dt;
    if (m.timer > 0) continue;
    m.dead = true;
    if (m.kind === 'capacitor') {
      if (m.tile >= 0) world.tiles[m.tile] = TILE.FLOOR;
      explode(world, m.x, m.y, m.radius, CONFIG.capacitorEnemyDamage, CONFIG.capacitorBossDamage, true);
      continue;
    }
    burst(world, m.x, m.y, DANGER, 16, 190);
    addShake(world, 5);
    world.events.push({ type: 'mortarImpact', x: m.x });
    const r = m.radius + p.radius * 0.5;
    if (p.alive && dist2(m, p) < r * r) damagePlayer(world);
  }
}

/** Queue a lobbed round at (x, y) launched from (fromX, fromY). Returns false when at the cap. */
export function launchStrike(world: World, x: number, y: number, fromX: number, fromY: number, flight: number): boolean {
  if (world.strikes.length >= CONFIG.maxStrikes) return false;
  world.strikes.push({
    kind: 'mortar',
    tile: -1,
    x,
    y,
    fromX,
    fromY,
    timer: flight,
    maxTimer: flight,
    radius: CONFIG.mortarBlastRadius,
    dead: false,
  });
  return true;
}

// ── Mines ─────────────────────────────────────────────────────────────────────

/** Place a mine on walkable ground. Returns false when capped or the spot is blocked. */
export function dropMine(world: World, x: number, y: number): boolean {
  if (world.mines.length >= CONFIG.maxMines) return false;
  const t = tileAtPoint(world.tiles, x, y);
  if (t !== TILE.FLOOR && t !== TILE.SLOW) return false;
  for (const m of world.mines) if (!m.dead && dist2(m, { x, y }) < 24 * 24) return false;
  world.mines.push({ x, y, arm: CONFIG.mineArmTime, fuse: -1, dead: false });
  return true;
}

export function updateMines(world: World, dt: number): void {
  const p = world.player;
  const trigger2 = CONFIG.mineTriggerRadius * CONFIG.mineTriggerRadius;
  for (const m of world.mines) {
    if (m.dead) continue;
    if (m.arm > 0) {
      m.arm -= dt;
      continue;
    }
    if (m.fuse < 0) {
      if (p.alive && dist2(m, p) < trigger2) {
        m.fuse = CONFIG.mineFuse;
        world.events.push({ type: 'mineTrigger', x: m.x });
      }
      continue;
    }
    m.fuse -= dt;
    if (m.fuse <= 0) {
      m.dead = true;
      explode(world, m.x, m.y, CONFIG.mineBlastRadius, 0, 0, true);
    }
  }
}
