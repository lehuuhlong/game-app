import { Saira } from 'next/font/google';

// Expanded, ultra-thin display voice for the landing page instrument panels.
export const displayFont = Saira({
  // Vietnamese and Latin Extended cover usernames with diacritics (e.g. "Vô danh tiểu tốt").
  subsets: ['latin', 'latin-ext', 'vietnamese'],
  axes: ['wdth'],
  variable: '--font-display',
  display: 'swap',
});
