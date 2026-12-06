/**
 * Input logs kept for the replay viewer (/daily/replay/<day>/<player>). Only verified Daily
 * Challenge runs keep one: one per player per day, all dealt from the same seed, so anyone who
 * has played the day can watch how others played the same board.
 *
 * The viewer rebuilds every step in the browser with the game's own rules module (the same
 * `replay*` functions the verifiers run, through their `onStep` hook): see src/lib/replay/frames.ts.
 */

/** Per game, the gameData fields that make up its log (plus the few result fields the viewer shows). */
export const STORED_REPLAY_FIELDS: Record<string, string[]> = {
  '2048': ['moves'],
  line98: ['actionLog'],
  sudoku: ['entries'],
  nonogram: ['filled', 'mistakes', 'hints'],
  minesweeper: ['actions'],
  wordle: ['guesses'],
  latticeburst: ['log'],
  blockdrop: ['locks'],
};

/** A log larger than this (serialized) is not kept; no real run comes close. */
const MAX_REPLAY_BYTES = 256 * 1024;

/** The replay to store for a run, or null when the game keeps none or the log is missing/too large. */
export function storedReplayOf(game: string, data: Record<string, unknown>): Record<string, unknown> | null {
  const fields = STORED_REPLAY_FIELDS[game];
  if (!fields) return null;
  const kept: Record<string, unknown> = {};
  for (const f of fields) if (data[f] !== undefined) kept[f] = data[f];
  // Line 98 clients older than `actionLog` sent the log as `moves`.
  if (game === 'line98' && kept.actionLog === undefined && Array.isArray(data.moves)) kept.actionLog = data.moves;
  if (Object.keys(kept).length === 0) return null;
  return JSON.stringify(kept).length <= MAX_REPLAY_BYTES ? kept : null;
}
