"use client";

import { useSyncExternalStore } from "react";

/**
 * `prefers-reduced-motion`, safe to branch markup on.
 *
 * Framer Motion's `useReducedMotion()` returns the real preference on the client's first
 * render, while the server always renders as "no preference". Rendering or skipping an
 * element on that value makes React throw a hydration mismatch (#418) for users with
 * reduced motion on. This hook answers `false` while hydrating and the real value right
 * after, so use it whenever the preference decides *which elements* render.
 */
const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void) {
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

const readClient = () => window.matchMedia(QUERY).matches;
const readServer = () => false;

export function useHydratedReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, readClient, readServer);
}
