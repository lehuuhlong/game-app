/**
 * Word-language registry for Keystroke Comet. Each language's list lives in its own module
 * and is loaded with a dynamic import(), so only the chosen language ships at play time.
 *
 * The Japanese and Chinese lists are user-requested game content and the only non-English
 * text in this game; every label, comment and UI string stays English.
 */

export type Language = 'en' | 'ja' | 'zh';

/**
 * One comet word. `reading`: ja = kana (romaji is derived), zh = tone-marked pinyin (space-separated
 * syllables). English: `meaning` (Vietnamese, shown on the comet) + `ipa` (British, no slashes).
 */
export interface WordEntry {
  text: string;
  reading?: string;
  meaning?: string;
  ipa?: string;
}

export type WordList = Record<string, WordEntry[]>;

export interface LevelInfo {
  id: string;
  /** Chip label, e.g. "N3". */
  short: string;
  /** Full label shown in the HUD, e.g. "JLPT N3". */
  label: string;
  /** Score multiplier: 1.0 at the entry level up to 1.5 at the top level of every language. */
  multiplier: number;
}

export interface LanguageInfo {
  id: Language;
  name: string;
  /** What the player types, shown on the start screen. */
  typingHint: string;
  levels: LevelInfo[];
}

function ladder(prefix: string, ids: string[], shorts: string[]): LevelInfo[] {
  const step = ids.length > 1 ? 0.5 / (ids.length - 1) : 0;
  return ids.map((id, i) => ({
    id,
    short: shorts[i],
    label: `${prefix}${shorts[i]}`,
    multiplier: Math.round((1 + step * i) * 1000) / 1000,
  }));
}

export const LANGUAGES: LanguageInfo[] = [
  {
    id: 'en',
    name: 'English',
    typingHint: 'Each comet shows a Vietnamese meaning: type the English word.',
    levels: ladder('CEFR ', ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'], ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']),
  },
  {
    id: 'ja',
    name: 'Japanese',
    typingHint: 'Type the romaji (Hepburn; si, ti, tu, hu also work).',
    levels: ladder('JLPT ', ['n5', 'n4', 'n3', 'n2', 'n1'], ['N5', 'N4', 'N3', 'N2', 'N1']),
  },
  {
    id: 'zh',
    name: 'Chinese',
    typingHint: 'Type toneless pinyin (ü as v or u).',
    levels: ladder('HSK ', ['hsk1', 'hsk2', 'hsk3', 'hsk4', 'hsk5', 'hsk6'], ['1', '2', '3', '4', '5', '6']),
  },
];

/** Highest level multiplier of any language (anti-cheat calibration uses this). */
export const MAX_LEVEL_MULTIPLIER = 1.5;

export function getLanguage(id: string | null | undefined): LanguageInfo {
  return LANGUAGES.find((l) => l.id === id) ?? LANGUAGES[0];
}

export function getLevel(lang: LanguageInfo, id: string | null | undefined): LevelInfo {
  return lang.levels.find((l) => l.id === id) ?? lang.levels[0];
}

export async function loadWordList(lang: Language): Promise<WordList> {
  switch (lang) {
    case 'ja':
      return (await import('./ja')).JA_WORDS;
    case 'zh':
      return (await import('./zh')).ZH_WORDS;
    default:
      return (await import('./en')).EN_WORDS;
  }
}
