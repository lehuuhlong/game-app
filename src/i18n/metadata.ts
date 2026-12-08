import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getGameDisplayTitle } from "@/config/games";
import { gameKey } from "./gameText";

type PageKey = "games" | "leaderboard" | "daily" | "weekly" | "rewards" | "friends" | "watch" | "admin";

/** `generateMetadata` for a site page: title and description from `meta.pages.<key>`. */
export function pageMetadata(key: PageKey, extra: Metadata = {}) {
  return async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations("meta.pages");
    const title = t(`${key}.title`);
    const description = key === "admin" ? undefined : t(`${key}.description`);
    return { ...extra, title, ...(description ? { description } : {}) };
  };
}

/**
 * `generateMetadata` for a game page: "<Game> — Game Portal" and the game's catalog
 * description (`games.<id>.description`), on the page and its Open Graph card.
 */
export function gameMetadata(id: string, extra: Metadata = {}) {
  return async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations();
    const title = t("meta.gameTitle", { game: getGameDisplayTitle(id) });
    const description = t(gameKey(id, "description"));
    return {
      ...extra,
      title,
      description,
      openGraph: { title, description, type: "website" },
    };
  };
}
