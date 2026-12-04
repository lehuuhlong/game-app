'use client';

import { useEffect, type RefObject } from 'react';

function setPaused(el: HTMLElement, paused: boolean) {
  el.querySelectorAll('svg').forEach((svg) => {
    if (paused) svg.pauseAnimations();
    else svg.unpauseAnimations();
  });
}

/**
 * Pauses or resumes the SMIL animations of every SVG inside `ref`. Preview graphics
 * animate with `<animate*>` elements, which CSS `prefers-reduced-motion` cannot stop and
 * which keep repainting offscreen (WebKit does not throttle them), so callers pause the
 * ones nobody is looking at. Unpaused art also holds still while it is scrolled out of view.
 */
export function usePausedSvg(ref: RefObject<HTMLElement | null>, paused: boolean) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (paused || typeof IntersectionObserver === 'undefined') {
      setPaused(el, paused);
      return;
    }
    const io = new IntersectionObserver(([entry]) => setPaused(el, !entry.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, [ref, paused]);
}
