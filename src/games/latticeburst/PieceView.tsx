'use client';

import { memo } from 'react';
import { Block } from './Block';
import type { Piece } from './types';

interface PieceViewProps {
  piece: Piece;
  cell: number; // px per cell
  gap?: number;
  dimmed?: boolean;
  /** Dragged piece: deeper drop shadow so it reads as floating above the board. */
  lifted?: boolean;
}

/** Renders a piece as absolutely positioned bevelled blocks inside its bounding box. */
export const PieceView = memo(function PieceView({ piece, cell, gap = 2, dimmed = false, lifted = false }: PieceViewProps) {
  return (
    <div
      className="relative"
      style={{
        width: piece.cols * cell,
        height: piece.rows * cell,
        opacity: dimmed ? 0.35 : 1,
        filter: dimmed ? 'grayscale(0.6)' : undefined,
      }}
      aria-hidden
    >
      {piece.cells.map(([r, c]) => (
        <Block
          key={`${r}-${c}`}
          color={piece.color}
          size={cell - gap}
          lifted={lifted}
          className="!absolute"
          style={{ left: c * cell + gap / 2, top: r * cell + gap / 2 }}
        />
      ))}
    </div>
  );
});
