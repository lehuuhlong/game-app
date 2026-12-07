import type { Metadata, Viewport } from "next";
import { siteUrl } from "@/lib/siteUrl";
import "./globals.css";
import { handFont, monoFont, sansFont } from "./fonts";
import { Navbar, Footer } from "@/components/shared";
import { AuthProvider, AccountGuards } from "@/components/auth";
import { ProgressProvider } from "@/components/progress";
import { FriendsProvider, InviteFriendsChip } from "@/components/friends";
import { SeasonalProvider } from "@/components/seasonal";
import { Analytics } from "@vercel/analytics/next";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: "Game Portal — Play 2048, Caro & More",
  description:
    "A modern web game portal. Play classic puzzle games, compete on leaderboards, and challenge friends in real-time.",
  keywords: ["games", "2048", "caro", "gomoku", "online games", "multiplayer"],
  applicationName: "Game Portal",
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
  },
  openGraph: {
    type: "website",
    siteName: "Game Portal",
    locale: "en_US",
  },
  twitter: { card: "summary_large_image" },
  appleWebApp: { capable: true, title: "Game Portal", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#fbfbf7",
  colorScheme: "light",
};

// Flags WebKit (Safari, and every iOS browser) before first paint so CSS (`webkit:` variant)
// and client code can skip effects WebKit renders slowly. Chromium-based and Android UAs
// also say "AppleWebKit", so they are excluded by name; iOS Chrome/Edge/Firefox (CriOS,
// EdgiOS, FxiOS) run on WebKit and stay flagged.
const ENGINE_SCRIPT = `try{var u=navigator.userAgent;if(/AppleWebKit\\//.test(u)&&!/Android|(Chrome|Chromium|OPR|Edg)\\//.test(u))document.documentElement.setAttribute("data-engine","webkit")}catch(e){}`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${handFont.variable} ${sansFont.variable} ${monoFont.variable} h-full`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: ENGINE_SCRIPT }} />
      </head>
      <body id="top" className="min-h-full flex flex-col antialiased">
        <div className="margin-rule" aria-hidden="true" />
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-[100] focus:inline-flex focus:min-h-11 focus:items-center focus:rounded-[10px] focus:bg-cta focus:px-5 focus:text-sm focus:font-semibold focus:text-cta-foreground focus:shadow-lg"
        >
          Skip to main content
        </a>
        <AuthProvider>
          <SeasonalProvider>
            <ProgressProvider>
              <FriendsProvider>
                <Navbar />
                <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
                  {children}
                </main>
                <Footer />
                <AccountGuards />
                <InviteFriendsChip />
              </FriendsProvider>
            </ProgressProvider>
          </SeasonalProvider>
        </AuthProvider>
        <Analytics />
      </body>
    </html>
  );
}
