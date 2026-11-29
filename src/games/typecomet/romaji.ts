/**
 * Kana -> romaji chunking for Keystroke Comet.
 *
 * A kana reading is split into chunks; each chunk lists every accepted romanization, with the
 * modified-Hepburn spelling first (that one is displayed). The typing matcher (typing.ts)
 * walks the chunks and accepts any listed spelling, so players never need an IME.
 *
 * Rules:
 * - Katakana is folded to hiragana first (U+30A1..U+30F6 -> -0x60); "ー" repeats the previous
 *   chunk's final vowel (コーヒー -> koohii).
 * - Basic kana: Hepburn + Kunrei/Nihon-shiki alternatives: shi/si, chi/ti, tsu/tu, fu/hu,
 *   ji/zi, ぢ ji/di, づ zu/du, を o/wo.
 * - Digraphs (kana + small ゃゅょ / ぁぃぅぇぉ) are ONE chunk: しゃ sha/sya, ちゃ cha/tya/cya,
 *   じゃ ja/zya/jya, ふぁ fa, てぃ ti/thi, ... Unknown small kana fall back to x/l + vowel.
 * - ん: "n" or "nn". The matcher knows the target word, so "n" before a vowel or y is still
 *   unambiguous (it simply moves on to the next chunk). Before an n-initial chunk (んな, んね,
 *   んにゃ, ...) ん is merged into that chunk as one: ざんねん -> za + [nne, nnne] + n, so both the
 *   Hepburn "zannen" (displayed) and the IME-style "zannnen" work.
 * - っ doubles the first consonant of the next chunk (っか kka, っち cchi/tchi/tti); before a
 *   vowel, at the end, or before ん it is typed standalone as xtu/ltu/xtsu/ltsu.
 * - Long vowels are typed as written in kana: おう -> ou, おお -> oo.
 *
 * Bounded: at most a handful of alternatives per chunk; no backtracking across chunks.
 */

const BASE: Record<string, string[]> = {
  あ: ['a'], い: ['i'], う: ['u'], え: ['e'], お: ['o'],
  か: ['ka'], き: ['ki'], く: ['ku'], け: ['ke'], こ: ['ko'],
  さ: ['sa'], し: ['shi', 'si'], す: ['su'], せ: ['se'], そ: ['so'],
  た: ['ta'], ち: ['chi', 'ti'], つ: ['tsu', 'tu'], て: ['te'], と: ['to'],
  な: ['na'], に: ['ni'], ぬ: ['nu'], ね: ['ne'], の: ['no'],
  は: ['ha'], ひ: ['hi'], ふ: ['fu', 'hu'], へ: ['he'], ほ: ['ho'],
  ま: ['ma'], み: ['mi'], む: ['mu'], め: ['me'], も: ['mo'],
  や: ['ya'], ゆ: ['yu'], よ: ['yo'],
  ら: ['ra'], り: ['ri'], る: ['ru'], れ: ['re'], ろ: ['ro'],
  わ: ['wa'], を: ['o', 'wo'],
  が: ['ga'], ぎ: ['gi'], ぐ: ['gu'], げ: ['ge'], ご: ['go'],
  ざ: ['za'], じ: ['ji', 'zi'], ず: ['zu'], ぜ: ['ze'], ぞ: ['zo'],
  だ: ['da'], ぢ: ['ji', 'di'], づ: ['zu', 'du'], で: ['de'], ど: ['do'],
  ば: ['ba'], び: ['bi'], ぶ: ['bu'], べ: ['be'], ぼ: ['bo'],
  ぱ: ['pa'], ぴ: ['pi'], ぷ: ['pu'], ぺ: ['pe'], ぽ: ['po'],
  ゔ: ['vu'],
  // Standalone small kana (rare; only when not part of a digraph)
  ぁ: ['xa', 'la'], ぃ: ['xi', 'li'], ぅ: ['xu', 'lu'], ぇ: ['xe', 'le'], ぉ: ['xo', 'lo'],
  ゃ: ['xya', 'lya'], ゅ: ['xyu', 'lyu'], ょ: ['xyo', 'lyo'],
};

const DIGRAPH: Record<string, string[]> = {
  きゃ: ['kya'], きゅ: ['kyu'], きょ: ['kyo'],
  ぎゃ: ['gya'], ぎゅ: ['gyu'], ぎょ: ['gyo'],
  しゃ: ['sha', 'sya'], しゅ: ['shu', 'syu'], しょ: ['sho', 'syo'], しぇ: ['she', 'sye'],
  じゃ: ['ja', 'zya', 'jya'], じゅ: ['ju', 'zyu', 'jyu'], じょ: ['jo', 'zyo', 'jyo'], じぇ: ['je', 'zye', 'jye'],
  ちゃ: ['cha', 'tya', 'cya'], ちゅ: ['chu', 'tyu', 'cyu'], ちょ: ['cho', 'tyo', 'cyo'], ちぇ: ['che', 'tye', 'cye'],
  ぢゃ: ['ja', 'dya'], ぢゅ: ['ju', 'dyu'], ぢょ: ['jo', 'dyo'],
  にゃ: ['nya'], にゅ: ['nyu'], にょ: ['nyo'],
  ひゃ: ['hya'], ひゅ: ['hyu'], ひょ: ['hyo'],
  びゃ: ['bya'], びゅ: ['byu'], びょ: ['byo'],
  ぴゃ: ['pya'], ぴゅ: ['pyu'], ぴょ: ['pyo'],
  みゃ: ['mya'], みゅ: ['myu'], みょ: ['myo'],
  りゃ: ['rya'], りゅ: ['ryu'], りょ: ['ryo'],
  ふぁ: ['fa'], ふぃ: ['fi'], ふぇ: ['fe'], ふぉ: ['fo'],
  てぃ: ['ti', 'thi'], でぃ: ['di', 'dhi'], とぅ: ['tu', 'twu'], どぅ: ['du', 'dwu'],
  うぃ: ['wi'], うぇ: ['we'], うぉ: ['wo'],
  ゔぁ: ['va'], ゔぃ: ['vi'], ゔぇ: ['ve'], ゔぉ: ['vo'],
  つぁ: ['tsa'], つぇ: ['tse'], つぉ: ['tso'],
};

const SOKUON_ALONE = ['xtu', 'ltu', 'xtsu', 'ltsu'];
const VOWELS = new Set(['a', 'i', 'u', 'e', 'o']);

/** Folds katakana to hiragana; leaves "ー" and everything else untouched. */
export function toHiragana(text: string): string {
  let out = '';
  for (const ch of text) {
    const code = ch.charCodeAt(0);
    out += code >= 0x30a1 && code <= 0x30f6 ? String.fromCharCode(code - 0x60) : ch;
  }
  return out;
}

type RawChunk = { kind: 'kana'; alts: string[] } | { kind: 'n' } | { kind: 'sokuon' } | { kind: 'long' };

function lastVowel(alts: string[]): string {
  const s = alts[0] ?? '';
  for (let i = s.length - 1; i >= 0; i--) if (VOWELS.has(s[i])) return s[i];
  return 'u';
}

/** ん spellings given the next chunk's canonical spelling. */
function nAlternatives(next: string[] | null): string[] {
  if (!next) return ['n', 'nn'];
  const head = next[0]?.[0] ?? '';
  // Before another ん a single "n" could not be told apart from the next chunk's own n
  // (n-initial kana chunks are merged with the ん instead, see kanaToChunks).
  if (head === 'n') return ['nn'];
  return ['n', 'nn'];
}

/**
 * Splits a kana reading into chunks of accepted romanizations (canonical spelling first).
 * Returns null when the reading contains a character we cannot romanize.
 */
export function kanaToChunks(reading: string): string[][] | null {
  const kana = toHiragana(reading.replace(/\s+/g, ''));
  const chars = Array.from(kana);
  const raw: RawChunk[] = [];
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const pair = ch + (chars[i + 1] ?? '');
    if (DIGRAPH[pair]) {
      raw.push({ kind: 'kana', alts: DIGRAPH[pair] });
      i += 1;
    } else if (ch === 'ん') {
      raw.push({ kind: 'n' });
    } else if (ch === 'っ') {
      raw.push({ kind: 'sokuon' });
    } else if (ch === 'ー') {
      raw.push({ kind: 'long' });
    } else if (BASE[ch]) {
      raw.push({ kind: 'kana', alts: BASE[ch] });
    } else {
      return null;
    }
  }

  // Resolve right-to-left so ん / っ can look at the (already resolved) next chunk.
  const resolved: string[][] = new Array(raw.length);
  for (let i = raw.length - 1; i >= 0; i--) {
    const r = raw[i];
    const next = i + 1 < raw.length ? resolved[i + 1] : null;
    if (r.kind === 'kana') resolved[i] = r.alts;
    else if (r.kind === 'n') resolved[i] = nAlternatives(next);
    else if (r.kind === 'long') resolved[i] = [lastVowel(i > 0 ? resolveBack(raw, i - 1) : ['u'])];
    else resolved[i] = SOKUON_ALONE; // merged with the next chunk below when possible
  }

  // Merge っ into the following consonant-initial chunk (っか -> kka; っち -> cchi/tchi/tti).
  const chunks: string[][] = [];
  for (let i = 0; i < resolved.length; i++) {
    // Merge ん into a following n-initial kana chunk: んね -> nne (Hepburn) / nnne.
    if (raw[i].kind === 'n' && i + 1 < resolved.length && raw[i + 1].kind === 'kana') {
      const nextAlts = resolved[i + 1];
      if (nextAlts.length > 0 && nextAlts.every((alt) => alt[0] === 'n')) {
        chunks.push(dedupe([...nextAlts.map((alt) => 'n' + alt), ...nextAlts.map((alt) => 'nn' + alt)]));
        i += 1;
        continue;
      }
    }
    if (raw[i].kind === 'sokuon' && i + 1 < resolved.length && raw[i + 1].kind === 'kana') {
      const nextAlts = resolved[i + 1];
      const merged: string[] = [];
      for (const alt of nextAlts) {
        const c = alt[0];
        if (!c || VOWELS.has(c) || c === 'n') continue;
        merged.push(c + alt);
        if (alt.startsWith('ch')) merged.push('t' + alt); // Hepburn "tchi"
      }
      if (merged.length > 0) {
        chunks.push(dedupe(merged));
        i += 1;
        continue;
      }
    }
    chunks.push(resolved[i]);
  }
  return chunks.length > 0 ? chunks : null;
}

/** Canonical spelling of chunk i (used by ー to find the vowel it extends). */
function resolveBack(raw: RawChunk[], i: number): string[] {
  const r = raw[i];
  if (r.kind === 'kana') return r.alts;
  if (r.kind === 'long') return i > 0 ? [lastVowel(resolveBack(raw, i - 1))] : ['u'];
  return ['u'];
}

function dedupe(list: string[]): string[] {
  return Array.from(new Set(list));
}
