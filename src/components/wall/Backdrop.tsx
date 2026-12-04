'use client';

import { useRef } from 'react';
import { GameVisualGraphic } from '@/components/landing/GameVisualGraphic';
import { usePausedSvg } from '@/components/landing/observatory/usePausedSvg';

// Where each art patch sits behind the page head (percent of the backdrop box).
const SPOTS = [
  'left-[-6%] top-[-10%] h-[70%] w-[46%]',
  'left-[34%] top-[4%] h-[62%] w-[40%]',
  'right-[-8%] top-[-6%] h-[72%] w-[44%]',
];

/**
 * Ambient backdrop for the glass cards: the real game art, held still, blown up and
 * blurred into soft colour behind the top of the page. It fades out downward and never
 * takes pointer events or focus. WebKit skips it: a 70px filter over large SVG art (some with
 * their own SVG blur filters) stalls Safari for the first paint of every wall page.
 */
export function WallBackdrop({ ids }: { ids: string[] }) {
  const ref = useRef<HTMLDivElement | null>(null);
  usePausedSvg(ref, true);
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[900px] overflow-hidden [mask-image:linear-gradient(to_bottom,#000_35%,transparent)] webkit:hidden"
    >
      {ids.slice(0, SPOTS.length).map((id, i) => (
        <div key={`${id}-${i}`} className={`absolute ${SPOTS[i]} opacity-[0.38] blur-[70px] saturate-150 transition-opacity duration-700`}>
          <GameVisualGraphic id={id} />
        </div>
      ))}
    </div>
  );
}
