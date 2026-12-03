'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { useReducedMotion } from 'framer-motion';
import type { GameInfo } from '@/config/games';
import { GameVisualGraphic } from '@/components/landing/GameVisualGraphic';
import { usePausedSvg } from '@/components/landing/observatory/usePausedSvg';
import { GenrePill } from './Genre';
import { FOCUS, GENRES, genreOf } from './ui';

function pitch(game: GameInfo) {
  return game.description.split(/(?<=\.)\s/)[0];
}

/** Featured game: art, genre, one-line pitch and the ways to start it. */
export function FeaturedCard({ game, duration, duel }: { game: GameInfo; duration?: string; duel: boolean }) {
  const artRef = useRef<HTMLDivElement | null>(null);
  const [hovered, setHovered] = useState(false);
  const reduce = useReducedMotion();
  usePausedSvg(artRef, reduce || !hovered);
  const genre = genreOf(game);

  return (
    <article
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      className="group flex h-full flex-col overflow-hidden wall-glass rounded-2xl border shadow-wall-card transition-[border-color,box-shadow] duration-200 hover:shadow-wall-card-hover"
    >
      <div aria-hidden="true" className="bg-wall-well p-2.5">
        <div ref={artRef} className="relative aspect-[16/9] overflow-hidden rounded-xl">
          <GameVisualGraphic id={game.id} />
        </div>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center gap-2">
          <GenrePill genre={genre}>{GENRES[genre].label}</GenrePill>
          {duel && genre !== 'duels' && <GenrePill genre="duels">Duel</GenrePill>}
          <span className="ml-auto font-mono text-[12px] tabular-nums text-chalk-3">{duration ?? ''}</span>
        </div>
        <h3 className="mt-3 text-[20px] font-extrabold leading-tight tracking-[-0.02em] text-chalk">{game.title}</h3>
        <p className="mt-1 line-clamp-2 min-h-[2lh] text-[14px] leading-relaxed text-chalk-2">{pitch(game)}</p>
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
          <Link
            href={game.route}
            className={`inline-flex h-10 items-center gap-2 rounded-xl bg-cta px-4 text-[14px] font-bold text-cta-foreground transition-colors duration-200 hover:bg-cta-hover ${FOCUS}`}
          >
            <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <polygon points="6 4 20 12 6 20 6 4" />
            </svg>
            Play<span className="sr-only"> {game.title}</span>
          </Link>
          {duel && (
            <Link
              href={`${game.route}?mode=multiplayer`}
              className={`inline-flex h-10 items-center rounded-xl border border-wall-line-strong bg-wall-raised px-4 text-[14px] font-semibold text-chalk transition-colors duration-200 hover:border-chalk-3 ${FOCUS}`}
            >
              Duel online
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
