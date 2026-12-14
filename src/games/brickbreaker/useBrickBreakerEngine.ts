'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  AmbientStar,
  Ball,
  Brick,
  BrickBreakerState,
  FloatingText,
  GameStatus,
  LaserBolt,
  Paddle,
  Particle,
  PowerUpItem,
  PowerUpType,
} from './types';
import {
  getMuted,
  playBrickDestroySound,
  playBrickHitSound,
  playExplosionSound,
  playGameOverSound,
  playLaserShotSound,
  playLevelCompleteSound,
  playLifeLostSound,
  playPaddleHitSound,
  playPowerupCollectSound,
  playPowerupSpawnSound,
  playStartGameSound,
  setMuted,
} from './sounds';
import { isTypingTarget } from '@/lib/keyTargets';

export const V_WIDTH = 600;
export const V_HEIGHT = 750;

const STORAGE_KEY = 'neon-brick-breaker-high-score';

function loadHighScore(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const val = localStorage.getItem(STORAGE_KEY);
    return val ? parseInt(val, 10) || 0 : 0;
  } catch {
    return 0;
  }
}

function saveHighScore(score: number): void {
  try {
    localStorage.setItem(STORAGE_KEY, String(score));
  } catch {
    /* noop */
  }
}

// ── Soft, Translucent, Ethereal Palette ("Dịu trong nhẹ") ───────────────────
export const SOFT_PALETTE = {
  sky: {
    main: '#38bdf8',
    light: '#bae6fd',
    glass: 'rgba(56, 189, 248, 0.28)',
    border: 'rgba(125, 211, 252, 0.85)',
    glow: 'rgba(56, 189, 248, 0.55)',
  },
  blush: {
    main: '#f472b6',
    light: '#fbcfe8',
    glass: 'rgba(244, 114, 182, 0.28)',
    border: 'rgba(249, 168, 212, 0.85)',
    glow: 'rgba(244, 114, 182, 0.55)',
  },
  mint: {
    main: '#34d399',
    light: '#a7f3d0',
    glass: 'rgba(52, 211, 153, 0.28)',
    border: 'rgba(110, 231, 183, 0.85)',
    glow: 'rgba(52, 211, 153, 0.55)',
  },
  lavender: {
    main: '#a78bfa',
    light: '#ddd6fe',
    glass: 'rgba(167, 139, 250, 0.28)',
    border: 'rgba(196, 181, 253, 0.85)',
    glow: 'rgba(167, 139, 250, 0.55)',
  },
  peach: {
    main: '#fb923c',
    light: '#fed7aa',
    glass: 'rgba(251, 146, 60, 0.28)',
    border: 'rgba(253, 186, 116, 0.85)',
    glow: 'rgba(251, 146, 60, 0.55)',
  },
  rose: {
    main: '#fb7185',
    light: '#fecdd3',
    glass: 'rgba(251, 113, 133, 0.32)',
    border: 'rgba(253, 164, 175, 0.9)',
    glow: 'rgba(251, 113, 133, 0.65)',
  },
  ice: {
    main: '#94a3b8',
    light: '#e2e8f0',
    glass: 'rgba(148, 163, 184, 0.22)',
    border: 'rgba(203, 213, 225, 0.75)',
    glow: 'rgba(148, 163, 184, 0.45)',
  },
};

const PATTERN_POWERUPS: Record<string, PowerUpType> = {
  '1': 'multiball',
  '2': 'laser',
  '3': 'expand',
  '4': 'fireball',
  '5': 'slow',
  '6': 'life',
  '7': 'bomb',
};

const PATTERN_PALETTES: Record<string, (typeof SOFT_PALETTE)[keyof typeof SOFT_PALETTE]> = {
  S: SOFT_PALETTE.sky,
  B: SOFT_PALETTE.blush,
  M: SOFT_PALETTE.mint,
  L: SOFT_PALETTE.lavender,
  P: SOFT_PALETTE.peach,
  R: SOFT_PALETTE.lavender,
  T: SOFT_PALETTE.blush,
  U: SOFT_PALETTE.ice,
  X: SOFT_PALETTE.rose,
};

// Pattern key: '.' empty | S/B/M/L/P normal | R 2-HP reinforced | T 3-HP reinforced | U unbreakable | X explosive | 1-7 powerup
const HANDCRAFTED_PATTERNS: Record<number, string[]> = {
  5: [
    'RR.12.RR',
    'RS.XX.SR',
    'RS.LL.SR',
    'RM.34.MR',
    'RM.BB.MR',
    'RS.XX.SR',
    'RS.MM.SR',
    'RR.SS.RR',
  ],
  6: [
    'RRRRRRRR',
    '.B1SS2B.',
    '..MXXM..',
    '...43...',
    '...XX...',
    '..LMML..',
    '.S5BB7S.',
    'RRRRRRRR',
  ],
  7: [
    '.RRRRRR.',
    'R.1SS2.R',
    'U.MXXM.U',
    'U.L47L.U',
    'U.MXXM.U',
    'R.B35B.R',
    '.RLLLLR.',
    '..SSSS..',
  ],
  8: [
    'R.L.L.R.',
    '.S.X.S.2',
    'M.R.R.M.',
    '.1.T.4.B',
    'B.X.X.B.',
    '.M.R.R.M',
    '3.S.7.S.',
    '.R.L.L.R',
  ],
  9: [
    '.RR..RR.',
    'R1BRRB2R',
    'BMX46XMB',
    'BSLLLLSB',
    '.BMMMMB.',
    '..RSSR..',
    '...X7...',
    '....R...',
  ],
  10: [
    'TTTTTTTT',
    'R.1X4X2R',
    'UULLLLUU',
    '.S.MM.S.',
    'UU.73.UU',
    'R.XBBX.R',
    '.L5SS6L.',
    'U..RR..U',
    '.SSSSSS.',
  ],
  11: [
    'SSSS.LLL',
    '.MMMM.BB',
    '1.XXXX.2',
    'RRR..RRR',
    'B.PPPP.M',
    '.L.47.S.',
    'MM.RR.LL',
    '3.SSSS.6',
    '.RRRRRR.',
  ],
  12: [
    '1..46..2',
    'R..XX..R',
    'RL.TT.LR',
    'RSMTTMSR',
    'RBBXXBBR',
    'RLLLLLLR',
    'U.R37R.U',
    '.SSSSSS.',
    '..RRRR..',
  ],
  13: [
    'RR....RR',
    '.RL..LR.',
    '..TXXT..',
    '.1B..B2.',
    'MS....SM',
    '.4L..L7.',
    '..TXXT..',
    '.RM..MR.',
    'RR.36.RR',
  ],
  14: [
    'T.TTTT.T',
    'RX1MM2XR',
    'UU.RR.UU',
    'L.X47X.L',
    'TT.SS.TT',
    '.U.BB.U.',
    'M.R53R.M',
    'RRX61XRR',
    '.LLLLLL.',
    'RR.SS.RR',
  ],
  15: [
    '.TTTTTT.',
    'T1XLLX2T',
    'U.M46M.U',
    'RL.XX.LR',
    'TS7TT3ST',
    'RL.XX.LR',
    'U.B51B.U',
    'T.SSSS.T',
    '.RRRRRR.',
    '..XXXX..',
  ],
};

function buildBricksFromPattern(
  pattern: string[],
  paddingX: number,
  paddingTop: number,
  brickWidth: number,
  brickHeight: number,
  gap: number
): Brick[] {
  const bricks: Brick[] = [];

  pattern.forEach((rowStr, r) => {
    for (let c = 0; c < rowStr.length; c++) {
      const ch = rowStr[c];
      if (!ch || ch === '.') continue;

      const x = paddingX + c * (brickWidth + gap);
      const y = paddingTop + r * (brickHeight + gap);
      const pUp = PATTERN_POWERUPS[ch];

      let type: Brick['type'] = 'normal';
      let health = 1;
      let style = PATTERN_PALETTES[ch] || SOFT_PALETTE.sky;

      if (pUp) {
        type = 'powerup';
        style = SOFT_PALETTE.peach;
      } else if (ch === 'U') {
        type = 'unbreakable';
        health = 999;
      } else if (ch === 'X') {
        type = 'explosive';
      } else if (ch === 'R') {
        type = 'reinforced';
        health = 2;
      } else if (ch === 'T') {
        type = 'reinforced';
        health = 3;
      }

      bricks.push({
        id: `b-${r}-${c}`,
        row: r,
        col: c,
        x,
        y,
        width: brickWidth,
        height: brickHeight,
        type,
        health,
        maxHealth: health,
        color: style.main,
        glowColor: style.glow,
        glassFill: style.glass,
        borderColor: style.border,
        powerUp: pUp,
      });
    }
  });

  return bricks;
}

// ── Handcrafted Levels (1–15) + Endless Procedural (16+) ────────────────────
function buildLevelBricks(level: number): Brick[] {
  const bricks: Brick[] = [];
  const cols = 8;
  const paddingX = 36;
  const paddingTop = 70;
  const brickWidth = Math.floor((V_WIDTH - paddingX * 2 - (cols - 1) * 8) / cols); // ~58px
  const brickHeight = 22;
  const gap = 8;

  // Level 1: "Neon Sunrise" - Soft pyramid of pastel glass
  if (level === 1) {
    const rows = 6;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if ((r === 0 && (c < 2 || c > 5)) || (r === 1 && (c < 1 || c > 6))) continue;

        const x = paddingX + c * (brickWidth + gap);
        const y = paddingTop + r * (brickHeight + gap);

        let style = SOFT_PALETTE.sky;
        let pUp: PowerUpType | undefined;
        if (r === 0 || r === 1) style = SOFT_PALETTE.blush;
        else if (r === 2 || r === 3) style = SOFT_PALETTE.lavender;
        else style = SOFT_PALETTE.mint;

        if (r === 2 && (c === 2 || c === 5)) pUp = 'multiball';
        if (r === 4 && c === 3) pUp = 'laser';
        if (r === 3 && c === 4) pUp = 'expand';

        bricks.push({
          id: `b-${r}-${c}`,
          row: r,
          col: c,
          x,
          y,
          width: brickWidth,
          height: brickHeight,
          type: pUp ? 'powerup' : 'normal',
          health: 1,
          maxHealth: 1,
          color: style.main,
          glowColor: style.glow,
          glassFill: style.glass,
          borderColor: style.border,
          powerUp: pUp,
        });
      }
    }
    return bricks;
  }

  // Level 2: "Cyber Shield" - Soft lavender shield protecting explosive peach cores
  if (level === 2) {
    const rows = 7;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = paddingX + c * (brickWidth + gap);
        const y = paddingTop + r * (brickHeight + gap);

        const isOuter = r === 0 || r === rows - 1 || c === 0 || c === cols - 1;
        const isCenter = (r === 2 || r === 3 || r === 4) && (c === 3 || c === 4);
        const isExplosive = (r === 2 && c === 2) || (r === 4 && c === 5);

        let type: Brick['type'] = 'normal';
        let health = 1;
        let style = SOFT_PALETTE.sky;
        let pUp: PowerUpType | undefined;

        if (isExplosive) {
          type = 'explosive';
          style = SOFT_PALETTE.rose;
        } else if (isOuter) {
          type = 'reinforced';
          health = 2;
          style = SOFT_PALETTE.lavender;
        } else if (isCenter) {
          type = 'powerup';
          pUp = r === 2 ? 'fireball' : 'multiball';
          style = SOFT_PALETTE.peach;
        } else {
          style = SOFT_PALETTE.mint;
        }

        bricks.push({
          id: `b-${r}-${c}`,
          row: r,
          col: c,
          x,
          y,
          width: brickWidth,
          height: brickHeight,
          type,
          health,
          maxHealth: health,
          color: style.main,
          glowColor: style.glow,
          glassFill: style.glass,
          borderColor: style.border,
          powerUp: pUp,
        });
      }
    }
    return bricks;
  }

  // Level 3: "Invader Matrix" - Soft mint & blush alien pattern
  if (level === 3) {
    const pattern = [
      '..XXXX..',
      '.XXXXXX.',
      'XX.XX.XX',
      'XXXXXXXX',
      'X.XXXX.X',
      'X.X..X.X',
      '..X..X..',
    ];

    pattern.forEach((rowStr, r) => {
      for (let c = 0; c < cols; c++) {
        if (rowStr[c] !== 'X') continue;
        const x = paddingX + c * (brickWidth + gap);
        const y = paddingTop + r * (brickHeight + gap);

        const isEye = (r === 2 && (c === 2 || c === 5)) || (r === 4 && (c === 1 || c === 6));
        const isWing = c === 0 || c === cols - 1;

        let type: Brick['type'] = 'normal';
        let health = 1;
        let style = SOFT_PALETTE.mint;
        let pUp: PowerUpType | undefined;

        if (isEye) {
          type = 'explosive';
          style = SOFT_PALETTE.rose;
        } else if (isWing) {
          type = 'reinforced';
          health = 2;
          style = SOFT_PALETTE.blush;
        } else if (r === 0) {
          type = 'powerup';
          pUp = c === 3 ? 'laser' : 'expand';
          style = SOFT_PALETTE.peach;
        } else {
          style = SOFT_PALETTE.sky;
        }

        bricks.push({
          id: `b-${r}-${c}`,
          row: r,
          col: c,
          x,
          y,
          width: brickWidth,
          height: brickHeight,
          type,
          health,
          maxHealth: health,
          color: style.main,
          glowColor: style.glow,
          glassFill: style.glass,
          borderColor: style.border,
          powerUp: pUp,
        });
      }
    });
    return bricks;
  }

  // Level 4: "Diamond Vault" - Frosted titanium corners with soft glowing core
  if (level === 4) {
    const rows = 8;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = paddingX + c * (brickWidth + gap);
        const y = paddingTop + r * (brickHeight + gap);

        const isCorner = (r === 0 || r === 1) && (c === 0 || c === cols - 1);
        const isExplosive = (r === 3 && (c === 2 || c === 5)) || (r === 5 && (c === 3 || c === 4));
        const isCenterVault = (r === 3 || r === 4) && (c === 3 || c === 4);

        let type: Brick['type'] = 'normal';
        let health = 1;
        let style = SOFT_PALETTE.sky;
        let pUp: PowerUpType | undefined;

        if (isCorner) {
          type = 'unbreakable';
          health = 999;
          style = SOFT_PALETTE.ice;
        } else if (isExplosive) {
          type = 'explosive';
          style = SOFT_PALETTE.rose;
        } else if (isCenterVault) {
          type = 'powerup';
          pUp = r === 3 ? 'fireball' : 'bomb';
          style = SOFT_PALETTE.peach;
        } else if (r % 2 === 0) {
          type = 'reinforced';
          health = 2;
          style = SOFT_PALETTE.lavender;
        }

        bricks.push({
          id: `b-${r}-${c}`,
          row: r,
          col: c,
          x,
          y,
          width: brickWidth,
          height: brickHeight,
          type,
          health,
          maxHealth: health,
          color: style.main,
          glowColor: style.glow,
          glassFill: style.glass,
          borderColor: style.border,
          powerUp: pUp,
        });
      }
    }
    return bricks;
  }

  // Levels 5–15: Handcrafted themed sectors
  const pattern = HANDCRAFTED_PATTERNS[level];
  if (pattern) {
    return buildBricksFromPattern(pattern, paddingX, paddingTop, brickWidth, brickHeight, gap);
  }

  // Level 16+: Endless Procedural Soft-Neon Labyrinth
  const rows = Math.min(10, 8 + Math.floor((level - 16) / 2));
  const grid: (Brick | null)[][] = Array.from({ length: rows }, () => Array(cols).fill(null));

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if ((r + c + level) % 7 === 0) continue;

      const x = paddingX + c * (brickWidth + gap);
      const y = paddingTop + r * (brickHeight + gap);

      const rand = Math.sin(r * 12.9898 + c * 78.233 + level * 37.719) * 43758.5453;
      const seed = Math.abs(rand - Math.floor(rand));

      let type: Brick['type'] = 'normal';
      let health = 1;
      let style = SOFT_PALETTE.sky;
      let pUp: PowerUpType | undefined;

      // Leave center columns and bottom row clear of unbreakable blocks to prevent trapping bricks
      if (seed < 0.08 && c !== 3 && c !== 4 && r < rows - 1) {
        type = 'unbreakable';
        health = 999;
        style = SOFT_PALETTE.ice;
      } else if (seed < 0.22) {
        type = 'explosive';
        style = SOFT_PALETTE.rose;
      } else if (seed < 0.38) {
        type = 'powerup';
        const pTypes: PowerUpType[] = ['laser', 'multiball', 'fireball', 'expand', 'slow', 'life', 'bomb'];
        pUp = pTypes[Math.floor(seed * 100) % pTypes.length];
        style = SOFT_PALETTE.peach;
      } else if (seed < 0.65) {
        type = 'reinforced';
        health = Math.min(3, 2 + Math.floor(level / 4));
        style = SOFT_PALETTE.lavender;
      } else {
        const colorPalette = [SOFT_PALETTE.sky, SOFT_PALETTE.blush, SOFT_PALETTE.mint, SOFT_PALETTE.lavender];
        style = colorPalette[(r + c) % colorPalette.length];
      }

      const brick: Brick = {
        id: `b-${r}-${c}`,
        row: r,
        col: c,
        x,
        y,
        width: brickWidth,
        height: brickHeight,
        type,
        health,
        maxHealth: health,
        color: style.main,
        glowColor: style.glow,
        glassFill: style.glass,
        borderColor: style.border,
        powerUp: pUp,
      };
      grid[r][c] = brick;
      bricks.push(brick);
    }
  }

  // Guarantee 100% reachability: BFS from perimeter through non-unbreakable cells.
  // If any breakable brick is sealed off, downgrade blocking unbreakable bricks to reinforced.
  for (let pass = 0; pass < rows * cols; pass++) {
    const visited = Array.from({ length: rows }, () => Array(cols).fill(false));
    const queue: [number, number][] = [];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const isBorder = r === 0 || r === rows - 1 || c === 0 || c === cols - 1;
        if (isBorder && grid[r][c]?.type !== 'unbreakable') {
          visited[r][c] = true;
          queue.push([r, c]);
        }
      }
    }

    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    let head = 0;
    while (head < queue.length) {
      const [cr, cc] = queue[head++];
      for (const [dr, dc] of dirs) {
        const nr = cr + dr;
        const nc = cc + dc;
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols || visited[nr][nc]) continue;
        if (grid[nr][nc]?.type === 'unbreakable') continue;
        visited[nr][nc] = true;
        queue.push([nr, nc]);
      }
    }

    const hasUnreachableBreakable = grid.some((row, r) =>
      row.some((cell, c) => cell && cell.type !== 'unbreakable' && !visited[r][c])
    );
    if (!hasUnreachableBreakable) break;

    let downgraded = false;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const brick = grid[r][c];
        if (!brick || brick.type !== 'unbreakable') continue;
        const touchesUnvisitedOpen = dirs.some(([dr, dc]) => {
          const nr = r + dr;
          const nc = c + dc;
          return (
            nr >= 0 &&
            nr < rows &&
            nc >= 0 &&
            nc < cols &&
            !visited[nr][nc] &&
            grid[nr][nc]?.type !== 'unbreakable'
          );
        });
        if (touchesUnvisitedOpen) {
          brick.type = 'reinforced';
          brick.health = 3;
          brick.maxHealth = 3;
          brick.color = SOFT_PALETTE.lavender.main;
          brick.glowColor = SOFT_PALETTE.lavender.glow;
          brick.glassFill = SOFT_PALETTE.lavender.glass;
          brick.borderColor = SOFT_PALETTE.lavender.border;
          downgraded = true;
        }
      }
    }
    if (!downgraded) break;
  }

  return bricks;
}

// Four-point sparkle, the mark on a brick that holds a power-up.
function drawSparkle(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  const k = r * 0.28;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx + k, cy - k, cx + r, cy);
  ctx.quadraticCurveTo(cx + k, cy + k, cx, cy + r);
  ctx.quadraticCurveTo(cx - k, cy + k, cx - r, cy);
  ctx.quadraticCurveTo(cx - k, cy - k, cx, cy - r);
  ctx.closePath();
  ctx.fill();
}

const FLAME_PATH =
  'M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3.2 2.2-5.3 3.6-7.3.4 1.9 1.4 3 2.5 3.4C11.5 7.4 12.6 4.6 15 3c-.2 3 1.2 4.7 2.4 6.4 1 1.4 1.6 3 1.6 4.8C19 18.2 16 21 12 21Z';
let flamePath: Path2D | null = null;

// Line marks drawn inside a falling power-up capsule (vector shapes, no emoji text).
// Draws in the current fill/stroke style, centred on (cx, cy), about 10px tall.
function drawPowerUpMark(ctx: CanvasRenderingContext2D, type: PowerUpType, cx: number, cy: number): void {
  ctx.save();
  ctx.lineWidth = 1.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  switch (type) {
    case 'laser':
      ctx.moveTo(cx + 1, cy - 5);
      ctx.lineTo(cx - 3, cy + 0.5);
      ctx.lineTo(cx, cy + 0.5);
      ctx.lineTo(cx - 1, cy + 5);
      ctx.lineTo(cx + 3, cy - 0.5);
      ctx.lineTo(cx, cy - 0.5);
      ctx.closePath();
      ctx.fill();
      break;
    case 'multiball':
      ctx.arc(cx, cy - 2.6, 2, 0, Math.PI * 2);
      ctx.moveTo(cx - 1.4, cy + 2.6);
      ctx.arc(cx - 3.4, cy + 2.6, 2, 0, Math.PI * 2);
      ctx.moveTo(cx + 5.4, cy + 2.6);
      ctx.arc(cx + 3.4, cy + 2.6, 2, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'expand':
      ctx.moveTo(cx - 6, cy);
      ctx.lineTo(cx + 6, cy);
      ctx.moveTo(cx - 3.5, cy - 2.5);
      ctx.lineTo(cx - 6, cy);
      ctx.lineTo(cx - 3.5, cy + 2.5);
      ctx.moveTo(cx + 3.5, cy - 2.5);
      ctx.lineTo(cx + 6, cy);
      ctx.lineTo(cx + 3.5, cy + 2.5);
      ctx.stroke();
      break;
    case 'fireball':
      // The flame from the site's Glyph set, scaled from its 24-unit grid.
      flamePath ??= new Path2D(FLAME_PATH);
      ctx.translate(cx - 5.5, cy - 5.75);
      ctx.scale(0.46, 0.46);
      ctx.fill(flamePath);
      break;
    case 'slow':
      ctx.moveTo(cx - 3.5, cy - 5);
      ctx.lineTo(cx + 3.5, cy - 5);
      ctx.lineTo(cx - 3.5, cy + 5);
      ctx.lineTo(cx + 3.5, cy + 5);
      ctx.closePath();
      ctx.stroke();
      break;
    case 'life':
      ctx.moveTo(cx, cy + 4.5);
      ctx.bezierCurveTo(cx - 6.5, cy, cx - 4, cy - 6, cx, cy - 2.5);
      ctx.bezierCurveTo(cx + 4, cy - 6, cx + 6.5, cy, cx, cy + 4.5);
      ctx.closePath();
      ctx.fill();
      break;
    case 'bomb':
      ctx.arc(cx - 0.8, cy + 1.2, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx + 1.6, cy - 1.4);
      ctx.quadraticCurveTo(cx + 2.4, cy - 3.6, cx + 4, cy - 3.8);
      // Spark at the end of the fuse.
      ctx.moveTo(cx + 5.4, cy - 6.2);
      ctx.lineTo(cx + 5.4, cy - 5.4);
      ctx.moveTo(cx + 6.6, cy - 4.4);
      ctx.lineTo(cx + 7.2, cy - 4.4);
      ctx.moveTo(cx + 6.3, cy - 5.9);
      ctx.lineTo(cx + 6.8, cy - 6.4);
      ctx.stroke();
      break;
  }
  ctx.restore();
}

// Generate lightweight drifting ambient stardust
function createAmbientStars(count = 20): AmbientStar[] {
  const stars: AmbientStar[] = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: Math.random() * V_WIDTH,
      y: Math.random() * V_HEIGHT,
      size: Math.random() * 1.5 + 0.6,
      alpha: Math.random() * 0.4 + 0.15,
      speed: Math.random() * 0.25 + 0.08,
      pulsePhase: Math.random() * Math.PI * 2,
    });
  }
  return stars;
}

export function useBrickBreakerEngine(initialHighScore = 0, powerUpLabels?: Record<PowerUpType, string>) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  // Pick-up text in the player's language (the screen passes it in).
  const powerUpLabelsRef = useRef(powerUpLabels);
  useEffect(() => {
    powerUpLabelsRef.current = powerUpLabels;
  }, [powerUpLabels]);

  // ── Engine Refs for Hot-Path 60fps Loop ───────────────────────────────────
  const runIdRef = useRef<number>(0);
  const statusRef = useRef<GameStatus>('IDLE');
  const scoreRef = useRef<number>(0);
  const highScoreRef = useRef<number>(Math.max(loadHighScore(), initialHighScore));
  const gameOverTimeRef = useRef<number>(0);
  const levelRef = useRef<number>(1);
  const livesRef = useRef<number>(3);
  const comboRef = useRef<number>(0);
  const maxComboRef = useRef<number>(0);
  const bricksBrokenRef = useRef<number>(0);

  const paddleRef = useRef<Paddle>({
    x: (V_WIDTH - 100) / 2,
    y: V_HEIGHT - 45,
    width: 100,
    height: 14,
    speed: 9.0,
    laserTimer: 0,
    fireCooldown: 0,
    expandTimer: 0,
    sticky: false,
  });

  const ballsRef = useRef<Ball[]>([]);
  const bricksRef = useRef<Brick[]>([]);
  const powerUpsRef = useRef<PowerUpItem[]>([]);
  const lasersRef = useRef<LaserBolt[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const floatingTextsRef = useRef<FloatingText[]>([]);
  const ambientStarsRef = useRef<AmbientStar[]>(createAmbientStars(20));

  const keysRef = useRef<Set<string>>(new Set());
  const mousePosRef = useRef<number | null>(null);
  const screenShakeRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const hudSyncTimerRef = useRef<number>(0);

  // ── React State for HUD & UI Overlays ────────────────────────────────────
  const [hudState, setHudState] = useState<BrickBreakerState>(() => ({
    runId: 0,
    status: 'IDLE',
    score: 0,
    highScore: Math.max(loadHighScore(), initialHighScore),
    level: 1,
    lives: 3,
    combo: 0,
    maxCombo: 0,
    bricksBroken: 0,
    isMuted: getMuted(),
    activePowerups: {
      laser: 0,
      expand: 0,
      fireball: 0,
      slow: 0,
    },
  }));

  // Sync high score if external best score (e.g. from user profile) updates
  useEffect(() => {
    if (initialHighScore > highScoreRef.current) {
      highScoreRef.current = initialHighScore;
      setHudState((prev) => ({
        ...prev,
        highScore: Math.max(prev.highScore, initialHighScore),
      }));
    }
  }, [initialHighScore]);

  // Sync HUD state reliably
  const syncHud = useCallback(() => {
    const activeFireball = ballsRef.current.some((b) => b.isFireball);
    setHudState({
      runId: runIdRef.current,
      status: statusRef.current,
      score: scoreRef.current,
      highScore: highScoreRef.current,
      level: levelRef.current,
      lives: livesRef.current,
      combo: comboRef.current,
      maxCombo: maxComboRef.current,
      bricksBroken: bricksBrokenRef.current,
      isMuted: getMuted(),
      activePowerups: {
        laser: Math.ceil(paddleRef.current.laserTimer),
        expand: Math.ceil(paddleRef.current.expandTimer),
        fireball: activeFireball ? 1 : 0,
        slow: 0,
      },
    });
  }, []);

  const addScore = useCallback((points: number) => {
    scoreRef.current += points;
    if (scoreRef.current > highScoreRef.current) {
      highScoreRef.current = scoreRef.current;
      saveHighScore(scoreRef.current);
    }
  }, []);

  // Spawn an initial ball resting on the paddle
  const resetBallOnPaddle = useCallback(() => {
    const paddle = paddleRef.current;
    ballsRef.current = [
      {
        id: `ball-${Date.now()}`,
        x: paddle.x + paddle.width / 2,
        y: paddle.y - 8,
        vx: 0,
        vy: 0,
        radius: 6.5,
        speed: Math.min(14.5, 8.0 + (levelRef.current - 1) * 0.35),
        isFireball: false,
        fireballTimer: 0,
        trail: [],
        stuckToPaddle: true,
        stuckOffset: 0,
      },
    ];
  }, []);

  // Launch stuck balls from paddle
  const launchBall = useCallback(() => {
    let launched = false;
    ballsRef.current.forEach((ball) => {
      if (ball.stuckToPaddle) {
        ball.stuckToPaddle = false;
        const paddle = paddleRef.current;
        const normalized = (ball.x - (paddle.x + paddle.width / 2)) / (paddle.width / 2);
        const angle = normalized * 0.6;
        ball.vx = ball.speed * Math.sin(angle);
        ball.vy = -Math.abs(ball.speed * Math.cos(angle));

        if (Math.abs(ball.vx) < 1.0) {
          ball.vx = (Math.random() > 0.5 ? 1 : -1) * 1.5;
        }

        launched = true;
      }
    });
    if (launched) {
      playPaddleHitSound(0);
      syncHud();
    }
  }, [syncHud]);

  // Fire laser bolts from paddle tips
  const fireLaser = useCallback(() => {
    const paddle = paddleRef.current;
    if (paddle.laserTimer <= 0 || paddle.fireCooldown > 0) return;

    paddle.fireCooldown = 0.22;

    const leftX = paddle.x + 8;
    const rightX = paddle.x + paddle.width - 8;
    const boltY = paddle.y - 4;

    lasersRef.current.push(
      {
        id: `laser-${Date.now()}-1`,
        x: leftX,
        y: boltY,
        vy: -14,
        width: 3,
        height: 12,
        color: SOFT_PALETTE.blush.main,
      },
      {
        id: `laser-${Date.now()}-2`,
        x: rightX,
        y: boltY,
        vy: -14,
        width: 3,
        height: 12,
        color: SOFT_PALETTE.blush.main,
      }
    );

    playLaserShotSound();
  }, []);

  // Spawn lightweight particle sparks (capped to 25 to prevent GC/render lag)
  const spawnParticles = useCallback((x: number, y: number, color: string, count = 6) => {
    if (particlesRef.current.length > 25) return;
    const toSpawn = Math.min(count, 30 - particlesRef.current.length);

    for (let i = 0; i < toSpawn; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 3.5 + 1.0;
      particlesRef.current.push({
        id: `p-${Date.now()}-${Math.random()}`,
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: Math.random() * 2.2 + 1.2,
        color,
        alpha: 0.85,
        decay: Math.random() * 0.035 + 0.025,
        life: 1,
        maxLife: 1,
      });
    }
  }, []);

  // Spawn floating combo or award text
  const spawnFloatingText = useCallback((text: string, x: number, y: number, color = '#7dd3fc') => {
    if (floatingTextsRef.current.length > 5) {
      floatingTextsRef.current.shift();
    }
    floatingTextsRef.current.push({
      id: `ft-${Date.now()}-${Math.random()}`,
      text,
      x,
      y,
      vy: -1.2,
      color,
      alpha: 1,
      life: 1,
      scale: 1,
    });
  }, []);

  // Drop a powerup item
  const spawnPowerUp = useCallback((x: number, y: number, type: PowerUpType) => {
    const meta: Record<PowerUpType, { color: string; label: string }> = {
      laser: { color: SOFT_PALETTE.blush.main, label: 'LASER CANNON' },
      multiball: { color: SOFT_PALETTE.sky.main, label: 'MULTI-BALL' },
      expand: { color: SOFT_PALETTE.peach.main, label: 'EXPAND PADDLE' },
      fireball: { color: SOFT_PALETTE.rose.main, label: 'FIREBALL' },
      slow: { color: SOFT_PALETTE.lavender.main, label: 'SLOW MOTION' },
      life: { color: SOFT_PALETTE.mint.main, label: 'EXTRA LIFE' },
      bomb: { color: '#fb7185', label: 'CYBER BOMB' },
    };

    const itemMeta = meta[type] || meta.multiball;
    powerUpsRef.current.push({
      id: `pup-${Date.now()}-${Math.random()}`,
      x: x - 14,
      y,
      width: 28,
      height: 18,
      type,
      vy: 2.2,
      color: itemMeta.color,
      label: itemMeta.label,
    });

    playPowerupSpawnSound();
  }, []);

  // Detonate explosive brick
  const detonateExplosiveBrick = useCallback(
    (targetBrick: Brick) => {
      screenShakeRef.current = 8;
      playExplosionSound();
      spawnParticles(targetBrick.x + targetBrick.width / 2, targetBrick.y + targetBrick.height / 2, SOFT_PALETTE.rose.main, 10);

      const blastRadius = 85;
      const chainQueue: Brick[] = [targetBrick];
      const visitedIds = new Set<string>([targetBrick.id]);

      while (chainQueue.length > 0) {
        const current = chainQueue.shift()!;
        const blastCenterX = current.x + current.width / 2;
        const blastCenterY = current.y + current.height / 2;

        bricksRef.current.forEach((brick) => {
          if (brick.health <= 0 || visitedIds.has(brick.id) || brick.type === 'unbreakable') return;
          const bCenterX = brick.x + brick.width / 2;
          const bCenterY = brick.y + brick.height / 2;
          const dist = Math.hypot(bCenterX - blastCenterX, bCenterY - blastCenterY);

          if (dist <= blastRadius) {
            visitedIds.add(brick.id);
            brick.health = 0;
            bricksBrokenRef.current += 1;
            addScore(150 * levelRef.current);
            spawnParticles(bCenterX, bCenterY, brick.glowColor, 5);
            if (brick.type === 'explosive') {
              chainQueue.push(brick);
            }
          }
        });
      }
      syncHud();
    },
    [addScore, spawnParticles, syncHud]
  );

  // Apply collected power-up
  const applyPowerUp = useCallback(
    (item: PowerUpItem) => {
      playPowerupCollectSound();
      spawnFloatingText(powerUpLabelsRef.current?.[item.type] ?? item.label, item.x, item.y - 10, item.color);

      switch (item.type) {
        case 'laser': {
          paddleRef.current.laserTimer = 3.0; // Snappy 3s duration as requested
          break;
        }
        case 'expand': {
          paddleRef.current.expandTimer = 6.0; // Reduced duration
          paddleRef.current.width = 140;
          break;
        }
        case 'fireball': {
          ballsRef.current.forEach((b) => {
            b.isFireball = true;
            b.fireballTimer = 5.0; // Reduced duration
          });
          break;
        }
        case 'slow': {
          ballsRef.current.forEach((b) => {
            b.vx *= 0.68;
            b.vy *= 0.68;
          });
          break;
        }
        case 'multiball': {
          const currentBalls = [...ballsRef.current];
          currentBalls.forEach((base) => {
            const speed = base.stuckToPaddle ? base.speed : Math.hypot(base.vx, base.vy) || base.speed;
            const baseAngle = base.stuckToPaddle ? -Math.PI / 2 : Math.atan2(base.vy, base.vx);
            const angles = [-0.38, 0.38];
            angles.forEach((offsetAngle) => {
              const newAngle = baseAngle + offsetAngle;
              ballsRef.current.push({
                id: `ball-${Date.now()}-${Math.random()}`,
                x: base.x,
                y: base.y,
                vx: Math.cos(newAngle) * speed,
                vy: Math.sin(newAngle) * speed,
                radius: base.radius,
                speed: base.speed,
                isFireball: base.isFireball,
                fireballTimer: base.fireballTimer,
                trail: [],
                stuckToPaddle: false,
              });
            });
          });
          break;
        }
        case 'life': {
          if (livesRef.current < 5) {
            livesRef.current += 1;
          }
          break;
        }
        case 'bomb': {
          screenShakeRef.current = 6;
          playExplosionSound();
          const breakables = bricksRef.current.filter((b) => b.type !== 'unbreakable' && b.health > 0);
          const victims = breakables.sort(() => 0.5 - Math.random()).slice(0, 5);
          victims.forEach((vic) => {
            vic.health = 0;
            bricksBrokenRef.current += 1;
            addScore(120 * levelRef.current);
            spawnParticles(vic.x + vic.width / 2, vic.y + vic.height / 2, vic.glowColor, 5);
          });
          break;
        }
      }
      syncHud();
    },
    [addScore, spawnFloatingText, spawnParticles, syncHud]
  );

  // Load a stage
  const loadLevel = useCallback(
    (lvl: number) => {
      levelRef.current = lvl;
      bricksRef.current = buildLevelBricks(lvl);
      powerUpsRef.current = [];
      lasersRef.current = [];
      particlesRef.current = [];
      floatingTextsRef.current = [];
      comboRef.current = 0;

      // Always reset all active power-ups and paddle state to default for the level
      paddleRef.current.laserTimer = 0;
      paddleRef.current.expandTimer = 0;
      paddleRef.current.width = 100;
      paddleRef.current.fireCooldown = 0;
      paddleRef.current.x = (V_WIDTH - 100) / 2;

      resetBallOnPaddle();
      syncHud();
    },
    [resetBallOnPaddle, syncHud]
  );

  // Advance to next stage from Stage Clear popup
  const nextLevel = useCallback(() => {
    loadLevel(levelRef.current + 1);
    statusRef.current = 'PLAYING';
    syncHud();
  }, [loadLevel, syncHud]);

  // Coin continue: one more life on the same stage, score kept
  const revive = useCallback(() => {
    if (statusRef.current !== 'GAME_OVER') return;
    livesRef.current = 1;
    comboRef.current = 0;
    resetBallOnPaddle();
    statusRef.current = 'PLAYING';
    syncHud();
  }, [resetBallOnPaddle, syncHud]);

  // Start / Restart game
  const startGame = useCallback(() => {
    runIdRef.current += 1;
    statusRef.current = 'PLAYING';
    scoreRef.current = 0;
    livesRef.current = 3;
    comboRef.current = 0;
    maxComboRef.current = 0;
    bricksBrokenRef.current = 0;

    paddleRef.current.laserTimer = 0;
    paddleRef.current.expandTimer = 0;
    paddleRef.current.width = 100;

    loadLevel(1);
    playStartGameSound();
    syncHud();
  }, [loadLevel, syncHud]);

  const pauseGame = useCallback(() => {
    if (statusRef.current === 'PLAYING') {
      statusRef.current = 'PAUSED';
      syncHud();
    } else if (statusRef.current === 'PAUSED') {
      statusRef.current = 'PLAYING';
      lastTimeRef.current = performance.now();
      syncHud();
    }
  }, [syncHud]);

  const toggleMute = useCallback(() => {
    const next = !getMuted();
    setMuted(next);
    setHudState((prev) => ({ ...prev, isMuted: next }));
  }, []);

  // Handle paddle input
  const setPaddleTargetX = useCallback((canvasX: number) => {
    mousePosRef.current = canvasX;
  }, []);

  // ── 60FPS Game Loop with Delta-Time Physics & Ultra-Lightweight Rendering ──
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;

    const gameLoop = (timestamp: number) => {
      // Schedule the next frame first so one exception cannot stop the loop.
      animId = requestAnimationFrame(gameLoop);
      try {
      if (!lastTimeRef.current) lastTimeRef.current = timestamp;
      const dt = Math.min((timestamp - lastTimeRef.current) / 1000, 0.05);
      lastTimeRef.current = timestamp;

      // Update ambient stars
      ambientStarsRef.current.forEach((star) => {
        star.y -= star.speed;
        star.pulsePhase += 0.02;
        if (star.y < 0) {
          star.y = V_HEIGHT;
          star.x = Math.random() * V_WIDTH;
        }
      });

      // ── 1. Update Game Physics ─────────────────────────────────────────────
      if (statusRef.current === 'PLAYING') {
        const paddle = paddleRef.current;

        // Throttled HUD sync (every 120ms)
        hudSyncTimerRef.current += dt;
        if (hudSyncTimerRef.current >= 0.12) {
          hudSyncTimerRef.current = 0;
          syncHud();
        }

        // Timers update
        if (paddle.laserTimer > 0) {
          paddle.laserTimer = Math.max(0, paddle.laserTimer - dt);
        }
        if (paddle.expandTimer > 0) {
          paddle.expandTimer = Math.max(0, paddle.expandTimer - dt);
          if (paddle.expandTimer === 0) {
            paddle.width = 100;
          }
        }
        if (paddle.fireCooldown > 0) {
          paddle.fireCooldown = Math.max(0, paddle.fireCooldown - dt);
        }

        // Screen shake decay
        if (screenShakeRef.current > 0) {
          screenShakeRef.current = Math.max(0, screenShakeRef.current - dt * 25);
        }

        // Paddle Movement
        if (mousePosRef.current !== null) {
          const targetX = mousePosRef.current - paddle.width / 2;
          paddle.x += (targetX - paddle.x) * 0.45;
        } else {
          if (keysRef.current.has('ArrowLeft') || keysRef.current.has('KeyA')) {
            paddle.x -= paddle.speed;
          }
          if (keysRef.current.has('ArrowRight') || keysRef.current.has('KeyD')) {
            paddle.x += paddle.speed;
          }
        }

        paddle.x = Math.max(8, Math.min(V_WIDTH - paddle.width - 8, paddle.x));

        // Auto-fire laser if space is held
        if (paddle.laserTimer > 0 && (keysRef.current.has('Space') || keysRef.current.has('ArrowUp') || keysRef.current.has('KeyW'))) {
          fireLaser();
        }

        // Update Laser Bolts
        for (let i = lasersRef.current.length - 1; i >= 0; i--) {
          const laser = lasersRef.current[i];
          laser.y += laser.vy;

          let hitBrick = false;
          for (let j = 0; j < bricksRef.current.length; j++) {
            const brick = bricksRef.current[j];
            if (brick.health <= 0) continue;

            if (
              laser.x + laser.width >= brick.x &&
              laser.x <= brick.x + brick.width &&
              laser.y >= brick.y &&
              laser.y <= brick.y + brick.height
            ) {
              hitBrick = true;
              if (brick.type !== 'unbreakable') {
                brick.health -= 1;
                if (brick.health <= 0) {
                  bricksBrokenRef.current += 1;
                  addScore(100 * levelRef.current);
                  playBrickDestroySound();
                  spawnParticles(laser.x, laser.y, brick.color, 5);
                  if (brick.type === 'explosive') {
                    detonateExplosiveBrick(brick);
                  }
                  if (brick.powerUp) {
                    spawnPowerUp(brick.x + brick.width / 2, brick.y + brick.height / 2, brick.powerUp);
                  }
                } else {
                  playBrickHitSound(comboRef.current, brick.type, 0);
                  spawnParticles(laser.x, laser.y, brick.color, 3);
                }
              }
              break;
            }
          }

          if (hitBrick || laser.y < -20) {
            lasersRef.current.splice(i, 1);
          }
        }

        // Update Power-ups
        for (let i = powerUpsRef.current.length - 1; i >= 0; i--) {
          const pup = powerUpsRef.current[i];
          pup.y += pup.vy;

          if (
            pup.y + pup.height >= paddle.y &&
            pup.y <= paddle.y + paddle.height &&
            pup.x + pup.width >= paddle.x &&
            pup.x <= paddle.x + paddle.width
          ) {
            applyPowerUp(pup);
            powerUpsRef.current.splice(i, 1);
            continue;
          }

          if (pup.y > V_HEIGHT + 20) {
            powerUpsRef.current.splice(i, 1);
          }
        }

        // Update Balls & Collisions
        for (let i = ballsRef.current.length - 1; i >= 0; i--) {
          const ball = ballsRef.current[i];

          if (ball.stuckToPaddle) {
            ball.x = paddle.x + paddle.width / 2 + (ball.stuckOffset || 0);
            ball.y = paddle.y - ball.radius - 1;
            continue;
          }

          if (ball.isFireball) {
            ball.fireballTimer -= dt;
            if (ball.fireballTimer <= 0) {
              ball.isFireball = false;
            }
          }

          // Compact trail (max 5 points)
          ball.trail.push({ x: ball.x, y: ball.y });
          if (ball.trail.length > 5) {
            ball.trail.shift();
          }

          const steps = 2;
          const subVx = (ball.vx * dt * 60) / steps;
          const subVy = (ball.vy * dt * 60) / steps;

          for (let step = 0; step < steps; step++) {
            ball.x += subVx;
            ball.y += subVy;

            // Anti-dead loop auto-correction
            if (Math.abs(ball.vx) < 0.8) {
              ball.vx = (ball.vx >= 0 ? 1 : -1) * 0.9;
            }
            if (Math.abs(ball.vy) < 1.4) {
              ball.vy = (ball.vy >= 0 ? 1 : -1) * 1.5;
            }

            // Wall Collisions
            if (ball.x - ball.radius <= 0) {
              ball.x = ball.radius;
              ball.vx = Math.abs(ball.vx);
              playPaddleHitSound(-0.8);
            } else if (ball.x + ball.radius >= V_WIDTH) {
              ball.x = V_WIDTH - ball.radius;
              ball.vx = -Math.abs(ball.vx);
              playPaddleHitSound(0.8);
            }

            if (ball.y - ball.radius <= 0) {
              ball.y = ball.radius;
              ball.vy = Math.abs(ball.vy);
              playPaddleHitSound(0);
            }

            // Paddle Collision
            if (
              ball.y + ball.radius >= paddle.y &&
              ball.y - ball.radius <= paddle.y + paddle.height &&
              ball.x >= paddle.x - ball.radius &&
              ball.x <= paddle.x + paddle.width + ball.radius &&
              ball.vy > 0
            ) {
              ball.y = paddle.y - ball.radius;
              const hitOffset = (ball.x - (paddle.x + paddle.width / 2)) / (paddle.width / 2);
              const clampedOffset = Math.max(-0.95, Math.min(0.95, hitOffset));

              const maxAngle = Math.PI * 0.38;
              const angle = clampedOffset * maxAngle;
              const maxSpeed = 15.5;
              const minSpeed = Math.min(14.5, 8.0 + (levelRef.current - 1) * 0.35);
              const curSpeed = Math.min(maxSpeed, Math.max(minSpeed, Math.hypot(ball.vx, ball.vy) * 1.01));

              ball.vx = curSpeed * Math.sin(angle);
              ball.vy = -Math.abs(curSpeed * Math.cos(angle));

              comboRef.current = 0;
              playPaddleHitSound(clampedOffset);
              spawnParticles(ball.x, paddle.y, SOFT_PALETTE.sky.light, 4);
              break;
            }

            // Brick Collisions
            let hitOccurred = false;
            for (let j = 0; j < bricksRef.current.length; j++) {
              const brick = bricksRef.current[j];
              if (brick.health <= 0) continue;

              const closestX = Math.max(brick.x, Math.min(ball.x, brick.x + brick.width));
              const closestY = Math.max(brick.y, Math.min(ball.y, brick.y + brick.height));
              const distX = ball.x - closestX;
              const distY = ball.y - closestY;
              const distSq = distX * distX + distY * distY;

              if (distSq <= ball.radius * ball.radius) {
                hitOccurred = true;

                const burnsThrough = ball.isFireball && brick.type !== 'unbreakable';

                if (!burnsThrough) {
                  const overlapX = ball.radius - Math.abs(distX);
                  const overlapY = ball.radius - Math.abs(distY);

                  if (overlapX < overlapY) {
                    ball.vx = distX > 0 ? Math.abs(ball.vx) : -Math.abs(ball.vx);
                  } else {
                    ball.vy = distY > 0 ? Math.abs(ball.vy) : -Math.abs(ball.vy);
                  }
                }

                if (brick.type !== 'unbreakable') {
                  brick.health = burnsThrough ? 0 : brick.health - 1;

                  if (brick.health <= 0) {
                    bricksBrokenRef.current += 1;
                    comboRef.current += 1;
                    if (comboRef.current > maxComboRef.current) {
                      maxComboRef.current = comboRef.current;
                    }

                    const comboMultiplier = Math.min(5, 1 + (comboRef.current - 1) * 0.25);
                    const pointsGained = Math.round(100 * comboMultiplier * levelRef.current);
                    addScore(pointsGained);

                    playBrickDestroySound();
                    spawnParticles(closestX, closestY, brick.color, 8);

                    const comboText = comboRef.current > 2 ? `+${pointsGained} (x${comboRef.current})` : `+${pointsGained}`;
                    spawnFloatingText(comboText, closestX, closestY - 8, brick.color);

                    if (brick.type === 'explosive') {
                      detonateExplosiveBrick(brick);
                    }
                    if (brick.powerUp) {
                      spawnPowerUp(brick.x + brick.width / 2, brick.y + brick.height / 2, brick.powerUp);
                    }
                  } else {
                    playBrickHitSound(comboRef.current, brick.type, (ball.x / V_WIDTH) * 2 - 1);
                    spawnParticles(closestX, closestY, brick.color, 3);
                  }
                } else {
                  playBrickHitSound(comboRef.current, 'unbreakable', (ball.x / V_WIDTH) * 2 - 1);
                  spawnParticles(closestX, closestY, SOFT_PALETTE.ice.light, 3);
                }

                syncHud();
                break;
              }
            }

            if (hitOccurred) break;
          }

          if (ball.y - ball.radius > V_HEIGHT) {
            ballsRef.current.splice(i, 1);
          }
        }

        // Life lost check
        if (ballsRef.current.length === 0) {
          livesRef.current -= 1;
          playLifeLostSound();
          screenShakeRef.current = 8;

          if (livesRef.current > 0) {
            resetBallOnPaddle();
            syncHud();
          } else {
            statusRef.current = 'GAME_OVER';
            gameOverTimeRef.current = Date.now();
            playGameOverSound();
            syncHud();
          }
        }

        // Level clear check
        const breakableRemaining = bricksRef.current.filter((b) => b.type !== 'unbreakable' && b.health > 0);
        if (breakableRemaining.length === 0 && statusRef.current === 'PLAYING') {
          playLevelCompleteSound();
          addScore(1000 * levelRef.current);

          // Reset all active power-ups and transient objects immediately
          paddleRef.current.laserTimer = 0;
          paddleRef.current.expandTimer = 0;
          paddleRef.current.width = 100;
          paddleRef.current.fireCooldown = 0;
          lasersRef.current = [];
          powerUpsRef.current = [];
          ballsRef.current.forEach((b) => {
            b.isFireball = false;
            b.fireballTimer = 0;
          });

          statusRef.current = 'STAGE_CLEAR';
          syncHud();
        }

        // Update Particles
        for (let i = particlesRef.current.length - 1; i >= 0; i--) {
          const p = particlesRef.current[i];
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.05;
          p.life -= p.decay;
          p.alpha = Math.max(0, p.life);

          if (p.life <= 0) {
            particlesRef.current.splice(i, 1);
          }
        }

        // Update Floating Texts
        for (let i = floatingTextsRef.current.length - 1; i >= 0; i--) {
          const ft = floatingTextsRef.current[i];
          ft.y += ft.vy;
          ft.life -= 0.02;
          ft.alpha = Math.max(0, ft.life);

          if (ft.life <= 0) {
            floatingTextsRef.current.splice(i, 1);
          }
        }
      }

      // ── 2. Hyper-Optimized Zero-Lag Canvas Rendering ───────────────────────
      // ZERO `ctx.shadowBlur` in loops — uses hardware-friendly double-stroke/sheen!
      ctx.save();
      ctx.clearRect(0, 0, V_WIDTH, V_HEIGHT);

      if (screenShakeRef.current > 0) {
        const shakeX = (Math.random() - 0.5) * screenShakeRef.current;
        const shakeY = (Math.random() - 0.5) * screenShakeRef.current;
        ctx.translate(shakeX, shakeY);
      }

      // 2A. Background: Deep Serene Midnight (Solid fast clear)
      ctx.fillStyle = '#060b18';
      ctx.fillRect(0, 0, V_WIDTH, V_HEIGHT);

      // 2B. Batched Ambient Stardust (Single Draw Call!)
      ctx.fillStyle = 'rgba(224, 242, 254, 0.35)';
      ctx.beginPath();
      ambientStarsRef.current.forEach((star) => {
        ctx.moveTo(star.x + star.size, star.y);
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      });
      ctx.fill();

      // 2C. Batched Ultra-Faint Grid (Single Draw Call!)
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.035)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      const gridSize = 40;
      for (let x = 0; x < V_WIDTH; x += gridSize) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, V_HEIGHT);
      }
      for (let y = 0; y < V_HEIGHT; y += gridSize) {
        ctx.moveTo(0, y);
        ctx.lineTo(V_WIDTH, y);
      }
      ctx.stroke();

      // 2D. Draw Glass Bricks (No shadowBlur, No inner linearGradients, No save/restore)
      ctx.lineWidth = 1.2;
      bricksRef.current.forEach((brick) => {
        if (brick.health <= 0) return;

        // Translucent Glass Body
        ctx.fillStyle = brick.glassFill || 'rgba(56, 189, 248, 0.25)';
        ctx.beginPath();
        ctx.roundRect(brick.x, brick.y, brick.width, brick.height, 4);
        ctx.fill();

        // Crisp Luminous Glass Border
        ctx.strokeStyle = brick.borderColor || brick.color;
        ctx.stroke();

        // Top Specular Highlight (Crisp, zero-cost fillRect)
        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.fillRect(brick.x + 2, brick.y + 2, brick.width - 4, 2.5);

        // Brick Type Markings
        if (brick.type === 'unbreakable') {
          ctx.strokeStyle = 'rgba(226, 232, 240, 0.6)';
          ctx.strokeRect(brick.x + 5, brick.y + 5, brick.width - 10, brick.height - 10);
        } else if (brick.type === 'reinforced') {
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 9px monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(`${brick.health}`, brick.x + brick.width / 2, brick.y + brick.height / 2 + 1);
        } else if (brick.type === 'explosive') {
          ctx.fillStyle = 'rgba(254, 205, 211, 0.95)';
          ctx.beginPath();
          ctx.arc(brick.x + brick.width / 2, brick.y + brick.height / 2, 3, 0, Math.PI * 2);
          ctx.fill();
        } else if (brick.type === 'powerup' && brick.powerUp) {
          ctx.fillStyle = 'rgba(254, 243, 199, 0.95)';
          drawSparkle(ctx, brick.x + brick.width / 2, brick.y + brick.height / 2, 5);
        }
      });

      // 2E. Draw Power-ups (Frosted Capsule)
      ctx.lineWidth = 1.3;
      powerUpsRef.current.forEach((pup) => {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.strokeStyle = pup.color;

        ctx.beginPath();
        ctx.roundRect(pup.x, pup.y, pup.width, pup.height, 8);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = pup.color;
        drawPowerUpMark(ctx, pup.type, pup.x + pup.width / 2, pup.y + pup.height / 2);
      });

      // 2F. Draw Lasers
      lasersRef.current.forEach((laser) => {
        ctx.fillStyle = laser.color;
        ctx.fillRect(laser.x, laser.y, laser.width, laser.height);
      });

      // 2G. Draw Frosted Glass Paddle
      const paddle = paddleRef.current;
      const isLaserActive = paddle.laserTimer > 0;

      // Soft dual-tone frosted gradient (Only 1 gradient allocated per frame)
      const paddleGrad = ctx.createLinearGradient(paddle.x, paddle.y, paddle.x + paddle.width, paddle.y);
      paddleGrad.addColorStop(0, isLaserActive ? 'rgba(244, 114, 182, 0.85)' : 'rgba(56, 189, 248, 0.85)');
      paddleGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.95)');
      paddleGrad.addColorStop(1, isLaserActive ? 'rgba(167, 139, 250, 0.85)' : 'rgba(56, 189, 248, 0.85)');

      ctx.fillStyle = paddleGrad;
      ctx.beginPath();
      ctx.roundRect(paddle.x, paddle.y, paddle.width, paddle.height, 7);
      ctx.fill();

      // Top specular highlight line
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(paddle.x + 1, paddle.y + 1, paddle.width - 2, paddle.height - 2, 6);
      ctx.stroke();

      // Center navigation pip
      ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
      ctx.fillRect(paddle.x + paddle.width / 2 - 2, paddle.y + 3, 4, paddle.height - 6);

      if (isLaserActive) {
        ctx.fillStyle = SOFT_PALETTE.blush.main;
        ctx.fillRect(paddle.x + 3, paddle.y - 4, 5, 5);
        ctx.fillRect(paddle.x + paddle.width - 8, paddle.y - 4, 5, 5);
      }

      // 2H. Draw Balls & Luminous Trails
      ballsRef.current.forEach((ball) => {
        // Simple fast trail dots
        if (ball.trail.length > 1) {
          for (let t = 0; t < ball.trail.length; t++) {
            const pt = ball.trail[t];
            const ratio = (t + 1) / ball.trail.length;
            ctx.fillStyle = ball.isFireball
              ? `rgba(251, 113, 133, ${ratio * 0.3})`
              : `rgba(125, 211, 252, ${ratio * 0.3})`;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, ball.radius * ratio, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Luminous Pearl Ball (No expensive blur)
        const ballCorona = ball.isFireball ? SOFT_PALETTE.rose.main : SOFT_PALETTE.sky.main;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = ballCorona;
        ctx.lineWidth = 1.8;
        ctx.stroke();
      });

      // 2I. Fast Batch Particles (No shadowBlur, No save/restore)
      particlesRef.current.forEach((p) => {
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      });
      ctx.globalAlpha = 1;

      // 2J. Floating Texts
      floatingTextsRef.current.forEach((ft) => {
        ctx.globalAlpha = ft.alpha;
        ctx.fillStyle = ft.color;
        ctx.font = 'bold 13px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(ft.text, ft.x, ft.y);
      });
      ctx.globalAlpha = 1;

      ctx.restore();
      } catch (err) {
        console.error('Brick Breaker frame error caught:', err);
      }
    };

    animId = requestAnimationFrame(gameLoop);

    return () => {
      cancelAnimationFrame(animId);
    };
  }, [addScore, applyPowerUp, detonateExplosiveBrick, fireLaser, loadLevel, resetBallOnPaddle, spawnFloatingText, spawnParticles, spawnPowerUp, syncHud]);

  // Handle Keyboard Inputs
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return; // never hijack the sign-in dialog or other text fields
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }

      if (['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(e.code)) {
        mousePosRef.current = null;
      }

      keysRef.current.add(e.code);

      if (e.code === 'Space' || e.code === 'Enter') {
        if (statusRef.current === 'STAGE_CLEAR') {
          nextLevel();
          return;
        }
        if (statusRef.current === 'PLAYING') {
          launchBall();
          fireLaser();
        } else if (statusRef.current === 'GAME_OVER') {
          // Require at least 750ms cooldown so rapid Space taps during laser fire don't skip Game Over and cancel score saving
          if (Date.now() - gameOverTimeRef.current < 750) {
            return;
          }
          startGame();
        } else if (statusRef.current === 'IDLE') {
          startGame();
        }
      }

      if (e.code === 'KeyP') {
        pauseGame();
      }

      if (e.code === 'KeyR') {
        if (statusRef.current === 'GAME_OVER' && Date.now() - gameOverTimeRef.current < 750) {
          return;
        }
        startGame();
      }

      if (e.code === 'KeyM') {
        toggleMute();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [fireLaser, launchBall, nextLevel, pauseGame, startGame, toggleMute]);

  return {
    canvasRef,
    hudState,
    setPaddleTargetX,
    launchBall,
    fireLaser,
    startGame,
    revive,
    pauseGame,
    toggleMute,
    nextLevel,
  };
}
