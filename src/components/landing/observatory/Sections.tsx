'use client';

import { useMemo, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { GAMES, MULTIPLAYER_GAMES, type GameInfo } from '@/config/games';
import { GameVisualGraphic } from '../GameVisualGraphic';
import { getGameSvgIcon } from '../GameIcons';
import { GAME_DURATIONS } from '../GameCard3D';
import { DAILY_CHALLENGES } from '../DailySpotlight';
import type { ArcadeLive } from './useArcadeLive';
import { BTN_GHOST, BTN_PRIMARY, DISPLAY, FOCUS, PANEL, playersLabel } from './ui';

const H2 = `${DISPLAY} text-[clamp(1.75rem,3.4vw,2.75rem)] leading-[1.08] tracking-[0.06em] text-white`;

function PlayGlyph() {
  return (
    <span className="flex h-8 w-8 items-center justify-center rounded-full border border-current/30">
      <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <polygon points="7 4 20 12 7 20 7 4" />
      </svg>
    </span>
  );
}

function Shell({ id, children, className = '' }: { id?: string; children: ReactNode; className?: string }) {
  return (
    <section id={id} className={`mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 ${className}`}>
      {children}
    </section>
  );
}

function Spec({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[10px] uppercase tracking-[0.24em] text-slate-400">{label}</dt>
      <dd className="mt-1 font-mono text-sm tabular-nums text-slate-200">{value}</dd>
    </div>
  );
}

/* ── Daily challenge: the game seen through an eyepiece ───────────── */

export function DailyTarget() {
  const { game, challenge, date } = useMemo(() => {
    const now = new Date();
    const dayOfYear = Math.floor((now.getTime() - new Date(now.getFullYear(), 0, 0).getTime()) / 86400000);
    const g = GAMES[dayOfYear % GAMES.length] ?? GAMES[0];
    return {
      game: g,
      challenge: DAILY_CHALLENGES[g.id] ?? {
        goal: 'Complete a match session today',
        reward: '+100 Arcade XP',
        difficulty: 'Standard',
      },
      date: now.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }),
    };
  }, []);

  return (
    <Shell className="pt-24 sm:pt-32">
      <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16">
        <div className="relative mx-auto aspect-square w-full max-w-[26rem]">
          <svg viewBox="0 0 400 400" className="absolute inset-0 h-full w-full" aria-hidden="true">
            <g fill="none" stroke="rgba(203,213,225,0.2)">
              <circle cx="200" cy="200" r="196" />
              <circle cx="200" cy="200" r="178" strokeDasharray="1 6" stroke="rgba(203,213,225,0.35)" />
            </g>
            <g stroke="rgba(226,232,240,0.5)">
              <path d="M200 0v14M200 386v14M0 200h14M386 200h14" />
            </g>
          </svg>
          <div className="absolute inset-[12%] overflow-hidden rounded-full border border-white/20">
            <GameVisualGraphic id={game.id} />
          </div>
        </div>

        <div>
          <h2 className={H2}>Daily challenge</h2>
          <p className="mt-3 font-mono text-xs uppercase tracking-[0.2em] text-slate-500">{date}</p>

          <div className="mt-8 flex items-center gap-4">
            <span className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 text-slate-200">
              {getGameSvgIcon(game.id, '', 18)}
            </span>
            <p className={`${DISPLAY} text-[clamp(1.5rem,2.6vw,2.1rem)] tracking-[0.14em] text-blue-100`}>{game.title}</p>
          </div>
          <p className="mt-5 max-w-[36rem] text-base leading-relaxed text-slate-300">{challenge.goal}</p>

          <dl className="mt-7 grid max-w-[30rem] grid-cols-3 gap-4 border-t border-white/[0.09] pt-5">
            <Spec label="Difficulty" value={challenge.difficulty} />
            <Spec label="Reward" value={challenge.reward.replace(' Arcade XP', ' XP')} />
            <Spec label="Players" value={playersLabel(game.minPlayers, game.maxPlayers)} />
          </dl>

          <Link href={game.route} className={`${BTN_PRIMARY} mt-9`}>
            <span>Take the challenge</span>
            <PlayGlyph />
          </Link>
        </div>
      </div>
    </Shell>
  );
}

/* ── Open rooms: a live roster, not a card wall ───────────────────── */

export function OpenRooms({ live }: { live: ArcadeLive }) {
  const [copied, setCopied] = useState<string | null>(null);
  const hostable = GAMES.filter((g) => ['chess', 'caro', 'battleship', 'monopoly'].includes(g.id));

  const copy = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopied(code);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <Shell className="pt-24 sm:pt-32">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className={H2}>Open rooms</h2>
          <p className="mt-3 max-w-[34rem] text-[15px] leading-relaxed text-slate-400">
            Rooms waiting for a challenger right now. Join with one click, or copy the code for a friend.
          </p>
        </div>
        <p className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.18em] text-slate-400">
          <span className={`h-1.5 w-1.5 rounded-full ${live.connected ? 'bg-blue-400' : 'bg-slate-600'}`} />
          {live.connected ? `${live.lobbies.length} open` : 'Connecting…'}
        </p>
      </div>

      <div className={`${PANEL} mt-8 overflow-hidden`}>
        {live.loading ? (
          <p className="px-6 py-10 text-sm text-slate-500" aria-busy="true">
            Scanning for open rooms…
          </p>
        ) : live.lobbies.length === 0 ? (
          <div className="px-6 py-10 sm:px-8">
            <p className="text-base text-slate-200">No rooms are open right now.</p>
            <p className="mt-1 text-sm text-slate-400">Host one and share the code — your friend joins straight into the match.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              {hostable.map((g) => (
                <Link
                  key={g.id}
                  href={g.route}
                  className={`inline-flex h-10 items-center gap-2.5 rounded-full border border-white/15 px-4 text-xs uppercase tracking-[0.2em] text-slate-200 transition-colors hover:border-blue-400/60 hover:text-white ${FOCUS}`}
                >
                  <span className="text-slate-300">{getGameSvgIcon(g.id, '', 14)}</span>
                  Host {g.title}
                </Link>
              ))}
            </div>
          </div>
        ) : (
          <ul className="divide-y divide-white/[0.07]">
            {live.lobbies.map((lobby) => (
              <li
                key={lobby.id}
                className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 px-5 py-4 sm:grid-cols-[auto_minmax(0,1.2fr)_minmax(0,1fr)_auto_auto_auto] sm:px-7"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-slate-200">
                  {getGameSvgIcon(lobby.gameId, '', 16)}
                </span>
                <div className="min-w-0">
                  <p className="truncate font-[family-name:var(--font-display)] text-[13px] uppercase tracking-[0.2em] text-slate-100">
                    {lobby.gameTitle}
                  </p>
                  <p className="truncate text-xs text-slate-500 sm:hidden">Host {lobby.hostName}</p>
                </div>
                <p className="hidden truncate text-sm text-slate-400 sm:block">Host {lobby.hostName}</p>
                <button
                  type="button"
                  onClick={() => copy(lobby.roomCode)}
                  aria-label={`Copy room code ${lobby.roomCode}`}
                  className={`hidden items-center gap-2 rounded-full px-3 py-1.5 font-mono text-xs tabular-nums text-slate-300 transition-colors hover:text-white sm:inline-flex ${FOCUS}`}
                >
                  {copied === lobby.roomCode ? 'Copied' : lobby.roomCode}
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                    <rect x="9" y="9" width="12" height="12" rx="2" />
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                  </svg>
                </button>
                <span className="hidden font-mono text-xs tabular-nums text-slate-400 sm:block">
                  {lobby.currentPlayers}/{lobby.maxPlayers}
                </span>
                <Link
                  href={`${lobby.route}?room=${lobby.roomCode}`}
                  className={`inline-flex h-9 items-center rounded-full bg-cta px-4 text-[11px] uppercase tracking-[0.2em] text-cta-foreground transition-colors hover:bg-cta-hover ${FOCUS}`}
                >
                  Join
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Shell>
  );
}

/* ── Featured games ───────────────────────────────────────────────── */

function GameTile({ game, index }: { game: GameInfo; index: number }) {
  const isDuel = MULTIPLAYER_GAMES.includes(game.id);
  return (
    <Link
      href={game.route}
      className={`group flex h-full flex-col rounded-[20px] border border-white/[0.09] bg-[#05070d] p-2 transition-colors duration-200 hover:border-white/25 ${FOCUS}`}
    >
      {/* Observation plate: framed preview with HUD corner ticks */}
      <div className="relative h-44 overflow-hidden rounded-[14px] border border-white/[0.08] bg-black">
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
      </div>
      <div className="flex items-end justify-between gap-4 px-3 pb-2 pt-4">
        <div className="min-w-0">
          <p className="truncate font-[family-name:var(--font-display)] text-[13px] uppercase tracking-[0.2em] text-slate-100 [font-stretch:112%]">
            {game.title}
          </p>
          <p className="mt-1 font-mono text-[11px] uppercase tabular-nums tracking-[0.14em] text-slate-400">
            {playersLabel(game.minPlayers, game.maxPlayers)} · {GAME_DURATIONS[game.id] ?? '—'} · {isDuel ? 'Live duel' : game.tags[0]}
          </p>
        </div>
        <span className="shrink-0 text-slate-500 transition-colors group-hover:text-blue-300" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </span>
      </div>
    </Link>
  );
}

export function FeaturedGames({ ids, total }: { ids: string[]; total: number }) {
  const games = ids.map((id) => GAMES.find((g) => g.id === id)).filter((g): g is GameInfo => Boolean(g));

  return (
    <Shell id="arcade" className="pt-24 sm:pt-32">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <h2 className={H2}>Featured games</h2>
        <Link href="/games" className={`${BTN_GHOST} self-start sm:self-auto`}>
          All {total} games
        </Link>
      </div>

      <ul className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {games.map((g, i) => (
          <li key={g.id}>
            <GameTile game={g} index={i} />
          </li>
        ))}
      </ul>
    </Shell>
  );
}

/* ── Roadmap ──────────────────────────────────────────────────────── */

interface UpcomingGame {
  id: string;
  title: string;
  category: string;
  description: string;
  features: string[];
  status: string;
}

function MazeSchematic() {
  return (
    <svg viewBox="0 0 240 240" className="h-full w-full" aria-hidden="true">
      <g fill="none" stroke="rgba(203,213,225,0.35)" strokeWidth="1.2" strokeLinecap="round">
        <rect x="20" y="20" width="200" height="200" rx="14" />
        <path d="M60 20v50h40M140 20v30h50M20 110h50v40M100 70v50h50v-40M190 90v60M60 190v-40h40v40M140 150h40v50M100 220v-30" />
      </g>
      <g fill="rgba(226,232,240,0.55)">
        {[40, 80, 120, 160, 200].map((x) => (
          <circle key={x} cx={x} cy={130} r="1.8" />
        ))}
      </g>
      <circle cx="120" cy="170" r="7" fill="#93c5fd" />
      <circle cx="170" cy="60" r="6" fill="none" stroke="rgba(203,213,225,0.6)" strokeWidth="1.4" />
    </svg>
  );
}

export function Roadmap({ games }: { games: UpcomingGame[] }) {
  return (
    <Shell className="pt-24 sm:pt-32">
      <h2 className={H2}>In development</h2>
      <div className="mt-8 space-y-4">
        {games.map((g) => (
          <article key={g.id} className={`${PANEL} grid grid-cols-1 gap-8 p-6 sm:p-9 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_14rem] lg:gap-12`}>
            <div>
              <h3 className={`${DISPLAY} text-[clamp(1.5rem,2.6vw,2.1rem)] tracking-[0.12em] text-white`}>{g.title}</h3>
              <p className="mt-1 text-xs uppercase tracking-[0.22em] text-slate-400">
                {g.category} · {g.status}
              </p>
              <p className="mt-5 max-w-[34rem] text-[15px] leading-relaxed text-slate-300">{g.description}</p>
            </div>
            <ul className="divide-y divide-white/[0.07] self-center border-y border-white/[0.07]">
              {g.features.map((f) => (
                <li key={f} className="py-3 text-sm text-slate-300">
                  {f}
                </li>
              ))}
            </ul>
            <div className="mx-auto aspect-square w-full max-w-[14rem] self-center">
              <MazeSchematic />
            </div>
          </article>
        ))}
      </div>
    </Shell>
  );
}

/* ── Closing call ─────────────────────────────────────────────────── */

export function ClosingCall({ total }: { total: number }) {
  const duelCount = MULTIPLAYER_GAMES.length;
  return (
    <Shell className="pb-24 pt-24 sm:pb-32 sm:pt-32">
      <div className="relative overflow-hidden rounded-[28px] border border-white/[0.09] px-6 py-14 sm:px-12 sm:py-20">
        <svg
          viewBox="0 0 600 600"
          className="pointer-events-none absolute -right-48 top-1/2 h-[38rem] w-[38rem] -translate-y-1/2 sm:-right-24"
          aria-hidden="true"
        >
          <g fill="none" stroke="rgba(203,213,225,0.14)">
            <circle cx="300" cy="300" r="290" />
            <circle cx="300" cy="300" r="220" strokeDasharray="1 7" stroke="rgba(203,213,225,0.3)" />
            <circle cx="300" cy="300" r="140" />
          </g>
          <g stroke="rgba(226,232,240,0.4)">
            {Array.from({ length: 36 }, (_, i) => {
              const a = (i * 10 * Math.PI) / 180;
              const r2 = i % 3 === 0 ? 156 : 150;
              return (
                <line
                  key={i}
                  x1={Math.round((300 + 140 * Math.cos(a)) * 100) / 100}
                  y1={Math.round((300 + 140 * Math.sin(a)) * 100) / 100}
                  x2={Math.round((300 + r2 * Math.cos(a)) * 100) / 100}
                  y2={Math.round((300 + r2 * Math.sin(a)) * 100) / 100}
                />
              );
            })}
          </g>
          <circle cx="94" cy="210" r="4" fill="#93c5fd" />
          <circle cx="94" cy="210" r="10" fill="none" stroke="rgba(147,197,253,0.45)" />
        </svg>

        <div className="relative max-w-[40rem]">
          <h2 className={`${DISPLAY} text-balance text-[clamp(2rem,4.2vw,3.5rem)] leading-[1.05] tracking-[0.04em] text-white`}>
            Your next run starts in one click
          </h2>
          <p className="mt-6 max-w-[32rem] text-[15px] leading-relaxed text-slate-300">
            {total} games, {duelCount} of them with live rooms. Free to play, nothing to install — sign in only
            when you want your scores on the board.
          </p>
          <div className="mt-9 flex flex-wrap gap-3 sm:gap-4">
            <Link href="/games" className={BTN_PRIMARY}>
              <span>Browse all games</span>
              <PlayGlyph />
            </Link>
            <Link href="/leaderboard" className={BTN_GHOST}>
              Leaderboards
            </Link>
          </div>
        </div>
      </div>
    </Shell>
  );
}

