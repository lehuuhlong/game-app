/**
 * Server-side replay of seeded runs.
 *
 * A seeded game deals its run from the run token's seed (src/lib/seededRandom.ts) and sends
 * its input log with the result. The verifier for that game replays the log from the same
 * seed with the game's own rules module and compares the outcome with what the client
 * reported. A mismatch means the result was not produced by play.
 *
 * `REPLAY_MODE`:
 *   - `enforce` — a mismatch rejects the submission (400).
 *   - `shadow` (default) — a mismatch is logged (`[replay] mismatch …`) and the submission
 *     goes on to the other checks. Use it to watch for false positives before enforcing.
 *   - `off` — no replays.
 *
 * Runs whose token has no seed (version 1 tokens from before the upgrade) are not replayed.
 *
 * Not replayed, by design:
 *   - Real-time action games (Flappy Bird, T-Rex, Neon Snake, Brick Breaker, Space Invaders,
 *     Tank Battle, Maze Muncher, Egg Pop, Aim Trainer, Keystroke Comet): the result depends on
 *     frame timing, so they keep the rate and shape checks in src/lib/gameSecurity.ts.
 *   - Pikachu: its score includes a time-left bonus measured on the client, and a run resumes
 *     from checkpoints saved mid-run, so the server never sees the whole run.
 */

import { recordOpsEvent } from '@/lib/opsLog';
import type { SessionClaims } from '@/lib/gameSession';
import type { ReplayResult, ReplayVerifier } from './types';
import { verify2048 } from './verifiers/game2048';
import { verifyLine98 } from './verifiers/line98';
import { verifySudoku } from './verifiers/sudoku';
import { verifyNonogram } from './verifiers/nonogram';
import { verifyMinesweeper } from './verifiers/minesweeper';
import { verifyWordle } from './verifiers/wordle';
import { verifyLatticeBurst } from './verifiers/latticeburst';
import { verifyTetTreats, verifyGoatTrails } from './verifiers/tet';
import { verifyBlockDrop } from './verifiers/blockdrop';

const VERIFIERS: Record<string, ReplayVerifier> = {
  '2048': verify2048,
  line98: verifyLine98,
  sudoku: verifySudoku,
  nonogram: verifyNonogram,
  minesweeper: verifyMinesweeper,
  wordle: verifyWordle,
  latticeburst: verifyLatticeBurst,
  blockdrop: verifyBlockDrop,
  tettreats: verifyTetTreats,
  goattrails: verifyGoatTrails,
};

/**
 * gameData fields that only carry a replay log. They are checked, then left out of the stored
 * Match (nothing shows them, and a long run's log would bloat every match document).
 * Line 98's `actionLog` predates replay and stays stored for audits.
 */
const LOG_FIELDS: Record<string, string[]> = {
  '2048': ['moves'],
  sudoku: ['entries'],
  nonogram: ['filled'],
  minesweeper: ['actions'],
  wordle: ['guesses', 'proof'],
  latticeburst: ['log', 'origin'],
  blockdrop: ['locks'],
  tettreats: ['trays'],
  goattrails: ['trail'],
};

/** A match's gameData without the game's replay log fields. */
export function withoutReplayLog(game: string, gameData: Record<string, unknown>): Record<string, unknown> {
  const fields = LOG_FIELDS[game];
  if (!fields) return gameData;
  const kept = { ...gameData };
  for (const field of fields) delete kept[field];
  return kept;
}

export type ReplayMode = 'off' | 'shadow' | 'enforce';

export function replayMode(): ReplayMode {
  const mode = process.env.REPLAY_MODE;
  return mode === 'enforce' || mode === 'off' ? mode : 'shadow';
}

export function isReplayedGame(game: string): boolean {
  return game in VERIFIERS;
}

/**
 * Whether a run replays to its reported result, whatever `REPLAY_MODE` says: the Daily
 * Challenge ranks only verified runs. No logging (checkReplay reports mismatches).
 */
export function replayPasses(game: string, claims: SessionClaims, data: Record<string, unknown>): boolean {
  const verifier = VERIFIERS[game];
  if (!verifier || !claims.seed) return false;
  try {
    return verifier(claims.seed, data, claims).ok;
  } catch {
    return false;
  }
}

/**
 * Replay a submission. Returns a reason to reject it (enforce mode only), or null.
 * `data` holds the reported result and the input log: the score body, or a match's player
 * score merged with its gameData.
 */
export function checkReplay(
  game: string,
  claims: SessionClaims | undefined,
  data: Record<string, unknown>,
  where: 'score' | 'match',
  paidContinues = 0
): string | null {
  const verifier = VERIFIERS[game];
  // These games launch with deterministic verification on both write paths.
  const mode = game === 'goattrails' || game === 'tettreats' ? 'enforce' : replayMode();
  if (!verifier || mode === 'off' || !claims?.seed) return null;

  let result: ReplayResult;
  try {
    result = verifier(claims.seed, data, claims, paidContinues);
  } catch (err) {
    result = { ok: false, reason: `Replay failed: ${(err as Error).message}` };
  }
  if (result.ok) return null;

  console.warn(`[replay] mismatch game=${game} where=${where} run=${claims.runId} mode=${mode}: ${result.reason}`);
  recordOpsEvent({
    kind: 'replay_mismatch',
    game,
    userId: claims.userSegment !== 'guest' ? claims.userSegment : null,
    reason: result.reason || 'mismatch',
    where,
    mode,
  });
  return mode === 'enforce' ? result.reason || 'The run could not be verified' : null;
}
