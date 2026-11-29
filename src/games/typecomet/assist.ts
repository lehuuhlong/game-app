/**
 * Assist levels for Keystroke Comet: how much of the answer a comet shows.
 *
 * - Learn: native word + the full romanization (the classic prompt).
 * - Hint: native word + one blank slot per keystroke, grouped by syllable; Japanese words with
 *   kanji also show their kana reading (furigana-style).
 * - Master: native word + ungrouped blank slots only.
 *
 * Letters appear in their slots as the shots land. English always plays Learn: the word itself is
 * the prompt, so the selector is hidden and English scores stay comparable.
 * The assist multiplier stacks with the word-level multiplier (anti-cheat uses the product).
 */

import type { Language } from './words';

export type AssistId = 'learn' | 'hint' | 'master';

export interface AssistInfo {
  id: AssistId;
  name: string;
  multiplier: number;
}

export const ASSIST_LEVELS: AssistInfo[] = [
  { id: 'learn', name: 'Learn', multiplier: 1 },
  { id: 'hint', name: 'Hint', multiplier: 1.15 },
  { id: 'master', name: 'Master', multiplier: 1.3 },
];

export const DEFAULT_ASSIST: AssistId = 'hint';

/** Highest assist multiplier (anti-cheat calibration uses MAX_LEVEL_MULTIPLIER x this). */
export const MAX_ASSIST_MULTIPLIER = 1.3;

export function getAssist(id: string | null | undefined): AssistInfo {
  return ASSIST_LEVELS.find((a) => a.id === id) ?? ASSIST_LEVELS[1]; // [1] = DEFAULT_ASSIST (hint)
}

/** The assist a run actually uses: English has no hidden-answer mode. */
export function effectiveAssist(lang: Language, id: string | null | undefined): AssistInfo {
  return lang === 'en' ? ASSIST_LEVELS[0] : getAssist(id);
}

/** True when the answer is hidden behind blank slots (Hint / Master on ja/zh). */
export function hidesAnswer(lang: Language, assist: AssistId): boolean {
  return lang !== 'en' && assist !== 'learn';
}

/** One-line explanation for the start screen. */
export function assistDescription(lang: Language, id: AssistId): string {
  const roman = lang === 'ja' ? 'romaji' : 'pinyin';
  if (id === 'learn') return `The ${roman} is shown under each word.`;
  if (id === 'hint') {
    return lang === 'ja'
      ? 'Kana reading and syllable blanks. A late comet reveals its first syllable for half points.'
      : 'Syllable blanks only. A late comet reveals its first syllable for half points.';
  }
  return `Blanks only: recall the ${roman} yourself.`;
}
