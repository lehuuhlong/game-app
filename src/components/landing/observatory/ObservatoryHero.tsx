'use client';

import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { GAMES } from '@/config/games';
import { getGameSvgIcon } from '../GameIcons';
import { GAME_DURATIONS } from '../GameCard3D';
import { OrbitCanvas } from './OrbitCanvas';
import { MODES, ModeIcon, gamesInMode } from './modes';
import type { ArcadeLive } from './useArcadeLive';
import { BTN_GHOST, BTN_PRIMARY, DISPLAY, FOCUS, LABEL, playersLabel } from './ui';

const C = 400; // SVG center
const ORBIT = { rx: 372, ry: 352, rot: -10 };

// Round so server and client render identical attribute strings.
const round = (v: number) => Math.round(v * 100) / 100;

function polar(r: number, deg: number) {
  const a = (deg * Math.PI) / 180;
  return { x: round(C + r * Math.cos(a)), y: round(C + r * Math.sin(a)) };
}

/** Arc path for curved labels; sweep=1 travels clockwise on screen. */
function arcPath(r: number, from: number, to: number, sweep: 0 | 1) {
  const s = polar(r, from);
  const e = polar(r, to);
  const span = Math.abs(to - from);
  return `M ${s.x} ${s.y} A ${r} ${r} 0 ${span > 180 ? 1 : 0} ${sweep} ${e.x} ${e.y}`;
}

function orbitPoint(deg: number) {
  const a = (deg * Math.PI) / 180;
  const r = (ORBIT.rot * Math.PI) / 180;
  const x = ORBIT.rx * Math.cos(a);
  const y = ORBIT.ry * Math.sin(a);
  return {
    x: round(C + x * Math.cos(r) - y * Math.sin(r)),
    y: round(C + x * Math.sin(r) + y * Math.cos(r)),
  };
}

const BRAND_PREFIXES = ['Cyber', 'Retro', 'Neon', 'Dino'];

/** Compact hero name, used everywhere in the hero: drops a leading brand word from 3+ word titles. */
function shortTitle(title: string) {
  const words = title.split(' ');
  return words.length >= 3 && BRAND_PREFIXES.includes(words[0]) ? words.slice(1).join(' ') : title;
}

const TICKS = Array.from({ length: 31 }, (_, i) => 240 + i * 2);

interface ObservatoryHeroProps {
  live: ArcadeLive;
  totalGames: number;
}

export function ObservatoryHero({ live, totalGames }: ObservatoryHeroProps) {
  const visualRef = useRef<HTMLDivElement | null>(null);
  // Default to a solo game a first-time visitor can start instantly.
  const [modeIndex, setModeIndex] = useState(0);
  const modeRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const reduce = useReducedMotion();

  const mode = MODES[modeIndex];
  const target = useMemo(() => GAMES.find((g) => g.id === mode.targetId) ?? GAMES[0], [mode]);
  const modeCount = useMemo(() => gamesInMode(mode).length, [mode]);
  const sat = orbitPoint(mode.angle);
  const soloCount = useMemo(() => GAMES.filter((g) => g.maxPlayers === 1).length, []);
  const name = shortTitle(target.title);

  // Radio group keyboard model: one tab stop, arrows move the selection.
  const onModeKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const last = MODES.length - 1;
    let next: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = modeIndex === last ? 0 : modeIndex + 1;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = modeIndex === 0 ? last : modeIndex - 1;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = last;
    if (next === null) return;
    e.preventDefault();
    setModeIndex(next);
    modeRefs.current[next]?.focus();
  };

  const ease = [0.16, 1, 0.3, 1] as const;
  const spring = reduce ? { duration: 0 } : { type: 'spring' as const, stiffness: 60, damping: 18 };

  return (
    <section className="relative isolate overflow-hidden">
      <OrbitCanvas
        anchorRef={visualRef}
        className="absolute inset-0 -z-10 h-full w-full lg:[mask-image:linear-gradient(to_right,transparent_8%,black_46%)]"
      />

      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-y-6 px-4 pb-10 pt-10 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-x-6 lg:px-8 lg:pb-14 lg:pt-14">
        {/* ── Left column: thesis + action ───────────────────────── */}
        <div className="relative z-10 order-2 lg:order-1">
          <motion.h1
            initial={reduce ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease }}
            className={`${DISPLAY} text-[clamp(2.4rem,5.4vw,4.75rem)] sm:whitespace-nowrap leading-[1.02] tracking-[0.03em] text-white`}
          >
            Play what
            <br />
            pulls you in
          </motion.h1>

          <motion.p
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.1, ease }}
            className="mt-6 max-w-[38rem] text-pretty text-[15px] leading-[1.75] tracking-[0.02em] text-slate-300 sm:text-base"
          >
            Game Portal is a browser arcade of {totalGames} games: quick reflex runs, logic puzzles and
            live 1v1 duels with friends. No downloads, no passwords.
          </motion.p>

          {/* Genre picker: drives the button and the card below it */}
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.16, ease }}
            className="mt-6 max-w-[35rem] sm:mt-8"
          >
            <h2 id="genre-label" className={`${LABEL} text-slate-400`}>
              Pick a genre
            </h2>
            <div
              role="radiogroup"
              aria-labelledby="genre-label"
              onKeyDown={onModeKey}
              className="frame-gold relative mt-3 flex rounded-[18px] border border-white/[0.1] bg-[#04060c]/70 p-1"
            >
              {MODES.map((m, i) => {
                const active = i === modeIndex;
                return (
                  <button
                    key={m.id}
                    ref={(el) => {
                      modeRefs.current[i] = el;
                    }}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    tabIndex={active ? 0 : -1}
                    onClick={() => setModeIndex(i)}
                    className={`group relative flex min-w-0 flex-1 flex-col items-center gap-2 rounded-[14px] px-0.5 py-3 sm:gap-2.5 sm:px-3 sm:py-3.5 transition-colors duration-200 sm:min-w-[104px] ${FOCUS} ${
                      active ? 'text-amber-100' : 'text-slate-400 hover:bg-white/[0.03] hover:text-slate-200'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="mode-active"
                        transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 34 }}
                        className="absolute inset-0 rounded-[13px] border border-amber-200/55 bg-amber-300/[0.07]"
                      />
                    )}
                    <span className="relative">
                      <ModeIcon id={m.id} />
                    </span>
                    <span className="relative whitespace-nowrap font-[family-name:var(--font-display)] text-[11px] uppercase tracking-[0.08em] sm:tracking-[0.2em]">
                      {m.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </motion.div>

          <motion.div
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.22, ease }}
            className="mt-6 flex flex-wrap items-center gap-3 sm:flex-nowrap sm:gap-4"
          >
            <Link href={target.route} className={`${BTN_PRIMARY} min-w-0`}>
              <span className="min-w-0 truncate">Play {name}</span>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-current/30">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <polygon points="7 4 20 12 7 20 7 4" />
                </svg>
              </span>
            </Link>
            <Link href="/games" className={`${BTN_GHOST} shrink-0 whitespace-nowrap`}>
              Browse all games
            </Link>
          </motion.div>

          {/* Selected game */}
          <div
            aria-label="Selected game"
            aria-live="polite"
            role="group"
            className="frame-gold relative mt-6 max-w-[35rem] rounded-[18px] border border-white/[0.12] bg-[#04060c]/70 p-5 backdrop-blur-[2px] webkit:backdrop-blur-none sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <motion.p
                  key={target.id}
                  initial={reduce ? false : { opacity: 0, filter: 'blur(6px)' }}
                  animate={{ opacity: 1, filter: 'blur(0px)' }}
                  transition={{ duration: 0.5, ease }}
                  className={`${DISPLAY} text-balance text-[26px] leading-tight tracking-[0.14em] text-amber-50 sm:text-[30px]`}
                >
                  {name}
                </motion.p>
                <p className="mt-1 text-[11px] uppercase leading-relaxed tracking-[0.22em] text-slate-400">
                  {target.tags.slice(0, 3).join(' · ')}
                </p>
              </div>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/25 text-slate-200">
                {getGameSvgIcon(target.id, '', 18)}
              </span>
            </div>
            <dl className="mt-5 grid grid-cols-3 items-end gap-4 border-t border-white/[0.09] pt-4">
              <div>
                <dt className="text-[11px] uppercase tracking-[0.2em] text-slate-400">Players</dt>
                <dd className="mt-1 font-mono text-sm tabular-nums text-slate-200">
                  {playersLabel(target.minPlayers, target.maxPlayers)}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-[0.2em] text-slate-400">Session</dt>
                <dd className="mt-1 font-mono text-sm tabular-nums text-slate-200">
                  {GAME_DURATIONS[target.id] ?? '—'}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-[0.2em] text-slate-400">{mode.label}</dt>
                <dd className="mt-1">
                  <Link
                    href={mode.href}
                    className={`flex w-fit items-center gap-1.5 rounded font-mono text-sm tabular-nums text-slate-200 underline decoration-white/25 underline-offset-4 transition-colors hover:text-white hover:decoration-white/60 ${FOCUS}`}
                  >
                    {modeCount} games
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </Link>
                </dd>
              </div>
            </dl>
          </div>
        </div>

        {/* ── Right column: instrument ───────────────────────────── */}
        <div className="relative order-1 mx-auto w-full max-w-[260px] sm:max-w-[520px] lg:order-2 lg:max-w-[760px]">
          <div ref={visualRef} className="relative aspect-square w-full">
            <svg viewBox="0 0 800 800" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
              <defs>
                <path id="arc-top" d={arcPath(268, 236, 304, 1)} />
                <path id="arc-left" d={arcPath(318, 158, 214, 1)} />
                <path id="arc-right" d={arcPath(318, 326, 382, 1)} />
                <path id="arc-bottom" d={arcPath(290, 122, 58, 0)} />
                <path id="arc-bottom-outer" d={arcPath(388, 108, 72, 0)} />
              </defs>

              <g fill="none" stroke="rgba(203,213,225,0.16)" strokeWidth="1">
                <circle cx={C} cy={C} r={250} />
                <ellipse
                  cx={C}
                  cy={C}
                  rx={ORBIT.rx}
                  ry={ORBIT.ry}
                  transform={`rotate(${ORBIT.rot} ${C} ${C})`}
                  stroke="rgba(203,213,225,0.22)"
                />
                <circle cx={C} cy={C} r={300} strokeDasharray="1 7" stroke="rgba(203,213,225,0.28)" />
              </g>

              <g stroke="rgba(226,232,240,0.45)" strokeWidth="1">
                {TICKS.map((deg, i) => {
                  const a = polar(300, deg);
                  const b = polar(i % 5 === 0 ? 312 : 306, deg);
                  return <line key={deg} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />;
                })}
              </g>

              <g
                className="hidden sm:inline"
                fill="rgba(203,213,225,0.7)"
                fontSize="13"
                letterSpacing="5"
                style={{ fontFamily: 'var(--font-display)', textTransform: 'uppercase' }}
              >
                <text>
                  <textPath href="#arc-top" startOffset="50%" textAnchor="middle" fill="rgba(253,230,200,0.85)">
                    {mode.orbitLabel}
                  </textPath>
                </text>
                <text>
                  <textPath href="#arc-left" startOffset="50%" textAnchor="middle">
                    Solo runs · {soloCount}
                  </textPath>
                </text>
                <text>
                  <textPath href="#arc-right" startOffset="50%" textAnchor="middle">
                    {live.status === 'offline'
                      ? 'Live duels · offline'
                      : live.loading
                        ? 'Live duels · —'
                        : `Live duels · ${live.lobbies.length} open`}
                  </textPath>
                </text>
                <text>
                  <textPath href="#arc-bottom" startOffset="50%" textAnchor="middle">
                    {live.online !== null ? `${live.online} players online` : 'Arcade core'}
                  </textPath>
                </text>
                <text fill="rgba(148,163,184,0.6)" fontSize="11">
                  <textPath href="#arc-bottom-outer" startOffset="50%" textAnchor="middle">
                    {totalGames} games in orbit
                  </textPath>
                </text>
              </g>

              {/* Fixed marker on the orbit, opposite the target */}
              <circle cx={orbitPoint(112).x} cy={orbitPoint(112).y} r="4" fill="#93c5fd" />

              {/* Target satellite */}
              <motion.circle
                initial={false}
                animate={{ cx: sat.x, cy: sat.y }}
                transition={spring}
                r="5.5"
                fill="#fdba74"
              />
              <motion.circle
                initial={false}
                animate={{ cx: sat.x, cy: sat.y }}
                transition={spring}
                r="13"
                fill="none"
                stroke="rgba(253,186,116,0.55)"
              />
            </svg>

            <motion.div
              initial={false}
              animate={{ left: `${round(sat.x / 8)}%`, top: `${round(sat.y / 8)}%` }}
              transition={spring}
              className="pointer-events-none absolute hidden whitespace-nowrap sm:block"
            >
              <div
                className={
                  Math.cos((mode.angle * Math.PI) / 180) < 0
                    ? '-translate-y-1/2 -translate-x-[calc(100%+22px)] text-right'
                    : '-translate-y-1/2 translate-x-[22px] text-left'
                }
              >
                <span className="block font-[family-name:var(--font-display)] text-[11px] uppercase tracking-[0.3em] text-orange-200/90">
                  Selected
                </span>
                <span className="block font-[family-name:var(--font-display)] text-[11px] uppercase tracking-[0.24em] text-slate-200">
                  {name}
                </span>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
