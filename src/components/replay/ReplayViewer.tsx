'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { buildReplay, type StoredReplay } from '@/lib/replay/frames';
import { ReplayBoard } from './ReplayBoards';

/**
 * /daily/replay/<day>/<player>: plays back one verified Daily Challenge run. The run is fetched
 * from GET /api/daily/replay and every step is rebuilt in the browser from the day's seed with
 * the game's rules module (src/lib/replay/frames.ts).
 */

interface ReplayResponse extends StoredReplay {
  day: string;
  title: string;
  metric: 'score' | 'time' | 'guesses';
  player: string;
  outcome: 'ranked' | 'lost';
  score: number | null;
  timeSec: number | null;
  guesses: number | null;
}

type Loaded = { kind: 'ok'; data: ReplayResponse } | { kind: 'error'; status: number; message: string };

/** Milliseconds per step at 1×: slow enough to follow a move, fast enough for long runs. */
const STEP_MS: Record<string, number> = {
  '2048': 260,
  line98: 650,
  sudoku: 380,
  minesweeper: 320,
  blockdrop: 420,
  latticeburst: 650,
  nonogram: 1000,
  wordle: 1100,
};
const SPEEDS = [1, 2, 4, 8] as const;

const BTN =
  'inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border text-foreground transition-colors duration-200 hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 disabled:opacity-40';
const LABEL = 'text-[11px] font-semibold uppercase tracking-[0.16em] text-foreground-muted';

async function fetchReplay(day: string, player: string): Promise<Loaded> {
  try {
    const res = await fetch(`/api/daily/replay?day=${encodeURIComponent(day)}&player=${encodeURIComponent(player)}`, { cache: 'no-store' });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return { kind: 'error', status: res.status, message: json.error || 'Could not load the replay' };
    return { kind: 'ok', data: json as ReplayResponse };
  } catch {
    return { kind: 'error', status: 0, message: 'Could not load the replay' };
  }
}

function formatTime(sec: number | null): string {
  if (sec === null) return '—';
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
}

function resultLine(d: ReplayResponse): string {
  if (d.outcome === 'lost') return d.metric === 'guesses' ? 'Out of guesses' : 'Did not finish';
  if (d.metric === 'score') return `${(d.score ?? 0).toLocaleString('en-US')} points`;
  if (d.metric === 'time') return `Solved in ${formatTime(d.timeSec)}`;
  return `Solved in ${d.guesses}/6 · ${formatTime(d.timeSec)}`;
}

function formatDay(day: string): string {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' });
}

const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName));

const Icon = ({ d }: { d: string }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
const ICON = {
  first: 'M6 5v14M18 6l-8 6 8 6V6z',
  back: 'M15 6l-6 6 6 6',
  forward: 'M9 6l6 6-6 6',
  last: 'M18 5v14M6 6l8 6-8 6V6z',
  play: 'M8 5.5v13l10.5-6.5L8 5.5z',
  pause: 'M8 5v14M16 5v14',
};

export function ReplayViewer({ day, player }: { day: string; player: string }) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const reduce = useReducedMotion();

  useEffect(() => {
    let alive = true;
    fetchReplay(day, player).then((l) => {
      if (alive) setLoaded(l);
    });
    return () => {
      alive = false;
    };
  }, [day, player]);

  const data = loaded?.kind === 'ok' ? loaded.data : null;
  const built = useMemo(() => (data ? buildReplay(data) : null), [data]);
  const frames = built?.ok ? built.frames : [];
  const last = Math.max(0, frames.length - 1);
  const at = Math.min(index, last);
  const frame = frames[at];

  // Playback: one step per tick; stops on the last frame.
  useEffect(() => {
    if (!playing || !data) return;
    const t = window.setTimeout(() => {
      if (at >= last) setPlaying(false);
      else setIndex(at + 1);
    }, (STEP_MS[data.game] ?? 400) / speed);
    return () => window.clearTimeout(t);
  }, [playing, at, last, speed, data]);

  const toggle = useCallback(() => {
    if (!playing && at >= last) setIndex(0);
    setPlaying((p) => !p);
  }, [playing, at, last]);
  const step = useCallback(
    (delta: number) => {
      setPlaying(false);
      setIndex(Math.max(0, Math.min(last, at + delta)));
    },
    [at, last]
  );

  useEffect(() => {
    if (!frames.length) return;
    const onKey = (e: KeyboardEvent) => {
      if (isTyping(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === ' ') {
        e.preventDefault();
        toggle();
      } else if (e.key === 'ArrowRight') step(e.shiftKey ? 10 : 1);
      else if (e.key === 'ArrowLeft') step(e.shiftKey ? -10 : -1);
      else if (e.key === 'Home') step(-last);
      else if (e.key === 'End') step(last);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [frames.length, toggle, step, last]);

  const back = (
    <Link href="/daily" className="inline-flex items-center gap-2 text-sm font-semibold text-foreground-secondary transition-colors hover:text-foreground">
      <Icon d="M19 12H5M11 18l-6-6 6-6" />
      Daily Challenge
    </Link>
  );

  if (!loaded) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-foreground-secondary" aria-busy="true">
        Loading replay…
      </div>
    );
  }

  if (loaded.kind === 'error' || !data || !built) {
    const message = loaded.kind === 'error' ? loaded.message : 'Could not load the replay';
    return (
      <div className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-8 sm:py-12">
        {back}
        <div className="rounded-2xl border border-border bg-surface p-6 text-sm text-foreground-secondary" role="alert">
          <p className="text-foreground">{message}</p>
          {loaded.kind === 'error' && loaded.status === 404 && (
            <p className="mt-2">Replays are kept for verified runs finished since replays were added.</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-8 sm:py-12">
      {back}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className={LABEL}>Daily Challenge replay · {formatDay(data.day)}</p>
          <h1 className="mt-2 text-3xl font-extrabold text-foreground sm:text-4xl">
            <Link href={`/players/${encodeURIComponent(data.player)}`} className="hover:underline">
              {data.player}
            </Link>
            <span className="text-foreground-secondary"> · {data.title}</span>
          </h1>
          <p className="mt-1 text-sm text-foreground-secondary">
            <span className="font-mono tabular-nums text-foreground">{resultLine(data)}</span>
            {data.difficulty ? ` · ${data.difficulty[0].toUpperCase()}${data.difficulty.slice(1)}` : ''}
          </p>
        </div>
      </header>

      {!built.ok ? (
        <div className="rounded-2xl border border-border bg-surface p-6 text-sm text-foreground-secondary" role="alert">
          This run can’t be played back ({built.reason}).
        </div>
      ) : (
        <section className="flex flex-col items-center gap-5 rounded-2xl border border-border bg-surface p-4 sm:p-6" aria-label="Replay">
          <div className="flex w-full items-baseline justify-between gap-4 text-sm">
            <p className="min-w-0 truncate text-foreground-secondary" aria-live="polite">
              {frame.caption}
            </p>
            <p className="shrink-0 font-mono tabular-nums text-foreground">
              {frame.score !== undefined && <span className="mr-3">{frame.score.toLocaleString('en-US')} pts</span>}
              {last > 0 && (
                <span className="text-foreground-muted">
                  {at} / {last}
                </span>
              )}
            </p>
          </div>

          <ReplayBoard frame={frame} meta={built.meta} />
          {last === 0 && (
            <p className="text-center text-xs text-foreground-muted">This game keeps only the finished grid, not each move.</p>
          )}

          {last > 0 && (
            <div className="flex w-full flex-col gap-4">
              <input
                type="range"
                min={0}
                max={last}
                value={at}
                onChange={(e) => {
                  setPlaying(false);
                  setIndex(Number(e.target.value));
                }}
                aria-label="Replay position"
                className="w-full accent-cta"
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button type="button" className={BTN} onClick={() => step(-last)} disabled={at === 0} aria-label="First step">
                    <Icon d={ICON.first} />
                  </button>
                  <button type="button" className={BTN} onClick={() => step(-1)} disabled={at === 0} aria-label="Previous step">
                    <Icon d={ICON.back} />
                  </button>
                  <button
                    type="button"
                    onClick={toggle}
                    aria-label={playing ? 'Pause' : 'Play'}
                    className="inline-flex h-10 w-14 items-center justify-center rounded-xl bg-cta text-cta-foreground transition-colors duration-200 hover:bg-cta-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
                  >
                    <Icon d={playing ? ICON.pause : ICON.play} />
                  </button>
                  <button type="button" className={BTN} onClick={() => step(1)} disabled={at === last} aria-label="Next step">
                    <Icon d={ICON.forward} />
                  </button>
                  <button type="button" className={BTN} onClick={() => step(last)} disabled={at === last} aria-label="Last step">
                    <Icon d={ICON.last} />
                  </button>
                </div>
                <div className="inline-flex rounded-xl border border-border p-1" role="radiogroup" aria-label="Playback speed">
                  {SPEEDS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      role="radio"
                      aria-checked={s === speed}
                      onClick={() => setSpeed(s)}
                      className={`relative inline-flex h-8 items-center rounded-lg px-3 font-mono text-[13px] tabular-nums transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 ${
                        s === speed ? 'text-cta-foreground' : 'text-foreground-secondary hover:text-foreground'
                      }`}
                    >
                      {s === speed && (
                        <motion.span
                          layoutId="replay-speed"
                          aria-hidden="true"
                          transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 520, damping: 40, mass: 0.9 }}
                          className="absolute inset-0 rounded-lg bg-cta"
                        />
                      )}
                      <span className="relative">{s}×</span>
                    </button>
                  ))}
                </div>
              </div>
              <p className="text-xs text-foreground-muted">Space plays or pauses · ← → step · Shift + ← → ten steps</p>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
