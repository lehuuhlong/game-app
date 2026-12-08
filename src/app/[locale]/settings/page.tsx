import { pageMetadata } from "@/i18n/metadata";
import { SettingsPage } from "@/components/settings/SettingsPage";

export const generateMetadata = pageMetadata("settings", { robots: { index: false } });

export default function Page() {
  return <SettingsPage />;
}
