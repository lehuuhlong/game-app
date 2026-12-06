import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Leaderboards — Game Portal",
  description: "Top scores, fastest times and online duel records for every game on Game Portal.",
};

export default function LeaderboardLayout({ children }: { children: React.ReactNode }) {
  return children;
}
