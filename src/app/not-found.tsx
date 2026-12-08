import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { StatusScreen, LostIcon } from "@/components/shared/StatusScreen";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return {
    title: t("notFoundTitle"),
    robots: { index: false },
  };
}

export default async function NotFound() {
  const t = await getTranslations("status");
  return (
    <StatusScreen
      code="404"
      title={t("notFoundTitle")}
      message={t("notFoundMessage")}
      icon={<LostIcon />}
      actions={[
        { label: t("browseGames"), href: "/games", primary: true },
        { label: t("home"), href: "/" },
      ]}
    />
  );
}
