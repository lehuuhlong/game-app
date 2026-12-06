import type { MetadataRoute } from 'next';

/** Install-to-home-screen metadata. No service worker: every game needs the network for scores. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Game Portal',
    short_name: 'Game Portal',
    description: 'Browser puzzle, arcade and real-time online duel games. No download.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'any',
    background_color: '#050a18',
    theme_color: '#050a18',
    categories: ['games', 'entertainment'],
    icons: [
      { src: '/icon.svg', type: 'image/svg+xml', sizes: 'any', purpose: 'any' },
      { src: '/apple-icon.png', type: 'image/png', sizes: '180x180' },
    ],
  };
}
