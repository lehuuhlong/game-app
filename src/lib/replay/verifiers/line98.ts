import { createRng } from '@/lib/seededRandom';
import { replayLine98 } from '@/games/line98/engine';
import { PASS, fail, reportedNumber, type ReplayVerifier } from '../types';

const MAX_MOVES = 20_000;

/** Line 98: replays `actionLog` ({ from: {r,c}, to: {r,c} } per move) from the seed. */
export const verifyLine98: ReplayVerifier = (seed, data) => {
  const log = data.actionLog ?? data.moves;
  if (!Array.isArray(log)) return fail('Move log is missing');
  if (log.length > MAX_MOVES) return fail('Move log is too long');

  const run = replayLine98(createRng(seed, 'line98'), log);
  if (!run.ok) return fail(`Move log does not replay: ${run.reason}`);

  const score = reportedNumber(data, 'score');
  if (score === null || score !== run.score) return fail('Score is missing or does not match the replayed moves');
  const moveCount = reportedNumber(data, 'moveCount');
  if (moveCount !== null && moveCount !== run.moveCount) return fail('Move count does not match the replayed moves');
  return PASS;
};
