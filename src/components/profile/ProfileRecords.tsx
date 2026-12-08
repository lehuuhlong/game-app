'use client';

import { useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link } from '@/i18n/navigation';
import { useReducedMotion } from 'framer-motion';
import { GAMES } from '@/config/games';
import { GameVisualGraphic } from '@/components/landing/GameVisualGraphic';
import { usePausedSvg } from '@/components/landing/observatory/usePausedSvg';
import { GenrePill } from '@/components/wall/Genre';
import { SegmentPill } from '@/components/wall/Segment';
import { FOCUS, GENRES, HEADING, LABEL, SEGMENTS, genreOf, segment } from '@/components/wall/ui';
import { formatNumber, type GameRecord } from './records';
import { useTranslations } from 'next-intl';

/** Index card used by the profile's summary and breakdown blocks. */
export const PROFILE_PANEL = 'sheet relative rounded-[6px]';
const PANEL_TITLE = `${HEADING} text-[21px] leading-tight`;

// Wins in blue ink, losses in graphite: a two-tone ledger without a traffic-light green and red.
const WIN_BG = 'bg-accent/85';
const LOSS_BG = 'bg-border-hover';

const TAPES = ['var(--tape)', 'var(--tape-pink)', 'var(--tape-blue)', 'var(--tape-mint)'];

/* ── Record grid ─────────────────────────────────────────────────── */

const FILTERS = ['all', 'solo', 'duel'] as const;
type Filter = (typeof FILTERS)[number];

function WinBar({ wins, total }: { wins: number; total: number }) {
  const pct = total > 0 ? (wins / total) * 100 : 0;
  return (
    <div className={`flex h-1.5 w-full overflow-hidden rounded-full ${LOSS_BG}`} aria-hidden="true">
      <span className={`h-full ${WIN_BG}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

function RecordCard({ record, index }: { record: GameRecord; index: number }) {
  const artRef = useRef<HTMLDivElement | null>(null);
  const [hovered, setHovered] = useState(false);
  const reduce = useReducedMotion();
  usePausedSvg(artRef, reduce || !hovered);

  const t = useTranslations('profile.records');
  const tg = useTranslations('genres');
  const dim = !record.played;
  const game = GAMES.find((g) => g.id === record.id);
  const genre = game ? genreOf(game) : null;
  const duel = record.kind === 'duel';
  // Played games sit on their genre's sticky note; games not played yet on plain scrap paper.
  const noteStyle = {
    '--note-color': dim || !genre ? 'var(--background-secondary)' : GENRES[genre].note,
    '--note-rot': `${index % 2 ? 1.2 : -1.2}deg`,
    '--tape-color': TAPES[index % TAPES.length],
    '--tape-w': '58px',
  } as CSSProperties;

  return (
    <Link
      href={record.route}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      aria-label={t('cardLabel', { game: record.title, label: t(`labels.${record.headlineLabel}`), value: record.headline })}
      className={`sheet lift group flex h-full flex-col rounded-[6px] [--lift-rot:0.4deg] ${FOCUS}`}
    >
      <div aria-hidden="true" className="relative px-3 pt-4">
        <div className="sticky-note taped relative aspect-[5/2] min-[480px]:aspect-[16/9]" style={noteStyle}>
          <div ref={artRef} className="absolute inset-0 overflow-hidden rounded-[2px]">
            <div
              className={`absolute inset-0 transition-[opacity,transform,filter] duration-300 group-hover:scale-[1.04] motion-reduce:group-hover:scale-100 ${
                dim ? 'opacity-40 grayscale group-hover:opacity-70' : ''
              }`}
            >
              <GameVisualGraphic id={record.id} />
            </div>
          </div>
        </div>
        {dim && (
          <span className="absolute left-5 top-6 inline-flex h-6 -rotate-3 items-center rounded-[4px] border border-border bg-paper px-2 font-hand text-[13px] font-bold text-foreground-muted shadow-surface-sm">
            {t('notPlayed')}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col px-3.5 pb-3.5 pt-3.5 sm:px-4">
        <div className="flex items-center justify-between gap-2">
          <h3 title={record.title} className="min-w-0 truncate font-hand text-[17px] font-bold leading-snug text-accent">
            {record.title}
          </h3>
          {duel ? (
            <GenrePill genre="duels">{t('duel')}</GenrePill>
          ) : genre ? (
            <GenrePill genre={genre}>{tg(genre)}</GenrePill>
          ) : null}
        </div>

        <div className="mt-3 flex items-baseline justify-between gap-3">
          <p className={`font-mono text-[26px] font-bold leading-none tabular-nums ${dim ? 'text-foreground-muted' : 'text-foreground'}`}>{record.headline}</p>
          <p className="font-hand text-[13px] text-foreground-muted">{t(`labels.${record.headlineLabel}`)}</p>
        </div>

        {duel && record.total !== undefined && record.total > 0 && (
          <div className="mt-3">
            <WinBar wins={record.wins ?? 0} total={record.total} />
          </div>
        )}

        {record.lines.length > 0 && (
          <dl className="mt-auto grid grid-cols-[repeat(auto-fit,minmax(4.5rem,1fr))] gap-2 pt-3">
            {record.lines.map((l) => (
              <div key={l.label} className="min-w-0 border-t border-dashed border-border-hover pt-2.5">
                <dt className="truncate text-[12px] text-foreground-muted">{t(`labels.${l.label}`)}</dt>
                <dd className="mt-0.5 truncate font-mono text-[13px] font-semibold tabular-nums text-foreground-secondary">{l.value}</dd>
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
  const t = useTranslations('profile.records');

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
        <h2 id="records-title" className={`${HEADING} text-[clamp(1.375rem,2.4vw,1.75rem)] leading-none`}>
          {t('title')}
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label={t('filter')} className={`${SEGMENTS} max-w-full overflow-x-auto [scrollbar-width:none]`}>
            {FILTERS.map((id) => {
              const active = id === filter;
              return (
                <button key={id} type="button" aria-pressed={active} onClick={() => setFilter(id)} className={`${segment(active)} gap-2`}>
                  {active && <SegmentPill id="record-filter" />}
                  <span className="relative">{t(`filters.${id}`)}</span>
                  <span className={`relative font-mono text-[12px] tabular-nums ${active ? 'text-foreground-secondary' : 'text-foreground-muted'}`}>{counts[id]}</span>
                </button>
              );
            })}
          </div>
          <label
            className={`inline-flex h-11 cursor-pointer items-center gap-2.5 rounded-[10px] border border-border bg-surface px-3.5 text-[13px] font-semibold text-foreground-secondary shadow-surface-sm transition-colors duration-200 hover:text-foreground has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent`}
          >
            <input type="checkbox" checked={playedOnly} onChange={(e) => setPlayedOnly(e.target.checked)} className="sr-only" />
            <span aria-hidden="true" className={`relative h-4 w-7 rounded-full transition-colors duration-200 ${playedOnly ? 'bg-accent' : 'bg-border-hover'}`}>
              <span className={`absolute top-0.5 h-3 w-3 rounded-full bg-white transition-[left] duration-200 ${playedOnly ? 'left-3.5' : 'left-0.5'}`} />
            </span>
            {t('playedOnly')}
          </label>
        </div>
      </div>

      {shown.length === 0 ? (
        <p className="py-10 font-hand text-[17px] text-foreground-muted">{t('empty')}</p>
      ) : (
        <ul className="mt-7 grid grid-cols-1 gap-x-5 gap-y-6 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {shown.map((r, i) => (
            <li key={r.id}>
              <RecordCard record={r} index={i} />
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
  const t = useTranslations('profile.records');

  return (
    <div className={`${PROFILE_PANEL} p-5 sm:p-7`}>
      <div className="flex items-baseline justify-between gap-4">
        <h3 className={PANEL_TITLE}>{t('ledger')}</h3>
        <p className="flex items-center gap-4 font-hand text-[14px] text-foreground-muted">
          <span className="flex items-center gap-1.5">
            <span className={`h-2 w-2 rounded-full ${WIN_BG}`} aria-hidden="true" />
            {t('labels.wins')}
          </span>
          <span className="flex items-center gap-1.5">
            <span className={`h-2 w-2 rounded-full ${LOSS_BG}`} aria-hidden="true" />
            {t('labels.losses')}
          </span>
        </p>
      </div>
      {!any ? (
        <p className="mt-5 text-pretty font-hand text-[16px] text-foreground-muted">{t('noDuels')}</p>
      ) : (
        <ul className="mt-6 space-y-3.5">
          {duels.map((d) => {
            const total = d.total ?? 0;
            const wins = d.wins ?? 0;
            return (
              <li key={d.id} className="grid grid-cols-[7rem_minmax(0,1fr)_4rem] items-center gap-3 sm:grid-cols-[9rem_minmax(0,1fr)_4.5rem] sm:gap-4">
                <span className={`truncate font-hand text-[15px] font-bold ${total > 0 ? 'text-foreground' : 'text-foreground-muted'}`}>{d.title}</span>
                <span className="flex h-2.5 gap-[3px] overflow-hidden rounded-full" style={{ width: `${Math.max(4, (total / max) * 100)}%` }}>
                  {total > 0 && (
                    <>
                      {wins > 0 && <span className={`h-full rounded-full ${WIN_BG}`} style={{ width: `${(wins / total) * 100}%` }} />}
                      {total > wins && <span className={`h-full flex-1 rounded-full ${LOSS_BG}`} />}
                    </>
                  )}
                </span>
                <span className="text-right font-mono text-[13px] font-bold tabular-nums text-foreground-secondary">{total > 0 ? `${wins}–${total - wins}` : '—'}</span>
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
  const t = useTranslations('profile.records');

  return (
    <div className={`${PROFILE_PANEL} p-5 sm:p-7`}>
      <div className="flex items-baseline justify-between gap-4">
        <h3 className={PANEL_TITLE}>{t('wordle')}</h3>
        {solved > 0 && <p className="font-hand text-[15px] tabular-nums text-foreground-muted">{t.rich('avg', { avg: avg.toFixed(2), b: (c) => <span className="font-bold text-pen">{c}</span> })}</p>}
      </div>
      {played === 0 ? (
        <p className="mt-5 text-pretty font-hand text-[16px] text-foreground-muted">{t('noWordle')}</p>
      ) : (
        <>
          <ol className="mt-6 space-y-2" aria-label={t('byGuesses')}>
            {distribution.map((count, i) => (
              <li key={i} className="grid grid-cols-[1rem_minmax(0,1fr)] items-center gap-3">
                <span className="font-hand text-[15px] font-bold tabular-nums text-pen">{i + 1}</span>
                <span className="flex">
                  <span
                    className={`flex h-6 min-w-[1.75rem] items-center justify-end rounded-[4px] px-2 font-mono text-[12px] font-bold tabular-nums ${
                      count > 0 && count === max ? 'bg-accent text-white' : 'border border-border bg-background-secondary text-foreground-secondary'
                    }`}
                    style={{ width: `${(count / max) * 100}%` }}
                  >
                    {count}
                  </span>
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-5 font-hand text-[15px] tabular-nums text-foreground-muted">
            {t('solvedOf', { solved: formatNumber(solved), played: formatNumber(played) })}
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
    <dl className="grid grid-cols-2 border-t border-dashed border-border-hover lg:grid-cols-4">
      {items.map((it, i) => (
        <div
          key={it.label}
          className={`px-5 py-5 sm:px-8 sm:py-6 ${i % 2 === 1 ? 'border-l border-dashed border-border-hover' : ''} ${
            i >= 2 ? 'border-t border-dashed border-border-hover lg:border-t-0' : ''
          } ${i === 2 ? 'lg:border-l' : ''}`}
        >
          <dt className={`${LABEL} text-pen`}>{it.label}</dt>
          <dd className="mt-2.5 font-mono text-[clamp(1.5rem,2.6vw,2rem)] font-bold leading-none tabular-nums text-accent">{it.value}</dd>
          {it.hint && <p className="mt-2 font-hand text-[14px] text-foreground-muted">{it.hint}</p>}
        </div>
      ))}
    </dl>
  );
}
