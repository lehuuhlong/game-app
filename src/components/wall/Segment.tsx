'use client';

import { motion, useReducedMotion } from 'framer-motion';

/**
 * The highlighter swipe behind the active item of a segmented control. Render it inside the
 * active item only; items sharing one `id` let the swipe slide from the old item to the new one.
 */
export function SegmentPill({ id, className = 'rounded-[7px]' }: { id: string; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.span
      layoutId={id}
      aria-hidden="true"
      transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 520, damping: 40, mass: 0.9 }}
      className={`absolute inset-0 bg-highlighter ${className}`}
    />
  );
}
