import type { ClientProgress } from "@/lib/progression/serialize";

/** The running event has something to do now: today's gift unopened or a finished quest unclaimed. */
export function eventNeedsAttention(p: ClientProgress): boolean {
  const ev = p.event;
  if (!ev) return false;
  return !ev.giftsOpened.includes(ev.day) || ev.quests.some((q) => !q.claimed && q.progress >= q.target);
}
