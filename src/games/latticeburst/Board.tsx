'use client';

import { forwardRef, memo } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Block } from './Block';
import { GRID } from './config';
import type { Board as BoardCells, Piece } from './types';
import type { BurstFx } from './useLatticeBurstLogic';
import { useTranslations } from 'next-intl';

export interface Ghost {
  piece: Piece;
  row: number;
  col: number;
  valid: boolean;
  /** Cells of the lines this placement would complete. */
  clears: number[];
}

interface BoardProps {
  board: BoardCells;
  size: number; // px
  ghost: Ghost | null;
  fx: BurstFx | null;
  cursor: { row: number; col: number } | null;
  onCellClick?: (row: number, col: number) => void;
  onCellHover?: (row: number, col: number) => void;
  onLeave?: () => void;
}

export const GAP = 3;
/** Border width of the board frame (border-box: it eats into `size`). */
export const BORDER = 1;

/** Cell size and cell pitch (cell + gap) for a board of `size` px. */
export function boardMetrics(size: number) {
  const cell = (size - 2 * BORDER - GAP * (GRID + 1)) / GRID;
  return { cell, step: cell + GAP };
}

const Cell = memo(function Cell({
  color,
  state,
  size,
}: {
  color: number;
  state: 'none' | 'ghost' | 'bad' | 'clear';
  size: number;
}) {
  if (color > 0) {
    // Lines about to clear: lift the block slightly and ring it so the payoff reads before the drop
    return (
      <Block
        color={color}
        size={size}
        className="transition-[transform,filter] duration-150"
        style={
          state === 'clear'
            ? { transform: 'translateY(-2px)', filter: 'brightness(1.18)', outline: '2px solid rgb(255 255 255 / 0.85)', outlineOffset: -1 }
            : undefined
        }
      />
    );
  }
  // Empty slot: recessed into the board
  return (
    <div
      className={`rounded-[18%] transition-colors duration-100 ${
        state === 'ghost' ? 'bg-accent/30' : state === 'bad' ? 'bg-red-400/20' : 'bg-surface-hover/50'
      }`}
      style={{
        width: size,
        height: size,
        boxShadow: 'inset 0 2px 3px rgb(0 0 0 / 0.45), inset 0 -1px 0 rgb(255 255 255 / 0.04)',
        outline: state === 'clear' ? '2px solid var(--accent)' : undefined,
        outlineOffset: -2,
      }}
    />
  );
});

export const Board = memo(
  forwardRef<HTMLDivElement, BoardProps>(function Board(
    { board, size, ghost, fx, cursor, onCellClick, onCellHover, onLeave },
    ref,
  ) {
    const t = useTranslations('play.latticeburst');
    const { cell, step } = boardMetrics(size);
    const reduceMotion = useReducedMotion();

    const ghostSet = new Map<number, 'ghost' | 'bad'>();
    if (ghost) {
      for (const [dr, dc] of ghost.piece.cells) {
        const r = ghost.row + dr;
        const c = ghost.col + dc;
        if (r >= 0 && r < GRID && c >= 0 && c < GRID) ghostSet.set(r * GRID + c, ghost.valid ? 'ghost' : 'bad');
      }
    }
    const clearSet = new Set(ghost?.valid ? ghost.clears : []);

    return (
      <div
        ref={ref}
        className="relative rounded-2xl border border-border bg-background-secondary shadow-[inset_0_2px_10px_rgb(0_0_0/0.35)]"
        style={{ width: size, height: size, padding: GAP }}
        onPointerLeave={onLeave}
        role="group"
        aria-label={t('boardAria', { size: GRID, filled: board.filter((v) => v > 0).length })}
      >
        <div className="grid" style={{ gridTemplateColumns: `repeat(${GRID}, ${cell}px)`, gap: GAP }}>
          {board.map((color, i) => {
            const r = Math.floor(i / GRID);
            const c = i % GRID;
            const g = ghostSet.get(i);
            const state = clearSet.has(i) ? 'clear' : g ?? 'none';
            return (
              <div
                key={i}
                aria-hidden
                onClick={onCellClick ? () => onCellClick(r, c) : undefined}
                onPointerEnter={onCellHover ? () => onCellHover(r, c) : undefined}
              >
                <Cell color={color} state={state} size={cell} />
              </div>
            );
          })}
        </div>

        {/* Ghost piece drawn in its own colour on top of empty cells */}
        {ghost?.valid &&
          ghost.piece.cells.map(([dr, dc]) => (
            <Block
              key={`g-${dr}-${dc}`}
              color={ghost.piece.color}
              size={cell}
              className="pointer-events-none !absolute"
              style={{ left: GAP + (ghost.col + dc) * step, top: GAP + (ghost.row + dr) * step, opacity: 0.5 }}
            />
          ))}

        {/* Keyboard cursor */}
        {cursor && (
          <div
            className="pointer-events-none absolute rounded-[22%] border-2 border-accent"
            style={{ left: GAP + cursor.col * step, top: GAP + cursor.row * step, width: cell, height: cell }}
          />
        )}

        {/* Burst: cleared cells shrink and fade out */}
        <AnimatePresence>
          {fx?.clear && (
            <motion.div
              key={fx.key}
              className="pointer-events-none absolute inset-0"
              initial={{ opacity: 1 }}
              animate={{ opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
            >
              {fx.clear.cells.map((i, k) => (
                <motion.div
                  key={i}
                  className="absolute"
                  initial={{ scale: 1, rotate: 0 }}
                  animate={reduceMotion ? { scale: 1 } : { scale: 0.2, rotate: k % 2 ? 18 : -18 }}
                  transition={reduceMotion ? { duration: 0 } : { duration: 0.4, ease: 'easeIn', delay: (k % GRID) * 0.012 }}
                  style={{ left: GAP + (i % GRID) * step, top: GAP + Math.floor(i / GRID) * step }}
                >
                  <Block color={fx.clear?.colors[k] ?? 1} size={cell} style={{ filter: 'brightness(1.25)' }} />
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }),
);
