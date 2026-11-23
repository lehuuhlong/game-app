'use client';

import { useEffect, useRef, useState } from 'react';
import { GameVisualGraphic } from '../GameVisualGraphic';

// GameVisualGraphic is authored for a card plate of this size; larger surfaces scale it up.
const BASE_W = 272;
const BASE_H = 174;

interface ArtFrameProps {
  id: string;
  /** Horizontal focal point of the art, 0 = left edge, 1 = right edge. */
  focusX?: number;
  className?: string;
}

/**
 * Renders a game's preview art at any size with `object-fit: cover` semantics: the
 * plate-sized graphic is scaled as one piece, so its proportions match the cards.
 */
export function ArtFrame({ id, focusX = 0.5, className = '' }: ArtFrameProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      setBox({ w: entry.contentRect.width, h: entry.contentRect.height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const scale = box ? Math.max(box.w / BASE_W, box.h / BASE_H) : 1;
  const left = box ? (box.w - BASE_W * scale) * focusX : 0;
  const top = box ? (box.h - BASE_H * scale) / 2 : 0;

  return (
    <div ref={ref} className={`relative overflow-hidden ${className}`}>
      {box && (
        <div
          className="absolute"
          style={{ width: BASE_W, height: BASE_H, left, top, transform: `scale(${scale})`, transformOrigin: '0 0' }}
        >
          <GameVisualGraphic id={id} />
        </div>
      )}
    </div>
  );
}
