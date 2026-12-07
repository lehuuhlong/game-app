/**
 * Hand-drawn marks for the notebook pages: arrows, tallies, ticks and underlines. Every
 * stroke uses pathLength=1 so `.ink-draw` (globals.css) can draw it on; they rest fully
 * drawn, and reduced motion shows them drawn at once.
 */

type Doodle = { className?: string; delay?: number; draw?: boolean };

const ink = (draw: boolean | undefined, delay: number | undefined) => ({
  pathLength: 1,
  className: draw === false ? undefined : "ink-draw",
  style: delay ? ({ ["--draw-delay" as string]: `${delay}s` } as React.CSSProperties) : undefined,
});

/** A curved arrow, drawn from the tail (top left) to the head (bottom right). */
export function CurlyArrow({ className = "", delay, draw }: Doodle) {
  return (
    <svg viewBox="0 0 120 70" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d="M4 10c22-8 46-6 58 8 10 12 2 26-10 22-10-4-4-20 12-22 20-2 36 12 48 26" {...ink(draw, delay)} />
      <path d="M104 34c2 4 4 9 8 11-5 1-10 0-14-1" {...ink(draw, (delay ?? 0) + 0.35)} />
    </svg>
  );
}

/** A short straight-ish arrow pointing right. */
export function PenArrow({ className = "", delay, draw }: Doodle) {
  return (
    <svg viewBox="0 0 48 20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d="M2 11c12-2 26-1.5 40-1" {...ink(draw, delay)} />
      <path d="M34 3.5c3 2.5 6 4.6 9 6.3-3.4 1.8-6.4 4-9 6.6" {...ink(draw, (delay ?? 0) + 0.2)} />
    </svg>
  );
}

/** Wavy underline for a word or a heading. */
export function Squiggle({ className = "", delay, draw }: Doodle) {
  return (
    <svg viewBox="0 0 200 14" preserveAspectRatio="none" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true" className={className}>
      <path d="M3 8c16-6 28 5 44 0s30-6 46 0 30 5 46 0 30-5 58 1" {...ink(draw, delay)} />
    </svg>
  );
}

/** A tick, the teacher's "correct". */
export function Tick({ className = "", delay, draw }: Doodle) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d="M4 13.5c2.2 1.8 4 3.8 5.4 6 3-6.4 6.8-11.6 11-15.5" {...ink(draw, delay)} />
    </svg>
  );
}

/** A hand-drawn star, for favourites and records. */
export function DoodleStar({ className = "", delay, draw }: Doodle) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d="M12 2.8c1 2.6 1.9 4.9 2.9 6.6 2.2.2 4.6.3 6.4.6-1.7 1.5-3.5 3.1-4.9 4.4.4 2.3 1 4.6 1.4 6.6-2-1.2-4-2.6-5.8-3.6-1.9 1.1-4 2.4-6 3.5.5-2.2 1.1-4.4 1.6-6.4-1.6-1.4-3.4-2.9-5-4.4 2.1-.3 4.4-.5 6.5-.7.9-2.2 1.9-4.5 2.9-6.6Z" {...ink(draw, delay)} />
    </svg>
  );
}

/**
 * Tally marks for a count: groups of four strokes crossed by a fifth, capped so a busy
 * evening still fits; the exact number is always printed next to it by the caller.
 */
export function Tally({ count, max = 25, className = "" }: { count: number; max?: number; className?: string }) {
  const shown = Math.max(0, Math.min(count, max));
  const groups = Math.ceil(shown / 5);
  const width = Math.max(groups, 1) * 30;
  return (
    <svg viewBox={`0 0 ${width} 28`} width={width} height={28} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true" className={className}>
      {Array.from({ length: groups }, (_, g) => {
        const inGroup = Math.min(5, shown - g * 5);
        const x0 = g * 30 + 3;
        return (
          <g key={g}>
            {Array.from({ length: Math.min(inGroup, 4) }, (_, i) => (
              <path
                key={i}
                d={`M${x0 + i * 5.5 + (i % 2 ? 0.6 : 0)} ${4 + (i % 2)}c.3 6 .1 12-.2 ${19 - (i % 3)}`}
                pathLength={1}
                className="ink-draw"
                style={{ ["--draw-delay" as string]: `${(g * 5 + i) * 0.05}s`, ["--draw-dur" as string]: "0.18s" } as React.CSSProperties}
              />
            ))}
            {inGroup === 5 && (
              <path
                d={`M${x0 - 3} 20c7-3.6 15-8.4 23-12.6`}
                pathLength={1}
                className="ink-draw"
                style={{ ["--draw-delay" as string]: `${(g * 5 + 4) * 0.05}s`, ["--draw-dur" as string]: "0.2s" } as React.CSSProperties}
              />
            )}
          </g>
        );
      })}
    </svg>
  );
}

/** A red-pen circle around something important (absolutely positioned by the caller). */
export function PenCircle({ className = "", delay, draw }: Doodle) {
  return (
    <svg viewBox="0 0 120 60" preserveAspectRatio="none" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true" className={className}>
      <path d="M70 5C40 2 8 10 5 30c-2 18 28 26 60 25 30-1 52-10 50-28C113 10 86 3 52 6" {...ink(draw, delay)} />
    </svg>
  );
}
