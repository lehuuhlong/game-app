import { NextResponse } from 'next/server';
import { GET as getBoard } from '../route';
import { BOARD_GAMES, defaultLevel } from '@/components/leaderboard/board';

type Champion = { username: string; avatarUrl: string | null } | null;
type Champions = Record<string, Champion>;

/** In-process cache: the CDN header only helps behind a CDN, this also covers self-hosting and dev. */
const CACHE_TTL_MS = 60_000;
let cached: { at: number; data: Champions } | null = null;
let inFlight: Promise<Champions> | null = null;

async function computeChampions(origin: string): Promise<Champions> {
  const entries = await Promise.all(
    BOARD_GAMES.map(async (game) => {
      const level = defaultLevel(game);
      const url = `${origin}/api/leaderboard?game=${game.id}${level ? `&level=${level}` : ''}`;
      try {
        const res = await getBoard(new Request(url));
        if (!res.ok) return [game.id, null] as const;
        const json = await res.json();
        const top = Array.isArray(json.leaderboard) ? json.leaderboard[0] : undefined;
        return [game.id, top ? { username: top.username as string, avatarUrl: (top.avatarUrl ?? null) as string | null } : null] as const;
      } catch {
        return [game.id, null] as const;
      }
    })
  );
  return Object.fromEntries(entries);
}

/**
 * Every game's reigning #1 (on its default level) in one response, for the /leaderboard
 * rail badges and title counts. Reuses the per-game board queries server-side so the page
 * makes one request instead of one per game; memoized for a minute (concurrent requests
 * share one computation) and cached briefly at the edge.
 */
export async function GET(request: Request) {
  if (!cached || Date.now() - cached.at > CACHE_TTL_MS) {
    if (!inFlight) {
      inFlight = computeChampions(new URL(request.url).origin)
        .then((data) => {
          cached = { at: Date.now(), data };
          return data;
        })
        .finally(() => {
          inFlight = null;
        });
    }
    await inFlight;
  }

  return NextResponse.json(
    { champions: cached?.data ?? {} },
    { headers: { 'Cache-Control': 's-maxage=60, stale-while-revalidate=300' } }
  );
}
