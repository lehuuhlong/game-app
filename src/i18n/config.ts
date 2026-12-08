/**
 * Interface languages. English is the source language: every key is written in
 * `messages/en.json` first, and the other files translate it (a key missing from a translation
 * falls back to English at runtime; `check_messages.py` reports the gap).
 *
 * The language is in the URL (`/vi/games`; English has no prefix, see routing.ts). The proxy
 * remembers the last one in the `NEXT_LOCALE` cookie; without it, the browser's Accept-Language
 * picks the closest supported language for a bare URL.
 */

export const LOCALES = ["en", "vi", "zh", "ja", "ko"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "NEXT_LOCALE";
/** One year, in seconds. */
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

/** Each language written in itself, for the language picker. */
export const LOCALE_NAMES: Record<Locale, string> = {
  en: "English",
  vi: "Tiếng Việt",
  zh: "简体中文",
  ja: "日本語",
  ko: "한국어",
};

/** Short code shown on the picker button. */
export const LOCALE_SHORT: Record<Locale, string> = {
  en: "EN",
  vi: "VI",
  zh: "中",
  ja: "日",
  ko: "한",
};

/** Open Graph locale tags. */
export const OG_LOCALES: Record<Locale, string> = {
  en: "en_US",
  vi: "vi_VN",
  zh: "zh_CN",
  ja: "ja_JP",
  ko: "ko_KR",
};

/** A page's path in one language: English bare, the others under their prefix (routing.ts). */
export function localizedPath(path: string, locale: string): string {
  if (locale === DEFAULT_LOCALE) return path;
  return `/${locale}${path === "/" ? "" : path}`;
}

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

/** The best supported language for an Accept-Language header ("vi-VN,vi;q=0.9,en;q=0.8"). */
export function matchAcceptLanguage(header: string | null | undefined): Locale {
  if (!header) return DEFAULT_LOCALE;
  const wanted = header
    .split(",")
    .map((part, index) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
      const weight = q ? Number.parseFloat(q.slice(2)) : 1;
      return { tag: tag.trim().toLowerCase(), weight: Number.isFinite(weight) ? weight : 0, index };
    })
    .filter((w) => w.tag && w.weight > 0)
    .sort((a, b) => b.weight - a.weight || a.index - b.index);
  for (const { tag } of wanted) {
    const base = tag.split("-")[0];
    if (isLocale(base)) return base;
  }
  return DEFAULT_LOCALE;
}
