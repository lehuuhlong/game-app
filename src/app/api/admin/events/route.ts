import { NextResponse } from 'next/server';
import { eventsForYear, getActiveEvent, eventGiftCoins, eventLength } from '@/config/progression/events';
import { COSMETICS, getFrame, type FrameDef } from '@/config/progression/cosmetics';
import { currentSeason } from '@/config/progression/seasons';
import { DAY_MS, TET_ID, TET_OPEN, tetDay } from '@/config/tet2027';
import { requireAdmin } from '@/lib/adminAuth';
import dbConnect from '@/lib/mongodb';
import { VN_OFFSET_MS } from '@/lib/vnTime';

const headers = { 'Cache-Control': 'private, no-store' };

function overview(now: number) {
  const year = new Date(now + VN_OFFSET_MS).getUTCFullYear();
  const events = [year - 1, year, year + 1]
    .flatMap(eventsForYear)
    .map((ev) => ({ ...ev, visibleFrom: ev.id === TET_ID ? TET_OPEN : ev.start }))
    .sort((a, b) => a.visibleFrom - b.visibleFrom);

  // Distinguish the visible theme from the board that actually receives progress.
  const schedule = events.map((ev) => {
    const overlaps = events
      .filter((other) => other.id !== ev.id && other.visibleFrom < ev.end && ev.visibleFrom < other.end)
      .map((other) => {
        const start = Math.max(other.visibleFrom, ev.visibleFrom);
        const end = Math.min(other.end, ev.end);
        const board = getActiveEvent(start)?.id;
        return { id: other.id, start, end, board, theme: tetDay(start) ? TET_ID : board };
      });
    const days = Array.from({ length: eventLength(ev) }, (_, i) => ev.start + i * DAY_MS);
    const scoring = days.filter((at) => !overlaps.some((o) => at >= o.start && at < o.end && o.board !== ev.id));
    const giftCoins = scoring.reduce((sum, at) => sum + eventGiftCoins(ev, 1 + (at - ev.start) / DAY_MS), 0);
    return { ...ev, overlaps, scoringStart: scoring[0] ?? null, giftCoins };
  });
  const season = currentSeason(now);
  const frames = [...COSMETICS, ...Array.from({ length: season.number }, (_, i) => getFrame(`s${i + 1}-frame`))].filter(
    (frame): frame is FrameDef => frame?.kind === 'frame',
  );
  return { now, schedule, frames, activeId: getActiveEvent(now)?.id ?? null };
}

export type EventOverview = ReturnType<typeof overview>;

export async function GET(request: Request) {
  await dbConnect();
  const admin = await requireAdmin(request);
  if (!admin.ok) return NextResponse.json({ error: admin.error }, { status: admin.status, headers });
  return NextResponse.json(overview(Date.now()), { headers });
}
