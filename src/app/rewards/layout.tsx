import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Rewards — Game Portal",
  description: "Daily check-in, daily and weekly quests, achievements, the season pass, seasonal events and the cosmetics shop.",
};

export default function RewardsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
