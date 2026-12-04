'use client';

import { motion, useReducedMotion } from 'framer-motion';

/**
 * The chalk pill behind the active item of a segmented control. Render it inside the active
 * item only; items sharing one `id` let the pill slide from the old item to the new one.
 */
export function SegmentPill({ id, className = 'rounded-lg' }: { id: string; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.span
      layoutId={id}
      aria-hidden="true"
      transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 520, damping: 40, mass: 0.9 }}
      className={`absolute inset-0 bg-chalk shadow-[0_1px_2px_rgb(0_0_0/0.35)] ${className}`}
    />
  );
}
