'use client';

import { useEffect, type RefObject } from 'react';

/**
 * Pauses or resumes the SMIL animations of every SVG inside `ref`. Preview graphics
 * animate with `<animate*>` elements, which CSS `prefers-reduced-motion` cannot stop and
 * which keep repainting offscreen, so callers pause the ones nobody is looking at.
 */
export function usePausedSvg(ref: RefObject<HTMLElement | null>, paused: boolean) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.querySelectorAll('svg').forEach((svg) => {
      if (paused) svg.pauseAnimations();
      else svg.unpauseAnimations();
    });
  }, [ref, paused]);
}
