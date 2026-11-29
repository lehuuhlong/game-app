'use client';

import { memo } from 'react';
import { PALETTE } from './config';
import type { Piece } from './types';

interface PieceViewProps {
  piece: Piece;
  cell: number; // px per cell
  gap?: number;
  dimmed?: boolean;
}

/** Renders a piece as absolutely positioned flat squares inside its bounding box. */
export const PieceView = memo(function PieceView({ piece, cell, gap = 2, dimmed = false }: PieceViewProps) {
  const color = PALETTE[piece.color - 1] ?? PALETTE[0];
  return (
    <div
      className="relative"
      style={{ width: piece.cols * cell, height: piece.rows * cell, opacity: dimmed ? 0.35 : 1 }}
      aria-hidden
    >
      {piece.cells.map(([r, c]) => (
        <div
          key={`${r}-${c}`}
          className="absolute rounded-[22%]"
          style={{
            left: c * cell + gap / 2,
            top: r * cell + gap / 2,
            width: cell - gap,
            height: cell - gap,
            backgroundColor: color,
            boxShadow: 'inset 0 -2px 0 rgb(0 0 0 / 0.22), inset 0 1px 0 rgb(255 255 255 / 0.14)',
          }}
        />
      ))}
    </div>
  );
});
