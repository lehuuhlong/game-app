import { pageMetadata } from "@/i18n/metadata";
import { DailyChallenge } from "@/components/daily/DailyChallenge";
import { ScopedMessages } from "@/i18n/ScopedMessages";

export const generateMetadata = pageMetadata("daily");

/** The games daily runs can play (`DAILY_GAME_COMPONENTS`); their screens read `play.<id>`. */
const GAMES = ["2048", "line98", "sudoku", "nonogram", "minesweeper", "wordle", "latticeburst", "blockdrop"];

export default async function DailyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return (
    <ScopedMessages locale={locale} games={GAMES}>
      <DailyChallenge />
    </ScopedMessages>
  );
}
