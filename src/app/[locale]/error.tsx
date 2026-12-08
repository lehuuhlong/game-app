"use client";

import { useEffect } from "react";
import { useLocale, useTranslations } from "next-intl";
import { localizedPath } from "@/i18n/config";
import { StatusScreen, AlertIcon } from "@/components/shared/StatusScreen";
import { reportClientError } from "@/lib/reportClientError";

/** Error boundary for every page below the root layout (the Navbar and Footer stay usable). */
export default function RouteError({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useTranslations("status");
  const locale = useLocale();
  // Server errors reach the client without their message; the digest matches the server log line.
  const digest =
    error instanceof Error && "digest" in error && typeof error.digest === "string" ? error.digest : undefined;

  useEffect(() => {
    console.error("[page error]", digest ?? "", error);
    reportClientError(error, digest);
  }, [error, digest]);

  return (
    <StatusScreen
      code={t("errorCode")}
      title={t("errorTitle")}
      message={t("errorMessage")}
      icon={<AlertIcon />}
      actions={[
        { label: t("tryAgain"), onClick: retry, primary: true },
        { label: t("browseGames"), href: localizedPath("/games", locale) },
      ]}
      footnote={digest ? t("reference", { digest }) : undefined}
    />
  );
}
