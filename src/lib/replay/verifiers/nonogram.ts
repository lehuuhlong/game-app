import { DIFFICULTIES, MAX_MISTAKES, dealNonogram, nonogramScore, encodeFilled } from '@/games/nonogram/scoring';
import type { Difficulty } from '@/games/nonogram/types';
import { PASS, fail, reportedNumber, type ReplayVerifier } from '../types';

/**
 * Nonogram: deals the puzzle from the seed and level, requires the reported filled cells to be
 * its solution, and recomputes the score from the reported time, mistakes and hints.
 */
export const verifyNonogram: ReplayVerifier = (seed, data) => {
  const difficulty = String(data.level ?? '').toUpperCase() as Difficulty;
  if (!DIFFICULTIES.includes(difficulty)) return fail('Unknown difficulty');
  const filled = data.filled;
  if (typeof filled !== 'string') return fail('Solved grid is missing');

  const puzzle = dealNonogram(seed, difficulty);
  if (filled !== encodeFilled(puzzle.solution)) return fail('The reported grid does not solve the puzzle');

  const time = reportedNumber(data, 'time');
  const mistakes = reportedNumber(data, 'mistakes');
  const hints = reportedNumber(data, 'hints');
  if (time === null || time < 0 || mistakes === null || hints === null) return fail('Time, mistakes or hints are missing');
  if (!Number.isInteger(mistakes) || mistakes < 0 || mistakes >= MAX_MISTAKES) return fail('Invalid mistake count');
  if (!Number.isInteger(hints) || hints < 0) return fail('Invalid hint count');

  const score = reportedNumber(data, 'score');
  if (score === null || score !== nonogramScore(difficulty, time, mistakes, hints)) {
    return fail('Score is missing or does not match the time, mistakes and hints');
  }
  return PASS;
};
