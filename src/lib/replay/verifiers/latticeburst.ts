import { readGameSessionToken } from '@/lib/gameSession';
import { replayRun } from '@/games/latticeburst/logic';
import { PASS, fail, reportedNumber, type ReplayVerifier } from '../types';

const MAX_LOG = 3 * 100_000;

/**
 * Lattice Burst: replays the placement `log` from the run's seed. A resumed run carries the
 * token it started with (`origin`): its seed is used when it is unexpired and belongs to the same account.
 */
export const verifyLatticeBurst: ReplayVerifier = (seed, data, claims) => {
  const log = data.log;
  if (typeof log !== 'string') return fail('Placement log is missing');
  if (log.length > MAX_LOG) return fail('Placement log is too long');

  let runSeed = seed;
  // Daily / Weekly runs are dealt from the shared seed: no origin. Otherwise the origin must be a
  // live token of the same account (or, for a guest run, the same run id), never a chosen seed.
  if (!claims.day && !claims.week) {
    const origin = readGameSessionToken(data.origin, 'latticeburst');
    const sameOwner = claims.userSegment === 'guest'
      ? origin?.userSegment === 'guest' && origin.runId === claims.runId
      : origin?.userSegment === claims.userSegment;
    if (origin?.seed && sameOwner && origin.expiresAt > Date.now()) runSeed = origin.seed;
  }

  const run = replayRun(runSeed, log);
  if (!run.ok) return fail(`Placement log does not replay: ${run.reason}`);
  const score = reportedNumber(data, 'score');
  if (score === null || score !== run.score) return fail('Score is missing or does not match the replayed placements');
  const lines = reportedNumber(data, 'lines');
  if (lines !== null && lines !== run.lines) return fail('Lines do not match the replayed placements');
  const moves = reportedNumber(data, 'moves');
  if (moves !== null && moves !== run.moves) return fail('Pieces placed do not match the replayed placements');
  return PASS;
};
