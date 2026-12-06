"use client";

import { useEffect } from "react";
import "./globals.css";
import { StatusScreen, AlertIcon } from "@/components/shared/StatusScreen";
import { reportClientError } from "@/lib/reportClientError";

/**
 * Last-resort boundary: replaces the root layout when it fails itself, so it brings its own
 * document, styles and title (no Navbar, no metadata exports in a Client Component).
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  const digest =
    error instanceof Error && "digest" in error && typeof error.digest === "string" ? error.digest : undefined;

  useEffect(() => {
    console.error("[global error]", digest ?? "", error);
    reportClientError(error, digest);
  }, [error, digest]);

  return (
    <html lang="en" className="dark h-full">
      <body className="flex min-h-full flex-col bg-background text-foreground antialiased">
        <title>Something went wrong — Game Portal</title>
        <main className="flex flex-1 items-center">
          <StatusScreen
            code="Error"
            title="Game Portal hit a problem"
            message="The site could not load. Your saved scores and progress are safe. Try again in a moment."
            icon={<AlertIcon />}
            actions={[
              { label: "Try again", onClick: retry, primary: true },
              { label: "Reload home", href: "/" },
            ]}
            footnote={digest ? `Reference ${digest}` : undefined}
          />
        </main>
      </body>
    </html>
  );
}
