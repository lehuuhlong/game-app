import type { MetadataRoute } from 'next';
import { GAMES } from '@/config/games';
import { siteUrl } from '@/lib/siteUrl';
import { LOCALES, localizedPath } from '@/i18n/config';

/**
 * Public pages: the portal pages and every game, each listed once (the English URL) with its
 * translations as hreflang alternates. Player profiles are left to links.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const languages = (url: string) => {
    const path = url.slice(base.length) || '/';
    return Object.fromEntries(LOCALES.map((l) => [l, `${base}${localizedPath(path, l)}`]));
  };
  const pages: MetadataRoute.Sitemap = [
    { url: `${base}/`, changeFrequency: 'daily', priority: 1 },
    { url: `${base}/games`, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${base}/leaderboard`, changeFrequency: 'hourly', priority: 0.7 },
    { url: `${base}/daily`, changeFrequency: 'daily', priority: 0.7 },
    { url: `${base}/weekly`, changeFrequency: 'daily', priority: 0.6 },
    { url: `${base}/watch`, changeFrequency: 'hourly', priority: 0.5 },
  ];
  for (const game of GAMES) {
    pages.push({
      url: `${base}${game.route}`,
      lastModified: game.releasedAt ? new Date(`${game.releasedAt}T00:00:00Z`) : undefined,
      changeFrequency: 'monthly',
      priority: 0.8,
    });
  }
  return pages.map((page) => ({ ...page, alternates: { languages: languages(page.url) } }));
}
