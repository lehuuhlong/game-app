import { achievementById } from "@/lib/progression/achievementRules";
import { getLocale, getTranslations } from "next-intl/server";
import { progressText, type LooseTranslator, type ProgressText } from "./progressText";

/** Server side of `progressText`: the request's interface language (cookie / Accept-Language). */
export async function getProgressText(): Promise<ProgressText> {
  const [t, locale] = await Promise.all([getTranslations(), getLocale()]);
  return progressText(t as unknown as LooseTranslator, locale, achievementById);
}
