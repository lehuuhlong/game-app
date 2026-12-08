import { pageMetadata } from "@/i18n/metadata";
import { WeeklyTournament } from "@/components/weekly/WeeklyTournament";

export const generateMetadata = pageMetadata("weekly");

export default function WeeklyPage() {
  return <WeeklyTournament />;
}
