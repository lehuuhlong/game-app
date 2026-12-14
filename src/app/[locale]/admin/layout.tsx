import { pageMetadata } from "@/i18n/metadata";
import { ScopedMessages } from "@/i18n/ScopedMessages";

export const generateMetadata = pageMetadata("admin", { robots: { index: false, follow: false } });

export default async function AdminLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return (
    <ScopedMessages locale={locale} namespaces={["admin"]}>
      {children}
    </ScopedMessages>
  );
}
