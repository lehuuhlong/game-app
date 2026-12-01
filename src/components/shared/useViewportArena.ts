"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

export interface UseViewportArenaOptions {
  /** Maximum CSS width of the arena in px (default 480). */
  maxWidth?: number;
  /** Minimum CSS width of the arena in px (default 240). */
  minWidth?: number;
  /** Ratio of height / width (default 1). */
  aspectRatio?: number;
  /** Vertical chrome to subtract on sm+ screens (default 280). */
  desktopChromePx?: number;
  /** Optional vertical chrome to subtract on mobile screens (<640px). When set, caps mobile height via visualViewport/window. */
  mobileChromePx?: number;
  /** Whether mobile (<640px) should also cap height against visualViewport (default false unless mobileChromePx is given). */
  fitMobileHeight?: boolean;
  /** Horizontal px to subtract from container.clientWidth (e.g. border width 2). */
  paddingX?: number;
  /** Maximum devicePixelRatio cap (default 2). */
  maxDpr?: number;
}

export interface ViewportArenaMetrics {
  containerRef: RefObject<HTMLDivElement | null>;
  width: number;
  height: number;
  dpr: number;
  isMobile: boolean;
}

/**
 * Fits a responsive game board or canvas container cleanly within both its parent width
 * and the visible viewport height (including mobile `visualViewport`), returning HiDPI `dpr`.
 */
export function useViewportArena({
  maxWidth = 480,
  minWidth = 240,
  aspectRatio = 1,
  desktopChromePx = 280,
  mobileChromePx,
  fitMobileHeight = false,
  paddingX = 0,
  maxDpr = 2,
}: UseViewportArenaOptions = {}): ViewportArenaMetrics {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [metrics, setMetrics] = useState<{
    width: number;
    height: number;
    dpr: number;
    isMobile: boolean;
  }>(() => ({
    width: maxWidth,
    height: Math.round(maxWidth * aspectRatio),
    dpr: 1,
    isMobile: false,
  }));

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const desktopMedia = window.matchMedia("(min-width: 640px)");

    const fit = () => {
      const isMobile = !desktopMedia.matches;
      const dpr = Math.min(maxDpr, Math.max(1, window.devicePixelRatio || 1));
      const viewportHeight =
        window.visualViewport?.height ?? window.innerHeight;

      let width = Math.min(maxWidth, Math.floor(el.clientWidth) - paddingX);

      if (!isMobile) {
        const maxByHeight = Math.floor(
          (viewportHeight - desktopChromePx) / aspectRatio,
        );
        width = Math.min(width, maxByHeight);
      } else if (fitMobileHeight || mobileChromePx !== undefined) {
        const chrome = mobileChromePx ?? 240;
        const maxByHeight = Math.floor(
          (viewportHeight - chrome) / aspectRatio,
        );
        width = Math.min(width, maxByHeight);
      }

      const clampedWidth = Math.max(minWidth, width);
      const height = Math.round(clampedWidth * aspectRatio);

      setMetrics((prev) =>
        prev.width === clampedWidth &&
        prev.height === height &&
        prev.dpr === dpr &&
        prev.isMobile === isMobile
          ? prev
          : { width: clampedWidth, height, dpr, isMobile },
      );
    };

    fit();

    const ro = new ResizeObserver(fit);
    ro.observe(el);
    window.addEventListener("resize", fit);
    const vv = window.visualViewport;
    vv?.addEventListener("resize", fit);

    return () => {
      ro.disconnect();
      window.removeEventListener("resize", fit);
      vv?.removeEventListener("resize", fit);
    };
  }, [
    maxWidth,
    minWidth,
    aspectRatio,
    desktopChromePx,
    mobileChromePx,
    fitMobileHeight,
    paddingX,
    maxDpr,
  ]);

  return {
    containerRef,
    width: metrics.width,
    height: metrics.height,
    dpr: metrics.dpr,
    isMobile: metrics.isMobile,
  };
}
