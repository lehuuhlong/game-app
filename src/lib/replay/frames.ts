/**
 * Replay viewer frames: rebuilds every step of a stored run (src/lib/replay/stored.ts) in the
 * browser from the day's seed, with the game's own rules module. Each engine's `replay*`
 * function (the one the server verifiers run) reports its state through `onStep`; this module
 * only copies those states into small, render-ready frames.
 */

import { createRng } from '@/lib/seededRandom';
import { replay2048 } from '@/games/2048/engine';
import { replayLine98, type PreviewBall } from '@/games/line98/engine';
import type { BallColor } from '@/games/line98/types';
import { dealSudoku, replaySudoku } from '@/games/sudoku/engine';
import type { Difficulty as SudokuDifficulty } from '@/games/sudoku/utils';
import { replayMinesweeper, type MinesweeperAction } from '@/games/minesweeper/engine';
import { DIFFICULTY_PRESETS, type Difficulty as MinesDifficulty, type MinesweeperState } from '@/games/minesweeper/types';
import { replayBlockDrop } from '@/games/blockdrop/engine';
import { BOARD_WIDTH, BOARD_HEIGHT, type BlockType, type CellValue } from '@/games/blockdrop/constants';
import { replayRun } from '@/games/latticeburst/logic';
import { GRID } from '@/games/latticeburst/config';
import type { Piece } from '@/games/latticeburst/types';
import { dealNonogram } from '@/games/nonogram/scoring';
import type { Difficulty as NonogramDifficulty } from '@/games/nonogram/types';
import type { LetterStatus } from '@/games/wordle/types';

export type FrameView =
  | { kind: '2048'; cells: number[] }
  | { kind: 'line98'; cells: (BallColor | null)[]; previews: PreviewBall[]; move: [number, number] | null }
  | { kind: 'sudoku'; cells: number[]; last: number | null }
  | { kind: 'minesweeper'; cells: string; last: number | null }
  | { kind: 'blockdrop'; cells: CellValue[]; next: BlockType | null }
  | { kind: 'latticeburst'; cells: number[]; tray: (Piece | null)[] }
  | { kind: 'nonogram'; cells: string }
  | { kind: 'wordle'; rows: number };

export interface Frame {
  view: FrameView;
  /** Running score (score games). */
  score?: number;
  /** What just happened ("Move 12 · Left"). */
  caption: string;
}

/** Fixed data of a replay that every frame shares (board size, givens, clues…). */
export interface ReplayMeta {
  rows: number;
  cols: number;
  /** Sudoku: given cells; Sudoku/Nonogram: the solution, row-major. */
  givens?: boolean[];
  solution?: number[];
  /** Wordle rows (from the server, which knows the answer). */
  wordle?: { answer: string; rows: { guess: string; statuses: LetterStatus[] }[] };
}

export type BuiltReplay = { ok: true; frames: Frame[]; meta: ReplayMeta } | { ok: false; reason: string };

export interface StoredReplay {
  game: string;
  seed: string;
  difficulty: string | null;
  log: Record<string, unknown>;
  wordle?: ReplayMeta['wordle'] | null;
}

const DIRECTION_LABEL: Record<string, string> = { L: 'Left', R: 'Right', U: 'Up', D: 'Down' };
const MINES_ACTION: Record<string, string> = { r: 'Reveal', f: 'Flag', c: 'Chord', v: 'Continue' };
const cell = (r: number, c: number) => `${String.fromCharCode(65 + c)}${r + 1}`;

function build2048(s: StoredReplay): BuiltReplay {
  const moves = typeof s.log.moves === 'string' ? s.log.moves : '';
  const frames: Frame[] = [];
  const run = replay2048(createRng(s.seed, '2048'), moves, (grid, score) => {
    const i = frames.length;
    frames.push({
      view: { kind: '2048', cells: grid.flat().map((t) => t?.value ?? 0) },
      score,
      caption: i === 0 ? 'Opening board' : `Move ${i} · ${DIRECTION_LABEL[moves[i - 1]] ?? ''}`,
    });
  });
  return run.ok ? { ok: true, frames, meta: { rows: 4, cols: 4 } } : { ok: false, reason: run.reason ?? 'Replay failed' };
}

function buildLine98(s: StoredReplay): BuiltReplay {
  const log = Array.isArray(s.log.actionLog) ? s.log.actionLog : [];
  const frames: Frame[] = [];
  const run = replayLine98(createRng(s.seed, 'line98'), log, (board, previews, score, move) => {
    const i = frames.length;
    frames.push({
      view: {
        kind: 'line98',
        cells: board.flat(),
        previews: previews.map((p) => ({ ...p })),
        move: move ? [move[0].row * 9 + move[0].col, move[1].row * 9 + move[1].col] : null,
      },
      score,
      caption: i === 0 ? 'Opening board' : `Move ${i} · ${cell(move![0].row, move![0].col)} → ${cell(move![1].row, move![1].col)}`,
    });
  });
  return run.ok ? { ok: true, frames, meta: { rows: 9, cols: 9 } } : { ok: false, reason: run.reason ?? 'Replay failed' };
}

function buildSudoku(s: StoredReplay): BuiltReplay {
  const difficulty = (s.difficulty ?? 'medium') as SudokuDifficulty;
  const entries = Array.isArray(s.log.entries) ? s.log.entries : [];
  const { puzzle, solved } = dealSudoku(s.seed, difficulty);
  const frames: Frame[] = [{ view: { kind: 'sudoku', cells: puzzle.flat(), last: null }, caption: 'Opening grid' }];
  const run = replaySudoku(s.seed, difficulty, entries, (board, errors, [r, c, v]) => {
    const n = frames.length;
    frames.push({
      view: { kind: 'sudoku', cells: board.flat(), last: r * 9 + c },
      caption: `Entry ${n} · ${v === 0 ? `cleared ${cell(r, c)}` : `${v} at ${cell(r, c)}`}${errors ? ` · ${errors} mistake${errors === 1 ? '' : 's'}` : ''}`,
    });
  });
  if (!run.ok) return { ok: false, reason: run.reason ?? 'Replay failed' };
  return {
    ok: true,
    frames,
    meta: { rows: 9, cols: 9, givens: puzzle.flat().map((v) => v !== 0), solution: solved.flat() },
  };
}

/** One character per cell: '.' hidden, 'F' flag, '0'–'8' revealed, '*' mine shown, 'X' the mine hit. */
function encodeMines(state: MinesweeperState): string {
  const lost = state.gameStatus === 'lost';
  const hit = state.lastHit;
  let out = '';
  for (const row of state.board) {
    for (const c of row) {
      if (lost && hit && c.row === hit.row && c.col === hit.col) out += 'X';
      else if (c.isRevealed) out += c.isMine ? '*' : String(c.adjacentMines);
      else if (c.isFlagged) out += 'F';
      else if (lost && c.isMine) out += '*';
      else out += '.';
    }
  }
  return out;
}

function buildMinesweeper(s: StoredReplay): BuiltReplay {
  const difficulty = (s.difficulty ?? 'beginner') as MinesDifficulty;
  const preset = DIFFICULTY_PRESETS[difficulty];
  if (!preset) return { ok: false, reason: 'Unknown difficulty' };
  const actions = Array.isArray(s.log.actions) ? s.log.actions : [];
  const frames: Frame[] = [];
  const run = replayMinesweeper(s.seed, difficulty, actions, Number.MAX_SAFE_INTEGER, (state, action: MinesweeperAction | null) => {
    const n = frames.length;
    frames.push({
      view: { kind: 'minesweeper', cells: encodeMines(state), last: action ? action[1] * preset.cols + action[2] : null },
      caption: action ? `Action ${n} · ${MINES_ACTION[action[0]] ?? ''}${action[0] === 'v' ? '' : ` ${cell(action[1], action[2])}`}` : 'Opening board',
    });
  });
  return run.ok ? { ok: true, frames, meta: { rows: preset.rows, cols: preset.cols } } : { ok: false, reason: run.reason ?? 'Replay failed' };
}

function buildBlockDrop(s: StoredReplay): BuiltReplay {
  const locks = Array.isArray(s.log.locks) ? s.log.locks : [];
  const empty: CellValue[] = new Array(BOARD_WIDTH * BOARD_HEIGHT).fill(0);
  const frames: Frame[] = [{ view: { kind: 'blockdrop', cells: empty, next: null }, score: 0, caption: 'Empty well' }];
  const run = replayBlockDrop(s.seed, locks, Number.MAX_SAFE_INTEGER, (board, score, lines, next) => {
    const n = frames.length;
    frames.push({
      view: { kind: 'blockdrop', cells: board.flat(), next },
      score,
      caption: `Piece ${n} · ${lines} line${lines === 1 ? '' : 's'}${next === null ? ' · topped out' : ''}`,
    });
  });
  return run.ok
    ? { ok: true, frames, meta: { rows: BOARD_HEIGHT, cols: BOARD_WIDTH } }
    : { ok: false, reason: run.reason ?? 'Replay failed' };
}

function buildLatticeBurst(s: StoredReplay): BuiltReplay {
  const log = typeof s.log.log === 'string' ? s.log.log : '';
  const frames: Frame[] = [];
  const push = (cells: number[], tray: (Piece | null)[], score: number, lines: number) => {
    const n = frames.length;
    frames.push({
      view: { kind: 'latticeburst', cells: [...cells], tray: tray.map((p) => (p ? { ...p } : null)) },
      score,
      caption: n === 0 ? 'Opening tray' : `Piece ${n} · ${lines} line${lines === 1 ? '' : 's'}`,
    });
  };
  const full = replayRun(s.seed, log, (st) => push(st.board, st.tray, st.score, st.lines));
  return full.ok ? { ok: true, frames, meta: { rows: GRID, cols: GRID } } : { ok: false, reason: full.reason ?? 'Replay failed' };
}

function buildNonogram(s: StoredReplay): BuiltReplay {
  const difficulty = String(s.difficulty ?? 'medium').toUpperCase() as NonogramDifficulty;
  const puzzle = dealNonogram(s.seed, difficulty);
  const filled = typeof s.log.filled === 'string' ? s.log.filled : '';
  return {
    ok: true,
    frames: [{ view: { kind: 'nonogram', cells: filled }, caption: 'Solved grid' }],
    meta: { rows: puzzle.height, cols: puzzle.width, solution: puzzle.solution.flat() },
  };
}

function buildWordle(s: StoredReplay): BuiltReplay {
  const w = s.wordle;
  if (!w) return { ok: false, reason: 'No guesses' };
  const frames: Frame[] = [{ view: { kind: 'wordle', rows: 0 }, caption: 'Empty board' }];
  w.rows.forEach((r, i) => frames.push({ view: { kind: 'wordle', rows: i + 1 }, caption: `Guess ${i + 1} · ${r.guess.toUpperCase()}` }));
  return { ok: true, frames, meta: { rows: 6, cols: 5, wordle: w } };
}

const BUILDERS: Record<string, (s: StoredReplay) => BuiltReplay> = {
  '2048': build2048,
  line98: buildLine98,
  sudoku: buildSudoku,
  minesweeper: buildMinesweeper,
  blockdrop: buildBlockDrop,
  latticeburst: buildLatticeBurst,
  nonogram: buildNonogram,
  wordle: buildWordle,
};

export function buildReplay(s: StoredReplay): BuiltReplay {
  const builder = BUILDERS[s.game];
  if (!builder) return { ok: false, reason: 'This game has no replays' };
  try {
    return builder(s);
  } catch (err) {
    return { ok: false, reason: (err as Error).message || 'Replay failed' };
  }
}
