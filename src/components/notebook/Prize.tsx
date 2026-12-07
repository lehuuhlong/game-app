import { useId } from 'react';

const INK = '#26379a';
const PEN = '#cf2f46';
const PAPER = '#fffef9';

/** Colored-pencil tones of the three podium places: a light fill and the deeper shade it is
 *  hatched with. The podium steps and avatar rings use the same pair. */
export const PLACE_TONES: Record<number, { fill: string; deep: string }> = {
  1: { fill: '#ffe48a', deep: '#d9a21c' },
  2: { fill: '#e6e9ef', deep: '#8c95a5' },
  3: { fill: '#f7cba8', deep: '#c0703c' },
};

const HAND = { fontFamily: 'var(--font-mali), "Comic Sans MS", cursive', fontWeight: 700 } as const;

/** The champion's cup: ink outline, pencil fill shaded on one side, a paper star and the
 *  place written on the plinth. */
function Trophy({ className }: { className: string }) {
  const tone = PLACE_TONES[1];
  const clip = `cup-${useId().replace(/:/g, '')}`;
  const bowl =
    'M15 11C23 10.2 41 10.4 49 11.2 49.6 18 49.4 24 48 28.5 45.6 37 39.4 42.6 32 42.8 24.4 42.6 18.2 36.8 16 28.6 14.6 23.8 14.4 17.6 15 11Z';
  return (
    <svg viewBox="0 0 64 74" className={className} aria-hidden="true" fill="none" stroke={INK} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <defs>
        <clipPath id={clip}>
          <path d={bowl} />
        </clipPath>
      </defs>
      {/* Sparkles */}
      <g stroke={PEN} strokeWidth={1.8}>
        <path d="M8.5 7.5 4 3M6 12 1 11.6M12.6 4 11.8 0" />
        <path d="M55.5 7.5 60 3M58 12 63 11.6M51.4 4 52.2 0" />
      </g>
      {/* Handles */}
      <path d="M15.6 15.5C9.5 14.6 6.8 17.6 7.6 22 8.6 27.2 12.6 30.6 18 31.6" />
      <path d="M48.4 15.5C54.5 14.6 57.2 17.6 56.4 22 55.4 27.2 51.4 30.6 46 31.6" />
      {/* Bowl, shaded on the right */}
      <path d={bowl} fill={tone.fill} />
      <g clipPath={`url(#${clip})`} stroke={tone.deep} strokeWidth={1.3}>
        <path d="M36 46 42 8M39.5 46 45.5 8M43 46 49 8M46.5 46 52.5 8" />
      </g>
      <path d={bowl} />
      <path d="M13.5 11.4C25 9.4 39 9.4 50.5 11.2" strokeWidth={2.6} />
      {/* Shine and star */}
      <path d="M20 16C19.6 22 20.6 27 23 31" stroke={PAPER} strokeWidth={2.2} />
      <path d="M32 18.8 33.59 22.82 37.9 23.08 34.57 25.83 35.64 30.02 32 27.7 28.36 30.02 29.43 25.83 26.1 23.08 30.41 22.82Z" fill={PAPER} strokeWidth={1.4} />
      {/* Stem, collar and plinth */}
      <path d="M29 42.6C29.4 45.4 29.2 48.4 27.6 51H36.4C34.8 48.4 34.6 45.4 35 42.6" fill={tone.fill} />
      <path d="M25 51.2C29.6 50.8 34.4 50.8 39 51.2V55.2C34.4 55.6 29.6 55.6 25 55.2Z" fill={tone.fill} />
      <path d="M19 55.4C27 55 37 55 45 55.4L46.2 69.4C36.6 70 27.4 70 17.8 69.4Z" fill={tone.fill} />
      <text x="32" y="66.4" textAnchor="middle" fontSize="11" fill={PEN} stroke="none" style={HAND}>
        1
      </text>
    </svg>
  );
}

/** A medal on a crossed ribbon, its place written in the middle. */
function Medal({ place, className }: { place: number; className: string }) {
  const tone = PLACE_TONES[place] ?? PLACE_TONES[2];
  const clip = `medal-${useId().replace(/:/g, '')}`;
  const disc = 'M24 28C32.6 27.8 39.2 34.6 39 43.2 38.8 51.6 32 58.2 23.8 58 15.6 57.8 9 51.2 9 43 9 34.6 15.8 28.2 24 28Z';
  return (
    <svg viewBox="0 0 48 60" className={className} aria-hidden="true" fill="none" stroke={INK} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <defs>
        <clipPath id={clip}>
          <path d={disc} />
        </clipPath>
      </defs>
      <path d="M29 1.5H38.5L28.5 29 20.5 26.5Z" fill="#f4b9c7" />
      <path d="M9.5 1.5H19L27.5 26.5 19.5 29Z" fill="#a9c9ef" />
      <path d={disc} fill={tone.fill} />
      <g clipPath={`url(#${clip})`} stroke={tone.deep} strokeWidth={1.2}>
        <path d="M28 60 35 28M31.5 60 38.5 28M35 60 42 28M38.5 60 45.5 28" />
      </g>
      <path d={disc} />
      <circle cx="24" cy="43" r="10.5" strokeWidth={1} strokeDasharray="2 2.6" opacity={0.55} />
      <text x="24" y="48.4" textAnchor="middle" fontSize="14" fill={INK} stroke="none" style={HAND}>
        {place}
      </text>
    </svg>
  );
}

/** The prize doodle for a podium place: the cup for the champion, medals for 2nd and 3rd. */
export function PrizeDoodle({ place, className = '' }: { place: number; className?: string }) {
  return place === 1 ? <Trophy className={className} /> : <Medal place={place} className={className} />;
}
