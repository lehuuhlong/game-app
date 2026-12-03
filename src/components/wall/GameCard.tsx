'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { useReducedMotion } from 'framer-motion';
import type { GameInfo } from '@/config/games';
import { GameVisualGraphic } from '@/components/landing/GameVisualGraphic';
import { usePausedSvg } from '@/components/landing/observatory/usePausedSvg';
import { GenrePill } from './Genre';
import { FOCUS, GENRES, durationMinutes, genreOf, playersLabel } from './ui';

// The longest session in the catalog (Monopoly) fills the duration bar.
const LONGEST_MINUTES = 45;

interface GameCardProps {
  game: GameInfo;
  duration?: string;
  duel: boolean;
  isNew: boolean;
  /** Open rooms for this game, when the socket server reports them. */
  liveRooms?: number;
  played?: boolean;
}

/** Library card: art window, title with genre pill, players and duration, and a duration bar. */
export function GameCard({ game, duration, duel, isNew, liveRooms = 0, played = false }: GameCardProps) {
  const artRef = useRef<HTMLDivElement | null>(null);
  const [hovered, setHovered] = useState(false);
  const reduce = useReducedMotion();
  usePausedSvg(artRef, reduce || !hovered);

  const genre = genreOf(game);
  const minutes = durationMinutes(duration);
  const barWidth = minutes ? Math.max(4, Math.min(100, (minutes / LONGEST_MINUTES) * 100)) : 0;

  return (
    <Link
      href={game.route}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      className={`wall-glass group flex h-full flex-col overflow-hidden rounded-2xl border transition-[border-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 shadow-wall-card hover:shadow-wall-card-hover motion-reduce:hover:translate-y-0 ${FOCUS}`}
    >
      <div aria-hidden="true" className="relative aspect-[16/10] overflow-hidden bg-wall-well p-2.5">
        <div ref={artRef} className="relative h-full w-full overflow-hidden rounded-xl">
          <div className="absolute inset-0 opacity-90 transition-[opacity,transform] duration-300 group-hover:scale-[1.03] group-hover:opacity-100 motion-reduce:group-hover:scale-100">
            <GameVisualGraphic id={game.id} />
          </div>
        </div>
        {(isNew || played) && (
          <div className="absolute left-4 top-4 flex gap-1.5">
            {isNew && (
              <span className="inline-flex h-[22px] items-center rounded-full bg-chalk px-2.5 text-[11px] font-bold text-[#0f131c]">New</span>
            )}
            {played && (
              <span className="inline-flex h-[22px] items-center gap-1 rounded-full bg-[#0f131c]/90 px-2.5 text-[11px] font-semibold text-chalk-2">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
                Played
              </span>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col px-3.5 pb-3.5 pt-3 sm:px-4">
        <div className="flex items-baseline justify-between gap-2">
          <h3 title={game.title} className="min-w-0 truncate text-[15px] font-bold leading-snug text-chalk sm:text-[16px]">
            {game.title}
          </h3>
          <span className="shrink-0 font-mono text-[12px] tabular-nums text-chalk-3">{duration ?? '—'}</span>
        </div>

        <div className="mt-auto pt-2.5">
          <div className="flex items-center justify-between gap-2 font-mono text-[12px] tabular-nums text-chalk-3">
            <span className="flex min-w-0 items-center gap-2">
              <GenrePill genre={genre} className="font-sans max-sm:hidden">
                {GENRES[genre].label}
              </GenrePill>
              <span className="truncate">
              {playersLabel(game.minPlayers, game.maxPlayers)}
              {duel && liveRooms > 0 ? (
                <span className="text-genre-duels">
                  {' '}
                  · {liveRooms} {liveRooms === 1 ? 'room' : 'rooms'} open
                </span>
              ) : duel ? (
                ' · Duel'
              ) : null}
              </span>
            </span>
          </div>
          <div className="mt-2 h-[3px] overflow-hidden rounded-full bg-wall-well" aria-hidden="true">
            <span className="block h-full rounded-full" style={{ width: `${barWidth}%`, backgroundColor: GENRES[genre].color }} />
          </div>
        </div>
      </div>
    </Link>
  );
}
