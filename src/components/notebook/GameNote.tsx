'use client';

import { Link } from '@/i18n/navigation';
import { useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { useReducedMotion } from 'framer-motion';
import type { GameInfo } from '@/config/games';
import { GameVisualGraphic } from '@/components/landing/GameVisualGraphic';
import { usePausedSvg } from '@/components/landing/observatory/usePausedSvg';
import { GENRES, genreOf } from '@/components/wall/ui';
import { useTranslations } from 'next-intl';
import { useDurationText, usePlayersText } from '@/i18n/gameText';

const TAPES = ['var(--tape)', 'var(--tape-pink)', 'var(--tape-blue)', 'var(--tape-mint)'];

export interface GameNoteProps {
  game: GameInfo;
  duration?: string;
  /** Resting tilt in degrees; alternate the sign across a row so the pile looks tossed down. */
  tilt?: number;
  /** Varies the tape color and the angle of the sheet underneath. */
  index?: number;
  size?: 'md' | 'lg';
  /** `stack`: name tag across the note's lower edge. `wide`: tag beside the note from `sm` up. */
  layout?: 'stack' | 'wide';
  /** A line under the title (large notes only). */
  blurb?: string;
  /** Hand-written call to action at the end of the tag ("Try it"). */
  cta?: string;
  isNew?: boolean;
  played?: boolean;
  duel?: boolean;
  liveRooms?: number;
  className?: string;
}

function Arrow() {
  return (
    <svg width="26" height="12" viewBox="0 0 26 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M1.5 6.5C8 5.2 15 5 23 6M18.5 1.8 23.5 6l-5 4.2" />
    </svg>
  );
}

/**
 * A game as a horizontal sticky note with its doodle, lying on a loose notebook sheet, with a
 * name tag stuck across it. The layers sit at different depths, so the pile tilts in 3D
 * under a mouse pointer and fans out on hover. The doodle animates only while the pointer is
 * on the note (and never with reduced motion).
 */
export function GameNote({
  game,
  duration,
  tilt = 0,
  index = 0,
  size = 'md',
  layout = 'stack',
  blurb,
  cta,
  isNew = false,
  played = false,
  duel = false,
  liveRooms = 0,
  className = '',
}: GameNoteProps) {
  const artRef = useRef<HTMLDivElement | null>(null);
  const stackRef = useRef<HTMLDivElement | null>(null);
  const [awake, setAwake] = useState(false);
  const reduce = useReducedMotion();
  usePausedSvg(artRef, Boolean(reduce) || !awake);

  const genreId = genreOf(game);
  const genre = GENRES[genreId];
  const t = useTranslations('gameNote');
  const tg = useTranslations('genres');
  const playersText = usePlayersText();
  const durationText = useDurationText();
  const lg = size === 'lg';
  const wide = layout === 'wide';

  const onMove = (e: PointerEvent<HTMLAnchorElement>) => {
    if (reduce || e.pointerType !== 'mouse' || !stackRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    stackRef.current.style.setProperty('--rx', `${(-py * 10).toFixed(2)}deg`);
    stackRef.current.style.setProperty('--ry', `${(px * 12).toFixed(2)}deg`);
  };

  const onLeave = () => {
    setAwake(false);
    stackRef.current?.style.removeProperty('--rx');
    stackRef.current?.style.removeProperty('--ry');
  };

  const stackStyle = {
    '--tilt': `${tilt}deg`,
    '--under-rot': `${index % 2 ? -4 : 4.5}deg`,
    '--tag-rot': `${tilt > 0 ? -1.4 : 1.1}deg`,
  } as CSSProperties;

  const faceStyle = {
    '--note-color': genre.note,
    '--tape-color': TAPES[index % TAPES.length],
    '--tape-rot': `${index % 2 ? 4 : -3}deg`,
    '--tape-w': lg ? '84px' : '64px',
  } as CSSProperties;

  return (
    <Link
      href={game.route}
      onPointerEnter={() => setAwake(true)}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      onFocus={() => setAwake(true)}
      onBlur={() => setAwake(false)}
      className={`note-link group ${className}`}
    >
      <div ref={stackRef} className={`note-stack ${wide ? 'sm:grid sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] sm:items-center' : ''}`} style={stackStyle}>
        <span aria-hidden="true" className="note-under" />

        <div className={`note-face taped ${wide ? 'pb-4 sm:pb-0' : lg ? 'pb-5' : 'pb-4'}`} style={faceStyle}>
          <div ref={artRef} aria-hidden="true" className="aspect-[16/10] w-full">
            <GameVisualGraphic id={game.id} />
          </div>
        </div>

        <div
          className={`note-tag ${
            wide ? '-mt-5 mx-3 px-4 py-3 sm:m-0 sm:-ml-10 sm:px-5 sm:py-4' : lg ? '-mt-6 mx-2 px-3 py-2.5 sm:mx-4 sm:px-4 sm:py-3' : '-mt-5 mx-2.5 px-3 py-2.5 sm:mx-3'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <p
              title={game.title}
              className={`min-w-0 font-hand font-bold leading-tight text-accent ${
                wide ? 'text-[21px] sm:text-[23px]' : lg ? 'text-[17px] sm:text-[21px] lg:text-[23px]' : 'truncate text-[16px] sm:text-[18px]'
              }`}
            >
              {game.title}
            </p>
            {played && (
              <span className="mt-0.5 inline-flex shrink-0 items-center gap-0.5 font-hand text-[13px] font-bold text-pen" title={t('playedTitle')}>
                <svg width="14" height="12" viewBox="0 0 14 12" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M1.5 6.5 5 10l7.5-8.5" />
                </svg>
                <span className="max-sm:sr-only">{t('played')}</span>
              </span>
            )}
          </div>

          <p className={`mt-1 flex min-w-0 items-center gap-1.5 text-foreground-secondary ${wide ? 'text-[13px]' : lg ? 'text-[11.5px] sm:text-[13px]' : 'text-[11.5px] sm:text-[12px]'}`}>
            <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full" style={{ background: genre.color }} />
            <span className="truncate">
              {/* Small notes keep the genre to its pencil dot and note color (the name stays for
                  screen readers); large notes write it out. */}
              <span className={lg || wide ? '' : 'sr-only'}>
                {tg(genreId)}
                <span aria-hidden="true"> · </span>
              </span>
              {playersText(game.minPlayers, game.maxPlayers)}
              {duration && (
                <>
                  <span aria-hidden="true" className="max-sm:hidden"> · </span>
                  <span className="tabular-nums max-sm:hidden">{durationText(duration)}</span>
                </>
              )}
            </span>
          </p>

          {duel && liveRooms > 0 && (
            <p className="mt-1 font-hand text-[13px] font-bold text-genre-duels">
              {t('roomsOpen', { count: liveRooms })}
            </p>
          )}

          {blurb && (lg || wide) && <p className="mt-2 line-clamp-2 text-[13.5px] leading-snug text-foreground-secondary">{blurb}</p>}

          {cta && (
            <p className="mt-2 inline-flex items-center gap-1.5 font-hand text-[17px] font-bold text-accent">
              {cta}
              <Arrow />
            </p>
          )}
        </div>

        {isNew && (
          <span
            className={`note-pin stamp stamp-in bg-paper ${lg || wide ? '-top-4 right-1 h-14 w-14 text-sm sm:-right-2' : '-top-3 right-1 h-11 w-11 text-[11px] sm:-right-1.5'} [--stamp-rot:12deg]`}
            style={{ '--stamp-delay': `${0.15 + index * 0.08}s` } as CSSProperties}
          >
            {t('new')}
          </span>
        )}
      </div>
    </Link>
  );
}
