/**
 * The site's public origin, for absolute URLs in metadata, the sitemap and robots.txt.
 *
 * `NEXT_PUBLIC_SITE_URL` (e.g. https://example.com) wins; on Vercel the production domain
 * (`VERCEL_PROJECT_PRODUCTION_URL`) and then the deployment URL are used; locally
 * http://localhost:3000. No trailing slash.
 */
export function siteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, '');
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  if (host) return `https://${host.replace(/\/+$/, '')}`;
  return 'http://localhost:3000';
}
