import { createRng } from '@/lib/seededRandom';
import { replay2048 } from '@/games/2048/engine';
import { PASS, fail, reportedNumber, type ReplayVerifier } from '../types';

/** Longest move log accepted (a 131072 tile takes ~60 000 moves). */
const MAX_MOVES = 200_000;

/** 2048: replays `moves` (one character per board-changing move) from the seed. */
export const verify2048: ReplayVerifier = (seed, data) => {
  const moves = data.moves;
  if (typeof moves !== 'string') return fail('Move log is missing');
  if (moves.length > MAX_MOVES) return fail('Move log is too long');

  const run = replay2048(createRng(seed, '2048'), moves);
  if (!run.ok) return fail(`Move log does not replay: ${run.reason}`);

  const score = reportedNumber(data, 'score');
  if (score === null || score !== run.score) return fail('Score is missing or does not match the replayed moves');
  const tile = reportedNumber(data, 'highestTile');
  if (tile !== null && tile !== run.maxTile) return fail('Highest tile does not match the replayed moves');
  const moveCount = reportedNumber(data, 'moveCount');
  if (moveCount !== null && moveCount !== run.moveCount) return fail('Move count does not match the replayed moves');
  return PASS;
};
