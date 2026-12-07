'use client';

import React, { useEffect, useRef, type ReactNode } from 'react';
import Lenis from 'lenis';

interface SmoothScrollProps {
  children: ReactNode;
}

/**
 * Global adaptive smooth scroll wrapper powered by Lenis.
 * Automatically bypassed on touch devices, Safari (WebKit) or reduced-motion preferences
 * to achieve 0% JS overhead and silky native hardware momentum scrolling.
 */
export function SmoothScroll({ children }: SmoothScrollProps) {
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const isTouch = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Safari's own trackpad momentum is already smooth; a JS scroll loop on top of it
    // fights the native inertia and repaints every frame, which reads as stutter.
    const isWebKit = document.documentElement.dataset.engine === 'webkit';

    if (isTouch || prefersReducedMotion || isWebKit) return;

    // Initialize lightweight Lenis smooth scroll engine
    const lenis = new Lenis({
      // <html> is fixed to the viewport height (h-full), so its ResizeObserver never fires
      // when the page grows; measure <body> so late content (data, fonts) extends the scroll limit.
      content: document.body,
      duration: 1.0,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 0.9,
      // Lenis drives its own frame loop only while a scroll animates and idles otherwise;
      // a permanent rAF loop kept the main thread producing frames on an idle page.
      autoRaf: true,
      prevent: (node) => {
        return (
          document.body.style.overflow === 'hidden' ||
          Boolean(node?.closest?.('[data-lenis-prevent]'))
        );
      },
    });

    lenisRef.current = lenis;

    const handleStop = () => lenis.stop();
    const handleStart = () => lenis.start();

    window.addEventListener('lenis:stop', handleStop);
    window.addEventListener('lenis:start', handleStart);

    return () => {
      window.removeEventListener('lenis:stop', handleStop);
      window.removeEventListener('lenis:start', handleStart);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  return <>{children}</>;
}

export default SmoothScroll;
