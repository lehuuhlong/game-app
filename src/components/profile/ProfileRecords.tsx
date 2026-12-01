'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { getGameSvgIcon } from '@/components/landing/GameIcons';
import { Plate } from '@/components/landing/observatory/CatalogCard';
import { Tilt3D, Z, PRESERVE_3D } from '@/components/landing/observatory/Tilt3D';
import { FOCUS, LABEL, PANEL } from '@/components/landing/observatory/ui';
import { formatNumber, type GameRecord } from './records';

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
    <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-rose-400/25" aria-hidden="true">
      <span className="h-full bg-emerald-400/80" style={{ width: `${pct}%` }} />
    </div>
  );
}

function RecordCard({ record }: { record: GameRecord }) {
  const dim = !record.played;
  return (
    <Link href={record.route} className={`group block h-full rounded-[18px] ${FOCUS}`} aria-label={`${record.title}: ${record.headlineLabel} ${record.headline}. Play ${record.title}`}>
      <Tilt3D
        className="h-full"
        max={7}
        lift={10}
        innerClassName={`flex flex-col rounded-[18px] border bg-[#05070d] p-2 transition-colors duration-200 group-hover:border-white/25 ${dim ? 'border-white/[0.06]' : 'border-white/[0.1]'}`}
      >
        <div className={`relative h-24 ${PRESERVE_3D}`}>
          <div className={`absolute inset-0 overflow-hidden rounded-[12px] border border-white/[0.07] bg-black ${dim ? 'opacity-40 grayscale' : ''}`}>
            <Plate id={record.id} />
          </div>
          {dim && (
            <span className={`absolute inset-0 flex items-center justify-center ${Z.text}`}>
              <span className="rounded-full border border-white/15 bg-[#05070d]/85 px-3 py-1 text-[10px] uppercase tracking-[0.2em] text-slate-300">
                Not played yet
              </span>
            </span>
          )}
        </div>

        <div className={`flex flex-1 flex-col px-2.5 pb-2 pt-3.5 ${Z.text}`}>
          <div className="flex items-center gap-2 text-slate-300">
            {getGameSvgIcon(record.id, '', 14)}
            <p className="truncate font-[family-name:var(--font-display)] text-[12px] uppercase tracking-[0.18em] text-slate-100">
              {record.title}
            </p>
          </div>

          <div className="mt-3 flex items-baseline justify-between gap-3">
            <p className={`font-mono text-2xl tabular-nums ${dim ? 'text-slate-500' : 'text-white'}`}>{record.headline}</p>
            <p className="text-[10px] uppercase tracking-[0.18em] text-slate-500">{record.headlineLabel}</p>
          </div>

          {record.kind === 'duel' && record.total !== undefined && record.total > 0 && (
            <div className="mt-2.5">
              <WinBar wins={record.wins ?? 0} total={record.total} />
            </div>
          )}

          {record.lines.length > 0 && (
            <dl className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(4.5rem,1fr))] gap-2 border-t border-white/[0.07] pt-3">
              {record.lines.map((l) => (
                <div key={l.label} className="min-w-0">
                  <dt className="truncate text-[10px] uppercase tracking-[0.14em] text-slate-500">{l.label}</dt>
                  <dd className="mt-0.5 truncate font-mono text-xs tabular-nums text-slate-200">{l.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </Tilt3D>
    </Link>
  );
}

export function RecordGrid({ records }: { records: GameRecord[] }) {
  const [filter, setFilter] = useState<Filter>('all');
  const [playedOnly, setPlayedOnly] = useState(false);
  const reduce = useReducedMotion();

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
    <section aria-labelledby="records-title" className="mt-20 sm:mt-24">
      <div className="flex flex-col gap-4 border-b border-white/[0.08] pb-5 lg:flex-row lg:items-end lg:justify-between">
        <h2 id="records-title" className={`${LABEL} text-slate-400`}>
          Game records
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Filter records" className="flex gap-1">
            {FILTERS.map((f) => {
              const active = f.id === filter;
              return (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilter(f.id)}
                  className={`relative inline-flex h-10 items-center gap-2 rounded-full px-4 font-[family-name:var(--font-display)] text-[11px] uppercase tracking-[0.2em] transition-colors ${FOCUS} ${
                    active ? 'text-amber-100' : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="record-filter"
                      transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 34 }}
                      className="absolute inset-0 rounded-full border border-amber-200/55 bg-amber-300/[0.07]"
                    />
                  )}
                  <span className="relative">{f.label}</span>
                  <span className="relative font-mono tabular-nums text-current/70">{counts[f.id]}</span>
                </button>
              );
            })}
          </div>
          <label className="ml-1 inline-flex h-10 cursor-pointer items-center gap-2.5 rounded-full border border-white/15 px-4 text-[11px] uppercase tracking-[0.18em] text-slate-300 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-blue-400">
            <input type="checkbox" checked={playedOnly} onChange={(e) => setPlayedOnly(e.target.checked)} className="sr-only" />
            <span
              aria-hidden="true"
              className={`relative h-4 w-7 rounded-full transition-colors ${playedOnly ? 'bg-cta' : 'bg-white/15'}`}
            >
              <span className={`absolute top-0.5 h-3 w-3 rounded-full bg-white transition-[left] ${playedOnly ? 'left-3.5' : 'left-0.5'}`} />
            </span>
            Played only
          </label>
        </div>
      </div>

      {shown.length === 0 ? (
        <p className="py-10 text-sm text-slate-400">No records in this view yet.</p>
      ) : (
        <ul className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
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
    <div className={`${PANEL} p-6 sm:p-8`}>
      <div className="flex items-baseline justify-between gap-4">
        <h3 className={`${LABEL} text-slate-400`}>Duel ledger</h3>
        <p className="flex items-center gap-4 text-[10px] uppercase tracking-[0.18em] text-slate-500">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-400/80" aria-hidden="true" />
            Wins
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-rose-400/50" aria-hidden="true" />
            Losses
          </span>
        </p>
      </div>
      {!any ? (
        <p className="mt-6 text-pretty text-sm text-slate-400">No duels yet. Open a room in Chess, Caro or Battleship and the ledger fills in.</p>
      ) : (
        <ul className="mt-6 space-y-4">
          {duels.map((d) => {
            const total = d.total ?? 0;
            const wins = d.wins ?? 0;
            return (
              <li key={d.id} className="grid grid-cols-[7.5rem_minmax(0,1fr)_4.5rem] items-center gap-4 sm:grid-cols-[9rem_minmax(0,1fr)_5rem]">
                <span className="flex min-w-0 items-center gap-2 text-sm text-slate-200">
                  <span className="shrink-0 text-slate-400">{getGameSvgIcon(d.id, '', 14)}</span>
                  <span className="truncate">{d.title}</span>
                </span>
                <span className="flex h-2.5 overflow-hidden rounded-full bg-white/[0.04]" style={{ width: `${Math.max(4, (total / max) * 100)}%` }}>
                  {total > 0 && (
                    <>
                      <span className="h-full bg-emerald-400/80" style={{ width: `${(wins / total) * 100}%` }} />
                      <span className="h-full flex-1 bg-rose-400/50" />
                    </>
                  )}
                </span>
                <span className="text-right font-mono text-xs tabular-nums text-slate-300">
                  {total > 0 ? `${wins}–${total - wins}` : '—'}
                </span>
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
    <div className={`${PANEL} p-6 sm:p-8`}>
      <div className="flex items-baseline justify-between gap-4">
        <h3 className={`${LABEL} text-slate-400`}>Wordle guesses</h3>
        <p className="font-mono text-xs tabular-nums text-slate-400">{solved > 0 ? `avg ${avg.toFixed(2)}` : ''}</p>
      </div>
      {played === 0 ? (
        <p className="mt-6 text-pretty text-sm text-slate-400">No Wordle games yet. Solve one and your guess spread shows up here.</p>
      ) : (
        <>
          <ol className="mt-6 space-y-2.5" aria-label="Wins by number of guesses">
            {distribution.map((count, i) => (
              <li key={i} className="grid grid-cols-[1.25rem_minmax(0,1fr)] items-center gap-3">
                <span className="font-mono text-xs tabular-nums text-slate-400">{i + 1}</span>
                <span className="flex">
                  <span
                    className={`flex h-6 min-w-[1.75rem] items-center justify-end rounded-[6px] px-2 font-mono text-[11px] tabular-nums ${
                      count > 0 && count === max ? 'bg-cta text-cta-foreground' : 'bg-white/[0.07] text-slate-300'
                    }`}
                    style={{ width: `${(count / max) * 100}%` }}
                  >
                    {count}
                  </span>
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-5 font-mono text-xs tabular-nums text-slate-500">
            {formatNumber(solved)} solved of {formatNumber(played)} played
          </p>
        </>
      )}
    </div>
  );
}

/* ── Overview numbers ────────────────────────────────────────────── */

export function Overview({ items }: { items: { label: string; value: string; hint?: string }[] }) {
  return (
    <dl className="mt-12 grid grid-cols-2 gap-px overflow-hidden rounded-[20px] border border-white/[0.08] bg-white/[0.06] lg:grid-cols-4">
      {items.map((it) => (
        <div key={it.label} className="bg-[#04060c] px-5 py-6 sm:px-7 sm:py-7">
          <dt className="text-[11px] uppercase tracking-[0.2em] text-slate-400">{it.label}</dt>
          <dd className="mt-3 font-mono text-[clamp(1.75rem,3vw,2.5rem)] font-light leading-none tabular-nums text-white">
            {it.value}
          </dd>
          {it.hint && <p className="mt-2 font-mono text-[11px] tabular-nums text-slate-500">{it.hint}</p>}
        </div>
      ))}
    </dl>
  );
}
