'use client';

import Link from 'next/link';
import type { GameInfo } from '@/config/games';
import { GameVisualGraphic } from '../GameVisualGraphic';
import { getGameSvgIcon } from '../GameIcons';
import { FOCUS, playersLabel } from './ui';

interface CatalogCardProps {
  game: GameInfo;
  duration: string;
  index: number;
}

function PlayIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <polygon points="7 4 20 12 7 20 7 4" />
    </svg>
  );
}

function DuelIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <ellipse cx="16" cy="16" rx="12" ry="6" opacity="0.6" />
      <circle cx="8" cy="13" r="2.6" />
      <circle cx="24" cy="19" r="2.6" />
    </svg>
  );
}

const ACTION =
  'inline-flex h-10 items-center justify-center gap-2 rounded-full px-4 font-[family-name:var(--font-display)] text-[11px] uppercase tracking-[0.22em] transition-colors duration-200';

/** Observation-plate card used by the catalog grid. */
export function CatalogCard({ game, duration, index }: CatalogCardProps) {
  const isDuel = game.maxPlayers > 1;

  return (
    <article className="group flex h-full flex-col rounded-[20px] border border-white/[0.09] bg-[#05070d] p-2 transition-colors duration-200 hover:border-white/25">
      <Link
        href={game.route}
        aria-label={`Play ${game.title}`}
        className={`relative block h-44 overflow-hidden rounded-[14px] border border-white/[0.08] bg-black ${FOCUS}`}
      >
        <div className="absolute inset-0 opacity-75 saturate-[0.7] transition duration-500 group-hover:scale-[1.03] group-hover:opacity-100 group-hover:saturate-100">
          <GameVisualGraphic id={game.id} />
        </div>
        <span className="pointer-events-none absolute left-2.5 top-2.5 h-2.5 w-2.5 border-l border-t border-white/60" />
        <span className="pointer-events-none absolute right-2.5 top-2.5 h-2.5 w-2.5 border-r border-t border-white/60" />
        <span className="pointer-events-none absolute bottom-2.5 left-2.5 h-2.5 w-2.5 border-b border-l border-white/60" />
        <span className="pointer-events-none absolute bottom-2.5 right-2.5 h-2.5 w-2.5 border-b border-r border-white/60" />
        <span className="absolute right-4 top-3.5 rounded-full bg-black/70 px-2 py-0.5 font-mono text-[10px] tabular-nums tracking-[0.18em] text-slate-300">
          {String(index + 1).padStart(2, '0')}
        </span>
      </Link>

      <div className="flex flex-1 flex-col px-3 pb-2 pt-4">
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/20 text-slate-200">
            {getGameSvgIcon(game.id, '', 14)}
          </span>
          <h3 className="min-w-0 truncate font-[family-name:var(--font-display)] text-[13px] uppercase tracking-[0.2em] text-slate-100 [font-stretch:112%]">
            {game.title}
          </h3>
        </div>
        <p className="mt-3 line-clamp-2 text-[13px] leading-relaxed text-slate-400">{game.description}</p>
        <p className="mt-3 font-mono text-[11px] uppercase tabular-nums tracking-[0.14em] text-slate-400">
          {playersLabel(game.minPlayers, game.maxPlayers)} · {duration} · {isDuel ? 'Live duel' : 'Solo'}
        </p>

        <div className="mt-auto flex gap-2 pt-4">
          <Link href={game.route} className={`${ACTION} flex-1 bg-cta text-cta-foreground hover:bg-cta-hover ${FOCUS}`}>
            <PlayIcon />
            {isDuel ? 'Play' : 'Play now'}
          </Link>
          {isDuel && (
            <Link
              href={`${game.route}?mode=multiplayer`}
              className={`${ACTION} border border-white/20 text-slate-200 hover:border-white/45 hover:text-white ${FOCUS}`}
            >
              <DuelIcon />
              Duel
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}

/** Dense row used by the catalog list view. */
export function CatalogRow({ game, duration, index }: CatalogCardProps) {
  const isDuel = game.maxPlayers > 1;

  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-3 px-5 py-4 sm:grid-cols-[2.5rem_auto_minmax(0,1fr)_auto] sm:px-7">
      <span className="hidden font-mono text-xs tabular-nums text-slate-400 sm:block">
        {String(index + 1).padStart(2, '0')}
      </span>
      <span className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 text-slate-200">
        {getGameSvgIcon(game.id, '', 16)}
      </span>
      <div className="min-w-0">
        <Link
          href={game.route}
          className={`truncate font-[family-name:var(--font-display)] text-[13px] uppercase tracking-[0.2em] text-slate-100 transition-colors hover:text-blue-200 [font-stretch:112%] ${FOCUS}`}
        >
          {game.title}
        </Link>
        <p className="mt-1 truncate text-[13px] text-slate-400">{game.description}</p>
        <p className="mt-1 font-mono text-[11px] uppercase tabular-nums tracking-[0.14em] text-slate-400">
          {playersLabel(game.minPlayers, game.maxPlayers)} · {duration} · {game.tags.join(' · ')}
        </p>
      </div>
      <div className="col-span-2 flex gap-2 sm:col-span-1">
        <Link href={game.route} className={`${ACTION} bg-cta text-cta-foreground hover:bg-cta-hover ${FOCUS}`}>
          <PlayIcon />
          {isDuel ? 'Play' : 'Play now'}
        </Link>
        {isDuel && (
          <Link
            href={`${game.route}?mode=multiplayer`}
            className={`${ACTION} border border-white/20 text-slate-200 hover:border-white/45 hover:text-white ${FOCUS}`}
          >
            <DuelIcon />
            Duel
          </Link>
        )}
      </div>
    </li>
  );
}
