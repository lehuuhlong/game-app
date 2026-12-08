import { pageMetadata } from "@/i18n/metadata";

export const generateMetadata = pageMetadata("admin", { robots: { index: false, follow: false } });

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
