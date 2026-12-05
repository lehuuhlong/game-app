'use client';

import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useReducedMotion } from 'framer-motion';
import { GAMES } from '@/config/games';
import { GameVisualGraphic } from '@/components/landing/GameVisualGraphic';
import { usePausedSvg } from '@/components/landing/observatory/usePausedSvg';
import { GenrePill } from '@/components/wall/Genre';
import { SegmentPill } from '@/components/wall/Segment';
import { FOCUS, GENRES, HEADING, LABEL, SEGMENTS, genreOf, segment } from '@/components/wall/ui';
import { formatNumber, type GameRecord } from './records';

/** Glass panel used by the profile's breakdown blocks. */
export const PROFILE_PANEL = 'wall-glass rounded-2xl border shadow-wall-card';
const PANEL_TITLE = 'text-[16px] font-bold text-chalk';

// Wins read in sage, losses in a dimmed clay: two of the wall's genre accents, so the
// split stays inside the palette instead of a traffic-light green and red.
const WIN_BG = 'bg-genre-puzzle';
const LOSS_BG = 'bg-genre-arcade/45';

/* ── Record grid ─────────────────────────────────────────────────── */

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'solo', label: 'Solo & arcade' },
  { id: 'duel', label: 'Duels' },
] as const;
type Filter = (typeof FILTERS)[number]['id'];

function WinBar({ wins, total }: { wins: number; total: number }) {
  const pct = total > 0 ? (wins / total) * 100 : 0;
  return (
    <div className={`flex h-[3px] w-full overflow-hidden rounded-full ${LOSS_BG}`} aria-hidden="true">
      <span className={`h-full ${WIN_BG}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

function RecordCard({ record }: { record: GameRecord }) {
  const artRef = useRef<HTMLDivElement | null>(null);
  const [hovered, setHovered] = useState(false);
  const reduce = useReducedMotion();
  usePausedSvg(artRef, reduce || !hovered);

  const dim = !record.played;
  const game = GAMES.find((g) => g.id === record.id);
  const genre = game ? genreOf(game) : null;
  const duel = record.kind === 'duel';

  return (
    <Link
      href={record.route}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      aria-label={`${record.title}: ${record.headlineLabel} ${record.headline}. Play ${record.title}`}
      className={`wall-glass group flex h-full flex-col overflow-hidden rounded-2xl border shadow-wall-card transition-[border-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-wall-card-hover motion-reduce:hover:translate-y-0 ${FOCUS}`}
    >
      <div aria-hidden="true" className="relative aspect-[5/2] overflow-hidden bg-wall-well p-2 min-[480px]:aspect-[16/9]">
        <div ref={artRef} className="relative h-full w-full overflow-hidden rounded-xl">
          <div
            className={`absolute inset-0 transition-[opacity,transform,filter] duration-300 group-hover:scale-[1.03] motion-reduce:group-hover:scale-100 ${
              dim ? 'opacity-35 grayscale group-hover:opacity-60' : 'opacity-90 group-hover:opacity-100'
            }`}
          >
            <GameVisualGraphic id={record.id} />
          </div>
        </div>
        {dim && (
          <span className="absolute left-3.5 top-3.5 inline-flex h-[22px] items-center rounded-full bg-[#0f131c]/90 px-2.5 text-[11px] font-semibold text-chalk-2">
            Not played yet
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col px-3.5 pb-3.5 pt-3 sm:px-4">
        <div className="flex items-center justify-between gap-2">
          <h3 title={record.title} className="min-w-0 truncate text-[15px] font-bold leading-snug text-chalk">
            {record.title}
          </h3>
          {duel ? (
            <GenrePill genre="duels">Duel</GenrePill>
          ) : genre ? (
            <GenrePill genre={genre}>{GENRES[genre].label}</GenrePill>
          ) : null}
        </div>

        <div className="mt-3 flex items-baseline justify-between gap-3">
          <p className={`font-mono text-[26px] font-semibold leading-none tabular-nums ${dim ? 'text-chalk-3' : 'text-chalk'}`}>{record.headline}</p>
          <p className="text-[12px] text-chalk-3">{record.headlineLabel}</p>
        </div>

        {duel && record.total !== undefined && record.total > 0 && (
          <div className="mt-3">
            <WinBar wins={record.wins ?? 0} total={record.total} />
          </div>
        )}

        {record.lines.length > 0 && (
          <dl className="mt-auto grid grid-cols-[repeat(auto-fit,minmax(4.5rem,1fr))] gap-2 pt-3">
            {record.lines.map((l) => (
              <div key={l.label} className="min-w-0 border-t border-wall-line pt-2.5">
                <dt className="truncate text-[12px] text-chalk-3">{l.label}</dt>
                <dd className="mt-0.5 truncate font-mono text-[13px] tabular-nums text-chalk-2">{l.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </Link>
  );
}

export function RecordGrid({ records }: { records: GameRecord[] }) {
  const [filter, setFilter] = useState<Filter>('all');
  const [playedOnly, setPlayedOnly] = useState(false);

  const counts = useMemo(
    () => ({
      all: records.length,
      solo: records.filter((r) => r.kind !== 'duel').length,
      duel: records.filter((r) => r.kind === 'duel').length,
    }),
    [records]
  );

  const shown = useMemo(() => {
    const list = records.filter((r) => (filter === 'all' ? true : filter === 'duel' ? r.kind === 'duel' : r.kind !== 'duel'));
    // Played games first, then registry order.
    const sorted = [...list].sort((a, b) => Number(b.played) - Number(a.played));
    return playedOnly ? sorted.filter((r) => r.played) : sorted;
  }, [records, filter, playedOnly]);

  return (
    <section aria-labelledby="records-title" className="mt-14 sm:mt-16">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <h2 id="records-title" className={`${HEADING} text-[clamp(1.375rem,2.4vw,1.75rem)] leading-none text-chalk`}>
          Game records
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Filter records" className={`${SEGMENTS} max-w-full overflow-x-auto [scrollbar-width:none]`}>
            {FILTERS.map((f) => {
              const active = f.id === filter;
              return (
                <button key={f.id} type="button" aria-pressed={active} onClick={() => setFilter(f.id)} className={`${segment(active)} gap-2`}>
                  {active && <SegmentPill id="record-filter" />}
                  <span className="relative">{f.label}</span>
                  <span className={`relative font-mono text-[12px] tabular-nums ${active ? 'text-[#0f131c]/60' : 'text-chalk-3/80'}`}>{counts[f.id]}</span>
                </button>
              );
            })}
          </div>
          <label
            className={`wall-glass inline-flex h-11 cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 text-[13px] font-semibold text-chalk-2 transition-colors duration-200 hover:text-chalk has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#8fb0ff]`}
          >
            <input type="checkbox" checked={playedOnly} onChange={(e) => setPlayedOnly(e.target.checked)} className="sr-only" />
            <span aria-hidden="true" className={`relative h-4 w-7 rounded-full transition-colors duration-200 ${playedOnly ? 'bg-cta' : 'bg-wall-line-strong'}`}>
              <span className={`absolute top-0.5 h-3 w-3 rounded-full bg-white transition-[left] duration-200 ${playedOnly ? 'left-3.5' : 'left-0.5'}`} />
            </span>
            Played only
          </label>
        </div>
      </div>

      {shown.length === 0 ? (
        <p className="py-10 text-[14px] text-chalk-3">No records in this view yet.</p>
      ) : (
        <ul className="mt-6 grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {shown.map((r) => (
            <li key={r.id}>
              <RecordCard record={r} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/* ── Duel ledger ─────────────────────────────────────────────────── */

export function DuelLedger({ records }: { records: GameRecord[] }) {
  const duels = records.filter((r) => r.kind === 'duel').sort((a, b) => (b.total ?? 0) - (a.total ?? 0));
  const max = Math.max(1, ...duels.map((d) => d.total ?? 0));
  const any = duels.some((d) => (d.total ?? 0) > 0);

  return (
    <div className={`${PROFILE_PANEL} p-5 sm:p-7`}>
      <div className="flex items-baseline justify-between gap-4">
        <h3 className={PANEL_TITLE}>Duel ledger</h3>
        <p className="flex items-center gap-4 text-[12px] text-chalk-3">
          <span className="flex items-center gap-1.5">
            <span className={`h-2 w-2 rounded-full ${WIN_BG}`} aria-hidden="true" />
            Wins
          </span>
          <span className="flex items-center gap-1.5">
            <span className={`h-2 w-2 rounded-full ${LOSS_BG}`} aria-hidden="true" />
            Losses
          </span>
        </p>
      </div>
      {!any ? (
        <p className="mt-5 text-pretty text-[14px] text-chalk-3">No duels yet. Open a room in Chess, Caro or Battleship and the ledger fills in.</p>
      ) : (
        <ul className="mt-6 space-y-3.5">
          {duels.map((d) => {
            const total = d.total ?? 0;
            const wins = d.wins ?? 0;
            return (
              <li key={d.id} className="grid grid-cols-[7rem_minmax(0,1fr)_4rem] items-center gap-3 sm:grid-cols-[9rem_minmax(0,1fr)_4.5rem] sm:gap-4">
                <span className={`truncate text-[14px] ${total > 0 ? 'text-chalk' : 'text-chalk-3'}`}>{d.title}</span>
                <span className="flex h-2 overflow-hidden rounded-full bg-wall-well" style={{ width: `${Math.max(4, (total / max) * 100)}%` }}>
                  {total > 0 && (
                    <>
                      <span className={`h-full ${WIN_BG}`} style={{ width: `${(wins / total) * 100}%` }} />
                      <span className={`h-full flex-1 ${LOSS_BG}`} />
                    </>
                  )}
                </span>
                <span className="text-right font-mono text-[13px] tabular-nums text-chalk-2">{total > 0 ? `${wins}–${total - wins}` : '—'}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/* ── Wordle distribution ─────────────────────────────────────────── */

export function WordleChart({ distribution, played }: { distribution: number[]; played: number }) {
  const solved = distribution.reduce((a, b) => a + b, 0);
  const max = Math.max(1, ...distribution);
  const avg = solved > 0 ? distribution.reduce((acc, c, i) => acc + c * (i + 1), 0) / solved : 0;

  return (
    <div className={`${PROFILE_PANEL} p-5 sm:p-7`}>
      <div className="flex items-baseline justify-between gap-4">
        <h3 className={PANEL_TITLE}>Wordle guesses</h3>
        {solved > 0 && <p className="font-mono text-[13px] tabular-nums text-chalk-3">avg {avg.toFixed(2)}</p>}
      </div>
      {played === 0 ? (
        <p className="mt-5 text-pretty text-[14px] text-chalk-3">No Wordle games yet. Solve one and your guess spread shows up here.</p>
      ) : (
        <>
          <ol className="mt-6 space-y-2" aria-label="Wins by number of guesses">
            {distribution.map((count, i) => (
              <li key={i} className="grid grid-cols-[1rem_minmax(0,1fr)] items-center gap-3">
                <span className="font-mono text-[13px] tabular-nums text-chalk-3">{i + 1}</span>
                <span className="flex">
                  <span
                    className={`flex h-6 min-w-[1.75rem] items-center justify-end rounded-md px-2 font-mono text-[12px] font-semibold tabular-nums ${
                      count > 0 && count === max ? 'bg-cta text-cta-foreground' : 'bg-wall-raised text-chalk-2'
                    }`}
                    style={{ width: `${(count / max) * 100}%` }}
                  >
                    {count}
                  </span>
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-5 font-mono text-[13px] tabular-nums text-chalk-3">
            {formatNumber(solved)} solved of {formatNumber(played)} played
          </p>
        </>
      )}
    </div>
  );
}

/* ── Overview numbers ────────────────────────────────────────────── */

/** Summary strip; renders as the lower band of the profile header card. */
export function Overview({ items }: { items: { label: string; value: string; hint?: string }[] }) {
  return (
    <dl className="grid grid-cols-2 border-t border-wall-line lg:grid-cols-4">
      {items.map((it, i) => (
        <div
          key={it.label}
          className={`px-5 py-5 sm:px-8 sm:py-6 ${i % 2 === 1 ? 'border-l border-wall-line' : ''} ${i >= 2 ? 'border-t border-wall-line lg:border-t-0' : ''} ${
            i === 2 ? 'lg:border-l' : ''
          }`}
        >
          <dt className={`${LABEL} text-chalk-3`}>{it.label}</dt>
          <dd className="mt-2.5 font-mono text-[clamp(1.5rem,2.6vw,2rem)] font-semibold leading-none tabular-nums text-chalk">{it.value}</dd>
          {it.hint && <p className="mt-2 text-[13px] text-chalk-3">{it.hint}</p>}
        </div>
      ))}
    </dl>
  );
}
