'use client';

import { useEffect, useRef, type RefObject } from 'react';
import { createOrbitRenderer, type OrbitGeometry, type OrbitOptions } from './orbitRenderer';
import type { OrbitWorkerMessage } from './orbit.worker';

interface OrbitCanvasProps {
  /** Element whose box defines the core position and scale. */
  anchorRef: RefObject<HTMLElement | null>;
  className?: string;
}

/**
 * Canvas accretion ring (orbitRenderer.ts). Drawn in a Web Worker on an OffscreenCanvas
 * where supported, so the animation never competes with clicks, navigation or scrolling;
 * otherwise on the main thread. Pauses offscreen and in hidden tabs, and renders a single
 * still frame under prefers-reduced-motion.
 */
export function OrbitCanvas({ anchorRef, className = '' }: OrbitCanvasProps) {
  const boxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const box = boxRef.current;
    const anchor = anchorRef.current;
    if (!box || !anchor) return;

    // A fresh canvas per effect run: control of a canvas transfers to a worker only once.
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.className = 'block h-full w-full';
    box.appendChild(canvas);

    const options: OrbitOptions = {
      reduced: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      small: window.matchMedia('(max-width: 640px)').matches,
    };

    let post: (msg: OrbitWorkerMessage) => void;
    let dispose: () => void;
    let worker: Worker | null = null;
    if (typeof canvas.transferControlToOffscreen === 'function' && typeof Worker !== 'undefined') {
      try {
        worker = new Worker(new URL('./orbit.worker.ts', import.meta.url), { type: 'module' });
      } catch {
        worker = null;
      }
    }
    if (worker) {
      const offscreen = canvas.transferControlToOffscreen();
      const w = worker;
      w.postMessage({ type: 'init', canvas: offscreen, options } satisfies OrbitWorkerMessage, [offscreen]);
      post = (msg) => w.postMessage(msg);
      dispose = () => w.terminate();
    } else {
      const renderer = createOrbitRenderer(canvas, options);
      if (!renderer) {
        canvas.remove();
        return;
      }
      post = (msg) => {
        if (msg.type === 'layout') renderer.layout(msg.geometry);
        else if (msg.type === 'running') renderer.setRunning(msg.on);
      };
      dispose = () => renderer.destroy();
    }

    const measure = () => {
      const b = canvas.getBoundingClientRect();
      const a = anchor.getBoundingClientRect();
      const geometry: OrbitGeometry = {
        width: b.width,
        height: b.height,
        cx: a.left - b.left + a.width / 2,
        cy: a.top - b.top + a.height / 2,
        R: Math.min(a.width, a.height) * 0.25,
        pixelRatio: window.devicePixelRatio || 1,
      };
      post({ type: 'layout', geometry });
    };

    let visible = true;
    const sync = () => post({ type: 'running', on: visible && !document.hidden });

    measure();
    sync();

    const resize = new ResizeObserver(measure);
    resize.observe(canvas);
    resize.observe(anchor);

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    io.observe(canvas);

    document.addEventListener('visibilitychange', sync);

    return () => {
      resize.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', sync);
      dispose();
      canvas.remove();
    };
  }, [anchorRef]);

  return <div ref={boxRef} aria-hidden="true" className={`pointer-events-none ${className}`} />;
}
