/**
 * Assist levels for Keystroke Comet: how much of the answer a comet shows.
 *
 * - Learn: prompt + the full answer (romanization, or the English word).
 * - Hint: prompt + one blank slot per keystroke (grouped by syllable for ja/zh). English keeps the IPA.
 * - Master: prompt + blank slots only (English: no IPA either).
 *
 * The prompt is the native word (ja/zh) or the Vietnamese meaning (English). Letters appear in their
 * slots as the shots land. The assist multiplier stacks with the word-level multiplier (anti-cheat
 * uses the product).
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

/** The assist a run uses (every language has all three since English prompts in Vietnamese). */
export function effectiveAssist(_lang: Language, id: string | null | undefined): AssistInfo {
  return getAssist(id);
}

/** True when the answer is hidden behind blank slots (Hint / Master). */
export function hidesAnswer(_lang: Language, assist: AssistId): boolean {
  return assist !== 'learn';
}

/** English shows the IPA except in Master (recall the word from the meaning alone). */
export function showsIpa(lang: Language, assist: AssistId): boolean {
  return lang === 'en' && assist !== 'master';
}

/** One-line explanation for the start screen. */
export function assistDescription(lang: Language, id: AssistId): string {
  if (lang === 'en') {
    if (id === 'learn') return 'The English word is shown under the meaning and IPA.';
    if (id === 'hint') return 'Letter blanks under the meaning and IPA. A late comet reveals its first letter for half points.';
    return 'Meaning and blanks only: recall the English word yourself.';
  }
  const roman = lang === 'ja' ? 'romaji' : 'pinyin';
  if (id === 'learn') return `The ${roman} is shown under each word.`;
  if (id === 'hint') return 'Syllable blanks. A late comet reveals its first syllable for half points.';
  return `Blanks only: recall the ${roman} yourself.`;
}
