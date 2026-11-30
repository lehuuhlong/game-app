/**
 * Keystroke Comet targeting: lock-on rules, Tab cycling, tap hit-testing, spawn spacing and
 * fragment placement. Pure functions over the comet list (no React, no refs).
 */

import type { Comet, Shot } from './types';
import { CONFIG, distToStation } from './engineUtils';
import { LABEL, STATION, V_WIDTH } from './render';
import { rand } from './rng';
import { feedKey } from './typing';
import type { TypingTarget } from './typing';

/** A comet the player can lock: alive, not finished, on screen. */
export const isTargetable = (c: Comet) => !c.dead && !c.doomed && c.y >= -c.radius;

/**
 * Tab / Shift+Tab: next or previous live comet ordered by distance to the station (nearest first).
 * Unlocked, Tab picks the nearest and Shift+Tab the farthest.
 */
export function cycleTarget(comets: readonly Comet[], lockedId: number | null, dir: 1 | -1): Comet | null {
  const list = comets.filter(isTargetable).sort((a, b) => distToStation(a) - distToStation(b));
  if (list.length === 0) return null;
  const i = list.findIndex((c) => c.id === lockedId);
  if (i < 0) return dir > 0 ? list[0] : list[list.length - 1];
  return list[(i + dir + list.length) % list.length];
}

function acceptsNext(c: Comet, ch: string): boolean {
  const probe = { ci: c.state.ci, buf: c.state.buf, done: [...c.state.done], keys: c.state.keys };
  return feedKey(c.target, probe, ch) !== 'wrong';
}

/**
 * Lock-on for a letter typed while unlocked. A fresh comet whose first letter matches wins
 * (on-screen comets never share a first letter, so this is unambiguous); otherwise the nearest
 * comet with kept progress whose next key accepts the letter. Progress is never reset.
 */
export function autoLockTarget(comets: readonly Comet[], ch: string): Comet | null {
  let fresh: Comet | null = null;
  let partial: Comet | null = null;
  let freshD = Infinity;
  let partialD = Infinity;
  for (const c of comets) {
    if (!isTargetable(c)) continue;
    const d = distToStation(c);
    if (c.state.keys === 0) {
      if (c.target.first.includes(ch) && d < freshD) {
        freshD = d;
        fresh = c;
      }
    } else if (d < partialD && acceptsNext(c, ch)) {
      partialD = d;
      partial = c;
    }
  }
  return fresh ?? partial;
}

/** Approximate label width (logical px) for spacing, matching render.ts metrics. */
export function estimateLabelWidth(t: TypingTarget, textScale: number): number {
  const keys = t.canonical.length;
  const roman = (keys * (LABEL.charW + LABEL.slotGap) + t.chunks.length * LABEL.groupGap + 2 * LABEL.padX) * textScale;
  // CJK glyphs are ~1 em wide; a Vietnamese meaning (Latin) ~0.55 em at the smaller meaning size
  const cjk = t.native ? /[\u3040-\u9fff]/.test(t.native) : false;
  const native = t.native
    ? Array.from(t.native).length * (cjk ? LABEL.nativeSize : LABEL.meaningSize * 0.55) * textScale + 8
    : 0;
  const ipa = t.ipa ? (t.ipa.length + 2) * LABEL.ipaSize * 0.55 * textScale + 8 : 0;
  return Math.max(roman, native, ipa);
}

/** Tap / click: the comet whose body or label column contains the point (logical px). */
export function cometAt(comets: readonly Comet[], x: number, y: number, textScale: number): Comet | null {
  let best: Comet | null = null;
  let bestD = Infinity;
  for (const c of comets) {
    if (!isTargetable(c)) continue;
    const halfW = Math.max(c.radius + 16, c.labelW / 2);
    const top = c.y - c.radius - (c.target.ipa ? 90 : 72) * textScale; // label (prompt + IPA lines) sits above the comet
    const bottom = c.y + c.radius + 14;
    if (Math.abs(x - c.x) > halfW || y < top || y > bottom) continue;
    const d = Math.hypot(x - c.x, y - c.y);
    if (d < bestD) {
      bestD = d;
      best = c;
    }
  }
  return best;
}

/**
 * Spawn x for a new comet: keeps its label clear of the labels near the top of the field.
 * Takes the first random candidate with enough room, else the roomiest of a few.
 */
export function chooseSpawnX(comets: readonly Comet[], labelW: number): number {
  const margin = 50;
  let bestX = V_WIDTH / 2;
  let bestGap = -Infinity;
  for (let attempt = 0; attempt < 12; attempt++) {
    const x = margin + rand() * (V_WIDTH - 2 * margin);
    let gap = Infinity;
    for (const c of comets) {
      if (c.dead || c.y > CONFIG.spawnClearBand) continue;
      gap = Math.min(gap, Math.abs(c.x - x) - (labelW + c.labelW) / 2 - CONFIG.labelSpacing);
    }
    if (gap >= 0) return x;
    if (gap > bestGap) {
      bestGap = gap;
      bestX = x;
    }
  }
  return bestX;
}

/**
 * Where the fragments of a heavy comet appear: spread sideways, then pushed out along the radial
 * direction to at least CONFIG.fragmentMinDist from the station so they are always typeable.
 */
export function fragmentPoints(cx: number, cy: number, n: number): { x: number; y: number }[] {
  const points: { x: number; y: number }[] = [];
  for (let i = 0; i < n; i++) {
    const offset = (i - (n - 1) / 2) * CONFIG.fragmentSpread;
    let x = Math.max(30, Math.min(V_WIDTH - 30, cx + offset));
    let y = Math.max(16, cy - 6 + Math.abs(offset) * 0.2);
    const dx = x - STATION.x;
    const dy = y - STATION.y;
    const d = Math.hypot(dx, dy);
    if (d < CONFIG.fragmentMinDist) {
      const ux = d > 1 ? dx / d : 0;
      x = Math.max(30, Math.min(V_WIDTH - 30, STATION.x + ux * CONFIG.fragmentMinDist));
      // y on the circle of radius fragmentMinDist, always above the station
      const rx = x - STATION.x;
      y = STATION.y - Math.sqrt(Math.max(0, CONFIG.fragmentMinDist ** 2 - rx * rx));
    }
    points.push({ x, y });
  }
  return points;
}

/** Shot for a correct key: homes in on the comet and reveals slot `keyIndex` when it lands. */
export function hitShot(c: Comet): Shot {
  return {
    x: STATION.x,
    y: STATION.y,
    tx: c.x,
    ty: c.y,
    targetId: c.id,
    speed: CONFIG.shotSpeed,
    keyIndex: c.state.keys,
    miss: false,
    dead: false,
  };
}

/** Shot for a wrong key: veers off to one side of `aim` (or straight up) and fizzles. */
export function missShot(aim: Comet | null): Shot {
  const base = aim ? Math.atan2(aim.y - STATION.y, aim.x - STATION.x) : -Math.PI / 2;
  const angle = base + (Math.random() < 0.5 ? -1 : 1) * (0.32 + Math.random() * 0.2);
  const range = aim ? Math.min(CONFIG.missShotRange, distToStation(aim) * 0.8) : CONFIG.missShotRange;
  return {
    x: STATION.x,
    y: STATION.y,
    tx: STATION.x + Math.cos(angle) * range,
    ty: STATION.y + Math.sin(angle) * range,
    targetId: -1,
    speed: CONFIG.shotSpeed * 0.8,
    keyIndex: 0,
    miss: true,
    dead: false,
  };
}

/** A shot landed: show its letter (never past what is still typed after a Backspace). */
export function revealSlot(c: Comet, keyIndex: number): void {
  const reveal = Math.min(keyIndex, c.state.keys);
  if (reveal <= c.landed || c.doomed) return;
  c.landed = reveal;
  c.sparkIndex = reveal - 1;
  c.sparkTimer = 0.25;
}
