import type { Metadata } from "next";
import { FriendsPage } from "@/components/friends/FriendsPage";

export const metadata: Metadata = {
  title: "Friends — Game Portal",
  description: "Your friends on Game Portal: who is online, what they play, and invitations to your rooms.",
  robots: { index: false },
};

export default function Page() {
  return <FriendsPage />;
}
