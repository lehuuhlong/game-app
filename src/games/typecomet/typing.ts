/**
 * Language-neutral typing targets for Keystroke Comet.
 *
 * Every word becomes a list of chunks; each chunk lists the accepted Latin spellings (canonical
 * first). English: one letter per chunk. Japanese: kana chunks from romaji.ts. Chinese: one
 * toneless pinyin syllable per chunk ("ü" typed as v or u).
 *
 * The matcher keeps a tiny state per comet (chunk index + partial buffer) and accepts any
 * spelling. When a chunk's buffer is a complete spelling that could still grow (ん: "n" vs "nn"),
 * the chunk stays open; a key that does not extend it closes the chunk and is retried on the next.
 */

import { kanaToChunks } from './romaji';
import type { Language, WordEntry } from './words';

export interface TypingTarget {
  /** Native script shown large above the romanized line (ja/zh), null for English. */
  native: string | null;
  /** Kana reading for Japanese words written with kanji (furigana in Hint mode), else null. */
  reading: string | null;
  chunks: string[][];
  /** Canonical romanization (first spelling of every chunk). */
  canonical: string;
  /** Latin letters that can start this word (e.g. ち -> c or t). */
  first: string[];
}

export interface TypingState {
  ci: number; // current chunk index
  buf: string; // typed letters inside the current chunk
  done: string[]; // the spellings actually typed for finished chunks
  keys: number; // keystrokes accepted in this attempt
}

export type FeedResult = 'ok' | 'complete' | 'wrong';

export function newTypingState(): TypingState {
  return { ci: 0, buf: '', done: [], keys: 0 };
}

/** Clears progress in place (lock released / re-acquired). */
export function resetTypingState(s: TypingState): void {
  s.ci = 0;
  s.buf = '';
  s.done.length = 0;
  s.keys = 0;
}

function makeTarget(native: string | null, chunks: string[][], reading: string | null = null): TypingTarget | null {
  const clean = chunks
    .map((alts) => alts.filter((a) => /^[a-z]+$/.test(a)))
    .filter((alts) => alts.length > 0);
  if (clean.length === 0 || clean.length !== chunks.length) return null;
  return {
    native,
    reading,
    chunks: clean,
    canonical: clean.map((a) => a[0]).join(''),
    first: Array.from(new Set(clean[0].map((a) => a[0]))),
  };
}

/** CJK ideographs (incl. the repeat mark 々): a Japanese word with any of these gets furigana. */
const KANJI = /[\u3005\u4e00-\u9fff]/;

/** Toneless pinyin syllable with ü folded to "v" (NFD splits ü into u + U+0308). */
function tonelessSyllable(syllable: string): string {
  return syllable
    .normalize('NFD')
    .replace(/u\u0308/gi, 'v')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z]/g, '');
}

export function buildTarget(lang: Language, entry: WordEntry): TypingTarget | null {
  if (lang === 'ja') {
    const chunks = kanaToChunks(entry.reading ?? entry.text);
    const furigana = entry.reading && KANJI.test(entry.text) ? entry.reading : null;
    return chunks ? makeTarget(entry.text, chunks, furigana) : null;
  }
  if (lang === 'zh') {
    const syllables = (entry.reading ?? '').split(/\s+/).map(tonelessSyllable).filter(Boolean);
    if (syllables.length === 0) return null;
    const chunks = syllables.map((s) => (s.includes('v') ? [s, s.replace(/v/g, 'u')] : [s]));
    return makeTarget(entry.text, chunks);
  }
  const word = entry.text.toLowerCase();
  if (!/^[a-z]+$/.test(word)) return null;
  return makeTarget(null, Array.from(word, (c) => [c]));
}

/** Feeds one lowercase letter. Mutates `s` only when the key is accepted. */
export function feedKey(t: TypingTarget, s: TypingState, ch: string): FeedResult {
  const last = t.chunks.length - 1;
  if (s.ci > last) return 'wrong';
  const alts = t.chunks[s.ci];
  const next = s.buf + ch;

  if (alts.some((a) => a.startsWith(next))) {
    s.buf = next;
    s.keys += 1;
    const exact = alts.includes(next);
    const canGrow = alts.some((a) => a.length > next.length && a.startsWith(next));
    if (exact && (!canGrow || s.ci === last)) {
      s.done.push(next);
      s.ci += 1;
      s.buf = '';
    }
    return s.ci > last ? 'complete' : 'ok';
  }

  // The open chunk is already a complete spelling: close it and retry this key on the next chunk.
  if (s.buf && s.ci < last && alts.includes(s.buf)) {
    const prevBuf = s.buf;
    s.done.push(prevBuf);
    s.ci += 1;
    s.buf = '';
    const result = feedKey(t, s, ch);
    if (result === 'wrong') {
      s.done.pop();
      s.ci -= 1;
      s.buf = prevBuf;
    }
    return result;
  }
  return 'wrong';
}

/** Letters typed so far in this attempt (always equals `s.keys`). */
export function typedLength(s: TypingState): number {
  let n = s.buf.length;
  for (const d of s.done) n += d.length;
  return n;
}

/** True when the last accepted key belongs to the word's first chunk (rescue-hint scoring). */
export function lastKeyInFirstChunk(s: TypingState): boolean {
  return s.ci === 0 || (s.done.length > 0 && typedLength(s) <= s.done[0].length);
}

/**
 * Backspace: removes the last accepted keystroke by replaying the others. The matcher is
 * deterministic, so the replay always lands on the exact earlier state.
 */
export function unfeedKey(t: TypingTarget, s: TypingState): boolean {
  const typed = s.done.join('') + s.buf;
  if (typed.length === 0) return false;
  resetTypingState(s);
  for (const ch of typed.slice(0, -1)) feedKey(t, s, ch);
  return true;
}

/**
 * Letters that would merely have extended the final chunk of a completed word (final ん typed as
 * "n" then "n"). The engine silently swallows one of these right after completion.
 */
export function completionExtensions(t: TypingTarget, s: TypingState): string[] {
  const typedLast = s.done[s.done.length - 1];
  const alts = t.chunks[t.chunks.length - 1];
  if (typedLast === undefined || !alts) return [];
  return Array.from(
    new Set(alts.filter((a) => a.length > typedLast.length && a.startsWith(typedLast)).map((a) => a[typedLast.length])),
  );
}

/** Romanized line split at the cursor; reflects the spellings the player actually used. */
export function displayParts(t: TypingTarget, s: TypingState): { typed: string; rest: string } {
  const typed = s.done.join('') + s.buf;
  if (s.ci >= t.chunks.length) return { typed, rest: '' };
  const alts = t.chunks[s.ci];
  const current = alts.find((a) => a.startsWith(s.buf)) ?? alts[0];
  const tail = t.chunks
    .slice(s.ci + 1)
    .map((a) => a[0])
    .join('');
  return { typed, rest: current.slice(s.buf.length) + tail };
}

/**
 * Slot view for the hidden-answer modes: every letter (typed ones first, then the canonical
 * remainder) with the chunk it belongs to. The count follows the spelling the player uses
 * (typing "si" for し drops one slot), so it stays stable for the canonical spelling.
 */
export function slotParts(t: TypingTarget, s: TypingState): { letters: string; typed: number; groups: number[] } {
  const groups: number[] = [];
  s.done.forEach((d, i) => {
    for (let k = 0; k < d.length; k++) groups.push(i);
  });
  const { typed, rest } = displayParts(t, s);
  if (s.ci < t.chunks.length) {
    const alts = t.chunks[s.ci];
    const current = alts.find((a) => a.startsWith(s.buf)) ?? alts[0];
    for (let k = 0; k < current.length; k++) groups.push(s.ci);
    for (let i = s.ci + 1; i < t.chunks.length; i++) for (let k = 0; k < t.chunks[i][0].length; k++) groups.push(i);
  }
  return { letters: typed + rest, typed: typed.length, groups };
}

// ── Word pool ────────────────────────────────────────────────────────────────

export interface WordPool {
  lang: Language;
  /** Sorted by canonical length, shortest first. */
  items: TypingTarget[];
}

export function createPool(lang: Language, entries: WordEntry[]): WordPool {
  const seen = new Set<string>();
  const items: TypingTarget[] = [];
  for (const entry of entries) {
    const t = buildTarget(lang, entry);
    if (!t || t.canonical.length < 2) continue;
    const key = `${t.native ?? ''}|${t.canonical}`;
    if (seen.has(key)) continue;
    seen.add(key);
    items.push(t);
  }
  items.sort((a, b) => a.canonical.length - b.canonical.length);
  return { lang, items };
}

export const targetKey = (t: TypingTarget) => `${t.native ?? ''}|${t.canonical}`;

/**
 * Picks a word for a comet. Regular comets draw from a length window that slides toward longer
 * words as waves rise; heavy comets take the longest fifth; fragments the shortest third.
 * New words never share a possible first letter with words already on screen.
 */
export function pickTarget(
  pool: WordPool,
  kind: 'normal' | 'heavy' | 'fragment',
  wave: number,
  blocked: ReadonlySet<string>,
  recent: ReadonlySet<string>,
): TypingTarget {
  const n = pool.items.length;
  let lo = 0;
  let hi = n;
  if (kind === 'heavy') {
    lo = Math.floor(n * 0.8);
  } else if (kind === 'fragment') {
    hi = Math.max(Math.min(n, 6), Math.ceil(n * 0.3));
  } else {
    const w = Math.max(1, wave);
    hi = Math.max(Math.min(n, 8), Math.ceil(n * Math.min(1, 0.4 + 0.07 * (w - 1))));
    lo = Math.floor(n * Math.min(0.45, 0.04 * (w - 1)));
  }
  const free = (t: TypingTarget) => t.first.every((c) => !blocked.has(c));
  const windowed = pool.items.slice(lo, hi);
  const tiers = [
    windowed.filter((t) => free(t) && !recent.has(targetKey(t))),
    windowed.filter(free),
    pool.items.filter((t) => free(t) && !recent.has(targetKey(t))),
    pool.items.filter(free),
    pool.items,
  ];
  for (const tier of tiers) {
    if (tier.length > 0) return tier[Math.floor(Math.random() * tier.length)];
  }
  return pool.items[0];
}
