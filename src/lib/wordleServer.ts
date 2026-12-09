/**
 * Server-kept Wordle answers.
 *
 * A saved Wordle game never sends its answer to the browser before the game ends. The answer
 * is derived from the run id with a server key (the run's public seed is not used; a Daily
 * Challenge run uses the day's seed and a Weekly Tournament attempt its attempt's seed instead,
 * so every player gets the same word), every
 * guess is checked by POST /api/games/wordle/guess, and each answer carries a signature of
 * the guesses so far. The score and match routes verify that signature, so a win can only be
 * recorded with the guesses the server actually checked. The checked guesses of each run are
 * also kept in WordleRun, so a run has one guess history (see recordGuess).
 */

import { SOLUTION_WORDS, VALID_GUESSES } from '@/games/wordle/dictionary';
import { evaluateStatuses } from '@/games/wordle/evaluate';
import { MAX_GUESSES, WORD_LENGTH, type LetterStatus } from '@/games/wordle/types';
import dbConnect from '@/lib/mongodb';
import WordleRun from '@/models/WordleRun';
import { currentKey, hmac, safeEqual, verificationKeys } from '@/lib/serverKeys';

/** Answers the player can type (five letters, in the guess list). */
const ANSWER_POOL = SOLUTION_WORDS.filter((w) => w.length === WORD_LENGTH && VALID_GUESSES.has(w));

/**
 * What a run's answer is derived from: its run id, or the shared seed of a Daily Challenge run
 * (the day's) or a Weekly Tournament attempt (that attempt's), so every player gets the same word.
 */
export function wordleAnswerKey(claims: { runId: string; day: string | null; week?: string | null; seed: string | null }): string {
  if (claims.day && claims.seed) return `daily:${claims.seed}`;
  if (claims.week && claims.seed) return `weekly:${claims.seed}`;
  return claims.runId;
}

export function wordleAnswer(answerKey: string): string {
  const digest = hmac(currentKey('seed').key, `wordle-answer:${answerKey}`);
  return ANSWER_POOL[digest.readUInt32BE(0) % ANSWER_POOL.length];
}

function progressPayload(runId: string, guesses: string[]): string {
  return `wordle-progress:${runId}:${guesses.join(',')}`;
}

/** Signature of the guesses the server has checked so far in a run. */
export function signProgress(runId: string, guesses: string[]): string {
  return hmac(currentKey('seed').key, progressPayload(runId, guesses)).toString('base64url');
}

export function verifyProgress(runId: string, guesses: unknown, proof: unknown): guesses is string[] {
  if (!Array.isArray(guesses) || !guesses.every((g) => typeof g === 'string')) return false;
  if (guesses.length === 0) return true;
  if (typeof proof !== 'string') return false;
  const actual = Buffer.from(proof, 'base64url');
  const payload = progressPayload(runId, guesses);
  return verificationKeys('seed').some((k) => safeEqual(actual, hmac(k.key, payload)));
}

export function isValidGuess(guess: unknown): guess is string {
  return typeof guess === 'string' && guess.length === WORD_LENGTH && VALID_GUESSES.has(guess);
}

export type GuessCheck =
  | { ok: true; statuses: LetterStatus[]; won: boolean; lost: boolean; proof: string; solution?: string }
  | { ok: false; error: string };

/** Check one more guess of a run whose earlier guesses are `previous` (already verified). */
export function checkGuess(runId: string, previous: string[], guess: string, answerKey = runId): GuessCheck {
  const answer = wordleAnswer(answerKey);
  if (previous.includes(answer)) return { ok: false, error: 'This game is already won' };
  if (previous.length >= MAX_GUESSES) return { ok: false, error: 'No guesses left' };
  if (!isValidGuess(guess)) return { ok: false, error: 'Word not in list' };
  const guesses = [...previous, guess];
  const won = guess === answer;
  const lost = !won && guesses.length >= MAX_GUESSES;
  return {
    ok: true,
    statuses: evaluateStatuses(guess, answer),
    won,
    lost,
    proof: signProgress(runId, guesses),
    solution: won || lost ? answer : undefined,
  };
}

/** Outcome of a finished run from its verified guesses. */
export function wordleOutcome(answerKey: string, guesses: string[]): { won: boolean; guessesCount: number; finished: boolean } {
  const answer = wordleAnswer(answerKey);
  const index = guesses.indexOf(answer);
  const won = index !== -1;
  return {
    won,
    guessesCount: won ? index + 1 : guesses.length,
    finished: won || guesses.length >= MAX_GUESSES,
  };
}

const sameList = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((g, i) => g === b[i]);

/**
 * Record `guess` as the next guess of a run whose stored history must equal `previous`.
 * Returns true when it was appended, or when the very same (previous, guess) pair is already
 * stored (a network retry gets the same answer); false for any other branch of the history.
 */
export async function recordGuess(runId: string, previous: string[], guess: string): Promise<boolean> {
  await dbConnect();
  const next = [...previous, guess];
  try {
    if (previous.length === 0) {
      const res = await WordleRun.updateOne(
        { runId },
        { $setOnInsert: { runId, guesses: next, createdAt: new Date() } },
        { upsert: true },
      );
      if (res.upsertedCount === 1) return true;
    } else {
      const updated = await WordleRun.findOneAndUpdate({ runId, guesses: previous }, { $push: { guesses: guess } });
      if (updated) return true;
    }
  } catch (error) {
    // A concurrent first guess lost the unique-index race: fall through to the stored list.
    if ((error as { code?: number }).code !== 11000) throw error;
  }
  const stored = await WordleRun.findOne({ runId }).select('guesses').lean();
  return !!stored && sameList(stored.guesses, next);
}
