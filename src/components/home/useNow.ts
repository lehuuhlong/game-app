"use client";

import { useSyncExternalStore } from "react";

/**
 * A shared one-second clock. The snapshot is cached between ticks (stable for React), every
 * subscriber shares one interval, and the server snapshot is 0 so a prerendered page prints
 * nothing time-dependent until the browser takes over.
 */

let snapshot = 0;
let timer: number | null = null;
const listeners = new Set<() => void>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  if (timer === null) {
    snapshot = Date.now();
    timer = window.setInterval(() => {
      snapshot = Date.now();
      listeners.forEach((l) => l());
    }, 1000);
  }
  return () => {
    listeners.delete(cb);
    if (listeners.size === 0 && timer !== null) {
      window.clearInterval(timer);
      timer = null;
    }
  };
}

function getSnapshot() {
  if (snapshot === 0) snapshot = Date.now();
  return snapshot;
}

const getServerSnapshot = () => 0;

/** Current time in ms, updated every second; 0 during server rendering and hydration. */
export function useNow(): number {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** "05:12:09" for a duration in ms. */
export function clockLabel(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
}
