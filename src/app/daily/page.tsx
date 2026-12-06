import type { Metadata } from "next";
import { DailyChallenge } from "@/components/daily/DailyChallenge";

export const metadata: Metadata = {
  title: "Daily Challenge — Game Portal",
  description:
    "One shared board a day: everyone plays the same puzzle or score run once, and the day's board ranks the replay-verified results. Keep a streak for bonus coins.",
};

export default function DailyPage() {
  return <DailyChallenge />;
}
