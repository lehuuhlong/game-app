import type { Metadata } from "next";
import { pageMetadata } from "@/i18n/metadata";

/** Metadata for the /games catalog; every game page sets its own title and description. */
export const generateMetadata = pageMetadata("games");

export default function GamesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
