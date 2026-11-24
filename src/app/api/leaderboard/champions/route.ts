import { NextResponse } from 'next/server';
import { GET as getBoard } from '../route';
import { BOARD_GAMES, defaultLevel } from '@/components/leaderboard/board';

/**
 * Every game's reigning #1 (on its default level) in one response, for the /leaderboard
 * rail badges and title counts. Reuses the per-game board queries server-side so the page
 * makes one request instead of one per game; cached briefly at the edge.
 */
export async function GET(request: Request) {
  const origin = new URL(request.url).origin;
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

  return NextResponse.json(
    { champions: Object.fromEntries(entries) },
    { headers: { 'Cache-Control': 's-maxage=60, stale-while-revalidate=300' } }
  );
}
