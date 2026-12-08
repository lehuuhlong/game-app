import { useTranslations } from "next-intl";
import { getGameDisplayTitle } from "@/config/games";
import type { QuestKind } from "@/config/progression/quests";

/**
 * A quest's line in the interface language, built from its kind, target and game (the
 * server's `description` stays the English copy for logs and toasts).
 */
export function useQuestText() {
  const t = useTranslations("quests");
  return (q: { kind: QuestKind | string; target: number; game?: string | null }, fallback = "") => {
    const game = q.game ? getGameDisplayTitle(q.game) : "";
    const count = q.target;
    switch (q.kind) {
      case "plays":
        return t("plays", { count });
      case "plays_game":
        return t("playsGame", { count, game });
      case "score":
        return t("score", { count, game });
      case "distinct":
        return t("distinct", { count });
      case "wins":
        return game ? t("winsGame", { game }) : t("wins", { count });
      case "minutes":
        return t("minutes", { count });
      case "daily_quests":
        return t("dailyQuests", { count });
      case "checkins":
        return t("checkins", { count });
      default:
        return fallback;
    }
  };
}
