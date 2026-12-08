import { pageMetadata } from "@/i18n/metadata";
import { DailyChallenge } from "@/components/daily/DailyChallenge";

export const generateMetadata = pageMetadata("daily");

export default function DailyPage() {
  return <DailyChallenge />;
}
