'use client';

import { useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { GameVisualGraphic } from '../GameVisualGraphic';
import { usePausedSvg } from './usePausedSvg';
import { useTiltParallax } from './Tilt3D';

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
  const drift = useTiltParallax(5);

  return (
    <>
      <motion.div aria-hidden="true" style={drift} className="absolute inset-0">
        <div
          ref={ref}
          aria-hidden="true"
          onPointerEnter={() => setHovered(true)}
          onPointerLeave={() => setHovered(false)}
          className="absolute inset-0 opacity-75 saturate-[0.7] transition duration-500 group-hover:scale-[1.03] group-hover:opacity-100 group-hover:saturate-100"
        >
          <GameVisualGraphic id={id} />
        </div>
      </motion.div>
      <span className="pointer-events-none absolute left-2.5 top-2.5 h-2.5 w-2.5 border-l border-t border-white/60" />
      <span className="pointer-events-none absolute right-2.5 top-2.5 h-2.5 w-2.5 border-r border-t border-white/60" />
      <span className="pointer-events-none absolute bottom-2.5 left-2.5 h-2.5 w-2.5 border-b border-l border-white/60" />
      <span className="pointer-events-none absolute bottom-2.5 right-2.5 h-2.5 w-2.5 border-b border-r border-white/60" />
    </>
  );
}

/** "New" tag for games still inside `NEW_GAME_WINDOW_DAYS`; sits on top of a Plate. */
export function NewBadge({ className = '' }: { className?: string }) {
  return (
    <span
      className={`pointer-events-none absolute left-3.5 top-3.5 z-10 inline-flex h-6 items-center gap-1.5 rounded-full bg-cta px-2.5 font-[family-name:var(--font-display)] text-[10px] font-medium uppercase tracking-[0.22em] text-cta-foreground ${className}`}
    >
      <span className="relative flex h-1.5 w-1.5" aria-hidden="true">
        <span className="absolute inset-0 rounded-full bg-white/80 motion-safe:animate-ping" />
        <span className="relative h-1.5 w-1.5 rounded-full bg-white" />
      </span>
      New
    </span>
  );
}
