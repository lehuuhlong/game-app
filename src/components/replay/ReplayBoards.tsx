'use client';

import type { CSSProperties } from 'react';
import type { Frame, ReplayMeta } from '@/lib/replay/frames';
import { BLOCKS } from '@/games/blockdrop/constants';
import { PALETTE } from '@/games/latticeburst/config';
import { useTranslations } from 'next-intl';

/**
 * Read-only boards for the replay viewer: one small renderer per game, drawn from a frame
 * (src/lib/replay/frames.ts). Flat colours taken from each game's palette; no animation beyond
 * the colour transition between frames.
 */

const grid = (cols: number): CSSProperties => ({ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` });
const BOARD = 'grid gap-[3px] rounded-xl border border-border bg-background-secondary p-[3px]';
const CELL = 'flex aspect-square items-center justify-center rounded-[5px] font-mono tabular-nums transition-colors duration-150';

// ── 2048 ──────────────────────────────────────────────────────────
const TILE: Record<number, [bg: string, fg: string]> = {
  2: ['#eee4da', '#776e65'],
  4: ['#ede0c8', '#776e65'],
  8: ['#f2b179', '#ffffff'],
  16: ['#f59563', '#ffffff'],
  32: ['#f67c5f', '#ffffff'],
  64: ['#f65e3b', '#ffffff'],
  128: ['#edcf72', '#ffffff'],
  256: ['#edcc61', '#ffffff'],
  512: ['#edc850', '#ffffff'],
  1024: ['#edc53f', '#ffffff'],
  2048: ['#edc22e', '#ffffff'],
};

function Board2048({ cells }: { cells: number[] }) {
  return (
    <div className={`${BOARD} w-full max-w-[22rem] gap-1.5 p-1.5`} style={grid(4)}>
      {cells.map((v, i) => {
        const [bg, fg] = TILE[v] ?? ['#3c3a32', '#ffffff'];
        return (
          <div
            key={i}
            className={`${CELL} rounded-lg font-bold ${v >= 1024 ? 'text-[15px] sm:text-lg' : 'text-lg sm:text-2xl'}`}
            style={v ? { background: bg, color: fg } : { background: 'rgb(255 255 255 / 0.04)' }}
          >
            {v || ''}
          </div>
        );
      })}
    </div>
  );
}

// ── Line 98 ───────────────────────────────────────────────────────
const BALL: Record<string, string> = {
  red: '#ef4444',
  blue: '#3b82f6',
  green: '#22c55e',
  yellow: '#eab308',
  purple: '#a855f7',
  cyan: '#06b6d4',
  orange: '#f97316',
};

function BoardLine98({ view }: { view: Extract<Frame['view'], { kind: 'line98' }> }) {
  const previews = new Map(view.previews.map((p) => [p.row * 9 + p.col, p.color]));
  return (
    <div className={`${BOARD} w-full max-w-[26rem]`} style={grid(9)}>
      {view.cells.map((c, i) => {
        const moved = view.move?.[1] === i;
        const from = view.move?.[0] === i;
        const preview = previews.get(i);
        return (
          <div key={i} className={`${CELL} ${moved || from ? 'bg-white/[0.09]' : 'bg-white/[0.03]'}`}>
            {c ? (
              <span className="block h-[72%] w-[72%] rounded-full" style={{ background: BALL[c] }} />
            ) : preview ? (
              <span className="block h-[28%] w-[28%] rounded-full opacity-70" style={{ background: BALL[preview] }} />
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

// ── Sudoku ────────────────────────────────────────────────────────
function BoardSudoku({ view, meta }: { view: Extract<Frame['view'], { kind: 'sudoku' }>; meta: ReplayMeta }) {
  return (
    <div className="grid w-full max-w-[26rem] overflow-hidden rounded-xl border border-border bg-background-secondary" style={grid(9)}>
      {view.cells.map((v, i) => {
        const r = Math.floor(i / 9);
        const c = i % 9;
        const given = meta.givens?.[i];
        const wrong = !given && v !== 0 && meta.solution && meta.solution[i] !== v;
        const edges = `${c % 3 === 2 && c < 8 ? 'border-r-foreground-muted/50' : 'border-r-border'} ${
          r % 3 === 2 && r < 8 ? 'border-b-foreground-muted/50' : 'border-b-border'
        }`;
        return (
          <div
            key={i}
            className={`${CELL} rounded-none border-b border-r text-[15px] sm:text-lg ${edges} ${
              view.last === i ? 'bg-accent/20' : ''
            } ${given ? 'font-semibold text-foreground' : wrong ? 'text-red-400' : 'text-accent'}`}
          >
            {v || ''}
          </div>
        );
      })}
    </div>
  );
}

// ── Minesweeper ───────────────────────────────────────────────────
const MINE_NUMBER = ['', '#60a5fa', '#4ade80', '#f87171', '#a78bfa', '#fb923c', '#22d3ee', '#e5e7eb', '#9ca3af'];

function MineIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-[60%] w-[60%]" fill="currentColor" aria-hidden="true">
      <circle cx="12" cy="12" r="6" />
      <path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l2.5 2.5M16.5 16.5 19 19M5 19l2.5-2.5M16.5 7.5 19 5" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

function FlagIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-[58%] w-[58%] text-accent" fill="currentColor" aria-hidden="true">
      <path d="M6 3v18" stroke="currentColor" strokeWidth="2" />
      <path d="M7 4h11l-3 4 3 4H7z" />
    </svg>
  );
}

function BoardMinesweeper({ view, meta }: { view: Extract<Frame['view'], { kind: 'minesweeper' }>; meta: ReplayMeta }) {
  const wide = meta.cols > 16;
  return (
    <div className={`w-full ${wide ? 'max-w-[44rem] overflow-x-auto' : 'max-w-[30rem]'}`}>
      <div className={`${BOARD} gap-[2px] p-[2px] ${wide ? 'min-w-[36rem]' : ''}`} style={grid(meta.cols)}>
        {Array.from(view.cells).map((ch, i) => {
          const hidden = ch === '.' || ch === 'F';
          const n = Number(ch);
          return (
            <div
              key={i}
              className={`${CELL} rounded-[3px] text-[11px] font-bold sm:text-[13px] ${
                ch === 'X' ? 'bg-red-500/70 text-white' : hidden ? 'bg-white/[0.10]' : 'bg-white/[0.025]'
              } ${view.last === i ? 'ring-1 ring-inset ring-accent' : ''}`}
              style={ch >= '1' && ch <= '8' ? { color: MINE_NUMBER[n] } : ch === '*' ? { color: '#e5e7eb' } : undefined}
            >
              {ch === 'F' ? <FlagIcon /> : ch === '*' || ch === 'X' ? <MineIcon /> : ch >= '1' && ch <= '8' ? ch : ''}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Block Drop ────────────────────────────────────────────────────
function BoardBlockDrop({ view, meta }: { view: Extract<Frame['view'], { kind: 'blockdrop' }>; meta: ReplayMeta }) {
  const t = useTranslations('replay');
  return (
    <div className="flex items-start gap-4">
      <div className={`${BOARD} w-[min(15rem,60vw)] gap-[2px] p-[2px]`} style={grid(meta.cols)}>
        {view.cells.map((c, i) => (
          <div key={i} className={`${CELL} rounded-[2px]`} style={{ background: c ? BLOCKS[c].color : 'rgb(255 255 255 / 0.03)' }} />
        ))}
      </div>
      <div className="text-xs text-foreground-muted">
        <p className="font-semibold uppercase tracking-[0.12em]">{t('next')}</p>
        <div className="mt-2 flex h-14 w-14 items-center justify-center rounded-lg border border-border bg-background-secondary">
          {view.next && <PieceGlyph matrix={BLOCKS[view.next].matrix} color={BLOCKS[view.next].color} />}
        </div>
      </div>
    </div>
  );
}

function PieceGlyph({ matrix, color }: { matrix: number[][]; color: string }) {
  const rows = matrix.filter((r) => r.some(Boolean));
  const cols = matrix[0].map((_, c) => matrix.some((r) => r[c])).filter(Boolean).length;
  const firstCol = matrix[0].findIndex((_, c) => matrix.some((r) => r[c]));
  return (
    <div className="grid gap-[2px]" style={{ gridTemplateColumns: `repeat(${cols}, 0.6rem)` }}>
      {rows.flatMap((r, ri) =>
        r.slice(firstCol, firstCol + cols).map((v, ci) => (
          <span key={`${ri}-${ci}`} className="h-[0.6rem] w-[0.6rem] rounded-[2px]" style={{ background: v ? color : 'transparent' }} />
        ))
      )}
    </div>
  );
}

// ── Lattice Burst ─────────────────────────────────────────────────
function BoardLatticeBurst({ view, meta }: { view: Extract<Frame['view'], { kind: 'latticeburst' }>; meta: ReplayMeta }) {
  const t = useTranslations('replay');
  return (
    <div className="flex w-full max-w-[24rem] flex-col items-center gap-4">
      <div className={`${BOARD} w-full`} style={grid(meta.cols)}>
        {view.cells.map((c, i) => (
          <div key={i} className={`${CELL}`} style={{ background: c ? PALETTE[c - 1] : 'rgb(255 255 255 / 0.03)' }} />
        ))}
      </div>
      <div className="flex w-full justify-center gap-4" aria-label={t('tray')}>
        {view.tray.map((p, i) => (
          <div key={i} className="flex h-16 w-16 items-center justify-center rounded-lg border border-border bg-background-secondary">
            {p && (
              <div className="grid gap-[2px]" style={{ gridTemplateColumns: `repeat(${p.cols}, 0.55rem)` }}>
                {Array.from({ length: p.rows * p.cols }, (_, k) => {
                  const on = p.cells.some(([r, c]) => r * p.cols + c === k);
                  return <span key={k} className="h-[0.55rem] w-[0.55rem] rounded-[2px]" style={{ background: on ? PALETTE[p.color - 1] : 'transparent' }} />;
                })}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Nonogram ──────────────────────────────────────────────────────
function runs(line: number[]): number[] {
  const out: number[] = [];
  let n = 0;
  for (const v of line) {
    if (v) n++;
    else if (n) {
      out.push(n);
      n = 0;
    }
  }
  if (n) out.push(n);
  return out.length ? out : [0];
}

function BoardNonogram({ view, meta }: { view: Extract<Frame['view'], { kind: 'nonogram' }>; meta: ReplayMeta }) {
  const sol = meta.solution ?? [];
  const rowClues = Array.from({ length: meta.rows }, (_, r) => runs(sol.slice(r * meta.cols, (r + 1) * meta.cols)));
  const colClues = Array.from({ length: meta.cols }, (_, c) => runs(Array.from({ length: meta.rows }, (_, r) => sol[r * meta.cols + c])));
  return (
    <div className="grid w-full max-w-[30rem] gap-1" style={{ gridTemplateColumns: `auto repeat(${meta.cols}, minmax(0, 1fr))` }}>
      <span />
      {colClues.map((c, i) => (
        <span key={i} className="flex flex-col items-center justify-end font-mono text-[10px] leading-tight tabular-nums text-foreground-muted sm:text-[11px]">
          {c.map((n, k) => (
            <span key={k}>{n}</span>
          ))}
        </span>
      ))}
      {rowClues.map((clue, r) => [
        <span key={`c${r}`} className="flex items-center justify-end gap-1 pr-1 font-mono text-[10px] tabular-nums text-foreground-muted sm:text-[11px]">
          {clue.join(' ')}
        </span>,
        ...Array.from({ length: meta.cols }, (_, c) => (
          <span
            key={`${r}-${c}`}
            className="aspect-square rounded-[3px]"
            style={{ background: view.cells[r * meta.cols + c] === '1' ? 'var(--color-accent, #5070b8)' : 'rgb(255 255 255 / 0.04)' }}
          />
        )),
      ])}
    </div>
  );
}

// ── Wordle ────────────────────────────────────────────────────────
const WORDLE: Record<string, string> = { correct: '#3d8a55', present: '#b8902f', absent: '#3a3f4b', empty: 'transparent' };

function BoardWordle({ view, meta }: { view: Extract<Frame['view'], { kind: 'wordle' }>; meta: ReplayMeta }) {
  const rows = meta.wordle?.rows ?? [];
  return (
    <div className="grid w-full max-w-[18rem] gap-1.5">
      {Array.from({ length: 6 }, (_, r) => {
        const row = r < view.rows ? rows[r] : null;
        return (
          <div key={r} className="grid grid-cols-5 gap-1.5">
            {Array.from({ length: 5 }, (_, c) => (
              <span
                key={c}
                className={`flex aspect-square items-center justify-center rounded-md border text-xl font-bold uppercase text-white transition-colors duration-200 ${
                  row ? 'border-transparent' : 'border-border'
                }`}
                style={{ background: row ? WORDLE[row.statuses[c]] : undefined }}
              >
                {row?.guess[c] ?? ''}
              </span>
            ))}
          </div>
        );
      })}
    </div>
  );
}

export function ReplayBoard({ frame, meta }: { frame: Frame; meta: ReplayMeta }) {
  const v = frame.view;
  switch (v.kind) {
    case '2048':
      return <Board2048 cells={v.cells} />;
    case 'line98':
      return <BoardLine98 view={v} />;
    case 'sudoku':
      return <BoardSudoku view={v} meta={meta} />;
    case 'minesweeper':
      return <BoardMinesweeper view={v} meta={meta} />;
    case 'blockdrop':
      return <BoardBlockDrop view={v} meta={meta} />;
    case 'latticeburst':
      return <BoardLatticeBurst view={v} meta={meta} />;
    case 'nonogram':
      return <BoardNonogram view={v} meta={meta} />;
    case 'wordle':
      return <BoardWordle view={v} meta={meta} />;
  }
}
