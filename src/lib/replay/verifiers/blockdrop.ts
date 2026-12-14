import { CONTINUE_RULES } from '@/config/progression/continues';
import { replayBlockDrop } from '@/games/blockdrop/engine';
import { PASS, allowedContinues, fail, reportedNumber, type ReplayVerifier } from '../types';

const MAX_LOCKS = 20_000;

/**
 * Block Drop: replays the lock log (`locks`) against the seeded piece sequence. Every lock must
 * be a resting position of the right piece; line clears and drop points are recounted and
 * must give the reported score, lines and level.
 */
export const verifyBlockDrop: ReplayVerifier = (seed, data, claims, paidContinues) => {
  const locks = data.locks;
  if (!Array.isArray(locks)) return fail('Lock log is missing');
  if (locks.length > MAX_LOCKS) return fail('Lock log is too long');

  const run = replayBlockDrop(seed, locks, allowedContinues(claims, paidContinues, CONTINUE_RULES.blockdrop?.max ?? 0));
  if (!run.ok) return fail(`Lock log does not replay: ${run.reason}`);

  const score = reportedNumber(data, 'score');
  if (score === null || score !== run.score) return fail(`Score ${score} does not match the replay (${run.score})`);
  const lines = reportedNumber(data, 'lines');
  if (lines !== null && lines !== run.lines) return fail(`Lines ${lines} do not match the replay (${run.lines})`);
  const level = reportedNumber(data, 'level');
  if (level !== null && level !== run.level) return fail(`Level ${level} does not match the replay (${run.level})`);
  return PASS;
};
