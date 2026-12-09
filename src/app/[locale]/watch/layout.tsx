import { ScopedMessages } from "@/i18n/ScopedMessages";

/** The spectator view draws the Caro and Chess boards, which read their `play.<game>` copy. */
export default async function WatchLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return (
    <ScopedMessages locale={locale} games={["caro", "chess"]}>
      {children}
    </ScopedMessages>
  );
}
