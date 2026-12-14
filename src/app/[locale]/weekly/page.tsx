import { pageMetadata } from "@/i18n/metadata";
import { WeeklyTournament } from "@/components/weekly/WeeklyTournament";
import { DAILY_GAME_IDS } from "@/config/daily";
import { ScopedMessages } from "@/i18n/ScopedMessages";

export const generateMetadata = pageMetadata("weekly");

/** Daily games read play.<id>: the catalogs come from DAILY_GAMES, not a copied list. */
export default async function WeeklyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return (
    <ScopedMessages locale={locale} games={DAILY_GAME_IDS}>
      <WeeklyTournament />
    </ScopedMessages>
  );
}
