import type { Metadata, Viewport } from "next";
import { siteUrl } from "@/lib/siteUrl";
import "../globals.css";
import { handFont, monoFont, sansFont } from "../fonts";
import { Navbar, Footer } from "@/components/shared";
import { AuthProvider, AccountGuards } from "@/components/auth";
import { ProgressProvider } from "@/components/progress";
import { FriendsProvider, InviteFriendsChip } from "@/components/friends";
import { SeasonalProvider } from "@/components/seasonal";
import { Analytics } from "@vercel/analytics/next";
import { NextIntlClientProvider } from "next-intl";
import { hasLocale } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { OG_LOCALES } from "@/i18n/config";
import { routing } from "@/i18n/routing";
import { alternates } from "@/i18n/metadata";
import { ROUTE_SCOPED_NAMESPACES } from "@/i18n/ScopedMessages";

type Params = Promise<{ locale: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale: requested } = await params;
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  const t = await getTranslations({ locale, namespace: "meta" });
  return {
    metadataBase: new URL(siteUrl()),
    title: t("siteTitle"),
    description: t("siteDescription"),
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
      locale: OG_LOCALES[locale],
    },
    alternates: alternates("/", locale),
    twitter: { card: "summary_large_image" },
    appleWebApp: { capable: true, title: "Game Portal", statusBarStyle: "default" },
  };
}

export const viewport: Viewport = {
  themeColor: "#fbfbf7",
  colorScheme: "light",
};

// Flags WebKit (Safari, and every iOS browser) before first paint so CSS (`webkit:` variant)
// and client code can skip effects WebKit renders slowly. Chromium-based and Android UAs
// also say "AppleWebKit", so they are excluded by name; iOS Chrome/Edge/Firefox (CriOS,
// EdgiOS, FxiOS) run on WebKit and stay flagged.
const ENGINE_SCRIPT = `try{var u=navigator.userAgent;if(/AppleWebKit\\//.test(u)&&!/Android|(Chrome|Chromium|OPR|Edg)\\//.test(u))document.documentElement.setAttribute("data-engine","webkit")}catch(e){}`;

export default async function RootLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Params;
}>) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("common");
  // Route-scoped namespaces (play.*, admin) are added by the routes that read them.
  const messages: Record<string, unknown> = { ...(await getMessages({ locale })) };
  for (const name of ROUTE_SCOPED_NAMESPACES) delete messages[name];
  return (
    <html
      lang={locale}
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
          {t("skipToContent")}
        </a>
        <NextIntlClientProvider messages={messages as never}>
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
        </NextIntlClientProvider>
        <Analytics />
      </body>
    </html>
  );
}
