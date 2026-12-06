import { readGameSessionToken } from '@/lib/gameSession';
import { replayRun } from '@/games/latticeburst/logic';
import { PASS, fail, reportedNumber, type ReplayVerifier } from '../types';

const MAX_LOG = 3 * 100_000;

/**
 * Lattice Burst: replays the placement `log` from the run's seed. A resumed run carries the
 * token it started with (`origin`): its seed is used when it belongs to the same player.
 */
export const verifyLatticeBurst: ReplayVerifier = (seed, data, claims) => {
  const log = data.log;
  if (typeof log !== 'string') return fail('Placement log is missing');
  if (log.length > MAX_LOG) return fail('Placement log is too long');

  let runSeed = seed;
  const origin = readGameSessionToken(data.origin, 'latticeburst');
  if (origin?.seed && (origin.userSegment === claims.userSegment || origin.userSegment === 'guest')) {
    runSeed = origin.seed;
  }

  const run = replayRun(runSeed, log);
  if (!run.ok) return fail(`Placement log does not replay: ${run.reason}`);
  const score = reportedNumber(data, 'score');
  if (score !== null && score !== run.score) return fail('Score does not match the replayed placements');
  const lines = reportedNumber(data, 'lines');
  if (lines !== null && lines !== run.lines) return fail('Lines do not match the replayed placements');
  const moves = reportedNumber(data, 'moves');
  if (moves !== null && moves !== run.moves) return fail('Pieces placed do not match the replayed placements');
  return PASS;
};
