import type { Metadata } from "next";
import { StatusScreen, LostIcon } from "@/components/shared/StatusScreen";

export const metadata: Metadata = {
  title: "Page not found — Game Portal",
  robots: { index: false },
};

export default function NotFound() {
  return (
    <StatusScreen
      code="404"
      title="This page does not exist"
      message="The link may be old or mistyped. Every game is one click away from the catalog."
      icon={<LostIcon />}
      actions={[
        { label: "Browse games", href: "/games", primary: true },
        { label: "Home", href: "/" },
      ]}
    />
  );
}
