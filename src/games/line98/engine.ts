/**
 * Line 98 turn rules, pure and seeded: shared by the game (useLine98) and the server replay
 * (src/lib/replay). Ball colours, spawn cells and preview cells draw from the run's seeded Rng,
 * so a run is fully determined by its seed and the list of moves.
 */

import type { Rng } from "@/lib/seededRandom";
import { BALL_COLORS, BOARD_SIZE, SPAWN_COUNT, type BallColor, type Cell, type Coord, type MatchResult } from "./types";
import { cloneBoard, createEmptyBoard, detectMatches, findPath, getEmptyCells, parseCoordKey } from "./utils";

/** First turn spawns 5 balls. */
const INITIAL_SPAWN_COUNT = 5;

export interface PreviewBall {
  row: number;
  col: number;
  color: BallColor;
}

function shuffle<T>(rng: Rng, array: T[]): T[] {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

function randomColor(rng: Rng): BallColor {
  return BALL_COLORS[Math.floor(rng() * BALL_COLORS.length)];
}

export function generateNextColors(rng: Rng): BallColor[] {
  return Array.from({ length: SPAWN_COUNT }, () => randomColor(rng));
}

/** Random empty cells for the next balls (shown as small preview balls). */
export function generatePreviewBalls(rng: Rng, board: Cell[][], colors: BallColor[]): PreviewBall[] {
  const emptyCells = shuffle(rng, getEmptyCells(board));
  const count = Math.min(colors.length, emptyCells.length);
  const previews: PreviewBall[] = [];
  for (let i = 0; i < count; i++) {
    previews.push({ row: emptyCells[i].row, col: emptyCells[i].col, color: colors[i] });
  }
  return previews;
}

/**
 * Grow the preview balls into full balls. A preview whose cell the player just filled moves to
 * another random empty cell. Returns where balls were placed.
 */
function spawnPreviewBalls(rng: Rng, board: Cell[][], previews: PreviewBall[]): Coord[] {
  const placed: Coord[] = [];
  const displaced: BallColor[] = [];
  for (const p of previews) {
    if (board[p.row][p.col] === null) {
      board[p.row][p.col] = p.color;
      placed.push({ row: p.row, col: p.col });
    } else {
      displaced.push(p.color);
    }
  }
  if (displaced.length > 0) {
    const emptyCells = shuffle(rng, getEmptyCells(board));
    const count = Math.min(displaced.length, emptyCells.length);
    for (let i = 0; i < count; i++) {
      const { row, col } = emptyCells[i];
      board[row][col] = displaced[i];
      placed.push({ row, col });
    }
  }
  return placed;
}

/** Lines that freshly spawned balls happened to complete: removed and scored. */
function checkSpawnMatches(board: Cell[][], spawnedCells: Coord[]): { matched: Set<string>; score: number } {
  const allMatched = new Set<string>();
  let totalScore = 0;
  for (const cell of spawnedCells) {
    if (board[cell.row][cell.col] === null) continue;
    const result = detectMatches(board, cell.row, cell.col);
    if (result.matched.size > 0) {
      result.matched.forEach((key) => allMatched.add(key));
      totalScore += result.score;
    }
  }
  allMatched.forEach((key) => {
    const { row, col } = parseCoordKey(key);
    board[row][col] = null;
  });
  return { matched: allMatched, score: totalScore };
}

export interface Line98Setup {
  board: Cell[][];
  nextColors: BallColor[];
  previews: PreviewBall[];
}

/** The opening position: 5 random balls and the first 3 previews. */
export function initialSetup(rng: Rng): Line98Setup {
  const board = createEmptyBoard();
  const initialColors = Array.from({ length: INITIAL_SPAWN_COUNT }, () => randomColor(rng));
  const cells = shuffle(rng, getEmptyCells(board));
  for (let i = 0; i < Math.min(initialColors.length, cells.length); i++) {
    board[cells[i].row][cells[i].col] = initialColors[i];
  }
  const nextColors = generateNextColors(rng);
  return { board, nextColors, previews: generatePreviewBalls(rng, board, nextColors) };
}

export type TurnResult =
  | {
      kind: "match";
      /** Board with the moved ball in place, matched balls still on it (for the pop animation). */
      movedBoard: Cell[][];
      /** Board after the matched balls are removed. */
      board: Cell[][];
      match: MatchResult;
      points: number;
    }
  | {
      kind: "spawn";
      /** Board after the spawn (and any lines the spawn completed are removed). */
      board: Cell[][];
      placed: Coord[];
      spawnPoints: number;
      points: number;
      gameOver: boolean;
      /** Next previews (unchanged when the game is over). */
      nextColors: BallColor[];
      previews: PreviewBall[];
    };

/**
 * Resolve one move of a ball from `from` to `to` (the caller has checked the path). A completed
 * line scores and skips the spawn; otherwise the previews grow and new previews are drawn.
 */
export function resolveTurn(rng: Rng, board: Cell[][], previews: PreviewBall[], from: Coord, to: Coord): TurnResult {
  const movedBoard = cloneBoard(board);
  const color = movedBoard[from.row][from.col];
  movedBoard[from.row][from.col] = null;
  movedBoard[to.row][to.col] = color;

  const match = detectMatches(movedBoard, to.row, to.col);
  if (match.matched.size > 0) {
    const cleared = cloneBoard(movedBoard);
    match.matched.forEach((key) => {
      const { row, col } = parseCoordKey(key);
      cleared[row][col] = null;
    });
    return { kind: "match", movedBoard, board: cleared, match, points: match.score };
  }

  const next = movedBoard;
  const placed = spawnPreviewBalls(rng, next, previews);
  const spawnMatch = checkSpawnMatches(next, placed);
  if (getEmptyCells(next).length === 0) {
    return {
      kind: "spawn",
      board: next,
      placed,
      spawnPoints: spawnMatch.score,
      points: spawnMatch.score,
      gameOver: true,
      nextColors: [],
      previews: [],
    };
  }
  const nextColors = generateNextColors(rng);
  return {
    kind: "spawn",
    board: next,
    placed,
    spawnPoints: spawnMatch.score,
    points: spawnMatch.score,
    gameOver: false,
    nextColors,
    previews: generatePreviewBalls(rng, next, nextColors),
  };
}

export interface LoggedMove {
  from: { r: number; c: number };
  to: { r: number; c: number };
}

const inBoard = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) < BOARD_SIZE;

/** Replay a run from its seed and move list. */
/** `onStep` (replay viewer) sees the board after the deal and after every move. */
export function replayLine98(
  rng: Rng,
  moves: unknown[],
  onStep?: (board: Cell[][], previews: PreviewBall[], score: number, move: Coord[] | null) => void
): { ok: boolean; reason?: string; score: number; moveCount: number; over: boolean } {
  const setup = initialSetup(rng);
  let board = setup.board;
  let previews = setup.previews;
  let score = 0;
  let moveCount = 0;
  let over = false;
  onStep?.(board, previews, score, null);
  for (const raw of moves) {
    const m = raw as LoggedMove;
    if (!m || !m.from || !m.to || ![m.from.r, m.from.c, m.to.r, m.to.c].every(inBoard)) {
      return { ok: false, reason: "Malformed move", score, moveCount, over };
    }
    if (over) return { ok: false, reason: "Moves logged after game over", score, moveCount, over };
    const from = { row: m.from.r, col: m.from.c };
    const to = { row: m.to.r, col: m.to.c };
    if (board[from.row][from.col] === null) return { ok: false, reason: "Moved an empty cell", score, moveCount, over };
    if (!findPath(board, from, to) || (from.row === to.row && from.col === to.col)) {
      return { ok: false, reason: "Move has no clear path", score, moveCount, over };
    }
    const turn = resolveTurn(rng, board, previews, from, to);
    score += turn.points;
    moveCount++;
    board = turn.board;
    if (turn.kind === "spawn") {
      previews = turn.previews;
      over = turn.gameOver;
    }
    onStep?.(board, previews, score, [from, to]);
  }
  return { ok: true, score, moveCount, over };
}
