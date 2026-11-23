'use client';

import { useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { GameVisualGraphic } from '../GameVisualGraphic';
import { usePausedSvg } from './usePausedSvg';

/**
 * Observation plate: framed, desaturated game preview with HUD corner ticks. Lives inside a
 * `group`. The art holds still until the pointer rests on it, so a grid of plates stays calm
 * and cheap; the parent link carries the accessible name.
 */
export function Plate({ id }: { id: string }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [hovered, setHovered] = useState(false);
  const reduce = useReducedMotion();
  usePausedSvg(ref, reduce || !hovered);

  return (
    <>
      <div
        ref={ref}
        aria-hidden="true"
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        className="absolute inset-0 opacity-75 saturate-[0.7] transition duration-500 group-hover:scale-[1.03] group-hover:opacity-100 group-hover:saturate-100"
      >
        <GameVisualGraphic id={id} />
      </div>
      <span className="pointer-events-none absolute left-2.5 top-2.5 h-2.5 w-2.5 border-l border-t border-white/60" />
      <span className="pointer-events-none absolute right-2.5 top-2.5 h-2.5 w-2.5 border-r border-t border-white/60" />
      <span className="pointer-events-none absolute bottom-2.5 left-2.5 h-2.5 w-2.5 border-b border-l border-white/60" />
      <span className="pointer-events-none absolute bottom-2.5 right-2.5 h-2.5 w-2.5 border-b border-r border-white/60" />
    </>
  );
}
