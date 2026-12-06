/**
 * Lattice Burst — local persistence: best score + the in-progress run (save & resume).
 * The saved run is validated field by field and carries a checksum so a corrupted or
 * hand-edited save is discarded instead of crashing the board.
 */

import { CONFIG, GRID, MAX_PIECE_CELLS, PALETTE, SHAPE_BY_KEY, TRAY_SIZE, cellsKey, normalise } from './config';
import type { Piece, RunState } from './types';
import { localSeed } from '@/lib/seededRandom';

const HIGH_SCORE_KEY = 'latticeburst-high-score';
export const SAVE_KEY = 'latticeburst-saved-run';
const SAVE_VERSION = 1;

interface SavedRun {
  v: number;
  savedAt: number;
  /** Id of the tab that wrote the save — other tabs drop their stale copy when it changes. */
  owner: string;
  run: RunState;
  sum: string;
}

/** FNV-1a 32-bit — cheap integrity check, not a security boundary (the server re-validates scores). */
function checksum(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36) + ':lb';
}

export function loadHighScore(): number {
  try {
    const v = parseInt(localStorage.getItem(HIGH_SCORE_KEY) || '0', 10);
    return Number.isFinite(v) && v > 0 ? v : 0;
  } catch {
    return 0;
  }
}

export function saveHighScore(score: number): void {
  try {
    localStorage.setItem(HIGH_SCORE_KEY, String(score));
  } catch {
    /* storage unavailable */
  }
}

export function saveRun(run: RunState, owner: string): void {
  try {
    const body = JSON.stringify(run);
    const payload: SavedRun = { v: SAVE_VERSION, savedAt: Date.now(), owner, run, sum: checksum(body) };
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
  } catch {
    /* storage full or unavailable — the run simply won't be resumable */
  }
}

export function clearSavedRun(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    /* storage unavailable */
  }
}

const isInt = (v: unknown, min: number, max: number): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;

function validPiece(p: unknown): p is Piece {
  if (!p || typeof p !== 'object') return false;
  const piece = p as Piece;
  if (!isInt(piece.uid, 0, Number.MAX_SAFE_INTEGER) || !isInt(piece.color, 1, PALETTE.length)) return false;
  if (!Array.isArray(piece.cells) || piece.cells.length === 0 || piece.cells.length > MAX_PIECE_CELLS) return false;
  if (!piece.cells.every((c) => Array.isArray(c) && c.length === 2 && isInt(c[0], 0, 4) && isInt(c[1], 0, 4))) return false;
  // The footprint must be one of the known shapes (any orientation)
  const norm = normalise(piece.cells);
  if (!SHAPE_BY_KEY.has(cellsKey(norm.cells))) return false;
  return norm.rows === piece.rows && norm.cols === piece.cols;
}

function validRun(run: unknown): run is RunState {
  if (!run || typeof run !== 'object') return false;
  const r = run as RunState;
  return (
    Array.isArray(r.board) &&
    r.board.length === GRID * GRID &&
    r.board.every((v) => isInt(v, 0, PALETTE.length)) &&
    Array.isArray(r.tray) &&
    r.tray.length === TRAY_SIZE &&
    r.tray.every((p) => p === null || validPiece(p)) &&
    r.tray.some((p) => p !== null) &&
    isInt(r.score, 0, 1e9) &&
    isInt(r.moves, 0, 1e7) &&
    isInt(r.lines, 0, 1e7) &&
    isInt(r.heat, 0, CONFIG.maxHeat) &&
    isInt(r.bestHeat, 0, CONFIG.maxHeat) &&
    isInt(r.playSeconds, 0, 1e8) &&
    isInt(r.nextUid, 1, Number.MAX_SAFE_INTEGER) &&
    (r.seed === undefined || typeof r.seed === 'string') &&
    (r.log === undefined || (typeof r.log === 'string' && /^[0-9]*$/.test(r.log))) &&
    (r.origin === undefined || r.origin === null || typeof r.origin === 'string')
  );
}

/** Owner tab id of a raw save value (from a `storage` event), or null. */
export function saveOwnerOf(raw: string | null): string | null {
  if (!raw) return null;
  try {
    const owner = (JSON.parse(raw) as Partial<SavedRun>).owner;
    return typeof owner === 'string' ? owner : null;
  } catch {
    return null;
  }
}

/** Returns the saved run, or null when there is none / it is invalid (an invalid save is removed). */
export function loadSavedRun(): RunState | null {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(SAVE_KEY);
  } catch {
    return null;
  }
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as SavedRun;
    if (parsed?.v !== SAVE_VERSION || !validRun(parsed.run)) throw new Error('invalid save');
    if (checksum(JSON.stringify(parsed.run)) !== parsed.sum) throw new Error('checksum mismatch');
    // Saves from before twists were removed still carry a `twists` field: drop it
    const run = { ...parsed.run } as RunState & { twists?: unknown };
    delete run.twists;
    // Saves from before seeded runs: keep playing on a local seed (their score cannot be replayed)
    if (typeof run.seed !== 'string' || !run.seed) run.seed = localSeed();
    if (typeof run.log !== 'string') run.log = '';
    if (run.origin === undefined) run.origin = null;
    return run;
  } catch {
    clearSavedRun();
    return null;
  }
}
