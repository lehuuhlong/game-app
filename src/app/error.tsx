"use client";

import { useEffect } from "react";
import { StatusScreen, AlertIcon } from "@/components/shared/StatusScreen";
import { reportClientError } from "@/lib/reportClientError";

/** Error boundary for every page below the root layout (the Navbar and Footer stay usable). */
export default function RouteError({ error, retry }: { error: unknown; retry: () => void }) {
  // Server errors reach the client without their message; the digest matches the server log line.
  const digest =
    error instanceof Error && "digest" in error && typeof error.digest === "string" ? error.digest : undefined;

  useEffect(() => {
    console.error("[page error]", digest ?? "", error);
    reportClientError(error, digest);
  }, [error, digest]);

  return (
    <StatusScreen
      code="Error"
      title="Something went wrong"
      message="This page stopped working. Your saved scores and progress are safe. Try again, or head back to the catalog."
      icon={<AlertIcon />}
      actions={[
        { label: "Try again", onClick: retry, primary: true },
        { label: "Browse games", href: "/games" },
      ]}
      footnote={digest ? `Reference ${digest}` : undefined}
    />
  );
}
