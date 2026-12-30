import type { ClientProgress } from "@/lib/progression/serialize";

/** The running event has something to do now: today's gift unopened or a finished quest unclaimed. */
export function eventNeedsAttention(p: ClientProgress): boolean {
  if (p.tet && !p.tet.opened.includes(p.tet.day)) return true;
  const ev = p.event;
  if (!ev) return false;
  return !ev.giftsOpened.includes(ev.day) || ev.quests.some((q) => !q.claimed && q.progress >= q.target);
}

/** A closed Weekly Tournament prize is waiting to be claimed on /rewards. */
export function weeklyPrizeWaiting(p: ClientProgress): boolean {
  return (p.weeklyPrizes?.length ?? 0) > 0;
}
