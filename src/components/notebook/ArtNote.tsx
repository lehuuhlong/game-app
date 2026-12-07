'use client';

import { useRef, type CSSProperties } from 'react';
import { useReducedMotion } from 'framer-motion';
import { GAMES } from '@/config/games';
import { GameVisualGraphic } from '@/components/landing/GameVisualGraphic';
import { usePausedSvg } from '@/components/landing/observatory/usePausedSvg';
import { GENRES, genreOf } from '@/components/wall/ui';

/**
 * A game's doodle on its genre's sticky note, taped to the page. Decorative: the page around
 * it names the game. Size, tilt and tape come from the caller's classes (`w-*`,
 * `[--note-rot:…]`, `[--tape-w:…]`); the doodle animates unless motion is reduced.
 */
export function ArtNote({
  id,
  className = '',
  still = false,
  note,
}: {
  id: string;
  className?: string;
  still?: boolean;
  /** Note color; defaults to the game's genre note. */
  note?: string;
}) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const reduce = useReducedMotion();
  usePausedSvg(ref, still || Boolean(reduce));
  const game = GAMES.find((g) => g.id === id);
  const color = note ?? (game ? GENRES[genreOf(game)].note : 'var(--sticky)');
  return (
    <span
      aria-hidden="true"
      className={`sticky-note taped relative block shrink-0 ${className}`}
      style={{ '--note-color': color } as CSSProperties}
    >
      <span ref={ref} className="relative block aspect-[16/10] w-full overflow-hidden rounded-[2px]">
        {game && <GameVisualGraphic id={id} />}
      </span>
    </span>
  );
}
