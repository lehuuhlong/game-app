'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useHydratedReducedMotion } from '@/components/shared/useHydratedReducedMotion';
import { GAMES, getGameDisplayTitle } from '@/config/games';
import { GameVisualGraphic } from '../GameVisualGraphic';
import type { ArcadeLive } from './useArcadeLive';
import { H2, OpenRooms, Shell } from './Sections';
import { usePausedSvg } from './usePausedSvg';
import { FOCUS, LABEL, PANEL, timeAgo } from './ui';

interface MatchPlayer {
  username: string;
  score?: number;
  result: 'win' | 'loss' | 'draw';
}

interface MatchRow {
  _id: string;
  gameType: string;
  players: MatchPlayer[];
  createdAt: string;
}

type Status = 'loading' | 'ready' | 'error';

const HOURS = 24;

function matchSummary(m: MatchRow) {
  if (m.players.length >= 2) {
    const winner = m.players.find((p) => p.result === 'win');
    const names = m.players.map((p) => p.username).join(' vs ');
    return winner ? `${names} · ${winner.username} won` : `${names} · Draw`;
  }
  const p = m.players[0];
  if (!p) return 'Solo run';
  return typeof p.score === 'number' ? `${p.username} · ${p.score.toLocaleString('en-US')} pts` : p.username;
}

function Sparkline({ values, label }: { values: number[]; label: string }) {
  const w = 72;
  const h = 22;
  if (values.length < 2) {
    return <span className="block h-[22px] w-[72px] border-b border-dashed border-white/15" aria-hidden="true" />;
  }
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const span = max - min || 1;
  const pts = values
    .map((v, i) => `${(i / (values.length - 1)) * w},${h - 2 - ((v - min) / span) * (h - 4)}`)
    .join(' ');
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label}>
      <polyline points={pts} fill="none" stroke="rgba(203,213,225,0.75)" strokeWidth="1" strokeLinejoin="round" />
    </svg>
  );
}

function HourBars({ bins }: { bins: number[] }) {
  const max = Math.max(...bins, 1);
  return (
    <svg width="72" height="22" viewBox="0 0 72 22" role="img" aria-label="Matches per hour over the last 24 hours">
      {bins.map((v, i) => {
        const bh = v === 0 ? 1 : 2 + (v / max) * 18;
        return (
          <rect
            key={i}
            x={i * 3}
            y={22 - bh}
            width="1.6"
            height={bh}
            fill={v === 0 ? 'rgba(148,163,184,0.3)' : 'rgba(191,219,254,0.85)'}
          />
        );
      })}
    </svg>
  );
}

/**
 * Lobby radar: each open room is a blip placed by a stable hash of its id. The sweep pauses
 * offscreen: a running SMIL animation re-lays out the page every frame wherever it sits.
 */
function LobbyRadar({ ids }: { ids: string[] }) {
  const reduce = useHydratedReducedMotion();
  const ref = useRef<HTMLDivElement | null>(null);
  usePausedSvg(ref, Boolean(reduce));
  const blips = ids.slice(0, 12).map((id) => {
    let h = 0;
    for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
    const a = ((h % 360) * Math.PI) / 180;
    const r = 22 + ((h >>> 9) % 64);
    return { id, x: 100 + r * Math.cos(a), y: 100 + r * Math.sin(a) };
  });

  return (
    <div ref={ref} className="h-full w-full">
      <svg viewBox="0 0 200 200" className="h-full w-full" role="img" aria-label={`${ids.length} open rooms on the lobby radar`}>
        <g fill="none" stroke="rgba(203,213,225,0.18)">
          <circle cx="100" cy="100" r="96" />
          <circle cx="100" cy="100" r="72" />
          <circle cx="100" cy="100" r="48" />
          <circle cx="100" cy="100" r="24" />
          <path d="M100 4v192M4 100h192" strokeDasharray="1 4" />
        </g>
        {!reduce && (
          // SVG-native rotation about the radar centre; Framer Motion resolves SVG
          // transform origins against the element's own bounding box, which made the
          // zero-width sweep line pivot off-centre.
          <line x1="100" y1="100" x2="100" y2="4" stroke="rgba(147,197,253,0.55)">
            <animateTransform
              attributeName="transform"
              type="rotate"
              from="0 100 100"
              to="360 100 100"
              dur="6s"
              repeatCount="indefinite"
            />
          </line>
        )}
        <circle cx="100" cy="100" r="3" fill="rgba(226,232,240,0.9)" />
        {blips.map((b) => (
          <circle key={b.id} cx={b.x} cy={b.y} r="3.5" fill="#93c5fd" />
        ))}
      </svg>
    </div>
  );
}

export function LivePanel({ live }: { live: ArcadeLive }) {
  const [matches, setMatches] = useState<MatchRow[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  const [status, setStatus] = useState<Status>('loading');
  const [activity, setActivity] = useState({ bins: new Array(HOURS).fill(0) as number[], last24: 0 });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        // Server-side summary (3 latest matches + hourly counts), not a match list.
        const res = await fetch('/api/matches/activity');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (cancelled) return;
        setMatches(Array.isArray(data.latest) ? data.latest : []);
        if (Array.isArray(data.bins) && data.bins.length === HOURS) {
          setActivity({ bins: data.bins, last24: Number(data.last24) || 0 });
        }
        setTotal(typeof data.total === 'number' ? data.total : null);
        setStatus('ready');
      } catch {
        if (!cancelled) setStatus('error');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const { bins, last24 } = activity;

  // One tile per game so the strip shows the arcade's range, not one game three times.
  const latest = matches
    .filter((m, i, all) => GAMES.some((g) => g.id === m.gameType) && all.findIndex((x) => x.gameType === m.gameType) === i)
    .slice(0, 3);
  const roomsKnown = live.status !== 'offline' && !live.loading;

  const metrics = [
    {
      label: 'Players online',
      value: live.online !== null ? String(live.online) : '—',
      chart: <Sparkline values={live.onlineSamples} label="Players online during this visit" />,
    },
    {
      label: 'Open rooms',
      value: roomsKnown ? String(live.lobbies.length) : '—',
      chart: null,
    },
    {
      label: 'Matches · 24 h',
      value: status === 'ready' ? String(last24) : '—',
      chart: status === 'ready' ? <HourBars bins={bins} /> : null,
    },
    {
      label: 'Matches recorded',
      value: total !== null ? total.toLocaleString('en-US') : '—',
      chart: null,
    },
  ];

  return (
    <Shell className="pt-24 sm:pt-32">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className={H2}>Live now</h2>
          <p className="mt-3 max-w-[34rem] text-pretty text-[15px] leading-relaxed text-slate-400">
            The latest results, and rooms waiting for a challenger.
          </p>
        </div>
        <p className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.18em] text-slate-400" aria-live="polite">
          <span
            className={`h-1.5 w-1.5 rounded-full ${live.status === 'live' ? 'bg-blue-400' : live.status === 'offline' ? 'bg-slate-500' : 'animate-pulse bg-slate-400'}`}
            aria-hidden="true"
          />
          {live.status === 'live' ? 'Connected' : live.status === 'offline' ? 'Game server offline' : 'Connecting…'}
        </p>
      </div>

      <div className={`${PANEL} mt-8 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)]`}>
        {/* Latest matches */}
        <div className="p-5 sm:p-7">
          <div className="flex items-baseline justify-between gap-4">
            <h3 className={`${LABEL} text-slate-400`}>Latest matches</h3>
            <Link
              href="/leaderboard"
              className={`-my-2 inline-flex h-10 items-center rounded-full px-2 text-[11px] uppercase tracking-[0.22em] text-slate-400 transition-colors hover:text-white ${FOCUS}`}
            >
              Leaderboards
            </Link>
          </div>

          {status === 'loading' && (
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3" aria-busy="true">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-24 animate-pulse sm:h-[13.5rem] rounded-[16px] border border-white/[0.07] bg-white/[0.02]" />
              ))}
            </div>
          )}

          {status === 'error' && (
            <p className="mt-5 rounded-[16px] border border-white/[0.08] px-5 py-8 text-sm text-slate-400">
              Match history is unavailable right now. Games still work — refresh in a moment to see recent results.
            </p>
          )}

          {status === 'ready' && latest.length === 0 && (
            <p className="mt-5 rounded-[16px] border border-white/[0.08] px-5 py-8 text-sm text-slate-400">
              No matches recorded yet. Finish any game while signed in and it lands here first.
            </p>
          )}

          {status === 'ready' && latest.length > 0 && (
            <ul className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {latest.map((m) => {
                const game = GAMES.find((g) => g.id === m.gameType);
                const title = getGameDisplayTitle(m.gameType);
                return (
                  <li key={m._id}>
                    <Link
                      href={game?.route ?? '/games'}
                      aria-label={`${title}: ${matchSummary(m)}, ${timeAgo(m.createdAt)}`}
                      className={`group block overflow-hidden rounded-[16px] border border-white/[0.09] bg-black/40 transition-colors duration-200 hover:border-white/25 ${FOCUS}`}
                    >
                      <div className="relative h-32 overflow-hidden">
                        <div className="h-full w-full opacity-75 saturate-[0.7] transition duration-500 group-hover:scale-[1.03] group-hover:opacity-100 group-hover:saturate-100">
                          <GameVisualGraphic id={m.gameType} />
                        </div>
                        <span className="absolute right-3 top-3 rounded-full bg-black/70 px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-200">
                          {timeAgo(m.createdAt)}
                        </span>
                      </div>
                      <div className="border-t border-white/[0.08] px-4 py-3.5">
                        <p className="truncate font-[family-name:var(--font-display)] text-[13px] uppercase tracking-[0.2em] text-slate-100 [font-stretch:112%]">
                          {title}
                        </p>
                        <p className="mt-1 truncate font-mono text-xs tabular-nums text-slate-400">{matchSummary(m)}</p>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Live metrics */}
        <div className="border-t border-white/[0.09] p-5 sm:p-7 lg:border-l lg:border-t-0">
          <h3 className={`${LABEL} text-slate-400`}>Live metrics</h3>
          <div className="mt-4 grid grid-cols-[minmax(0,1fr)_7rem] items-center gap-5 sm:grid-cols-[minmax(0,1fr)_7.5rem]">
            <dl className="divide-y divide-white/[0.07]">
              {metrics.map((m) => (
                <div key={m.label} className="flex items-center justify-between gap-3 py-2.5">
                  <dt className="whitespace-nowrap text-[11px] uppercase leading-tight tracking-[0.12em] text-slate-400">{m.label}</dt>
                  <dd className="flex items-center gap-3">
                    <span className="hidden sm:block">{m.chart}</span>
                    <span className="min-w-[3ch] text-right font-mono text-sm tabular-nums text-slate-100">{m.value}</span>
                  </dd>
                </div>
              ))}
            </dl>
            <div className="aspect-square w-full">
              <LobbyRadar ids={live.lobbies.map((l) => l.id)} />
            </div>
          </div>
        </div>
      </div>

      <OpenRooms live={live} />
    </Shell>
  );
}
