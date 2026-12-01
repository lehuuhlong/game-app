'use client';

import { createContext, useContext, useRef, useSyncExternalStore, type PointerEvent, type ReactNode } from 'react';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from 'framer-motion';

/**
 * Restrained 3D for game cards: the card leans toward the pointer on a spring, lifts a few
 * pixels, and casts a soft ground shadow that slides away from the light. Children opt into
 * depth with `translateZ` (see `Z`) and art can drift inside its frame via `useTiltParallax`.
 *
 * Only on devices with a precise hovering pointer and without reduced motion; touch gets a
 * short press-in instead. Motion values drive transforms directly, so pointer moves never
 * re-render React.
 */

/** Depth presets for layers inside a Tilt3D (the parent chain must keep preserve-3d). */
export const Z = {
  art: '[transform:translateZ(0px)]',
  text: '[transform:translateZ(22px)]',
  badge: '[transform:translateZ(44px)]',
  action: '[transform:translateZ(56px)]',
} as const;

export const PRESERVE_3D = '[transform-style:preserve-3d]';

interface TiltState {
  /** Pointer position across the card, -0.5 … 0.5 (springed). */
  x: MotionValue<number>;
  y: MotionValue<number>;
}

const TiltContext = createContext<TiltState | null>(null);

const FINE_POINTER = '(hover: hover) and (pointer: fine)';

function subscribePointer(onChange: () => void) {
  const mq = window.matchMedia(FINE_POINTER);
  mq.addEventListener('change', onChange);
  return () => mq.removeEventListener('change', onChange);
}

/** False during SSR and hydration, so server and client markup match. */
function useFinePointer() {
  return useSyncExternalStore(
    subscribePointer,
    () => window.matchMedia(FINE_POINTER).matches,
    () => false
  );
}

const SPRING = { stiffness: 210, damping: 22, mass: 0.6 };

interface Tilt3DProps {
  children: ReactNode;
  /** Classes for the outer, non-rotating box (layout, sizing). */
  className?: string;
  /** Classes for the rotating surface (border, background, radius, padding). */
  innerClassName?: string;
  /** Maximum lean in degrees. */
  max?: number;
  /** Lift toward the viewer on hover, px. */
  lift?: number;
}

export function Tilt3D({ children, className = '', innerClassName = '', max = 9, lift = 14 }: Tilt3DProps) {
  const reduce = useReducedMotion();
  const fine = useFinePointer();
  const active = fine && !reduce;
  const boxRef = useRef<HTMLDivElement | null>(null);

  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const hover = useMotionValue(0);
  const x = useSpring(px, SPRING);
  const y = useSpring(py, SPRING);
  const h = useSpring(hover, SPRING);

  const rotateY = useTransform(x, [-0.5, 0.5], [-max, max]);
  const rotateX = useTransform(y, [-0.5, 0.5], [max, -max]);
  const z = useTransform(h, [0, 1], [0, lift]);
  const shadowX = useTransform(x, [-0.5, 0.5], [16, -16]);
  const shadowY = useTransform(y, [-0.5, 0.5], [6, 26]);
  const shadowOpacity = useTransform(h, [0, 1], [0, 0.75]);

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!active || e.pointerType !== 'mouse' || !boxRef.current) return;
    const r = boxRef.current.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width - 0.5);
    py.set((e.clientY - r.top) / r.height - 0.5);
    hover.set(1);
  };
  const onLeave = () => {
    px.set(0);
    py.set(0);
    hover.set(0);
  };

  return (
    <TiltContext.Provider value={active ? { x, y } : null}>
      <div
        ref={boxRef}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        className={`relative [perspective:1100px] ${className}`}
      >
        {active && (
          <motion.span
            aria-hidden="true"
            style={{ x: shadowX, y: shadowY, opacity: shadowOpacity }}
            className="pointer-events-none absolute inset-x-[8%] bottom-[2%] top-[18%] rounded-[28px] bg-black blur-2xl"
          />
        )}
        <motion.div
          style={active ? { rotateX, rotateY, z } : undefined}
          className={`relative h-full ${PRESERVE_3D} transition-[scale] duration-150 active:scale-[0.985] ${innerClassName}`}
        >
          {children}
        </motion.div>
      </div>
    </TiltContext.Provider>
  );
}

const ZERO = { x: 0, y: 0 };

/**
 * Offset for art inside a tilted card's frame: it drifts against the lean, as if seen
 * through a window. Returns plain zeros outside an active Tilt3D.
 */
export function useTiltParallax(strength = 5): { x: MotionValue<number> | number; y: MotionValue<number> | number } {
  const ctx = useContext(TiltContext);
  const fallback = useMotionValue(0);
  const x = useTransform(ctx?.x ?? fallback, [-0.5, 0.5], [strength, -strength]);
  const y = useTransform(ctx?.y ?? fallback, [-0.5, 0.5], [strength, -strength]);
  return ctx ? { x, y } : ZERO;
}
