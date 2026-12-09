import { CONTINUE_RULES } from '@/config/progression/continues';
import { DIFFICULTIES, replayMinesweeper } from '@/games/minesweeper/engine';
import type { Difficulty } from '@/games/minesweeper/types';
import { minesweeperMineSeed } from '@/lib/minesweeperServer';
import { PASS, allowedContinues, fail, type ReplayVerifier } from '../types';

const MAX_ACTIONS = 20_000;

/**
 * Minesweeper: replays `actions` (reveal / flag / chord / continue) from the run's mine seed
 * (src/lib/minesweeperServer.ts: the mines never come from the seed the client holds) and
 * requires a cleared board for a win. Losses claim nothing and are not checked. The score and
 * match routes also compare a win's log with the one the act route answered (checkMinesweeperLog).
 */
export const verifyMinesweeper: ReplayVerifier = (seed, data, claims, paidContinues) => {
  if (data.result === 'loss') return PASS;
  const difficulty = data.difficulty as Difficulty;
  if (!DIFFICULTIES.includes(difficulty)) return fail('Unknown difficulty');
  const actions = data.actions;
  if (!Array.isArray(actions)) return fail('Action log is missing');
  if (actions.length > MAX_ACTIONS) return fail('Action log is too long');

  const run = replayMinesweeper(minesweeperMineSeed(seed), difficulty, actions, allowedContinues(claims, paidContinues, CONTINUE_RULES.minesweeper?.max ?? 0));
  if (!run.ok) return fail(`Action log does not replay: ${run.reason}`);
  if (run.status !== 'won') return fail('The logged actions do not clear the board');
  return PASS;
};
