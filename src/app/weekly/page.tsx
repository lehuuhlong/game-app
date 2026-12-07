import type { Metadata } from "next";
import { WeeklyTournament } from "@/components/weekly/WeeklyTournament";

export const metadata: Metadata = {
  title: "Weekly Tournament — Game Portal",
  description:
    "One game a week, the same boards for everyone and five ranked attempts. Your best replay-verified result ranks you, and the whole board earns prizes when the week closes.",
};

export default function WeeklyPage() {
  return <WeeklyTournament />;
}
