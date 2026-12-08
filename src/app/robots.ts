import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/siteUrl';
import { LOCALES, localizedPath } from '@/i18n/config';

/** Private pages, in every language's URL. */
const PRIVATE = ['/admin', '/rewards'].flatMap((path) => LOCALES.map((l) => localizedPath(path, l)));

export default function robots(): MetadataRoute.Robots {
  const base = siteUrl();
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/api/', ...PRIVATE] }],
    sitemap: `${base}/sitemap.xml`,
  };
}
