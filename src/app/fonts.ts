import { Be_Vietnam_Pro, Geist_Mono, Mali } from "next/font/google";

// "Vở ô li" type: Mali is the hand-lettered display voice (headings, nav, stamps, scores),
// Be Vietnam Pro carries reading and UI text, Geist Mono stays inside the dark game screens.
// Only the Latin files are preloaded; Vietnamese and Latin Extended glyphs (usernames with
// diacritics) load on demand through their unicode ranges.

export const handFont = Mali({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-mali",
  display: "swap",
});

export const sansFont = Be_Vietnam_Pro({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-be-vietnam",
  display: "swap",
});

export const monoFont = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
  preload: false,
});
