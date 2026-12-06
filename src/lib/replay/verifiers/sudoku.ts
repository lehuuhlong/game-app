import { DIFFICULTIES, replaySudoku } from '@/games/sudoku/engine';
import type { Difficulty } from '@/games/sudoku/utils';
import { PASS, fail, type ReplayVerifier } from '../types';

const MAX_ENTRIES = 5_000;

/**
 * Sudoku: deals the puzzle from the seed and difficulty, replays `entries` ([row, col, digit])
 * and requires a solved board for a win. Losses claim nothing and are not checked.
 */
export const verifySudoku: ReplayVerifier = (seed, data) => {
  if (data.result === 'loss') return PASS;
  const difficulty = data.difficulty as Difficulty;
  if (!DIFFICULTIES.includes(difficulty)) return fail('Unknown difficulty');
  const entries = data.entries;
  if (!Array.isArray(entries)) return fail('Entry log is missing');
  if (entries.length > MAX_ENTRIES) return fail('Entry log is too long');

  const run = replaySudoku(seed, difficulty, entries);
  if (!run.ok) return fail(`Entry log does not replay: ${run.reason}`);
  if (!run.won) return fail('The logged entries do not solve the puzzle');
  return PASS;
};
