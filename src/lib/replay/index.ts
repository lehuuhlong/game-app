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
 */

import type { SessionClaims } from '@/lib/gameSession';
import type { ReplayResult, ReplayVerifier } from './types';
import { verify2048 } from './verifiers/game2048';
import { verifyLine98 } from './verifiers/line98';
import { verifySudoku } from './verifiers/sudoku';
import { verifyNonogram } from './verifiers/nonogram';
import { verifyMinesweeper } from './verifiers/minesweeper';
import { verifyWordle } from './verifiers/wordle';
import { verifyLatticeBurst } from './verifiers/latticeburst';

const VERIFIERS: Record<string, ReplayVerifier> = {
  '2048': verify2048,
  line98: verifyLine98,
  sudoku: verifySudoku,
  nonogram: verifyNonogram,
  minesweeper: verifyMinesweeper,
  wordle: verifyWordle,
  latticeburst: verifyLatticeBurst,
};

export type ReplayMode = 'off' | 'shadow' | 'enforce';

export function replayMode(): ReplayMode {
  const mode = process.env.REPLAY_MODE;
  return mode === 'enforce' || mode === 'off' ? mode : 'shadow';
}

export function isReplayedGame(game: string): boolean {
  return game in VERIFIERS;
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
  where: 'score' | 'match'
): string | null {
  const verifier = VERIFIERS[game];
  const mode = replayMode();
  if (!verifier || mode === 'off' || !claims?.seed) return null;

  let result: ReplayResult;
  try {
    result = verifier(claims.seed, data, claims);
  } catch (err) {
    result = { ok: false, reason: `Replay failed: ${(err as Error).message}` };
  }
  if (result.ok) return null;

  console.warn(`[replay] mismatch game=${game} where=${where} run=${claims.runId} mode=${mode}: ${result.reason}`);
  return mode === 'enforce' ? result.reason || 'The run could not be verified' : null;
}
