import type { Metadata } from "next";

/** Metadata for the /games catalog; every game page sets its own title and description. */
export const metadata: Metadata = {
  title: "All games — Game Portal",
  description: "Browse every Game Portal game: puzzles, arcade, word games and real-time online duels.",
};

export default function GamesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
