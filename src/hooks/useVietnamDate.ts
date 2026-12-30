'use client';

import { useSyncExternalStore } from 'react';
import { VN_OFFSET_MS } from '@/lib/vnTime';

const DAY = 86_400_000;
const midnight = () => Math.floor((Date.now() + VN_OFFSET_MS) / DAY) * DAY - VN_OFFSET_MS;
const serverSnapshot = () => 0;

export function subscribeVietnamDate(notify: () => void) {
  let timer: ReturnType<typeof setTimeout>;
  function update() {
    clearTimeout(timer);
    timer = setTimeout(update, Math.max(1, midnight() + DAY - Date.now()));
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

/** Calendar day for launch/holiday UI. Quests have their own 09:00 reset. */
export function useVietnamDate() {
  return useSyncExternalStore(subscribeVietnamDate, midnight, serverSnapshot);
}
