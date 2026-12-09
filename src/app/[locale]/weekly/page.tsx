import { pageMetadata } from "@/i18n/metadata";
import { WeeklyTournament } from "@/components/weekly/WeeklyTournament";
import { ScopedMessages } from "@/i18n/ScopedMessages";

export const generateMetadata = pageMetadata("weekly");

/** The games weekly runs can play (`DAILY_GAME_COMPONENTS`); their screens read `play.<id>`. */
const GAMES = ["2048", "line98", "sudoku", "nonogram", "minesweeper", "wordle", "latticeburst", "blockdrop"];

export default async function WeeklyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return (
    <ScopedMessages locale={locale} games={GAMES}>
      <WeeklyTournament />
    </ScopedMessages>
  );
}
