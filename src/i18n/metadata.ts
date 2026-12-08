import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { getGameById, getGameDisplayTitle } from "@/config/games";
import { LOCALES, localizedPath, type Locale } from "./config";
import { gameKey } from "./gameText";

/** Canonical URL of this language plus hreflang links to every language (relative to metadataBase). */
export function alternates(path: string, locale: string): NonNullable<Metadata["alternates"]> {
  const languages: Record<string, string> = Object.fromEntries(
    LOCALES.map((l: Locale) => [l, localizedPath(path, l)]),
  );
  languages["x-default"] = path;
  return { canonical: localizedPath(path, locale), languages };
}

type PageKey = "games" | "leaderboard" | "daily" | "weekly" | "rewards" | "friends" | "settings" | "watch" | "admin";

/** `generateMetadata` for a site page: title and description from `meta.pages.<key>`. */
export function pageMetadata(key: PageKey, extra: Metadata = {}) {
  return async function generateMetadata(): Promise<Metadata> {
    const [t, locale] = await Promise.all([getTranslations("meta.pages"), getLocale()]);
    const title = t(`${key}.title`);
    const description = key === "admin" ? undefined : t(`${key}.description`);
    return { ...extra, title, ...(description ? { description } : {}), alternates: alternates(`/${key}`, locale) };
  };
}

/**
 * `generateMetadata` for a game page: "<Game> — Game Portal" and the game's catalog
 * description (`games.<id>.description`), on the page and its Open Graph card.
 */
export function gameMetadata(id: string, extra: Metadata = {}) {
  return async function generateMetadata(): Promise<Metadata> {
    const [t, locale] = await Promise.all([getTranslations(), getLocale()]);
    const title = t("meta.gameTitle", { game: getGameDisplayTitle(id) });
    const description = t(gameKey(id, "description"));
    return {
      ...extra,
      title,
      description,
      alternates: alternates(getGameById(id)?.route ?? `/games/${id}`, locale),
      openGraph: { title, description, type: "website" },
    };
  };
}
