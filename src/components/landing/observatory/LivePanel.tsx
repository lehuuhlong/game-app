'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useReducedMotion, motion } from 'framer-motion';
import { GAMES, getGameDisplayTitle } from '@/config/games';
import { GameVisualGraphic } from '../GameVisualGraphic';
import type { ArcadeLive } from './useArcadeLive';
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

function hourlyActivity(rows: MatchRow[], now: number) {
  const bins = new Array(HOURS).fill(0) as number[];
  let count = 0;
  for (const m of rows) {
    const age = (now - new Date(m.createdAt).getTime()) / 3600000;
    if (age < 0 || age >= HOURS) continue;
    bins[HOURS - 1 - Math.floor(age)] += 1;
    count += 1;
  }
  return { bins, last24: count, capped: count >= 100 };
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

/** Lobby radar: each open room is a blip placed by a stable hash of its id. */
function LobbyRadar({ ids }: { ids: string[] }) {
  const reduce = useReducedMotion();
  const blips = ids.slice(0, 12).map((id) => {
    let h = 0;
    for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
    const a = ((h % 360) * Math.PI) / 180;
    const r = 22 + ((h >>> 9) % 64);
    return { id, x: 100 + r * Math.cos(a), y: 100 + r * Math.sin(a) };
  });

  return (
    <svg viewBox="0 0 200 200" className="h-full w-full" role="img" aria-label={`${ids.length} open rooms on the lobby radar`}>
      <g fill="none" stroke="rgba(203,213,225,0.18)">
        <circle cx="100" cy="100" r="96" />
        <circle cx="100" cy="100" r="72" />
        <circle cx="100" cy="100" r="48" />
        <circle cx="100" cy="100" r="24" />
        <path d="M100 4v192M4 100h192" strokeDasharray="1 4" />
      </g>
      {!reduce && (
        <motion.g
          style={{ originX: '100px', originY: '100px' }}
          animate={{ rotate: 360 }}
          transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
        >
          <line x1="100" y1="100" x2="100" y2="4" stroke="rgba(147,197,253,0.55)" />
        </motion.g>
      )}
      <circle cx="100" cy="100" r="3" fill="rgba(226,232,240,0.9)" />
      {blips.map((b) => (
        <circle key={b.id} cx={b.x} cy={b.y} r="3.5" fill="#93c5fd" />
      ))}
    </svg>
  );
}

export function LivePanel({ live }: { live: ArcadeLive }) {
  const [matches, setMatches] = useState<MatchRow[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  const [status, setStatus] = useState<Status>('loading');
  const [activity, setActivity] = useState({ bins: new Array(HOURS).fill(0) as number[], last24: 0, capped: false });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/matches?limit=100', { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (cancelled) return;
        const rows: MatchRow[] = Array.isArray(data.matches) ? data.matches : [];
        setMatches(rows);
        setActivity(hourlyActivity(rows, Date.now()));
        setTotal(typeof data.pagination?.total === 'number' ? data.pagination.total : null);
        setStatus('ready');
      } catch {
        if (!cancelled) setStatus('error');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const { bins, last24, capped } = activity;

  const latest = matches.filter((m) => GAMES.some((g) => g.id === m.gameType)).slice(0, 3);

  const metrics = [
    {
      label: 'Players online',
      value: live.online !== null ? String(live.online) : '—',
      chart: <Sparkline values={live.onlineSamples} label="Players online during this visit" />,
    },
    {
      label: 'Open rooms',
      value: String(live.lobbies.length),
      chart: null,
    },
    {
      label: 'Matches · 24 h',
      value: status === 'ready' ? `${last24}${capped ? '+' : ''}` : '—',
      chart: status === 'ready' ? <HourBars bins={bins} /> : null,
    },
    {
      label: 'Matches recorded',
      value: total !== null ? total.toLocaleString('en-US') : '—',
      chart: null,
    },
  ];

  return (
    <section aria-label="Live arcade activity" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className={`${PANEL} grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,25rem)]`}>
        {/* Latest matches */}
        <div className="p-5 sm:p-7">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className={`${LABEL} text-blue-300`}>Latest matches</h2>
            <Link href="/leaderboard" className={`text-[11px] uppercase tracking-[0.22em] text-slate-400 transition-colors hover:text-white ${FOCUS}`}>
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
                return (
                  <li key={m._id}>
                    <Link
                      href={game?.route ?? '/games'}
                      className={`group block overflow-hidden rounded-[16px] border border-white/[0.09] bg-black/40 transition-colors duration-200 hover:border-white/25 ${FOCUS}`}
                    >
                      <div className="relative h-32 overflow-hidden">
                        <div className="h-full w-full opacity-80 transition duration-500 group-hover:scale-[1.03] group-hover:opacity-100">
                          <GameVisualGraphic id={m.gameType} />
                        </div>
                        <span className="absolute right-3 top-3 rounded-full bg-black/70 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-slate-200">
                          {timeAgo(m.createdAt)}
                        </span>
                      </div>
                      <div className="border-t border-white/[0.08] px-4 py-3.5">
                        <p className="truncate font-[family-name:var(--font-display)] text-[13px] uppercase tracking-[0.2em] text-slate-100 [font-stretch:112%]">
                          {getGameDisplayTitle(m.gameType)}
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
          <h2 className={`${LABEL} text-blue-300`}>Live metrics</h2>
          <div className="mt-4 grid grid-cols-[minmax(0,1fr)_7.5rem] items-center gap-5 sm:grid-cols-[minmax(0,1fr)_9rem]">
            <dl className="divide-y divide-white/[0.07]">
              {metrics.map((m) => (
                <div key={m.label} className="flex items-center justify-between gap-3 py-2.5">
                  <dt className="text-[10px] uppercase leading-tight tracking-[0.2em] text-slate-400">{m.label}</dt>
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
          <p className="mt-3 flex items-center gap-2 text-[11px] text-slate-500">
            <span className={`h-1.5 w-1.5 rounded-full ${live.connected ? 'bg-blue-400' : 'bg-slate-600'}`} />
            {live.connected ? 'Live connection to the game server' : 'Connecting to the game server…'}
          </p>
        </div>
      </div>
    </section>
  );
}
