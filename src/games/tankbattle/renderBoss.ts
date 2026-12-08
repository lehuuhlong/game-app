/**
 * Cyber Tank — boss drawing: attack telegraphs, hull, shield shards and the intro banner.
 * The boss HP bar is DOM (BossBar in GameTankBattle.tsx), fed by the HUD snapshot.
 */

import { shardPosition } from './boss';
import { CONFIG, V_HEIGHT, V_WIDTH } from './config';
import { rayEnd } from './physics';
import {
  ACCENT,
  DANGER,
  FONT_MONO,
  PHANTOM,
  SLATE_200,
  SLATE_400,
  SLATE_600,
  SLATE_700,
  SLATE_800,
  SPLITTER,
  drawAimLine,
  hexPath,
  rayScratch,
  shardScratch,
} from './renderShared';
import type { Boss, World } from './types';

const BOSS_TRIM: Record<Boss['kind'], string> = { bastion: DANGER, prism: SPLITTER, archivist: PHANTOM };

export function drawBossTelegraph(ctx: CanvasRenderingContext2D, world: World, b: Boss): void {
  const step = b.step;
  if (!step) return;
  const winding = b.windup > 0;
  const k = winding ? 1 - b.windup / b.windupMax : 1;
  switch (step.attack) {
    case 'fan': {
      if (!winding) return;
      const n = step.n ?? 5;
      ctx.strokeStyle = `rgba(248,113,113,${0.2 + k * 0.55})`;
      ctx.lineWidth = 1 + k;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const a = b.aimAngle + (i - (n - 1) / 2) * 0.19;
        ctx.moveTo(b.x + Math.cos(a) * b.radius, b.y + Math.sin(a) * b.radius);
        ctx.lineTo(b.x + Math.cos(a) * 260, b.y + Math.sin(a) * 260);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      break;
    }
    case 'lance':
      if (winding) drawAimLine(ctx, world, b.x, b.y, b.aimAngle, k, '248,113,113');
      break;
    case 'beam': {
      const end = rayEnd(world.tiles, b.x, b.y, b.aimAngle, 760, rayScratch);
      if (winding) {
        const locked = b.windup <= 0.45;
        const lockAlpha = world.reducedMotion ? 0.8 : 0.55 + 0.4 * (Math.floor(world.time * 16) % 2);
        ctx.strokeStyle = `rgba(248,113,113,${locked ? lockAlpha : 0.3 + k * 0.3})`;
        ctx.lineWidth = locked ? 2.5 : 1;
        ctx.setLineDash(locked ? [] : [8, 5]);
        ctx.beginPath();
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(end.x, end.y);
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        ctx.strokeStyle = 'rgba(248,113,113,0.85)';
        ctx.lineWidth = CONFIG.bossBeamHalfWidth * 2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(end.x, end.y);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.lineCap = 'butt';
      }
      ctx.lineWidth = 1;
      break;
    }
    case 'spiral':
    case 'barrage':
    case 'summon':
    case 'mines':
      if (winding) {
        ctx.strokeStyle = `rgba(248,113,113,${0.3 + k * 0.6})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius + 8 + (1 - k) * 22, 0, Math.PI * 2);
        ctx.stroke();
        ctx.lineWidth = 1;
      }
      break;
    case 'blink':
      if (winding) {
        ctx.strokeStyle = PHANTOM;
        ctx.globalAlpha = 0.3 + k * 0.6;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(b.targetX, b.targetY, b.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
      }
      break;
  }
}

export function drawBossBody(ctx: CanvasRenderingContext2D, world: World, b: Boss): void {
  const flash = b.hitFlash > 0 || (b.dying > 0 && !world.reducedMotion && Math.floor(world.time * 20) % 2 === 0);
  const trim = BOSS_TRIM[b.kind];
  const hull = flash ? '#ffffff' : SLATE_700;
  if (b.intro > 0) ctx.globalAlpha = Math.max(0.15, 1 - b.intro / CONFIG.bossIntroTime);

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(b.x + 3, b.y + 6, b.radius + 4, b.radius, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(b.x, b.y);
  switch (b.kind) {
    case 'bastion': {
      ctx.fillStyle = SLATE_800;
      ctx.fillRect(-28, -22, 10, 44);
      ctx.fillRect(18, -22, 10, 44);
      ctx.fillStyle = hull;
      ctx.beginPath();
      ctx.roundRect(-20, -18, 40, 36, 6);
      ctx.fill();
      ctx.strokeStyle = trim;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.lineWidth = 1;
      ctx.restore();
      // Twin siege barrels
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.turretAngle);
      ctx.fillStyle = SLATE_200;
      ctx.fillRect(6, -7, 22, 4);
      ctx.fillRect(6, 3, 22, 4);
      ctx.fillStyle = SLATE_600;
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'prism': {
      ctx.rotate(b.angle);
      ctx.fillStyle = hull;
      hexPath(ctx, 0, 0, b.radius);
      ctx.fill();
      ctx.strokeStyle = trim;
      ctx.lineWidth = 2;
      hexPath(ctx, 0, 0, b.radius - 6, Math.PI / 6);
      ctx.stroke();
      ctx.lineWidth = 1;
      break;
    }
    case 'archivist': {
      ctx.rotate(b.angle);
      ctx.fillStyle = hull;
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        const r = k % 2 === 0 ? b.radius : b.radius - 5;
        if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = trim;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, b.radius - 8, 0, Math.PI * 1.4);
      ctx.stroke();
      ctx.lineWidth = 1;
      break;
    }
  }
  ctx.restore();

  // Prism shield shards
  if (b.kind === 'prism') {
    for (let k = 0; k < b.shards; k++) {
      const s = shardPosition(b, k, shardScratch);
      ctx.fillStyle = SLATE_400;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y - CONFIG.bossShardRadius);
      ctx.lineTo(s.x + CONFIG.bossShardRadius * 0.7, s.y);
      ctx.lineTo(s.x, s.y + CONFIG.bossShardRadius);
      ctx.lineTo(s.x - CONFIG.bossShardRadius * 0.7, s.y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = SPLITTER;
      ctx.stroke();
    }
  }

  // Core: white while invulnerable, red when it can be hurt
  ctx.fillStyle = b.intro > 0 || b.shift > 0 ? SLATE_200 : b.stun > 0 ? SLATE_400 : DANGER;
  ctx.beginPath();
  ctx.arc(b.x, b.y, 6, 0, Math.PI * 2);
  ctx.fill();
  if (b.shift > 0) {
    ctx.strokeStyle = SLATE_200;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    const shiftSpin = world.reducedMotion ? 0 : world.time * 3;
    ctx.arc(b.x, b.y, b.radius + 10, shiftSpin, shiftSpin + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineWidth = 1;
  }
  if (b.stun > 0) {
    ctx.strokeStyle = ACCENT;
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius + 6, world.time * 4, world.time * 4 + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.globalAlpha = 1;
}

export function drawBossBanner(ctx: CanvasRenderingContext2D, b: Boss, tr: (text: string) => string): void {
  const t = b.intro;
  ctx.globalAlpha = Math.min(1, t / 0.5, (CONFIG.bossIntroTime - t) / 0.3 + 0.2);
  ctx.fillStyle = 'rgba(5,10,24,0.82)';
  ctx.fillRect(0, V_HEIGHT / 2 - 40, V_WIDTH, 80);
  ctx.fillStyle = DANGER;
  ctx.fillRect(0, V_HEIGHT / 2 - 40, V_WIDTH, 2);
  ctx.fillRect(0, V_HEIGHT / 2 + 38, V_WIDTH, 2);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `bold 12px ${FONT_MONO}`;
  ctx.fillText(tr('WARNING · HOSTILE CORE DETECTED'), V_WIDTH / 2, V_HEIGHT / 2 - 20);
  ctx.fillStyle = SLATE_200;
  ctx.font = 'bold 22px Inter, system-ui, sans-serif';
  ctx.fillText(tr(b.name), V_WIDTH / 2, V_HEIGHT / 2 + 4);
  ctx.fillStyle = SLATE_400;
  ctx.font = '12px Inter, system-ui, sans-serif';
  ctx.fillText(tr(b.subtitle), V_WIDTH / 2, V_HEIGHT / 2 + 24);
  ctx.globalAlpha = 1;
}
