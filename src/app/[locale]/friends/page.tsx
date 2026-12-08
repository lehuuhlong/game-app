import { pageMetadata } from "@/i18n/metadata";
import { FriendsPage } from "@/components/friends/FriendsPage";

export const generateMetadata = pageMetadata("friends", { robots: { index: false } });

export default function Page() {
  return <FriendsPage />;
}
