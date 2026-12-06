/**
 * Wordle guess evaluation, shared by the game (offline play) and the server, which keeps the
 * answer of every saved game (src/lib/wordleServer.ts).
 */

import type { LetterStatus } from "./types";
import { WORD_LENGTH } from "./types";

/**
 * Colour each letter of a guess. Duplicate letters: exact matches first (correct), then each
 * remaining letter takes one unmatched occurrence in the answer (present), else absent.
 */
export function evaluateStatuses(guess: string, solution: string): LetterStatus[] {
  const result: LetterStatus[] = Array(WORD_LENGTH).fill("absent");
  const consumed = new Array(WORD_LENGTH).fill(false);
  for (let i = 0; i < WORD_LENGTH; i++) {
    if (guess[i] === solution[i]) {
      result[i] = "correct";
      consumed[i] = true;
    }
  }
  for (let i = 0; i < WORD_LENGTH; i++) {
    if (result[i] === "correct") continue;
    for (let j = 0; j < WORD_LENGTH; j++) {
      if (!consumed[j] && guess[i] === solution[j]) {
        result[i] = "present";
        consumed[j] = true;
        break;
      }
    }
  }
  return result;
}
