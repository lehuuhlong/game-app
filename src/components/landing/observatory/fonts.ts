import { Saira } from 'next/font/google';

// Expanded, ultra-thin display voice for the landing page instrument panels.
export const displayFont = Saira({
  subsets: ['latin'],
  axes: ['wdth'],
  variable: '--font-display',
  display: 'swap',
});
