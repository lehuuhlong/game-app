import { defineRouting } from "next-intl/routing";
import { DEFAULT_LOCALE, LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE, LOCALES } from "./config";

/**
 * Locale routing: English keeps the bare URLs (`/games`), every other language is prefixed
 * (`/vi/games`, `/ja/leaderboard`). The proxy (src/proxy.ts) sends a visitor on a bare URL to
 * the language of their `NEXT_LOCALE` cookie, else their browser's Accept-Language.
 */
export const routing = defineRouting({
  locales: LOCALES,
  defaultLocale: DEFAULT_LOCALE,
  localePrefix: "as-needed",
  localeCookie: { name: LOCALE_COOKIE, maxAge: LOCALE_COOKIE_MAX_AGE, sameSite: "lax" },
});
