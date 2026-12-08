import { cookies, headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { DEFAULT_LOCALE, LOCALE_COOKIE, isLocale, matchAcceptLanguage, type Locale } from "./config";
import en from "./messages/en.json";

type Messages = typeof en;
type Tree = { [key: string]: string | string[] | Tree };

const isGroup = (value: unknown): value is Tree =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const LOADERS: Record<Exclude<Locale, "en">, () => Promise<{ default: unknown }>> = {
  vi: () => import("./messages/vi.json"),
  zh: () => import("./messages/zh.json"),
  ja: () => import("./messages/ja.json"),
  ko: () => import("./messages/ko.json"),
};

/** English under the translation, so a key a translation has not caught up with reads in English. */
function withFallback(base: Tree, over: Tree): Tree {
  const out: Tree = { ...base };
  for (const [key, value] of Object.entries(over)) {
    const fallback = base[key];
    out[key] = isGroup(value) && isGroup(fallback) ? withFallback(fallback, value) : value;
  }
  return out;
}

const merged = new Map<Locale, Promise<Messages>>();

function messagesFor(locale: Locale): Promise<Messages> {
  if (locale === "en") return Promise.resolve(en);
  let pending = merged.get(locale);
  if (!pending) {
    pending = LOADERS[locale]().then(
      (mod) => withFallback(en as unknown as Tree, mod.default as Tree) as unknown as Messages,
    );
    merged.set(locale, pending);
  }
  return pending;
}

/**
 * The request's language: the URL's locale segment for pages; for API routes (outside the
 * locale routing) the `NEXT_LOCALE` cookie the proxy keeps in step with the URL, else the
 * browser's Accept-Language.
 */
async function resolveLocale(requested: string | undefined): Promise<Locale> {
  if (isLocale(requested)) return requested;
  const chosen = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (isLocale(chosen)) return chosen;
  return matchAcceptLanguage((await headers()).get("accept-language")) ?? DEFAULT_LOCALE;
}

export default getRequestConfig(async ({ requestLocale }) => {
  const locale = await resolveLocale(await requestLocale);
  return {
    locale,
    messages: await messagesFor(locale),
    // Daily and weekly resets follow Vietnam time across the site.
    timeZone: "Asia/Ho_Chi_Minh",
  };
});
