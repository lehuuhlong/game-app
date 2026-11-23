/**
 * Chess bot — picks a move for the computer opponent with chess.js.
 *
 * Evaluation: material + piece-square tables (middlegame king table, and an
 * endgame king table once queens are off / material is low).
 * Search: negamax with alpha-beta pruning, MVV-LVA capture ordering and a
 * capture-only quiescence search on the Hard level.
 *
 * Levels:
 *  - easy:   1-ply with heavy noise and occasional random moves
 *  - medium: 2-ply alpha-beta with a little noise
 *  - hard:   iterative deepening (depth 2 → 4) within a time budget,
 *            with quiescence search
 */

import { Chess, type Move, type PieceSymbol, type Color } from "chess.js";
import type { BotLevel } from "@/lib/botMatch";

const PIECE_VALUE: Record<PieceSymbol, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 0,
};

// Piece-square tables from White's point of view, rank 8 first (a8..h8, ..., a1..h1).
const PST: Record<PieceSymbol | "kEnd", number[]> = {
  p: [
    0, 0, 0, 0, 0, 0, 0, 0,
    50, 50, 50, 50, 50, 50, 50, 50,
    10, 10, 20, 30, 30, 20, 10, 10,
    5, 5, 10, 25, 25, 10, 5, 5,
    0, 0, 0, 20, 20, 0, 0, 0,
    5, -5, -10, 0, 0, -10, -5, 5,
    5, 10, 10, -20, -20, 10, 10, 5,
    0, 0, 0, 0, 0, 0, 0, 0,
  ],
  n: [
    -50, -40, -30, -30, -30, -30, -40, -50,
    -40, -20, 0, 0, 0, 0, -20, -40,
    -30, 0, 10, 15, 15, 10, 0, -30,
    -30, 5, 15, 20, 20, 15, 5, -30,
    -30, 0, 15, 20, 20, 15, 0, -30,
    -30, 5, 10, 15, 15, 10, 5, -30,
    -40, -20, 0, 5, 5, 0, -20, -40,
    -50, -40, -30, -30, -30, -30, -40, -50,
  ],
  b: [
    -20, -10, -10, -10, -10, -10, -10, -20,
    -10, 0, 0, 0, 0, 0, 0, -10,
    -10, 0, 5, 10, 10, 5, 0, -10,
    -10, 5, 5, 10, 10, 5, 5, -10,
    -10, 0, 10, 10, 10, 10, 0, -10,
    -10, 10, 10, 10, 10, 10, 10, -10,
    -10, 5, 0, 0, 0, 0, 5, -10,
    -20, -10, -10, -10, -10, -10, -10, -20,
  ],
  r: [
    0, 0, 0, 0, 0, 0, 0, 0,
    5, 10, 10, 10, 10, 10, 10, 5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    0, 0, 0, 5, 5, 0, 0, 0,
  ],
  q: [
    -20, -10, -10, -5, -5, -10, -10, -20,
    -10, 0, 0, 0, 0, 0, 0, -10,
    -10, 0, 5, 5, 5, 5, 0, -10,
    -5, 0, 5, 5, 5, 5, 0, -5,
    0, 0, 5, 5, 5, 5, 0, -5,
    -10, 5, 5, 5, 5, 5, 0, -10,
    -10, 0, 5, 0, 0, 0, 0, -10,
    -20, -10, -10, -5, -5, -10, -10, -20,
  ],
  k: [
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -20, -30, -30, -40, -40, -30, -30, -20,
    -10, -20, -20, -20, -20, -20, -20, -10,
    20, 20, 0, 0, 0, 0, 20, 20,
    20, 30, 10, 0, 0, 10, 30, 20,
  ],
  kEnd: [
    -50, -40, -30, -20, -20, -30, -40, -50,
    -30, -20, -10, 0, 0, -10, -20, -30,
    -30, -10, 20, 30, 30, 20, -10, -30,
    -30, -10, 30, 40, 40, 30, -10, -30,
    -30, -10, 30, 40, 40, 30, -10, -30,
    -30, -10, 20, 30, 30, 20, -10, -30,
    -30, -30, 0, 0, 0, 0, -30, -30,
    -50, -30, -30, -30, -30, -30, -30, -50,
  ],
};

const MATE_SCORE = 100_000;

/** Static evaluation from `color`'s point of view. */
function evaluate(chess: Chess, color: Color): number {
  const board = chess.board();
  let white = 0;
  let black = 0;
  let nonPawnMaterial = 0;
  let queens = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece || piece.type === "k" || piece.type === "p") continue;
      nonPawnMaterial += PIECE_VALUE[piece.type];
      if (piece.type === "q") queens++;
    }
  }
  const endgame = queens === 0 || nonPawnMaterial <= 1800;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece) continue;
      const table = piece.type === "k" && endgame ? PST.kEnd : PST[piece.type];
      // Tables are written for White; mirror the rank for Black.
      const idx = piece.color === "w" ? r * 8 + c : (7 - r) * 8 + c;
      const value = PIECE_VALUE[piece.type] + table[idx];
      if (piece.color === "w") white += value;
      else black += value;
    }
  }
  const score = white - black;
  return color === "w" ? score : -score;
}

function moveOrderScore(m: Move): number {
  let score = 0;
  if (m.captured) score += 10 * PIECE_VALUE[m.captured] - PIECE_VALUE[m.piece] + 10_000;
  if (m.promotion) score += PIECE_VALUE[m.promotion] + 5_000;
  if (m.san.includes("+")) score += 50;
  return score;
}

function orderMoves(moves: Move[]): Move[] {
  return moves.sort((a, b) => moveOrderScore(b) - moveOrderScore(a));
}

class SearchTimeout extends Error {}

interface SearchContext {
  deadline: number;
  nodes: number;
  quiescence: boolean;
}

function tick(ctx: SearchContext): void {
  ctx.nodes++;
  if ((ctx.nodes & 63) === 0 && performance.now() > ctx.deadline) throw new SearchTimeout();
}

function quiesce(chess: Chess, alpha: number, beta: number, depth: number, ctx: SearchContext): number {
  tick(ctx);
  const standPat = evaluate(chess, chess.turn());
  if (standPat >= beta || depth === 0) return standPat;
  if (standPat > alpha) alpha = standPat;
  const captures = orderMoves(chess.moves({ verbose: true }).filter((m) => m.captured || m.promotion));
  for (const m of captures) {
    chess.move(m);
    const score = -quiesce(chess, -beta, -alpha, depth - 1, ctx);
    chess.undo();
    if (score >= beta) return score;
    if (score > alpha) alpha = score;
  }
  return alpha;
}

function negamax(
  chess: Chess,
  depth: number,
  alpha: number,
  beta: number,
  ply: number,
  ctx: SearchContext
): number {
  tick(ctx);

  // Leaves skip move generation (the expensive part of chess.js); mates one
  // ply past the horizon are found by the next iteration instead.
  if (depth === 0) {
    return ctx.quiescence ? quiesce(chess, alpha, beta, 3, ctx) : evaluate(chess, chess.turn());
  }
  const moves = chess.moves({ verbose: true });
  if (moves.length === 0) {
    return chess.isCheck() ? -MATE_SCORE + ply : 0;
  }
  if (ply > 0 && (chess.isInsufficientMaterial() || chess.isThreefoldRepetition())) return 0;

  let best = -Infinity;
  for (const m of orderMoves(moves)) {
    chess.move(m);
    const score = -negamax(chess, depth - 1, -beta, -alpha, ply + 1, ctx);
    chess.undo();
    if (score > best) best = score;
    if (score > alpha) alpha = score;
    if (alpha >= beta) break;
  }
  return best;
}

interface RootResult {
  move: Move;
  score: number;
}

/**
 * Score every root move at `depth`, best first.
 * With `exact` every score is the true minimax value (needed when noise is
 * added to the scores). Otherwise moves that cannot beat the best so far only
 * get an upper bound; scores equal to the best are still exact.
 */
function searchRoot(
  chess: Chess,
  moves: Move[],
  depth: number,
  ctx: SearchContext,
  exact: boolean
): RootResult[] {
  const results: RootResult[] = [];
  let alpha = -Infinity;
  for (const m of moves) {
    chess.move(m);
    const childBeta = exact ? Infinity : -alpha + 1;
    const score = -negamax(chess, depth - 1, -Infinity, childBeta, 1, ctx);
    chess.undo();
    results.push({ move: m, score });
    if (score > alpha) alpha = score;
  }
  return results.sort((a, b) => b.score - a.score);
}

function randomItem<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

/**
 * Choose the bot's next move for the position in `fen`.
 * Returns null when the side to move has no legal moves.
 */
export function chooseChessMove(
  fen: string,
  level: BotLevel
): { from: string; to: string; promotion?: string } | null {
  const chess = new Chess(fen);
  const moves = orderMoves(chess.moves({ verbose: true }));
  if (moves.length === 0) return null;
  const toResult = (m: Move) => ({ from: m.from, to: m.to, promotion: m.promotion });

  if (level === "easy") {
    if (Math.random() < 0.3) return toResult(randomItem(moves));
    const ctx: SearchContext = { deadline: Infinity, nodes: 0, quiescence: false };
    const scored = searchRoot(chess, moves, 1, ctx, true).map((r) => ({
      ...r,
      score: r.score + (Math.random() - 0.5) * 300,
    }));
    scored.sort((a, b) => b.score - a.score);
    return toResult(scored[0].move);
  }

  if (level === "medium") {
    const ctx: SearchContext = { deadline: Infinity, nodes: 0, quiescence: false };
    const scored = searchRoot(chess, moves, 2, ctx, true).map((r) => ({
      ...r,
      score: r.score + (Math.random() - 0.5) * 40,
    }));
    scored.sort((a, b) => b.score - a.score);
    return toResult(scored[0].move);
  }

  // Hard: iterative deepening within a time budget.
  const ctx: SearchContext = {
    deadline: performance.now() + 1000,
    nodes: 0,
    quiescence: true,
  };
  let ordered = moves;
  let best: RootResult[] | null = null;
  for (let depth = 2; depth <= 4; depth++) {
    try {
      const results = searchRoot(chess, ordered, depth, ctx, false);
      best = results;
      ordered = results.map((r) => r.move);
      if (results[0].score >= MATE_SCORE - 100) break; // found a forced mate
    } catch (err) {
      if (!(err instanceof SearchTimeout)) throw err;
      // The interrupted iteration leaves moves on the board; rebuild from FEN.
      break;
    }
  }
  if (!best) {
    // Even depth 2 timed out (very slow device): fall back to 1-ply.
    const fresh = new Chess(fen);
    const fallback = searchRoot(fresh, orderMoves(fresh.moves({ verbose: true })), 1, {
      deadline: Infinity,
      nodes: 0,
      quiescence: false,
    }, true);
    return toResult(fallback[0].move);
  }
  // Vary the choice among equally good moves (only ties have exact scores).
  const top = best.filter((r) => r.score >= best[0].score);
  return toResult(randomItem(top).move);
}
