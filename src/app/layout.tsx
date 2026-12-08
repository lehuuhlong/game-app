/**
 * The document lives in `[locale]/layout.tsx` (its `<html lang>` follows the URL's language);
 * this root layout only passes through, as next-intl's locale routing expects.
 */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
