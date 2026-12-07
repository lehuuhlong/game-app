'use client';

import type { CSSProperties, ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export type MatchOutcome = 'win' | 'loss' | 'draw';

const NOTE: Record<MatchOutcome, string> = {
  win: 'var(--sticky-green)',
  loss: 'var(--sticky-pink)',
  draw: 'var(--sticky)',
};

const STAMP: Record<MatchOutcome, string> = { win: 'Win', loss: 'Loss', draw: 'Draw' };

/**
 * The end-of-match card of the duel games: a sticky note in the outcome's color, taped beside
 * the board, with the teacher's red stamp in its corner. `children` holds the actions
 * (rematch, leave, …) and any extra lines such as rating changes.
 */
export function ResultNote({
  outcome,
  title,
  detail,
  children,
  className = '',
}: {
  outcome: MatchOutcome;
  title: string;
  detail?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 14, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 420, damping: 30 }}
      role="status"
      className={`sticky-note taped relative px-5 pb-5 pt-7 text-center [--note-rot:-1deg] [--tape-rot:3deg] ${className}`}
      style={{ '--note-color': NOTE[outcome] } as CSSProperties}
    >
      <span
        aria-hidden="true"
        className="stamp stamp-in absolute -right-2 -top-4 h-14 w-14 bg-paper/85 text-[15px] [--stamp-delay:0.15s] [--stamp-rot:14deg]"
      >
        {STAMP[outcome]}
      </span>
      <h3 className="font-hand text-[1.9rem] font-bold leading-none tracking-[-0.005em]">{title}</h3>
      {detail && <div className="mt-2 text-sm font-medium text-[#5b5230]">{detail}</div>}
      {children && <div className="mt-4 flex flex-col gap-2">{children}</div>}
    </motion.div>
  );
}
