import "./globals.css";
import { StatusScreen, LostIcon } from "@/components/shared/StatusScreen";

/**
 * 404 for requests outside the locale routing (paths the proxy skips, such as a missing file).
 * Pages under a locale use `[locale]/not-found.tsx`. Brings its own document: the root layout
 * only passes through.
 */
export default function RootNotFound() {
  return (
    <html lang="en" className="h-full">
      <body className="flex min-h-full flex-col bg-background text-foreground antialiased">
        <title>Page not found — Game Portal</title>
        <main className="flex flex-1 items-center">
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
        </main>
      </body>
    </html>
  );
}
