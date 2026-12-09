/**
 * Server-kept Minesweeper mines.
 *
 * A seeded Minesweeper run never deals its mines from the run seed the browser holds: the mines
 * come from `minesweeperMineSeed(runSeed)`, an HMAC of the run seed under a server key, so the
 * client cannot work out the layout. Daily Challenge and Weekly Tournament runs share their run
 * seed, so every player still gets the same board.
 *
 * Every action of a seeded run goes through POST /api/games/minesweeper/act, which replays the
 * run from the mine seed and answers with only what the player may see (the cells the action
 * uncovered, the mine that went off, and the whole layout once the game is over for good). The
 * answered actions of each run are kept in MinesweeperRun, appended atomically (recordAction),
 * so a run has one action history; the score and match routes compare a win's log with it
 * (checkMinesweeperLog), and the replay verifier replays from the same mine seed.
 */

import { CONTINUE_RULES } from '@/config/progression/continues';
import { replayMinesweeper, type MinesweeperAction } from '@/games/minesweeper/engine';
import type { Difficulty, GameStatus, MinesweeperState } from '@/games/minesweeper/types';
import dbConnect from '@/lib/mongodb';
import { recordOpsEvent } from '@/lib/opsLog';
import type { SessionClaims } from '@/lib/gameSession';
import { currentKey, hmac } from '@/lib/serverKeys';
import MinesweeperRun from '@/models/MinesweeperRun';

/**
 * The seed a run's mines are placed from (hex). Never sent to the player of a live run.
 * Keyed by the current `seed` key: rotating GAME_SESSION_SECRET changes the boards of live
 * runs and of earlier Daily replays (the same holds for Wordle answers).
 */
export function minesweeperMineSeed(runSeed: string): string {
  return hmac(currentKey('seed').key, `minesweeper-mines:${runSeed}`).toString('hex');
}

/** Revives the act route lets a run use: none in the Daily Challenge or Weekly Tournament. */
export function actReviveCap(claims: Pick<SessionClaims, 'day' | 'week'>): number {
  if (claims.day || claims.week) return 0;
  return CONTINUE_RULES.minesweeper?.max ?? 0;
}

export type Coord = [number, number];

export interface ActOutcome {
  ok: true;
  status: GameStatus;
  /** Cells this action uncovered: [row, col, adjacentMines]. */
  cells: [number, number, number][];
  /** The mine this action set off. */
  hit?: Coord;
  /** The whole layout, only once the game is over for good. */
  mines?: Coord[];
}

export type ActResult = ActOutcome | { ok: false; error: string };

function minesOf(state: MinesweeperState): Coord[] {
  const out: Coord[] = [];
  for (const row of state.board) for (const c of row) if (c.isMine) out.push([c.row, c.col]);
  return out;
}

/**
 * Answer `action` after the run's `prior` actions. `action` null means "end the run" (the
 * client's ["x", 0, 0]): it only reads the layout of a finished board.
 */
export function answerAction(
  mineSeed: string,
  difficulty: Difficulty,
  prior: MinesweeperAction[],
  action: MinesweeperAction | null,
  reviveCap: number,
): ActResult {
  let before: MinesweeperState | null = null;
  let after: MinesweeperState | null = null;
  const log = action ? [...prior, action] : prior;
  const run = replayMinesweeper(mineSeed, difficulty, log, reviveCap, (state) => {
    before = after;
    after = state;
  });
  if (!run.ok) return { ok: false, error: `Action does not replay: ${run.reason}` };
  const last = after as MinesweeperState | null;
  if (!last) return { ok: false, error: 'Action does not replay' };

  if (!action) {
    if (last.gameStatus !== 'lost' && last.gameStatus !== 'won') return { ok: false, error: 'The game is not over' };
    return { ok: true, status: last.gameStatus, cells: [], mines: minesOf(last) };
  }

  const prev = before as MinesweeperState | null;
  if (!prev) return { ok: false, error: 'Action does not replay' };
  if (prev.gameStatus === 'won') return { ok: false, error: 'This game is already won' };
  if (prev.gameStatus === 'lost' && action[0] !== 'v') return { ok: false, error: 'This game is lost' };

  const cells: [number, number, number][] = [];
  for (const row of last.board) {
    for (const c of row) {
      if (c.isRevealed && !c.isMine && !prev.board[c.row][c.col].isRevealed) cells.push([c.row, c.col, c.adjacentMines]);
    }
  }
  const out: ActOutcome = { ok: true, status: last.gameStatus, cells };
  if (last.gameStatus === 'lost' && prev.gameStatus !== 'lost' && last.lastHit) out.hit = [last.lastHit.row, last.lastHit.col];
  const finalLoss = last.gameStatus === 'lost' && run.revives >= reviveCap;
  if (last.gameStatus === 'won' || finalLoss) out.mines = minesOf(last);
  return out;
}

const sameAction = (a: unknown, b: readonly unknown[]) =>
  Array.isArray(a) && a.length === b.length && a.every((v, i) => v === b[i]);

export const sameActions = (a: readonly unknown[], b: readonly unknown[]) =>
  a.length === b.length && a.every((x, i) => Array.isArray(b[i]) && sameAction(x, b[i] as unknown[]));

export type HistoryCheck = 'ok' | 'conflict' | 'ended';

/**
 * Check the client's `prior` against the run's stored history BEFORE anything is replayed, so
 * no answer (not even an error) can depend on the mines of a branch the run never played.
 * 'ok' when the stored list equals `prior`, or equals `prior + action` (a network retry of the
 * last step); 'ended' when the run was ended and `action` is a new step; 'conflict' otherwise.
 * Only lengths and plain values are compared, so a made-up history costs no replay.
 */
export async function checkHistory(
  runId: string,
  difficulty: Difficulty,
  prior: MinesweeperAction[],
  action: MinesweeperAction | null,
): Promise<HistoryCheck> {
  await dbConnect();
  const stored = await MinesweeperRun.findOne({ runId }).select('difficulty actions ended').lean();
  if (!stored) return prior.length === 0 ? 'ok' : 'conflict';
  if (stored.difficulty !== difficulty || !Array.isArray(stored.actions)) return 'conflict';
  const actions = stored.actions as unknown[];
  if (actions.length === prior.length && sameActions(actions, prior)) {
    return action && stored.ended ? 'ended' : 'ok';
  }
  if (action && actions.length === prior.length + 1 && sameActions(actions, [...prior, action])) return 'ok';
  return 'conflict';
}

export type RecordResult = 'ok' | 'conflict' | 'ended';

/**
 * Record `action` as the next action of a run whose stored list must equal `prior` (null:
 * end the run). Returns 'ok' when it was stored, or when the very same (prior, action) step is
 * already stored (a network retry gets the same answer); 'conflict' for any other branch of
 * the history; 'ended' when the run was already ended.
 */
export async function recordAction(
  runId: string,
  difficulty: Difficulty,
  prior: MinesweeperAction[],
  action: MinesweeperAction | null,
): Promise<RecordResult> {
  await dbConnect();
  const stored = await MinesweeperRun.findOne({ runId }).select('difficulty actions ended').lean();
  if (stored && stored.difficulty !== difficulty) return 'conflict';

  if (!action) {
    // Ending: the run must be exactly at `prior`; ending twice is harmless.
    if (!stored) return prior.length === 0 ? 'ok' : 'conflict';
    if (!sameActions(stored.actions, prior)) return 'conflict';
    if (stored.ended) return 'ok';
    const res = await MinesweeperRun.updateOne({ runId, actions: prior }, { $set: { ended: true } });
    return res.matchedCount === 1 ? 'ok' : 'conflict';
  }

  if (stored?.ended) return 'ended';
  const next = [...prior, action];
  try {
    if (prior.length === 0) {
      const res = await MinesweeperRun.updateOne(
        { runId },
        { $setOnInsert: { runId, difficulty, actions: next, ended: false, createdAt: new Date() } },
        { upsert: true },
      );
      if (res.upsertedCount === 1) return 'ok';
    } else {
      const updated = await MinesweeperRun.findOneAndUpdate(
        { runId, difficulty, ended: { $ne: true }, actions: prior },
        { $push: { actions: action } },
      );
      if (updated) return 'ok';
    }
  } catch (error) {
    // A concurrent first action lost the unique-index race: fall through to the stored list.
    if ((error as { code?: number }).code !== 11000) throw error;
  }
  const now = await MinesweeperRun.findOne({ runId }).select('actions').lean();
  return now && sameActions(now.actions, next) ? 'ok' : 'conflict';
}

/** Whether a run's submitted log is the one the act route answered, action for action. */
export async function storedLogMatches(runId: string, actions: unknown): Promise<boolean> {
  if (!Array.isArray(actions)) return false;
  await dbConnect();
  const stored = await MinesweeperRun.findOne({ runId }).select('actions').lean();
  return !!stored && Array.isArray(stored.actions) && sameActions(actions, stored.actions);
}

/**
 * Compare a Minesweeper win's action log with the stored one (score and match routes, Daily
 * and Weekly ranking). A loss claims nothing and is not checked. `matches` is the plain result
 * (Daily and Weekly rank only matching runs whatever REPLAY_MODE says); `rejection` follows
 * checkReplay: a mismatch is logged under shadow and enforce, and rejects only under enforce.
 */
export async function checkMinesweeperLog(
  claims: SessionClaims | undefined,
  data: Record<string, unknown>,
  where: 'score' | 'match',
  mode: 'off' | 'shadow' | 'enforce',
): Promise<{ matches: boolean; rejection: string | null }> {
  if (!claims?.seed || claims.gameType !== 'minesweeper' || data.result === 'loss') return { matches: true, rejection: null };
  let matches = false;
  try {
    matches = await storedLogMatches(claims.runId, data.actions);
  } catch (err) {
    console.error('Could not read the stored Minesweeper actions:', err);
  }
  if (matches || mode === 'off') return { matches, rejection: null };
  const reason = 'Action log does not match the actions the server answered';
  console.warn(`[replay] mismatch game=minesweeper where=${where} run=${claims.runId} mode=${mode}: ${reason}`);
  recordOpsEvent({
    kind: 'replay_mismatch',
    game: 'minesweeper',
    userId: claims.userSegment !== 'guest' ? claims.userSegment : null,
    reason,
    where,
    mode,
  });
  return { matches, rejection: mode === 'enforce' ? reason : null };
}
