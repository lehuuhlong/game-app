'use client';

import { useSyncExternalStore } from 'react';
import { nextVnReset, VN_OFFSET_MS } from '@/lib/vnTime';

const DAY = 86_400_000;
const midnight = () => Math.floor((Date.now() + VN_OFFSET_MS) / DAY) * DAY - VN_OFFSET_MS;
const serverSnapshot = () => 0;

const nextMidnight = () => midnight() + DAY;
const nextRewardChange = () => Math.min(nextMidnight(), nextVnReset());

function subscribeBoundary(notify: () => void, next: () => number) {
  let timer: ReturnType<typeof setTimeout>;
  function update() {
    clearTimeout(timer);
    timer = setTimeout(update, Math.max(1, next() - Date.now()));
    notify();
  }
  update();
  document.addEventListener('visibilitychange', update);
  window.addEventListener('pageshow', update);
  return () => {
    clearTimeout(timer);
    document.removeEventListener('visibilitychange', update);
    window.removeEventListener('pageshow', update);
  };
}

export function subscribeVietnamDate(notify: () => void) {
  return subscribeBoundary(notify, nextMidnight);
}

function subscribeRewards(notify: () => void) {
  return subscribeBoundary(notify, nextRewardChange);
}

/** Refresh key for views with both midnight events and 09:00 quests and seasons. */
export function useNextRewardChange() {
  return useSyncExternalStore(subscribeRewards, nextRewardChange, serverSnapshot);
}

/** Calendar day for launch/holiday UI. Quests have their own 09:00 reset. */
export function useVietnamDate() {
  return useSyncExternalStore(subscribeVietnamDate, midnight, serverSnapshot);
}
