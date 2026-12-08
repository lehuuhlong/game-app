import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { localizedPath } from "@/i18n/config";
import { StatusScreen, LostIcon } from "@/components/shared/StatusScreen";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return {
    title: t("notFoundTitle"),
    robots: { index: false },
  };
}

export default async function NotFound() {
  const [t, locale] = await Promise.all([getTranslations("status"), getLocale()]);
  return (
    <StatusScreen
      code="404"
      title={t("notFoundTitle")}
      message={t("notFoundMessage")}
      icon={<LostIcon />}
      actions={[
        { label: t("browseGames"), href: localizedPath("/games", locale), primary: true },
        { label: t("home"), href: localizedPath("/", locale) },
      ]}
    />
  );
}
