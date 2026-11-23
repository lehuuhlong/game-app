'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { MULTIPLAYER_GAMES, type GameInfo } from '@/config/games';
import { GameVisualGraphic } from '../GameVisualGraphic';
import { ArtFrame } from './ArtFrame';
import { BTN_GHOST, BTN_PRIMARY, DISPLAY, FOCUS } from './ui';
import { usePausedSvg } from './usePausedSvg';

interface LauncherProps {
  games: GameInfo[];
  durations: Record<string, string>;
  /** Per-game horizontal focal point for the large backdrop crop (default 0.5). */
  focus?: Record<string, number>;
}

function pitch(game: GameInfo) {
  return game.description.split(/(?<=\.)\s/)[0];
}

function playersText(game: GameInfo) {
  if (game.maxPlayers === 1) return '1 player';
  return game.minPlayers === game.maxPlayers
    ? `${game.minPlayers} players`
    : `${game.minPlayers}–${game.maxPlayers} players`;
}

/** Stage backdrop; its preview animation holds still under reduced motion. */
function StageArt({ id, focusX }: { id: string; focusX: number }) {
  const ref = useRef<HTMLDivElement | null>(null);
  usePausedSvg(ref, Boolean(useReducedMotion()));
  return (
    <div ref={ref} className="h-full w-full">
      <ArtFrame id={id} focusX={focusX} className="h-full w-full opacity-60 saturate-[0.85]" />
    </div>
  );
}

/** Rail cover art: only the selected cover animates. */
function CoverArt({ id, active }: { id: string; active: boolean }) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const reduce = useReducedMotion();
  usePausedSvg(ref, reduce || !active);
  return (
    <span
      ref={ref}
      aria-hidden="true"
      className={`absolute inset-[3px] overflow-hidden rounded-[11px] transition-opacity duration-300 ${
        active ? 'opacity-100' : 'opacity-60 group-hover:opacity-90'
      }`}
    >
      <GameVisualGraphic id={id} />
    </span>
  );
}

/**
 * Console-style stage: the selected game's art fills the stage behind its title and
 * Play button, and a rail of featured covers switches it.
 */
export function Launcher({ games, durations, focus = {} }: LauncherProps) {
  const [index, setIndex] = useState(0);
  const reduce = useReducedMotion();
  const router = useRouter();
  const tileRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const hoverTimer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (hoverTimer.current) window.clearTimeout(hoverTimer.current);
    },
    []
  );

  const game = games[index];
  const isDuel = MULTIPLAYER_GAMES.includes(game.id);
  const ease = [0.16, 1, 0.3, 1] as const;
  const fade = { duration: reduce ? 0 : 0.5, ease };

  const select = (i: number, moveFocus = false) => {
    setIndex(i);
    if (moveFocus) {
      tileRefs.current[i]?.focus();
      tileRefs.current[i]?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
    }
  };

  // Pointer intent: select only once the pointer has rested on a cover for 90ms, so
  // passing over the rail on the way to Play doesn't swap the stage.
  const hoverSelect = (i: number) => {
    if (hoverTimer.current) window.clearTimeout(hoverTimer.current);
    hoverTimer.current = window.setTimeout(() => setIndex(i), 90);
  };
  const cancelHover = () => {
    if (hoverTimer.current) window.clearTimeout(hoverTimer.current);
    hoverTimer.current = null;
  };

  const onRailKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const last = games.length - 1;
    let next: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = index === last ? 0 : index + 1;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = index === 0 ? last : index - 1;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = last;
    if (next === null) return;
    e.preventDefault();
    select(next, true);
  };

  return (
    <section aria-label="Featured game" className="relative isolate overflow-hidden">
      {/* Backdrop: in flow on phones, behind the copy from `sm` up. A mask fades it into the
          ground toward the copy (left) and the rail (bottom), so no overlay colour sits on the art. */}
      <div
        aria-hidden="true"
        className="relative aspect-[16/10] w-full [mask-image:linear-gradient(to_top,transparent_0%,#000_34%)] sm:absolute sm:inset-y-0 sm:right-0 sm:aspect-auto sm:w-[86%] sm:[mask-composite:intersect] sm:[mask-image:linear-gradient(to_right,transparent_0%,transparent_14%,#000_55%),linear-gradient(to_top,transparent_0%,#000_42%)] lg:w-[74%]"
      >
        <AnimatePresence initial={false}>
          <motion.div
            key={game.id}
            className="absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={fade}
          >
            <StageArt id={game.id} focusX={focus[game.id] ?? 0.5} />
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="relative mx-auto max-w-7xl px-4 sm:flex sm:min-h-[min(80vh,780px)] sm:flex-col sm:justify-end sm:px-6 sm:pt-24 lg:px-8">
        <div className="-mt-10 max-w-[32rem] sm:mt-0">
          <motion.h2
            key={`t-${game.id}`}
            initial={reduce ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={fade}
            className={`${DISPLAY} text-balance text-[clamp(2.25rem,5vw,4.25rem)] leading-[1.04] tracking-[0.06em] text-white`}
          >
            {game.title}
          </motion.h2>
          <p className="mt-4 max-w-[28rem] text-pretty text-[15px] leading-relaxed text-slate-300 sm:text-base">
            {pitch(game)}
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4">
            <div className={isDuel ? 'grid w-full grid-cols-2 gap-3 sm:flex sm:w-auto' : 'flex'}>
              <Link href={game.route} className={`${BTN_PRIMARY} max-sm:pl-5 max-sm:tracking-[0.18em]`}>
                <span>
                  Play now<span className="sr-only"> {game.title}</span>
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full border border-current/30">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <polygon points="7 4 20 12 7 20 7 4" />
                  </svg>
                </span>
              </Link>
              {isDuel && (
                <Link
                  href={`${game.route}?mode=multiplayer`}
                  className={`${BTN_GHOST} max-sm:px-3 max-sm:tracking-[0.16em]`}
                >
                  Duel online
                </Link>
              )}
            </div>
            <p className="flex items-center gap-5 font-mono text-xs tabular-nums text-slate-300">
              <span className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                  <circle cx="12" cy="8" r="3.5" />
                  <path d="M5 20c1.2-3.6 3.8-5.5 7-5.5s5.8 1.9 7 5.5" />
                </svg>
                {playersText(game)}
              </span>
              <span className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                  <circle cx="12" cy="12" r="8.5" />
                  <path d="M12 7.5V12l3 2" />
                </svg>
                {durations[game.id] ?? '—'}
              </span>
            </p>
          </div>
        </div>

        {/* Featured rail */}
        <div
          role="radiogroup"
          aria-label="Featured games"
          onKeyDown={onRailKey}
          onMouseLeave={cancelHover}
          className="-mx-4 mt-10 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-6 pt-2 [scrollbar-width:none] sm:-mx-6 sm:mt-14 sm:scroll-px-6 sm:gap-4 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-8 lg:gap-3 lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden"
        >
          {games.map((g, i) => {
            const active = i === index;
            return (
              <button
                key={g.id}
                ref={(el) => {
                  tileRefs.current[i] = el;
                }}
                type="button"
                role="radio"
                aria-checked={active}
                aria-label={g.title}
                title={g.title}
                tabIndex={active ? 0 : -1}
                // A second click (or Enter / Space) on the selected cover starts the game.
                onClick={() => (active ? router.push(g.route) : select(i))}
                onFocus={() => setIndex(i)}
                onMouseMove={() => {
                  if (!active) hoverSelect(i);
                }}
                className={`group relative aspect-[16/10] w-[9.5rem] shrink-0 snap-start rounded-[14px] border bg-black transition-[transform,border-color] duration-300 sm:w-[12.5rem] lg:w-auto ${FOCUS} ${
                  active ? '-translate-y-1 border-amber-200/70' : 'border-white/[0.1] hover:border-white/25'
                }`}
              >
                <CoverArt id={g.id} active={active} />
                {active && (
                  <span className="absolute -bottom-3 left-1/2 h-[2px] w-8 -translate-x-1/2 rounded-full bg-amber-300" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
