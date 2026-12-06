import { verifyProgress, wordleAnswerKey, wordleOutcome } from '@/lib/wordleServer';
import { PASS, fail, reportedNumber, type ReplayVerifier } from '../types';

/**
 * Wordle: the guesses must carry the server's signature for this run (every one was checked
 * by /api/games/wordle/guess against the hidden answer), and a reported win and its guess
 * count must follow from them. Losses claim nothing and are not checked.
 */
export const verifyWordle: ReplayVerifier = (_seed, data, claims) => {
  const won = data.won === true || data.result === 'win';
  if (!won) return PASS;
  if (!verifyProgress(claims.runId, data.guesses, data.proof)) return fail('Guesses were not checked by the server');
  const outcome = wordleOutcome(wordleAnswerKey(claims), data.guesses as string[]);
  if (!outcome.won) return fail('The checked guesses do not win this game');
  const count = reportedNumber(data, 'guessesCount');
  if (count !== null && count !== outcome.guessesCount) return fail('Guess count does not match the checked guesses');
  return PASS;
};
