'use client';

import { useMemo, useRef, useState, type ReactNode } from 'react';
import { MotionConfig, motion, useReducedMotion } from 'framer-motion';
import Link from 'next/link';
import { GAMES, MULTIPLAYER_GAMES, NEW_GAME_WINDOW_DAYS, getNewGames, isNewGame, type GameInfo } from '@/config/games';
import { GameVisualGraphic } from '../GameVisualGraphic';
import { getGameSvgIcon } from '../GameIcons';
import { GAME_DURATIONS } from '../GameCard3D';
import { dailyQuests, describeQuest } from '@/config/progression/quests';
import { QUEST_REWARDS } from '@/config/progression/rewards';
import { vnDayKey } from '@/lib/vnTime';
import type { ArcadeLive } from './useArcadeLive';
import { NewBadge, Plate } from './CatalogCard';
import { usePausedSvg } from './usePausedSvg';
import { PRESERVE_3D, Tilt3D, Z, useTiltParallax } from './Tilt3D';
import { BTN_GHOST, BTN_PRIMARY, DISPLAY, FOCUS, LABEL, PANEL, playersLabel } from './ui';

export const H2 = `${DISPLAY} text-[clamp(1.75rem,3.4vw,2.75rem)] leading-[1.08] tracking-[0.06em] text-white`;

function PlayGlyph() {
  return (
    <span className="flex h-8 w-8 items-center justify-center rounded-full border border-current/30">
      <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <polygon points="7 4 20 12 7 20 7 4" />
      </svg>
    </span>
  );
}

export function Shell({ id, children, className = '' }: { id?: string; children: ReactNode; className?: string }) {
  return (
    <section id={id} className={`mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 ${className}`}>
      {children}
    </section>
  );
}

function Spec({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[11px] uppercase tracking-[0.2em] text-slate-400">{label}</dt>
      <dd className="mt-1 font-mono text-sm tabular-nums text-slate-200">{value}</dd>
    </div>
  );
}

/* ── Daily challenge: the game seen through an eyepiece ───────────── */

export function DailyTarget() {
  // Today's featured challenge is the hard daily quest (same for every player, resets at
  // 00:00 Vietnam time) and pays out for real from /rewards.
  const { game, challenge, date } = useMemo(() => {
    const today = new Date();
    const now = today.getTime();
    const quest = dailyQuests(vnDayKey(now))[2];
    const g = GAMES.find((x) => x.id === quest.game) ?? GAMES[0];
    const reward = QUEST_REWARDS.hard;
    return {
      game: g,
      challenge: {
        goal: `${describeQuest(quest)}. Finish it, then claim the reward on the Rewards page.`,
        reward: `${reward.coins} coins · ${reward.xp} XP`,
        difficulty: quest.kind === 'score' ? 'Score' : quest.kind === 'wins' ? 'Duel' : 'Marathon',
      },
      date: new Date(now).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', timeZone: 'Asia/Ho_Chi_Minh' }),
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
          <p className="mt-3 font-mono text-xs uppercase tracking-[0.2em] text-slate-400">{date}</p>

          <div className="mt-8 flex items-center gap-4">
            <span className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 text-slate-200">
              {getGameSvgIcon(game.id, '', 18)}
            </span>
            <p className={`${DISPLAY} text-[clamp(1.5rem,2.6vw,2.1rem)] tracking-[0.14em] text-blue-100`}>{game.title}</p>
          </div>
          <p className="mt-5 max-w-[36rem] text-base leading-relaxed text-slate-300">{challenge.goal}</p>

          <dl className="mt-7 grid max-w-[30rem] grid-cols-3 gap-4 border-t border-white/[0.09] pt-5">
            <Spec label="Difficulty" value={challenge.difficulty} />
            <Spec label="Reward" value={challenge.reward} />
            <Spec label="Players" value={playersLabel(game.minPlayers, game.maxPlayers)} />
          </dl>

          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Link href={game.route} className={BTN_PRIMARY}>
              <span>Take the challenge</span>
              <PlayGlyph />
            </Link>
            <Link href="/rewards" className={BTN_GHOST}>
              <span>All quests</span>
            </Link>
          </div>
        </div>
      </div>
    </Shell>
  );
}

/* ── Open rooms: a live roster, not a card wall ───────────────────── */

const HOSTABLE = ['chess', 'caro', 'battleship', 'monopoly'];

/** Open-room roster, rendered inside the "Live now" section. */
export function OpenRooms({ live }: { live: ArcadeLive }) {
  const [copied, setCopied] = useState<{ code: string; ok: boolean } | null>(null);
  const hostable = GAMES.filter((g) => HOSTABLE.includes(g.id));
  const offline = live.status === 'offline';

  const copy = async (code: string) => {
    let ok = false;
    try {
      await navigator.clipboard.writeText(code);
      ok = true;
    } catch {
      // Clipboard blocked (permissions or insecure context): say so instead of faking success.
    }
    setCopied({ code, ok });
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <div className={`${PANEL} mt-4 overflow-hidden`}>
      <div className="flex items-baseline justify-between gap-4 px-5 pt-5 sm:px-7 sm:pt-7">
        <h3 className={`${LABEL} text-slate-400`}>Open rooms</h3>
        {!offline && !live.loading && (
          <p className="font-mono text-xs tabular-nums text-slate-400">{live.lobbies.length} waiting</p>
        )}
      </div>

      {offline ? (
        <p className="text-pretty px-5 pb-6 pt-3 text-sm text-slate-400 sm:px-7 sm:pb-7">
          Live rooms are unavailable right now. Solo games still work — try a duel again in a few minutes.
        </p>
      ) : live.loading ? (
        <p className="px-5 pb-6 pt-3 text-sm text-slate-400 sm:px-7 sm:pb-7" aria-busy="true">
          Scanning for open rooms…
        </p>
      ) : live.lobbies.length === 0 ? (
        <div className="px-5 pb-6 pt-3 sm:px-7 sm:pb-7">
          <p className="text-pretty text-sm text-slate-300">
            No rooms are waiting right now. Host one and share the code — your friend joins straight into the match.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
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
        <ul className="mt-3 divide-y divide-white/[0.07] border-t border-white/[0.07]">
          {live.lobbies.map((lobby) => {
            const state = copied?.code === lobby.roomCode ? (copied.ok ? 'Copied' : 'Copy failed') : null;
            return (
              <li
                key={lobby.id}
                className="grid grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-x-3 gap-y-2 px-5 py-4 sm:grid-cols-[auto_minmax(0,1.2fr)_minmax(0,1fr)_auto_auto_auto] sm:gap-x-4 sm:px-7"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-slate-200">
                  {getGameSvgIcon(lobby.gameId, '', 16)}
                </span>
                <div className="min-w-0">
                  <p className="truncate font-[family-name:var(--font-display)] text-[13px] uppercase tracking-[0.2em] text-slate-100">
                    {lobby.gameTitle}
                  </p>
                  <p className="truncate text-xs text-slate-400 sm:hidden">Host {lobby.hostName}</p>
                </div>
                <p className="hidden truncate text-sm text-slate-400 sm:block">Host {lobby.hostName}</p>
                <button
                  type="button"
                  onClick={() => copy(lobby.roomCode)}
                  aria-label={`Copy room code ${lobby.roomCode}`}
                  className={`inline-flex h-9 items-center gap-2 rounded-full px-2 font-mono text-xs tabular-nums text-slate-300 transition-colors hover:text-white sm:px-3 ${FOCUS}`}
                >
                  <span aria-live="polite">{state ?? lobby.roomCode}</span>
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
            );
          })}
        </ul>
      )}
    </div>
  );
}

/* ── Featured games ───────────────────────────────────────────────── */

// UTC so the server render and the hydrated client print the same day.
function releaseLabel(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

function GameTile({ game }: { game: GameInfo }) {
  const isDuel = MULTIPLAYER_GAMES.includes(game.id);
  return (
    <Link href={game.route} className={`group block h-full rounded-[20px] ${FOCUS}`}>
      <Tilt3D
        className="h-full"
        innerClassName="flex flex-col rounded-[20px] border border-white/[0.09] bg-[#05070d] p-2 transition-colors duration-200 group-hover:border-white/25"
      >
        <div className={`relative h-44 ${PRESERVE_3D}`}>
          <div className="absolute inset-0 overflow-hidden rounded-[14px] border border-white/[0.08] bg-black">
            <Plate id={game.id} />
          </div>
          {isNewGame(game) && <NewBadge className={Z.badge} />}
        </div>
        <div className={`flex items-end justify-between gap-4 px-3 pb-2 pt-4 ${Z.text}`}>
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
      </Tilt3D>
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
        {games.map((g) => (
          <li key={g.id}>
            <GameTile game={g} />
          </li>
        ))}
      </ul>
    </Shell>
  );
}

/* ── New arrivals: the newest game on a spotlight, the rest beside it ── */

function LiveDot() {
  return (
    <span className="relative flex h-2 w-2" aria-hidden="true">
      <span className="absolute inset-0 rounded-full bg-blue-300/70 motion-safe:animate-ping" />
      <span className="relative h-2 w-2 rounded-full bg-blue-300" />
    </span>
  );
}

function daysAgoLabel(iso: string) {
  const days = Math.max(
    0,
    Math.floor((Date.now() - Date.parse(`${iso}T00:00:00Z`)) / 86_400_000),
  );
  return days === 0 ? "Today" : days === 1 ? "Yesterday" : `${days} days ago`;
}

/** Full-size, always-running preview for the spotlight (holds still under reduced motion). */
function SpotlightArt({ id }: { id: string }) {
  const ref = useRef<HTMLDivElement | null>(null);
  usePausedSvg(ref, Boolean(useReducedMotion()));
  const drift = useTiltParallax(8);
  return (
    <motion.div aria-hidden="true" style={drift} className="absolute -inset-3">
      <div ref={ref} className="absolute inset-0 transition-transform duration-700 group-hover:scale-[1.03]">
        <GameVisualGraphic id={id} />
      </div>
    </motion.div>
  );
}

function Spotlight({ game }: { game: GameInfo }) {
  const pitch = game.description.split(/(?<=\.)\s/)[0];
  return (
    <Link href={game.route} className={`group block h-full rounded-[24px] ${FOCUS}`}>
      <Tilt3D
        className="h-full"
        max={4}
        lift={10}
        innerClassName="flex flex-col rounded-[24px] border border-white/[0.12] bg-[#05070d] transition-colors duration-300 group-hover:border-blue-300/50"
      >
        <div className={`relative aspect-[16/9] ${PRESERVE_3D}`}>
          <div className="absolute inset-0 overflow-hidden rounded-t-[23px] border-b border-white/[0.08] bg-black">
            <SpotlightArt id={game.id} />
          </div>
          <NewBadge className={`!left-5 !top-5 ${Z.text}`} />
        </div>
        <div className={`flex flex-col gap-5 p-6 sm:flex-row sm:items-end sm:justify-between sm:p-8 ${PRESERVE_3D}`}>
          {/* Large card: shallow layers, so nothing grows past the frame at full lean. */}
          <div className={`min-w-0 ${Z.text}`}>
            <p className="flex items-center gap-2.5 font-mono text-[11px] uppercase tabular-nums tracking-[0.18em] text-blue-200">
              <LiveDot />
              Just landed · {game.releasedAt ? daysAgoLabel(game.releasedAt) : 'New'}
            </p>
            <h3 className={`${DISPLAY} mt-3 text-balance text-[clamp(1.9rem,3.6vw,3rem)] leading-[1.05] tracking-[0.08em] text-white`}>
              {game.title}
            </h3>
            <p className="mt-3 max-w-[34rem] text-pretty text-[15px] leading-relaxed text-slate-300">{pitch}</p>
            <ul className="mt-4 flex flex-wrap gap-2" aria-label="Tags">
              {game.tags.slice(0, 3).map((t) => (
                <li key={t} className="rounded-full border border-white/15 px-3 py-1 text-[10px] uppercase tracking-[0.2em] text-slate-300">
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <span className={`${BTN_PRIMARY} shrink-0 self-start sm:self-auto ${Z.text}`} aria-hidden="true">
            <span>Play now</span>
            <PlayGlyph />
          </span>
        </div>
      </Tilt3D>
    </Link>
  );
}

function ArrivalRow({ game }: { game: GameInfo }) {
  return (
    <Link href={game.route} className={`group block h-full rounded-[18px] ${FOCUS}`}>
      <Tilt3D
        className="h-full"
        max={6}
        lift={10}
        innerClassName="grid grid-cols-[8.5rem_minmax(0,1fr)_auto] items-center gap-4 rounded-[18px] border border-white/[0.09] bg-[#05070d] p-2 pr-4 transition-colors duration-200 group-hover:border-white/25 lg:grid-cols-[11rem_minmax(0,1fr)_auto] lg:gap-5"
      >
        <div className="relative aspect-[16/10] overflow-hidden rounded-[12px] border border-white/[0.08] bg-black">
          <Plate id={game.id} />
        </div>
        <div className={`min-w-0 ${Z.text}`}>
          <p className="truncate font-[family-name:var(--font-display)] text-[13px] uppercase tracking-[0.18em] text-slate-100 [font-stretch:112%]">
            {game.title}
          </p>
          <p className="mt-1.5 flex items-center gap-2 font-mono text-[11px] uppercase tabular-nums tracking-[0.14em] text-slate-400">
            <span className="rounded-full bg-cta/20 px-2 py-0.5 text-[10px] text-blue-200">New</span>
            {game.releasedAt ? releaseLabel(game.releasedAt) : ''}
          </p>
        </div>
        <span
          className={`text-slate-500 transition-colors duration-200 group-hover:text-blue-300 ${Z.text}`}
          aria-hidden="true"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </span>
      </Tilt3D>
    </Link>
  );
}

/** Games still inside the "New" window, newest first; hides itself when there are none. */
export function NewArrivals() {
  const games = useMemo(() => getNewGames(), []);
  if (games.length === 0) return null;
  const [lead, ...rest] = games;

  // Same props on server and client (no hydration mismatch); MotionConfig drops the rise
  // and keeps only the fade for visitors who prefer reduced motion.
  const rise = (i: number) => ({
    initial: { opacity: 0, y: 24 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: "-80px" },
    transition: {
      duration: 0.6,
      delay: i * 0.08,
      ease: [0.22, 1, 0.36, 1] as const,
    },
  });

  return (
    <MotionConfig reducedMotion="user">
      <Shell id="new" className="pt-24 sm:pt-32">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="flex items-center gap-2.5 font-mono text-[11px] uppercase tabular-nums tracking-[0.2em] text-blue-200">
              <LiveDot />
              {games.length} new {games.length === 1 ? "game" : "games"} in the
              last {NEW_GAME_WINDOW_DAYS} days
            </p>
            <h2 className={`${H2} mt-3`}>New arrivals</h2>
          </div>
          <Link
            href="/games?genre=new"
            className={`${BTN_GHOST} self-start sm:self-auto`}
          >
            See what&apos;s new
          </Link>
        </div>

        <div
          className={`mt-8 grid grid-cols-1 gap-4 ${rest.length > 0 ? "lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]" : ""}`}
        >
          <motion.div {...rise(0)}>
            <Spotlight game={lead} />
          </motion.div>
          {rest.length > 0 && (
            <ul className="flex flex-col gap-3">
              {rest.map((g, i) => (
                <motion.li key={g.id} {...rise(i + 1)} className="lg:flex-1">
                  <ArrivalRow game={g} />
                </motion.li>
              ))}
            </ul>
          )}
        </div>
      </Shell>
    </MotionConfig>
  );
}

/* ── Roadmap ──────────────────────────────────────────────────────── */

export interface UpcomingGame {
  id: string;
  title: string;
  category: string;
  description: string;
  features: string[];
  /** Short stage label, e.g. "In development", "Prototype", "Planned". */
  status: string;
}

const SCHEMATIC_STROKE = "rgba(203,213,225,0.35)";

function DefenseSchematic() {
  const cells = [
    [60, 60],
    [120, 60],
    [180, 60],
    [90, 112],
    [150, 112],
    [60, 164],
    [120, 164],
    [180, 164],
  ];
  return (
    <svg viewBox="0 0 240 240" className="h-full w-full" aria-hidden="true">
      <g fill="none" stroke={SCHEMATIC_STROKE} strokeWidth="1.2">
        {cells.map(([x, y]) => (
          <path
            key={`${x}-${y}`}
            d={`M${x} ${y - 24}l21 12v24l-21 12-21-12v-24z`}
          />
        ))}
      </g>
      <path
        d="M10 112h52M118 112h4M178 112h52"
        stroke="rgba(226,232,240,0.5)"
        strokeWidth="1.4"
        strokeDasharray="2 6"
        strokeLinecap="round"
      />
      <g fill="rgba(226,232,240,0.55)">
        <circle cx="30" cy="112" r="3" />
        <circle cx="210" cy="112" r="3" />
      </g>
      <circle cx="120" cy="60" r="7" fill="#93c5fd" />
      <circle
        cx="120"
        cy="60"
        r="30"
        fill="none"
        stroke="rgba(147,197,253,0.35)"
        strokeDasharray="1 5"
      />
      <circle
        cx="60"
        cy="164"
        r="6"
        fill="none"
        stroke="rgba(203,213,225,0.6)"
        strokeWidth="1.4"
      />
    </svg>
  );
}

function RhythmSchematic() {
  const notes = [
    [48, 60],
    [96, 100],
    [144, 40],
    [192, 130],
    [48, 150],
    [144, 110],
  ];
  return (
    <svg viewBox="0 0 240 240" className="h-full w-full" aria-hidden="true">
      <g stroke={SCHEMATIC_STROKE} strokeWidth="1.2">
        {[24, 72, 120, 168, 216].map((x) => (
          <path key={x} d={`M${x} 20v200`} />
        ))}
      </g>
      <path d="M24 186h192" stroke="rgba(147,197,253,0.6)" strokeWidth="1.6" />
      <g fill="rgba(226,232,240,0.55)">
        {notes.map(([x, y]) => (
          <rect
            key={`${x}-${y}`}
            x={x - 16}
            y={y}
            width="32"
            height="8"
            rx="2"
          />
        ))}
      </g>
      <rect x="80" y="178" width="32" height="16" rx="3" fill="#93c5fd" />
    </svg>
  );
}

function CardsSchematic() {
  return (
    <svg viewBox="0 0 240 240" className="h-full w-full" aria-hidden="true">
      <g fill="none" stroke={SCHEMATIC_STROKE} strokeWidth="1.2">
        {[30, 90, 150].map((x, col) =>
          Array.from({ length: col + 2 }, (_, i) => (
            <rect
              key={`${x}-${i}`}
              x={x}
              y={70 + i * 18}
              width="54"
              height="76"
              rx="6"
            />
          )),
        )}
        <rect
          x="30"
          y="20"
          width="54"
          height="36"
          rx="6"
          strokeDasharray="3 4"
        />
        <rect
          x="150"
          y="20"
          width="54"
          height="36"
          rx="6"
          strokeDasharray="3 4"
        />
      </g>
      <rect
        x="150"
        y="124"
        width="54"
        height="76"
        rx="6"
        fill="rgba(147,197,253,0.12)"
        stroke="#93c5fd"
        strokeWidth="1.4"
      />
      <circle cx="177" cy="162" r="6" fill="#93c5fd" />
    </svg>
  );
}

function GenericSchematic() {
  return (
    <svg viewBox="0 0 240 240" className="h-full w-full" aria-hidden="true">
      <g fill="none" stroke={SCHEMATIC_STROKE} strokeWidth="1.2">
        <rect x="20" y="20" width="200" height="200" rx="14" />
        <circle cx="120" cy="120" r="60" strokeDasharray="1 6" />
        <path d="M120 40v20M120 180v20M40 120h20M180 120h20" />
      </g>
      <circle cx="120" cy="120" r="7" fill="#93c5fd" />
    </svg>
  );
}

// Blueprint art per teaser id; anything else gets the generic reticle.
const SCHEMATICS: Record<string, () => ReactNode> = {
  signalbastion: DefenseSchematic,
  pulselanes: RhythmSchematic,
  driftsolitaire: CardsSchematic,
};

export function Roadmap({ games }: { games: UpcomingGame[] }) {
  if (games.length === 0) return null; // nothing in development: no orphan heading
  return (
    <Shell id="coming-soon" className="pt-24 sm:pt-32">
      <h2 className={H2}>Coming soon</h2>
      <p className="mt-3 text-pretty text-[15px] text-slate-400">
        On the workbench now — not playable yet.
      </p>

      <ul className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {games.map((g) => {
          const Art = SCHEMATICS[g.id] ?? GenericSchematic;
          return (
            <li key={g.id} className={`${PANEL} flex flex-col p-6 sm:p-7`}>
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex h-7 items-center gap-2 rounded-full border border-white/15 px-3 text-[10px] uppercase tracking-[0.22em] text-slate-300">
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-blue-300"
                    aria-hidden="true"
                  />
                  {g.status}
                </span>
                <span className="text-[11px] uppercase tracking-[0.2em] text-slate-400">
                  {g.category}
                </span>
              </div>
              <div className="mx-auto mt-6 aspect-square w-full max-w-[10rem]">
                <Art />
              </div>
              <h3
                className={`${DISPLAY} mt-6 text-balance text-[clamp(1.35rem,2.2vw,1.75rem)] leading-[1.15] tracking-[0.12em] text-white`}
              >
                {g.title}
              </h3>
              <p className="mt-3 text-pretty text-sm leading-relaxed text-slate-300">
                {g.description}
              </p>
              <ul className="mt-5 divide-y divide-white/[0.07] border-y border-white/[0.07]">
                {g.features.map((f) => (
                  <li key={f} className="py-2.5 text-sm text-slate-300">
                    {f}
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ul>
    </Shell>
  );
}

/* ── Closing call ─────────────────────────────────────────────────── */

export function ClosingCall({ total }: { total: number }) {
  const duelCount = MULTIPLAYER_GAMES.length;
  return (
    <Shell className="pb-24 pt-24 sm:pb-32 sm:pt-32">
      <div className="frame-gold relative overflow-hidden rounded-[28px] border border-white/[0.09] px-6 py-14 sm:px-12 sm:py-20">
        <svg
          viewBox="0 0 600 600"
          className="pointer-events-none absolute -right-24 top-1/2 hidden h-[38rem] w-[38rem] -translate-y-1/2 sm:block"
          aria-hidden="true"
        >
          <g fill="none" stroke="rgba(203,213,225,0.14)">
            <circle cx="300" cy="300" r="290" />
            <circle cx="300" cy="300" r="220" strokeDasharray="1 7" stroke="rgba(203,213,225,0.3)" />
            <circle cx="300" cy="300" r="140" />
          </g>
          <path d="M 160 300 A 140 140 0 0 1 300 160" fill="none" stroke="rgba(253,214,150,0.65)" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M 440 300 A 140 140 0 0 1 340 434" fill="none" stroke="rgba(147,197,253,0.4)" strokeWidth="1.2" strokeLinecap="round" />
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
          <p className="mt-6 max-w-[32rem] text-pretty text-[15px] leading-relaxed text-slate-300">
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

