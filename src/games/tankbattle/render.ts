/**
 * Cyber Tank — canvas drawing (terrain, hazards, units, player, shells, effects, banners).
 * Palette + shared helpers: renderShared.ts. Boss visuals: renderBoss.ts.
 */

import { CONFIG, COLS, ROWS, TILE_SIZE, V_HEIGHT, V_WIDTH } from './config';
import { rayEnd } from './physics';
import { drawBossBanner, drawBossBody, drawBossTelegraph } from './renderBoss';
import {
  ACCENT,
  ACCENT_SOLID,
  BG,
  DANGER,
  FONT_MONO,
  GRID,
  HAZARD,
  PHANTOM,
  RAM,
  REWARD,
  SAPPER,
  SLATE_200,
  SLATE_400,
  SLATE_500,
  SLATE_600,
  SLATE_700,
  SLATE_800,
  SLATE_900,
  SPLITTER,
  WARDEN,
  blinkOn,
  drawAimLine,
  hexPath,
  rayScratch,
} from './renderShared';
import { TILE, type Enemy, type PowerUpKind, type World } from './types';

function drawTerrain(ctx: CanvasRenderingContext2D, world: World): void {
  ctx.fillStyle = BG;
  ctx.fillRect(-16, -16, V_WIDTH + 32, V_HEIGHT + 32);

  // Faint circuit grid
  ctx.strokeStyle = GRID;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= COLS; x++) {
    ctx.moveTo(x * TILE_SIZE + 0.5, 0);
    ctx.lineTo(x * TILE_SIZE + 0.5, V_HEIGHT);
  }
  for (let y = 0; y <= ROWS; y++) {
    ctx.moveTo(0, y * TILE_SIZE + 0.5);
    ctx.lineTo(V_WIDTH, y * TILE_SIZE + 0.5);
  }
  ctx.stroke();

  const { tiles, blockHp } = world;
  const gateWarn = !world.gatesClosed && world.gateTimer < CONFIG.gateWarnTime && blinkOn(world, 8);
  for (let ty = 0; ty < ROWS; ty++) {
    for (let tx = 0; tx < COLS; tx++) {
      const i = ty * COLS + tx;
      const t = tiles[i];
      if (t === TILE.FLOOR) continue;
      const x = tx * TILE_SIZE;
      const y = ty * TILE_SIZE;
      if (t === TILE.SLOW) {
        ctx.fillStyle = '#0a1222';
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.strokeStyle = 'rgba(96,165,250,0.14)';
        ctx.beginPath();
        for (let k = -TILE_SIZE; k < TILE_SIZE; k += 8) {
          ctx.moveTo(x + Math.max(0, k), y + Math.max(0, -k));
          ctx.lineTo(x + Math.min(TILE_SIZE, k + TILE_SIZE), y + Math.min(TILE_SIZE, TILE_SIZE - k));
        }
        ctx.stroke();
      } else if (t === TILE.BLOCK) {
        ctx.fillStyle = SLATE_800;
        ctx.fillRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2);
        // Bevel: lit top-left edge, shaded bottom-right edge
        ctx.fillStyle = SLATE_700;
        ctx.fillRect(x + 1, y + 1, TILE_SIZE - 2, 1);
        ctx.fillRect(x + 1, y + 1, 1, TILE_SIZE - 2);
        ctx.fillStyle = SLATE_900;
        ctx.fillRect(x + 1, y + TILE_SIZE - 2, TILE_SIZE - 2, 1);
        ctx.fillRect(x + TILE_SIZE - 2, y + 1, 1, TILE_SIZE - 2);
        ctx.strokeStyle = SLATE_700;
        ctx.strokeRect(x + 4.5, y + 4.5, TILE_SIZE - 9, TILE_SIZE - 9);
        ctx.fillStyle = SLATE_600;
        ctx.fillRect(x + 7, y + 9, 12, 2);
        ctx.fillRect(x + 7, y + 15, 18, 2);
        ctx.fillRect(x + 7, y + 21, 8, 2);
        if (blockHp[i] < CONFIG.blockHp) {
          ctx.strokeStyle = SLATE_900;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x + 6, y + 4);
          ctx.lineTo(x + 15, y + 15);
          ctx.lineTo(x + 11, y + 27);
          ctx.moveTo(x + 15, y + 15);
          ctx.lineTo(x + 27, y + 19);
          ctx.stroke();
          ctx.lineWidth = 1;
        }
      } else if (t === TILE.GATE) {
        // Closed firewall: dark red slab with vertical bars (solid, shells ricochet)
        ctx.fillStyle = '#2a0f14';
        ctx.fillRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2);
        ctx.fillStyle = DANGER;
        for (let k = 5; k < TILE_SIZE - 3; k += 7) ctx.fillRect(x + k, y + 3, 2, TILE_SIZE - 6);
      } else if (t === TILE.GATE_OPEN) {
        // Open firewall: emitter rails on two edges; they flash before the gate closes
        ctx.fillStyle = gateWarn ? DANGER : SLATE_700;
        ctx.fillRect(x + 2, y + 1, TILE_SIZE - 4, 3);
        ctx.fillRect(x + 2, y + TILE_SIZE - 4, TILE_SIZE - 4, 3);
        ctx.strokeStyle = gateWarn ? 'rgba(248,113,113,0.45)' : 'rgba(71,85,105,0.5)';
        ctx.setLineDash([3, 4]);
        ctx.strokeRect(x + 2.5, y + 2.5, TILE_SIZE - 5, TILE_SIZE - 5);
        ctx.setLineDash([]);
      } else if (t === TILE.CAPACITOR) {
        const fused = blockHp[i] === 0;
        const blink = fused && !world.reducedMotion && Math.floor(world.time * 14) % 2 === 0;
        ctx.fillStyle = blink ? '#ffffff' : SLATE_800;
        ctx.fillRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2);
        ctx.strokeStyle = fused ? DANGER : HAZARD;
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 3, y + 3, TILE_SIZE - 6, TILE_SIZE - 6);
        // Hazard stripes + charged cell
        ctx.beginPath();
        ctx.moveTo(x + 4, y + 12);
        ctx.lineTo(x + 12, y + 4);
        ctx.moveTo(x + 20, y + TILE_SIZE - 4);
        ctx.lineTo(x + TILE_SIZE - 4, y + 20);
        ctx.stroke();
        ctx.lineWidth = 1;
        ctx.fillStyle = fused ? DANGER : HAZARD;
        ctx.fillRect(x + 12, y + 10, 8, 12);
        ctx.fillStyle = SLATE_900;
        ctx.fillRect(x + 14, y + 8, 4, 2);
      } else if (t === TILE.STEEL) {
        ctx.fillStyle = SLATE_600;
        ctx.fillRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2);
        // Bevelled plate: light top-left, dark bottom-right, inset face
        ctx.fillStyle = SLATE_400;
        ctx.fillRect(x + 1, y + 1, TILE_SIZE - 2, 2);
        ctx.fillRect(x + 1, y + 1, 2, TILE_SIZE - 2);
        ctx.fillStyle = SLATE_700;
        ctx.fillRect(x + 1, y + TILE_SIZE - 3, TILE_SIZE - 2, 2);
        ctx.fillRect(x + TILE_SIZE - 3, y + 1, 2, TILE_SIZE - 2);
        ctx.fillStyle = SLATE_500;
        ctx.fillRect(x + 6, y + 6, TILE_SIZE - 12, TILE_SIZE - 12);
        // Rivets (no per-tile array allocation)
        ctx.fillStyle = SLATE_400;
        ctx.fillRect(x + 7, y + 7, 2, 2);
        ctx.fillRect(x + TILE_SIZE - 9, y + 7, 2, 2);
        ctx.fillRect(x + 7, y + TILE_SIZE - 9, 2, 2);
        ctx.fillRect(x + TILE_SIZE - 9, y + TILE_SIZE - 9, 2, 2);
      }
    }
  }
}

function drawPortalsAndNodes(ctx: CanvasRenderingContext2D, world: World): void {
  const t = world.reducedMotion ? 0 : world.time;
  ctx.setLineDash([4, 4]);
  for (const p of world.portals) {
    ctx.strokeStyle = SLATE_600;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 12, t * 1.5, t * 1.5 + Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  for (const n of world.nodes) {
    ctx.fillStyle = n.captured ? 'rgba(96,165,250,0.22)' : '#0a1222';
    ctx.beginPath();
    ctx.arc(n.x, n.y, CONFIG.nodeRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2;
    if (n.captured) {
      ctx.strokeStyle = ACCENT;
      ctx.stroke();
    } else {
      ctx.strokeStyle = n.contested && blinkOn(world, 6) ? DANGER : SLATE_600;
      ctx.setLineDash([5, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
      if (n.progress > 0) {
        ctx.strokeStyle = ACCENT;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(n.x, n.y, CONFIG.nodeRadius + 4, -Math.PI / 2, -Math.PI / 2 + n.progress * Math.PI * 2);
        ctx.stroke();
      }
    }
    // Uplink antenna glyph
    ctx.strokeStyle = n.captured ? ACCENT : SLATE_400;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(n.x, n.y + 6);
    ctx.lineTo(n.x, n.y - 3);
    ctx.moveTo(n.x - 6, n.y - 6);
    ctx.arc(n.x, n.y - 3, 6, Math.PI * 1.25, Math.PI * 1.75);
    ctx.stroke();
    ctx.lineWidth = 1;
  }
}

function drawPowerUpGlyph(ctx: CanvasRenderingContext2D, kind: PowerUpKind, x: number, y: number): void {
  ctx.strokeStyle = REWARD;
  ctx.fillStyle = REWARD;
  ctx.lineWidth = 2;
  ctx.beginPath();
  switch (kind) {
    case 'overclock': // lightning bolt
      ctx.moveTo(x + 2, y - 6);
      ctx.lineTo(x - 3, y + 1);
      ctx.lineTo(x + 1, y + 1);
      ctx.lineTo(x - 2, y + 6);
      ctx.stroke();
      break;
    case 'ricochet': // bouncing path
      ctx.moveTo(x - 6, y - 4);
      ctx.lineTo(x - 1, y + 4);
      ctx.lineTo(x + 5, y - 4);
      ctx.stroke();
      ctx.fillRect(x - 7, y + 5, 14, 2);
      break;
    case 'repair': // cross
      ctx.fillRect(x - 1.5, y - 6, 3, 12);
      ctx.fillRect(x - 6, y - 1.5, 12, 3);
      break;
    case 'emp': // concentric pulse
      ctx.arc(x, y, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case 'barrier': // shield outline
      ctx.moveTo(x, y - 6);
      ctx.lineTo(x + 5, y - 3);
      ctx.lineTo(x + 4, y + 3);
      ctx.lineTo(x, y + 6);
      ctx.lineTo(x - 4, y + 3);
      ctx.lineTo(x - 5, y - 3);
      ctx.closePath();
      ctx.stroke();
      break;
    case 'scatter': // three diverging lanes
      ctx.moveTo(x - 5, y + 5);
      ctx.lineTo(x + 5, y - 6);
      ctx.moveTo(x - 5, y + 5);
      ctx.lineTo(x + 6, y + 1);
      ctx.moveTo(x - 5, y + 5);
      ctx.lineTo(x - 1, y - 6);
      ctx.stroke();
      break;
  }
  ctx.lineWidth = 1;
}

function drawPowerUps(ctx: CanvasRenderingContext2D, world: World): void {
  const time = world.time;
  const still = world.reducedMotion;
  for (const u of world.powerUps) {
    const expiring = u.life < 3;
    if (expiring && !still && Math.floor(time * 8) % 2 === 0) continue; // blink before despawning
    if (expiring && still) ctx.globalAlpha = 0.5;
    const bob = still ? 0 : Math.sin(time * 4 + u.x) * 1.5;
    // Soft expanding pickup ring (gold, low alpha; no blur)
    const k = still ? 0.5 : (time * 0.9 + u.x * 0.01) % 1;
    ctx.strokeStyle = REWARD;
    ctx.globalAlpha *= 0.35 * (1 - k);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(u.x, u.y + bob, 12 + k * 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = expiring && still ? 0.5 : 1;
    ctx.fillStyle = SLATE_900;
    ctx.strokeStyle = REWARD;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(u.x - 10, u.y - 10 + bob, 20, 20, 5);
    ctx.fill();
    ctx.stroke();
    drawPowerUpGlyph(ctx, u.kind, u.x, u.y + bob);
    ctx.globalAlpha = 1;
  }
}

function drawStrikesAndWarps(ctx: CanvasRenderingContext2D, world: World): void {
  for (const m of world.strikes) {
    if (m.kind === 'capacitor') {
      // Burning fuse: the blast radius is outlined so everyone nearby can clear out
      ctx.strokeStyle = DANGER;
      ctx.globalAlpha = world.reducedMotion ? 0.7 : 0.35 + 0.5 * (Math.floor(world.time * 12) % 2);
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      continue;
    }
    const k = 1 - m.timer / m.maxTimer; // 0 → 1 as impact approaches
    ctx.fillStyle = `rgba(248,113,113,${0.08 + k * 0.22})`;
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.radius * k, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = DANGER;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2);
    ctx.moveTo(m.x - 6, m.y);
    ctx.lineTo(m.x + 6, m.y);
    ctx.moveTo(m.x, m.y - 6);
    ctx.lineTo(m.x, m.y + 6);
    ctx.stroke();
    // Lobbed round in flight
    const gx = m.fromX + (m.x - m.fromX) * k;
    const gy = m.fromY + (m.y - m.fromY) * k;
    const h = Math.sin(Math.PI * k) * 70;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.arc(gx, gy, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = DANGER;
    ctx.beginPath();
    ctx.arc(gx, gy - h, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const w of world.warps) {
    const k = w.timer / w.maxTimer;
    ctx.strokeStyle = DANGER;
    ctx.globalAlpha = 0.4 + (1 - k) * 0.6;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    const a = world.reducedMotion ? 0 : world.time * 6;
    ctx.arc(w.x, w.y, 10 + k * 14, a, a + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  }
}

function drawMines(ctx: CanvasRenderingContext2D, world: World): void {
  for (const m of world.mines) {
    const arming = m.arm > 0;
    const fusing = m.fuse >= 0;
    ctx.fillStyle = SLATE_900;
    ctx.strokeStyle = arming ? SLATE_600 : SAPPER;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(m.x, m.y, CONFIG.mineRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Spikes
    ctx.beginPath();
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
      ctx.moveTo(m.x + Math.cos(a) * CONFIG.mineRadius, m.y + Math.sin(a) * CONFIG.mineRadius);
      ctx.lineTo(m.x + Math.cos(a) * (CONFIG.mineRadius + 3), m.y + Math.sin(a) * (CONFIG.mineRadius + 3));
    }
    ctx.stroke();
    const blinkRate = fusing ? 16 : 2.5;
    const on = !arming && blinkOn(world, blinkRate, m.x);
    ctx.fillStyle = on || fusing ? DANGER : SLATE_700;
    ctx.beginPath();
    ctx.arc(m.x, m.y, 2.2, 0, Math.PI * 2);
    ctx.fill();
    if (fusing) {
      ctx.strokeStyle = 'rgba(248,113,113,0.7)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(m.x, m.y, CONFIG.mineBlastRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  ctx.lineWidth = 1;
}

function drawBarrel(ctx: CanvasRenderingContext2D, e: Enemy, length: number, width: number, color: string): void {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.turretAngle);
  ctx.fillStyle = color;
  ctx.fillRect(0, -width / 2, length, width);
  ctx.restore();
}

function drawWardTethers(ctx: CanvasRenderingContext2D, world: World): void {
  ctx.strokeStyle = 'rgba(45,212,191,0.55)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  for (const e of world.enemies) {
    if (!e.ward) continue;
    ctx.moveTo(e.ward.x, e.ward.y);
    ctx.lineTo(e.x, e.y);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.lineWidth = 1;
}

/** Telegraphs drawn under the unit: aim lines, Ram lanes, Phantom destination markers. */
function drawEnemyTelegraph(ctx: CanvasRenderingContext2D, world: World, e: Enemy): void {
  if (e.kind === 'hunter' && e.chargeTimer > 0) {
    drawAimLine(ctx, world, e.x, e.y, e.turretAngle, 1 - e.chargeTimer / CONFIG.hunterChargeTime, '248,113,113');
  } else if (e.kind === 'phantom') {
    if (e.state === 2 && e.chargeTimer > 0) {
      drawAimLine(ctx, world, e.x, e.y, e.turretAngle, 1 - e.chargeTimer / CONFIG.phantomAimTime, '232,121,249');
    } else if (e.state === 1) {
      const k = 1 - e.stateTimer / CONFIG.phantomPhaseTime;
      ctx.strokeStyle = PHANTOM;
      ctx.globalAlpha = 0.4 + k * 0.5;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(e.targetX, e.targetY, e.radius + 8 - k * 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(e.targetX - 6, e.targetY);
      ctx.lineTo(e.targetX + 6, e.targetY);
      ctx.moveTo(e.targetX, e.targetY - 6);
      ctx.lineTo(e.targetX, e.targetY + 6);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  } else if (e.kind === 'ram' && e.state === 1) {
    // Lock-on lane: dashed line + chevrons marching toward the target
    const k = 1 - e.stateTimer / CONFIG.ramLockTime;
    const end = rayEnd(world.tiles, e.x, e.y, e.angle, CONFIG.ramDashSpeed * CONFIG.ramDashTime, rayScratch);
    ctx.strokeStyle = `rgba(251,146,60,${0.3 + k * 0.6})`;
    ctx.lineWidth = 2 + k * 6;
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.moveTo(e.x, e.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.lineWidth = 2;
    const cos = Math.cos(e.angle);
    const sin = Math.sin(e.angle);
    const len = Math.hypot(end.x - e.x, end.y - e.y);
    const offset = world.reducedMotion ? 0 : (world.time * 90) % 24;
    ctx.beginPath();
    for (let d = 20 + offset; d < len - 6; d += 24) {
      const cx = e.x + cos * d;
      const cy = e.y + sin * d;
      ctx.moveTo(cx - cos * 5 - sin * 6, cy - sin * 5 + cos * 6);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx - cos * 5 + sin * 6, cy - sin * 5 - cos * 6);
    }
    ctx.stroke();
    ctx.lineWidth = 1;
  }
}

function drawEnemy(ctx: CanvasRenderingContext2D, world: World, e: Enemy): void {
  const flash = e.hitFlash > 0;
  const body = flash ? '#ffffff' : SLATE_500;
  const core = e.stun > 0 ? SLATE_400 : DANGER;
  const phased = e.kind === 'phantom' && e.state === 1;

  drawEnemyTelegraph(ctx, world, e);
  if (phased) ctx.globalAlpha = world.reducedMotion ? 0.35 : 0.3 + 0.15 * Math.sin(world.time * 30);

  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.angle);
  switch (e.kind) {
    case 'skitter': {
      ctx.fillStyle = SLATE_600;
      const legR = e.minion ? 2.5 : 3.5;
      ctx.beginPath();
      ctx.arc(7, 7, legR, 0, Math.PI * 2);
      ctx.moveTo(-7 + legR, 7);
      ctx.arc(-7, 7, legR, 0, Math.PI * 2);
      ctx.moveTo(7 + legR, -7);
      ctx.arc(7, -7, legR, 0, Math.PI * 2);
      ctx.moveTo(-7 + legR, -7);
      ctx.arc(-7, -7, legR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = flash ? '#ffffff' : e.minion ? SPLITTER : SLATE_400;
      ctx.beginPath();
      ctx.moveTo(9, 0);
      ctx.lineTo(0, 6);
      ctx.lineTo(-9, 0);
      ctx.lineTo(0, -6);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'bulwark': {
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.roundRect(-12, -11, 22, 22, 4);
      ctx.fill();
      ctx.fillStyle = SLATE_700;
      ctx.fillRect(-12, -13, 22, 3);
      ctx.fillRect(-12, 10, 22, 3);
      ctx.fillStyle = SLATE_400;
      ctx.fillRect(2, -2.5, 12, 5);
      ctx.strokeStyle = e.stun > 0 ? SLATE_600 : SLATE_200;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 4, -CONFIG.bulwarkShieldArc, CONFIG.bulwarkShieldArc);
      ctx.stroke();
      ctx.lineCap = 'butt';
      ctx.lineWidth = 1;
      break;
    }
    case 'mortar': {
      ctx.fillStyle = body;
      hexPath(ctx, 0, 0, 12);
      ctx.fill();
      if (e.settled) {
        ctx.strokeStyle = SLATE_400;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (const a of [0.8, 2.35, 3.9, 5.5]) {
          ctx.moveTo(Math.cos(a) * 10, Math.sin(a) * 10);
          ctx.lineTo(Math.cos(a) * 16, Math.sin(a) * 16);
        }
        ctx.stroke();
        ctx.lineWidth = 1;
      }
      ctx.fillStyle = SLATE_700;
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'hunter': {
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.moveTo(13, 0);
      ctx.lineTo(-9, 10);
      ctx.lineTo(-5, 0);
      ctx.lineTo(-9, -10);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'ram': {
      // Arrowhead with a battering prow
      ctx.fillStyle = flash ? '#ffffff' : SLATE_600;
      ctx.beginPath();
      ctx.moveTo(12, 0);
      ctx.lineTo(-8, 10);
      ctx.lineTo(-11, 0);
      ctx.lineTo(-8, -10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = flash ? '#ffffff' : RAM;
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(6, 7);
      ctx.lineTo(6, -7);
      ctx.closePath();
      ctx.fill();
      if (e.state === 2) {
        ctx.strokeStyle = 'rgba(251,146,60,0.5)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-12, -6);
        ctx.lineTo(-24, -6);
        ctx.moveTo(-12, 6);
        ctx.lineTo(-24, 6);
        ctx.stroke();
        ctx.lineWidth = 1;
      }
      break;
    }
    case 'sapper': {
      // Boxy crawler with a rear mine hopper
      ctx.fillStyle = SLATE_700;
      ctx.fillRect(-11, -12, 20, 3);
      ctx.fillRect(-11, 9, 20, 3);
      ctx.fillStyle = flash ? '#ffffff' : SLATE_600;
      ctx.beginPath();
      ctx.roundRect(-9, -9, 18, 18, 3);
      ctx.fill();
      ctx.fillStyle = flash ? '#ffffff' : SAPPER;
      ctx.fillRect(-13, -5, 6, 10);
      ctx.strokeStyle = SAPPER;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-6.5, -6.5, 13, 13);
      ctx.lineWidth = 1;
      break;
    }
    case 'splitter': {
      // Three fused cells: it breaks apart when destroyed
      ctx.fillStyle = flash ? '#ffffff' : SLATE_600;
      ctx.beginPath();
      ctx.arc(4, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-4, 6, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-4, -6, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = flash ? '#ffffff' : SPLITTER;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-4, 0);
      ctx.lineTo(4, 0);
      ctx.moveTo(-4, 0);
      ctx.lineTo(-8, 6);
      ctx.moveTo(-4, 0);
      ctx.lineTo(-8, -6);
      ctx.stroke();
      ctx.lineWidth = 1;
      break;
    }
    case 'warden': {
      ctx.fillStyle = flash ? '#ffffff' : SLATE_600;
      hexPath(ctx, 0, 0, 12, Math.PI / 6);
      ctx.fill();
      ctx.strokeStyle = WARDEN;
      ctx.lineWidth = 2;
      hexPath(ctx, 0, 0, 8, Math.PI / 6);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -16);
      ctx.stroke();
      ctx.lineWidth = 1;
      break;
    }
    case 'phantom': {
      ctx.fillStyle = flash ? '#ffffff' : SLATE_600;
      ctx.beginPath();
      ctx.moveTo(13, 0);
      ctx.lineTo(0, 8);
      ctx.lineTo(-10, 0);
      ctx.lineTo(0, -8);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = PHANTOM;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.lineWidth = 1;
      break;
    }
  }
  ctx.restore();

  if (e.kind === 'hunter') drawBarrel(ctx, e, 15, 3, SLATE_200);
  if (e.kind === 'skitter') drawBarrel(ctx, e, 11, 2, SLATE_400);
  if (e.kind === 'phantom') drawBarrel(ctx, e, 17, 2, PHANTOM);
  if (e.kind === 'splitter') {
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.rotate(e.turretAngle);
    ctx.fillStyle = SLATE_200;
    ctx.fillRect(4, -5, 11, 2.5);
    ctx.fillRect(4, 2.5, 11, 2.5);
    ctx.restore();
  }

  // Hostile core
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(e.x, e.y, e.kind === 'skitter' ? 2.5 : 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  if (e.ward) {
    ctx.strokeStyle = WARDEN;
    ctx.lineWidth = 1.5;
    hexPath(ctx, e.x, e.y, e.radius + 6, world.reducedMotion ? 0 : world.time);
    ctx.stroke();
    ctx.lineWidth = 1;
  }

  if (e.stun > 0) {
    ctx.strokeStyle = e.kind === 'ram' ? RAM : ACCENT;
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    const stunSpin = world.reducedMotion ? 0 : world.time * 4;
    ctx.arc(e.x, e.y, e.radius + 5, stunSpin, stunSpin + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  if (e.maxHp > 1 && e.hp < e.maxHp) {
    const w = 20;
    ctx.fillStyle = SLATE_800;
    ctx.fillRect(e.x - w / 2, e.y - e.radius - 9, w, 3);
    ctx.fillStyle = DANGER;
    ctx.fillRect(e.x - w / 2, e.y - e.radius - 9, (w * e.hp) / e.maxHp, 3);
  }
}

function drawPlayer(ctx: CanvasRenderingContext2D, world: World): void {
  const p = world.player;
  if (!p.alive) return;
  if (p.invuln > 0 && p.hitFlash <= 0) {
    if (world.reducedMotion) ctx.globalAlpha = 0.55; // steady ghost instead of blinking
    else if (Math.floor(world.time * 12) % 2 === 0) return; // blink
  }

  // Hover shadow
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(p.x + 2, p.y + 4, 14, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.bodyAngle);
  ctx.fillStyle = p.hitFlash > 0 ? '#ffffff' : ACCENT_SOLID;
  ctx.beginPath();
  ctx.roundRect(-12, -10, 24, 20, 5);
  ctx.fill();
  ctx.strokeStyle = ACCENT;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Hover skirts + vents
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(-11, -12, 22, 3);
  ctx.fillRect(-11, 9, 22, 3);
  ctx.fillRect(-9, -5, 2, 10);
  ctx.fillRect(-5, -5, 2, 10);
  // Nose light
  ctx.fillStyle = p.hitFlash > 0 ? '#ffffff' : '#93c5fd';
  ctx.fillRect(8, -3, 2, 6);
  ctx.restore();

  // Turret
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.turretAngle);
  ctx.fillStyle = p.overheated ? DANGER : '#dbeafe';
  ctx.fillRect(2, -2.5, 15, 5);
  ctx.fillRect(15, -3.5, 3, 7); // muzzle brake
  if (world.scatter > 0) {
    // Scatter: two splayed side barrels
    ctx.rotate(-CONFIG.scatterSpread);
    ctx.fillRect(4, -1.5, 11, 3);
    ctx.rotate(CONFIG.scatterSpread * 2);
    ctx.fillRect(4, -1.5, 11, 3);
  }
  ctx.restore();
  ctx.fillStyle = '#93c5fd';
  ctx.beginPath();
  ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
  ctx.fill();

  // Heat arc
  if (p.heat > 1) {
    const color = p.overheated
      ? blinkOn(world, 10)
        ? DANGER
        : SLATE_600
      : p.heat >= 70
        ? REWARD
        : SLATE_400;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius + 6, -Math.PI / 2, -Math.PI / 2 + (p.heat / 100) * Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1;
  }

  // Barrier bubble (blinks during its last 1.5 s; fades instead with reduced motion)
  if (world.barrier > 0 && (world.barrier > 1.5 || blinkOn(world, 8))) {
    if (world.barrier <= 1.5 && world.reducedMotion) ctx.globalAlpha = 0.45;
    ctx.fillStyle = 'rgba(96,165,250,0.07)';
    ctx.strokeStyle = ACCENT;
    ctx.lineWidth = 2;
    hexPath(ctx, p.x, p.y, p.radius + 11, world.reducedMotion ? 0 : world.time * 0.8);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 1;
  }
  ctx.globalAlpha = 1;
}

function drawShells(ctx: CanvasRenderingContext2D, world: World): void {
  ctx.lineCap = 'round';
  for (const s of world.shells) {
    const len = Math.hypot(s.vx, s.vy) || 1;
    const ux = s.vx / len;
    const uy = s.vy / len;
    const mine = s.owner === 'player';
    // Tapered trail: faint long tail, brighter short head
    ctx.strokeStyle = mine ? 'rgba(191,219,254,0.16)' : 'rgba(248,113,113,0.18)';
    ctx.lineWidth = s.radius * 1.6;
    ctx.beginPath();
    ctx.moveTo(s.x - ux * 6, s.y - uy * 6);
    ctx.lineTo(s.x - ux * 16, s.y - uy * 16);
    ctx.stroke();
    ctx.strokeStyle = mine ? 'rgba(191,219,254,0.5)' : 'rgba(248,113,113,0.5)';
    ctx.lineWidth = s.radius * 1.4;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x - ux * 7, s.y - uy * 7);
    ctx.stroke();
    ctx.fillStyle = s.owner === 'player' ? (s.bounces > 1 ? REWARD : '#dbeafe') : DANGER;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
    ctx.fill();
    if (s.heavy) {
      // Boss round: white rim marks it as impossible to shoot down
      ctx.strokeStyle = SLATE_200;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
  ctx.lineCap = 'butt';
  ctx.lineWidth = 1;
}

function drawFx(ctx: CanvasRenderingContext2D, world: World, tr: CanvasTranslate): void {
  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  for (const r of world.rings) {
    const k = 1 - r.life / r.maxLife;
    ctx.globalAlpha = Math.max(0, 1 - k);
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(r.x, r.y, Math.max(1, r.radius * k), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.lineWidth = 1;

  ctx.font = `bold 12px ${FONT_MONO}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const t of world.texts) {
    ctx.globalAlpha = Math.max(0, t.life / t.maxLife);
    ctx.fillStyle = t.color;
    ctx.fillText(tr(t.text), t.x, t.y);
  }
  ctx.globalAlpha = 1;

  // Boss sectors: intro banner (the HP bar lives in the DOM console); other sectors: name banner
  const b = world.boss;
  if (b) {
    if (b.intro > 0) drawBossBanner(ctx, b, tr);
  } else if (world.time < 2.2 && !world.isBossSector) {
    ctx.globalAlpha = Math.min(1, (2.2 - world.time) / 0.6);
    ctx.fillStyle = 'rgba(5,10,24,0.78)';
    ctx.fillRect(0, V_HEIGHT / 2 - 30, V_WIDTH, 60);
    ctx.fillStyle = ACCENT;
    ctx.fillRect(0, V_HEIGHT / 2 - 30, V_WIDTH, 1);
    ctx.fillRect(0, V_HEIGHT / 2 + 29, V_WIDTH, 1);
    ctx.font = `bold 13px ${FONT_MONO}`;
    ctx.fillText(tr(`SECTOR ${world.sector}`), V_WIDTH / 2, V_HEIGHT / 2 - 10);
    ctx.fillStyle = SLATE_200;
    ctx.font = 'bold 18px Inter, system-ui, sans-serif';
    ctx.fillText(tr(world.sectorName), V_WIDTH / 2, V_HEIGHT / 2 + 12);
    ctx.globalAlpha = 1;
  }
}

/** Shows an English canvas string in the player's language (identity when none is given). */
export type CanvasTranslate = (text: string) => string;
const SAME: CanvasTranslate = (text) => text;

export function renderWorld(ctx: CanvasRenderingContext2D, world: World, tr: CanvasTranslate = SAME): void {
  ctx.save();
  const shake = world.shake;
  if (shake > 0) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  drawTerrain(ctx, world);
  drawPortalsAndNodes(ctx, world);
  drawMines(ctx, world);
  drawPowerUps(ctx, world);
  drawStrikesAndWarps(ctx, world);
  if (world.boss) drawBossTelegraph(ctx, world, world.boss);
  drawWardTethers(ctx, world);
  for (const e of world.enemies) drawEnemy(ctx, world, e);
  if (world.boss) drawBossBody(ctx, world, world.boss);
  drawPlayer(ctx, world);
  drawShells(ctx, world);
  drawFx(ctx, world, tr);
  ctx.restore();
}
