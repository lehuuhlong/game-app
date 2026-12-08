import { pageMetadata } from "@/i18n/metadata";
import { LiveMatches } from "@/components/spectate/LiveMatches";

export const generateMetadata = pageMetadata("watch");

export default function WatchPage() {
  return <LiveMatches />;
}
