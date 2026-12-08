import { useTranslations } from "next-intl";
import type { GameInfo } from "@/config/games";
import type messages from "./messages/en.json";

type GameId = keyof (typeof messages)["games"];
type GameField = "description";

/** The message key of a registry game's text (`games.<id>.<field>`). */
export function gameKey(id: string, field: GameField) {
  return `games.${id as GameId}.${field}` as const;
}

/**
 * A game's catalog description in the interface language. The registry keeps the English
 * copy; `games.<id>.description` in the message files carries it per language.
 */
export function useGameDescription() {
  const t = useTranslations();
  return (game: Pick<GameInfo, "id" | "description">) =>
    t.has(gameKey(game.id, "description")) ? t(gameKey(game.id, "description")) : game.description;
}

/** "Solo", "2 players", "2–4 players" in the interface language. */
export function usePlayersText() {
  const t = useTranslations("players");
  return (min: number, max: number) => {
    if (max <= 1) return t("solo");
    return min === max ? t("exact", { count: max }) : t("range", { min, max });
  };
}

/** "3–10m" (the duration tables) in the interface language. */
export function useDurationText() {
  const t = useTranslations("players");
  return (label: string) => t("minutes", { value: label.replace(/m$/, "") });
}
