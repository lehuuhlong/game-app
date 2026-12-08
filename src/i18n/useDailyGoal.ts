import { useTranslations } from "next-intl";
import type { DailyGameRule } from "@/config/daily";

/** A Daily Challenge rule's goal line ("Highest score wins.") in the interface language. */
export function useDailyGoal() {
  const t = useTranslations("dailyGoals");
  return (rule: Pick<DailyGameRule, "id" | "goal">) => {
    const key = rule.id as "2048";
    return t.has(key) ? t(key) : rule.goal;
  };
}
