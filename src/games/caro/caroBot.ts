/**
 * Caro bot — picks a move for the computer opponent.
 *
 * Evaluation is window based: every run of 5 cells (in 4 directions) that
 * holds stones of only one side is a potential line and scores by how many
 * stones it already has. Counts are updated incrementally when a stone is
 * placed or removed, so the Hard level can afford a negamax search with
 * alpha-beta pruning over the most promising candidate cells.
 *
 * Levels:
 *  - easy:   greedy with heavy randomness, sometimes misses wins and blocks
 *  - medium: greedy (attack + defence), always wins and blocks a four
 *  - hard:   forced-move pruning + negamax search (depth 6) on top of the
 *            greedy ordering
 */

import type { CellValue, Player } from "./types";
import type { BotLevel } from "@/lib/botMatch";

const WIN_LENGTH = 5;
/** Score of a window that holds `n` stones of a single side (index = n). */
const WINDOW_SCORE = [0, 1, 12, 160, 2400, 0];
const WIN_SCORE = 1_000_000;
const DIRS: [number, number][] = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
];

interface WindowTable {
  size: number;
  /** windows[w] = the 5 cell indices of window w */
  windows: Int16Array[];
  /** cellWindows[i] = ids of the windows that contain cell i */
  cellWindows: number[][];
}

const tableCache = new Map<number, WindowTable>();

function getWindowTable(size: number): WindowTable {
  const cached = tableCache.get(size);
  if (cached) return cached;
  const windows: Int16Array[] = [];
  const cellWindows: number[][] = Array.from({ length: size * size }, () => []);
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      for (const [dr, dc] of DIRS) {
        const endR = r + dr * (WIN_LENGTH - 1);
        const endC = c + dc * (WIN_LENGTH - 1);
        if (endR < 0 || endR >= size || endC < 0 || endC >= size) continue;
        const cells = new Int16Array(WIN_LENGTH);
        for (let k = 0; k < WIN_LENGTH; k++) {
          cells[k] = (r + dr * k) * size + (c + dc * k);
        }
        const id = windows.length;
        windows.push(cells);
        for (let k = 0; k < WIN_LENGTH; k++) cellWindows[cells[k]].push(id);
      }
    }
  }
  const table = { size, windows, cellWindows };
  tableCache.set(size, table);
  return table;
}

/** 1 = X, 2 = O */
type Side = 1 | 2;
const other = (s: Side): Side => (s === 1 ? 2 : 1);

class CaroPosition {
  readonly size: number;
  readonly cells: Int8Array;
  private readonly table: WindowTable;
  /** stone counts per window, per side (index 1 and 2) */
  private readonly counts: [Int8Array, Int8Array, Int8Array];
  /** running evaluation from X's point of view */
  private score = 0;
  stones = 0;

  constructor(board: CellValue[][]) {
    this.size = board.length;
    this.table = getWindowTable(this.size);
    this.cells = new Int8Array(this.size * this.size);
    const n = this.table.windows.length;
    this.counts = [new Int8Array(0), new Int8Array(n), new Int8Array(n)];
    for (let r = 0; r < this.size; r++) {
      for (let c = 0; c < this.size; c++) {
        const v = board[r][c];
        if (v) this.place(r * this.size + c, v === "X" ? 1 : 2);
      }
    }
  }

  private windowValue(w: number): number {
    const x = this.counts[1][w];
    const o = this.counts[2][w];
    if (x > 0 && o > 0) return 0;
    if (x > 0) return WINDOW_SCORE[x];
    if (o > 0) return -WINDOW_SCORE[o];
    return 0;
  }

  place(idx: number, side: Side): void {
    const ids = this.table.cellWindows[idx];
    const counts = this.counts[side];
    for (let i = 0; i < ids.length; i++) {
      const w = ids[i];
      this.score -= this.windowValue(w);
      counts[w]++;
      this.score += this.windowValue(w);
    }
    this.cells[idx] = side;
    this.stones++;
  }

  remove(idx: number): void {
    const side = this.cells[idx] as Side;
    const ids = this.table.cellWindows[idx];
    const counts = this.counts[side];
    for (let i = 0; i < ids.length; i++) {
      const w = ids[i];
      this.score -= this.windowValue(w);
      counts[w]--;
      this.score += this.windowValue(w);
    }
    this.cells[idx] = 0;
    this.stones--;
  }

  /** Static evaluation from `side`'s point of view. */
  evaluate(side: Side): number {
    return side === 1 ? this.score : -this.score;
  }

  /**
   * Quick per-cell value used for move ordering and the greedy levels:
   * how much the cell extends `side`'s lines plus how much it blocks the
   * opponent's lines.
   */
  cellValue(idx: number, side: Side, defenceWeight: number): number {
    const own = this.counts[side];
    const opp = this.counts[other(side)];
    const ids = this.table.cellWindows[idx];
    let attack = 0;
    let defence = 0;
    for (let i = 0; i < ids.length; i++) {
      const w = ids[i];
      if (opp[w] === 0) attack += WINDOW_SCORE[Math.min(own[w] + 1, 4)] * (own[w] + 1 >= 5 ? 50 : 1);
      if (own[w] === 0) defence += WINDOW_SCORE[Math.min(opp[w] + 1, 4)] * (opp[w] + 1 >= 5 ? 25 : 1);
    }
    return attack + defence * defenceWeight;
  }

  /** Does placing `side` at `idx` (already placed) make a winning line? */
  isWinAt(idx: number, side: Side): boolean {
    const size = this.size;
    const row = Math.floor(idx / size);
    const col = idx % size;
    for (const [dr, dc] of DIRS) {
      let len = 1;
      let blocked = 0;
      for (const sign of [1, -1]) {
        let r = row + dr * sign;
        let c = col + dc * sign;
        while (r >= 0 && r < size && c >= 0 && c < size && this.cells[r * size + c] === side) {
          len++;
          r += dr * sign;
          c += dc * sign;
        }
        if (r < 0 || r >= size || c < 0 || c >= size || this.cells[r * size + c] !== 0) blocked++;
      }
      // Same rule as winDetection.ts: exactly 5 blocked at both ends does not win.
      if (len > WIN_LENGTH || (len === WIN_LENGTH && blocked < 2)) return true;
    }
    return false;
  }

  /** Empty cells that would complete a winning line for `side` right now. */
  winningCells(side: Side): number[] {
    const own = this.counts[side];
    const opp = this.counts[other(side)];
    const found = new Set<number>();
    const { windows } = this.table;
    for (let w = 0; w < windows.length; w++) {
      if (own[w] !== WIN_LENGTH - 1 || opp[w] !== 0) continue;
      const cells = windows[w];
      for (let k = 0; k < WIN_LENGTH; k++) {
        const idx = cells[k];
        if (this.cells[idx] !== 0 || found.has(idx)) continue;
        this.cells[idx] = side;
        const wins = this.isWinAt(idx, side);
        this.cells[idx] = 0;
        if (wins) found.add(idx);
      }
    }
    return Array.from(found);
  }

  /** Empty cells within distance 2 of any stone. */
  candidates(): number[] {
    const size = this.size;
    const seen = new Uint8Array(size * size);
    const out: number[] = [];
    for (let idx = 0; idx < this.cells.length; idx++) {
      if (this.cells[idx] === 0) continue;
      const r0 = Math.floor(idx / size);
      const c0 = idx % size;
      for (let dr = -2; dr <= 2; dr++) {
        const r = r0 + dr;
        if (r < 0 || r >= size) continue;
        for (let dc = -2; dc <= 2; dc++) {
          const c = c0 + dc;
          if (c < 0 || c >= size) continue;
          const j = r * size + c;
          if (this.cells[j] !== 0 || seen[j]) continue;
          seen[j] = 1;
          out.push(j);
        }
      }
    }
    return out;
  }
}

interface ScoredMove {
  idx: number;
  value: number;
}

function orderedMoves(pos: CaroPosition, side: Side, defenceWeight: number): ScoredMove[] {
  return pos
    .candidates()
    .map((idx) => ({ idx, value: pos.cellValue(idx, side, defenceWeight) }))
    .sort((a, b) => b.value - a.value);
}

/**
 * Moves worth searching: an immediate win if there is one, otherwise the
 * blocking cells when the opponent threatens to win, otherwise the best
 * `beam` candidates by the quick heuristic.
 */
function searchMoves(pos: CaroPosition, side: Side, beam: number): number[] {
  const wins = pos.winningCells(side);
  if (wins.length > 0) return [wins[0]];
  const threats = pos.winningCells(other(side));
  if (threats.length > 0) return threats;
  return orderedMoves(pos, side, 1).slice(0, beam).map((m) => m.idx);
}

function negamax(
  pos: CaroPosition,
  side: Side,
  depth: number,
  alpha: number,
  beta: number,
  ply: number,
  beam: number
): number {
  const moves = searchMoves(pos, side, beam);
  if (moves.length === 0) return 0; // board full
  let best = -Infinity;
  for (const idx of moves) {
    pos.place(idx, side);
    let value: number;
    if (pos.isWinAt(idx, side)) {
      value = WIN_SCORE - ply;
    } else if (depth <= 1) {
      value = pos.evaluate(side);
    } else {
      value = -negamax(pos, other(side), depth - 1, -beta, -alpha, ply + 1, beam);
    }
    pos.remove(idx);
    if (value > best) best = value;
    if (value > alpha) alpha = value;
    if (alpha >= beta) break;
  }
  return best;
}

function pickWeighted<T>(items: T[], weights: number[]): T {
  const total = weights.reduce((a, b) => a + b, 0);
  let roll = Math.random() * total;
  for (let i = 0; i < items.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return items[i];
  }
  return items[items.length - 1];
}

function toCell(idx: number, size: number): { row: number; col: number } {
  return { row: Math.floor(idx / size), col: idx % size };
}

/**
 * Choose the bot's next move. Returns null only when the board is full.
 */
export function chooseCaroMove(
  board: CellValue[][],
  bot: Player,
  level: BotLevel
): { row: number; col: number } | null {
  const pos = new CaroPosition(board);
  const size = pos.size;
  const side: Side = bot === "X" ? 1 : 2;
  const center = Math.floor(size / 2);

  if (pos.stones === 0) {
    const jitter = level === "easy" ? Math.floor(Math.random() * 5) - 2 : 0;
    return { row: center + jitter, col: center - jitter };
  }

  const wins = pos.winningCells(side);
  const threats = pos.winningCells(other(side));

  if (level === "easy") {
    if (wins.length > 0 && Math.random() < 0.75) return toCell(wins[0], size);
    if (threats.length > 0 && Math.random() < 0.55) return toCell(threats[0], size);
    const moves = orderedMoves(pos, side, 0.5).slice(0, 6);
    if (moves.length === 0) return null;
    const picked = pickWeighted(
      moves,
      moves.map((_, i) => 6 - i)
    );
    return toCell(picked.idx, size);
  }

  if (wins.length > 0) return toCell(wins[0], size);
  if (threats.length > 0) {
    // Block the threat; if there are several, block the one that also helps us most.
    const best = threats
      .map((idx) => ({ idx, value: pos.cellValue(idx, side, 1) }))
      .sort((a, b) => b.value - a.value)[0];
    return toCell(best.idx, size);
  }

  if (level === "medium") {
    const moves = orderedMoves(pos, side, 0.95).slice(0, 2);
    if (moves.length === 0) return null;
    // Mostly the best cell, occasionally the runner-up when it is close.
    const pick =
      moves.length > 1 && moves[1].value >= moves[0].value * 0.9 && Math.random() < 0.3
        ? moves[1]
        : moves[0];
    return toCell(pick.idx, size);
  }

  // Hard: negamax over the best candidates.
  const DEPTH = 6;
  const BEAM = 8;
  const rootMoves = orderedMoves(pos, side, 1).slice(0, 14);
  if (rootMoves.length === 0) return null;
  let bestIdx = rootMoves[0].idx;
  let bestValue = -Infinity;
  let alpha = -Infinity;
  for (const { idx } of rootMoves) {
    pos.place(idx, side);
    const value = pos.isWinAt(idx, side)
      ? WIN_SCORE
      : -negamax(pos, other(side), DEPTH - 1, -Infinity, -alpha, 1, BEAM);
    pos.remove(idx);
    if (value > bestValue) {
      bestValue = value;
      bestIdx = idx;
    }
    if (value > alpha) alpha = value;
  }
  return toCell(bestIdx, size);
}
