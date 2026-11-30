'use client';

import { memo } from 'react';
import type { CSSProperties } from 'react';
import { PALETTE } from './config';

/** Mix a #rrggbb colour toward white (amount > 0) or black (amount < 0). */
function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const target = amount > 0 ? 255 : 0;
  const t = Math.abs(amount);
  const ch = (v: number) => Math.round(v + (target - v) * t);
  const r = ch((n >> 16) & 255);
  const g = ch((n >> 8) & 255);
  const b = ch(n & 255);
  return `rgb(${r} ${g} ${b})`;
}

interface Shades {
  face: string;
  top: string;
  left: string;
  right: string;
  bottom: string;
  rim: string;
}

/** Light comes from the top-left: top facet brightest, bottom facet darkest. */
const SHADES: Shades[] = PALETTE.map((hex) => ({
  face: hex,
  top: shade(hex, 0.42),
  left: shade(hex, 0.2),
  right: shade(hex, -0.22),
  bottom: shade(hex, -0.4),
  rim: shade(hex, -0.55),
}));

/** Bevel width in px for a tile of `size` px. */
function bevelFor(size: number) {
  return Math.max(2, Math.round(size * 0.14));
}

interface BlockProps {
  /** Palette index, 1-based (board cell value). */
  color: number;
  size: number;
  /** Bigger, softer drop shadow — used for the piece being dragged. */
  lifted?: boolean;
  className?: string;
  style?: CSSProperties;
}

/**
 * A single bevelled block: flat face, four mitred facets (light top/left, dark right/bottom),
 * a small specular highlight and a drop shadow. All solid fills, so it stays crisp at any size.
 */
export const Block = memo(function Block({ color, size, lifted = false, className = '', style }: BlockProps) {
  const s = SHADES[color - 1] ?? SHADES[0];
  const b = bevelFor(size);
  const drop = lifted
    ? `0 ${Math.round(size * 0.28)}px ${Math.round(size * 0.45)}px rgb(0 0 0 / 0.5)`
    : `0 ${Math.max(1, Math.round(size * 0.07))}px ${Math.max(2, Math.round(size * 0.12))}px rgb(0 0 0 / 0.45)`;
  const facet = (clipPath: string, backgroundColor: string): CSSProperties => ({
    position: 'absolute',
    inset: 0,
    clipPath,
    backgroundColor,
  });
  return (
    <div
      aria-hidden
      className={`relative overflow-hidden rounded-[18%] ${className}`}
      style={{
        width: size,
        height: size,
        backgroundColor: s.face,
        boxShadow: `${drop}, 0 0 0 1px ${s.rim}`,
        ...style,
      }}
    >
      <span style={facet(`polygon(0 0, 100% 0, calc(100% - ${b}px) ${b}px, ${b}px ${b}px)`, s.top)} />
      <span style={facet(`polygon(0 0, ${b}px ${b}px, ${b}px calc(100% - ${b}px), 0 100%)`, s.left)} />
      <span
        style={facet(
          `polygon(100% 0, 100% 100%, calc(100% - ${b}px) calc(100% - ${b}px), calc(100% - ${b}px) ${b}px)`,
          s.right,
        )}
      />
      <span
        style={facet(`polygon(0 100%, ${b}px calc(100% - ${b}px), calc(100% - ${b}px) calc(100% - ${b}px), 100% 100%)`, s.bottom)}
      />
      {/* Specular glint on the face, near the lit corner */}
      <span
        className="absolute rounded-full bg-white/45"
        style={{ left: b + size * 0.06, top: b + size * 0.06, width: size * 0.2, height: Math.max(2, size * 0.09) }}
      />
    </div>
  );
});
