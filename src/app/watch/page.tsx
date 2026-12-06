import type { Metadata } from "next";
import { LiveMatches } from "@/components/spectate/LiveMatches";

export const metadata: Metadata = {
  title: "Live matches — Game Portal",
  description: "Watch online Caro, Chess and Word Chain matches live, move by move.",
};

export default function WatchPage() {
  return <LiveMatches />;
}
