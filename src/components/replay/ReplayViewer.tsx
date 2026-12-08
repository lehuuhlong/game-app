'use client';

import { Link } from '@/i18n/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { buildReplay, type StoredReplay } from '@/lib/replay/frames';
import { SegmentPill } from '@/components/wall/Segment';
import { FOCUS, HEADING, LABEL, SEGMENTS, segment } from '@/components/wall/ui';
import { ReplayBoard } from './ReplayBoards';
import { useLocale, useTranslations } from 'next-intl';
import { useErrorText } from '@/i18n/errorText';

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

/** Round pencil buttons for the transport; the play button is the ink one. */
const BTN = `btn-pencil h-10 min-h-10 w-10 rounded-full border-[1.5px] px-0 ${FOCUS}`;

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

type ReplayT = ReturnType<typeof useTranslations<'replay'>>;

function resultLine(d: ReplayResponse, t: ReplayT, locale: string): string {
  if (d.outcome === 'lost') return d.metric === 'guesses' ? t('result.outOfGuesses') : t('result.unfinished');
  if (d.metric === 'score') return t('result.points', { points: (d.score ?? 0).toLocaleString(locale) });
  if (d.metric === 'time') return t('result.solvedIn', { time: formatTime(d.timeSec) });
  return t('result.solvedInGuesses', { guesses: d.guesses ?? 0, time: formatTime(d.timeSec) });
}

function formatDay(day: string, locale: string): string {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString(locale === 'en' ? 'en-GB' : locale, { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' });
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
  const t = useTranslations('replay');
  const td = useTranslations('daily');
  const locale = useLocale();
  const errorText = useErrorText();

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
    <Link
      href="/daily"
      className={`-ml-1 inline-flex h-10 items-center gap-2 self-start rounded-lg px-1 font-hand text-[16px] font-bold text-foreground-secondary transition-colors duration-200 hover:text-accent ${FOCUS}`}
    >
      <svg width="18" height="16" viewBox="0 0 26 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M24.5 8.5C18 7.2 11 7 3 8M7.5 3.3 2.5 8l5 4.7" />
      </svg>
      {t('back')}
    </Link>
  );

  if (!loaded) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 text-center font-hand text-[18px] text-foreground-muted motion-safe:animate-pulse" aria-busy="true">
        {t('loading')}
      </div>
    );
  }

  if (loaded.kind === 'error' || !data || !built) {
    const message = loaded.kind === 'error' ? loaded.message : 'Could not load the replay';
    return (
      <div className="mx-auto flex max-w-4xl flex-col gap-6 px-4 pb-20 pt-6 sm:pt-10">
        {back}
        <div className="sticky-note relative max-w-xl px-6 py-5 [--note-color:var(--sticky-pink)] [--note-rot:-1deg]" role="alert">
          <p className="font-hand text-[19px] font-bold leading-snug">{errorText(message)}</p>
          {loaded.kind === 'error' && loaded.status === 404 && (
            <p className="mt-1 font-hand text-[16px] leading-snug opacity-80">{t('keptNote')}</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 px-4 pb-20 pt-6 sm:pt-10">
      {back}
      <header>
        <h1 className={`${HEADING} text-[clamp(2rem,4.4vw,3rem)] leading-tight`}>
          <Link href={`/players/${encodeURIComponent(data.player)}`} className={`rounded underline-offset-[6px] hover:underline ${FOCUS}`}>
            {data.player}
          </Link>
          <span className="text-[0.6em] text-foreground-muted"> · {data.title}</span>
        </h1>
        <p className="mt-2 font-hand text-[17px] text-foreground-secondary">
          <span className="font-bold tabular-nums text-pen">{resultLine(data, t, locale)}</span>
          {data.difficulty ? ` · ${td('difficulty', { level: data.difficulty })}` : ''}
          {' · '}
          {t('dailyReplay', { date: formatDay(data.day, locale) })}
        </p>
      </header>

      {!built.ok ? (
        <div className="sticky-note relative max-w-xl px-6 py-5 [--note-color:var(--sticky-pink)] [--note-rot:-1deg]" role="alert">
          <p className="font-hand text-[18px] font-bold leading-snug">{t('cantPlay', { reason: built.reason })}</p>
        </div>
      ) : (
        <section className="sheet taped relative flex flex-col items-center gap-5 rounded-[4px] p-4 [--tape-rot:-2deg] [--tape-w:96px] sm:p-6" aria-label={t('section')}>
          <div className="flex w-full items-baseline justify-between gap-4">
            <p className="min-w-0 truncate font-hand text-[16px] text-foreground-secondary" aria-live="polite">
              {t(`caption.${frame.caption.key}`, frame.caption.values ?? {})}
            </p>
            <p className="shrink-0 font-mono text-[14px] tabular-nums">
              {frame.score !== undefined && <span className="mr-3 font-bold text-accent">{t('pts', { score: frame.score.toLocaleString(locale) })}</span>}
              {last > 0 && (
                <span className="text-foreground-muted">
                  {at} / {last}
                </span>
              )}
            </p>
          </div>

          {/* The board is a game screen taped onto the page, as in the games themselves. */}
          <div data-surface="arena" className="dark screen flex w-full justify-center p-4 sm:p-6">
            <ReplayBoard frame={frame} meta={built.meta} />
          </div>
          {last === 0 && (
            <p className="text-center font-hand text-[14px] text-foreground-muted">{t('finishedOnly')}</p>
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
                aria-label={t('position')}
                className="w-full accent-cta"
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button type="button" className={BTN} onClick={() => step(-last)} disabled={at === 0} aria-label={t('first')}>
                    <Icon d={ICON.first} />
                  </button>
                  <button type="button" className={BTN} onClick={() => step(-1)} disabled={at === 0} aria-label={t('previous')}>
                    <Icon d={ICON.back} />
                  </button>
                  <button
                    type="button"
                    onClick={toggle}
                    aria-label={playing ? t('pause') : t('play')}
                    className={`btn-ink h-11 min-h-11 w-14 rounded-full px-0 ${FOCUS}`}
                  >
                    <Icon d={playing ? ICON.pause : ICON.play} />
                  </button>
                  <button type="button" className={BTN} onClick={() => step(1)} disabled={at === last} aria-label={t('nextStep')}>
                    <Icon d={ICON.forward} />
                  </button>
                  <button type="button" className={BTN} onClick={() => step(last)} disabled={at === last} aria-label={t('last')}>
                    <Icon d={ICON.last} />
                  </button>
                </div>
                <div className={SEGMENTS} role="radiogroup" aria-label={t('speed')}>
                  {SPEEDS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      role="radio"
                      aria-checked={s === speed}
                      onClick={() => setSpeed(s)}
                      className={`${segment(s === speed)} font-mono tabular-nums`}
                    >
                      {s === speed && <SegmentPill id="replay-speed" />}
                      <span className="relative">{s}×</span>
                    </button>
                  ))}
                </div>
              </div>
              <p className="font-hand text-[14px] text-foreground-muted">{t('keys')}</p>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
