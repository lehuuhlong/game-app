/**
 * GET /api/daily/replay?day=YYYY-MM-DD&player=<name> — one player's verified Daily Challenge
 * run: the day's seed and difficulty, the result and the input log the viewer replays
 * (src/lib/replay/frames.ts). Minesweeper entries carry the day's mine seed instead
 * (src/lib/minesweeperServer.ts), the seed its mines are placed from.
 *
 * Today's runs reveal today's board, so they are shown only to players who have finished today's
 * attempt (or to the run's own player). Earlier days are open to everyone. Suspended accounts
 * and unverified runs have no replay.
 */

import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import dbConnect from '@/lib/mongodb';
import DailyChallenge from '@/models/DailyChallenge';
import DailyEntry from '@/models/DailyEntry';
import User from '@/models/User';
import { getAuthClaims } from '@/lib/authSession';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';
import { sanitizeUsername, usernameKey } from '@/lib/username';
import { vnDayKey } from '@/lib/vnTime';
import { getGameDisplayTitle } from '@/config/games';
import { dailyRuleFor } from '@/config/daily';
import { wordleAnswer } from '@/lib/wordleServer';
import { minesweeperMineSeed } from '@/lib/minesweeperServer';
import { evaluateStatuses } from '@/games/wordle/evaluate';

export const dynamic = 'force-dynamic';

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

export async function GET(request: Request) {
  try {
    const rate = await checkRateLimit(`daily_replay:${getClientIp(request)}`, 60, 60_000);
    if (!rate.success) return NextResponse.json({ error: 'Too many requests' }, { status: 429 });

    const { searchParams } = new URL(request.url);
    const day = searchParams.get('day') ?? '';
    const player = sanitizeUsername(searchParams.get('player') ?? '');
    const today = vnDayKey();
    if (!DAY_RE.test(day) || day > today || !player) {
      return NextResponse.json({ error: 'Unknown replay' }, { status: 400 });
    }

    await dbConnect();
    const user =
      (await User.findOne({ username: player, banned: { $ne: true } }).select('_id username avatarVersion').lean()) ??
      (await User.findOne({ usernameKey: usernameKey(player), banned: { $ne: true } }).select('_id username').lean());
    if (!user) return NextResponse.json({ error: 'No replay for this player' }, { status: 404 });

    const viewerId = getAuthClaims(request)?.userId ?? null;
    const own = viewerId !== null && viewerId === String(user._id);
    if (day === today && !own) {
      const played =
        viewerId &&
        mongoose.Types.ObjectId.isValid(viewerId) &&
        (await DailyEntry.exists({ day, userId: new mongoose.Types.ObjectId(viewerId), status: 'finished' }));
      if (!played) {
        return NextResponse.json({ error: 'Finish today’s Daily Challenge to watch today’s replays' }, { status: 403 });
      }
    }

    const [entry, challenge] = await Promise.all([
      DailyEntry.findOne({ day, userId: user._id, status: 'finished', outcome: { $in: ['ranked', 'lost'] } })
        .select('+replay game outcome score timeSec guesses finishedAt')
        .lean(),
      DailyChallenge.findOne({ day }).select('game difficulty seed').lean(),
    ]);
    if (!entry || !entry.replay || !challenge) {
      return NextResponse.json({ error: 'No replay for this player' }, { status: 404 });
    }

    const log = entry.replay as Record<string, unknown>;
    // Wordle: the answer comes from a server key, so the colours of each guess are worked out here.
    const wordle =
      entry.game === 'wordle' && Array.isArray(log.guesses)
        ? (() => {
            const answer = wordleAnswer(`daily:${challenge.seed}`);
            const guesses = (log.guesses as unknown[]).filter((g): g is string => typeof g === 'string').slice(0, 6);
            return { answer, rows: guesses.map((g) => ({ guess: g, statuses: evaluateStatuses(g, answer) })) };
          })()
        : null;

    return NextResponse.json(
      {
        day,
        game: entry.game,
        title: getGameDisplayTitle(entry.game),
        metric: dailyRuleFor(day).metric,
        difficulty: challenge.difficulty,
        // Minesweeper deals its mines from a server-derived seed; the viewer replays from that one.
        seed: entry.game === 'minesweeper' ? minesweeperMineSeed(challenge.seed) : challenge.seed,
        player: user.username,
        outcome: entry.outcome,
        score: entry.score,
        timeSec: entry.timeSec,
        guesses: entry.guesses,
        log: entry.game === 'wordle' ? {} : log,
        wordle,
      },
      { headers: { 'Cache-Control': 'private, no-store' } }
    );
  } catch (err) {
    console.error('GET /api/daily/replay error:', err);
    return NextResponse.json({ error: 'Could not load the replay' }, { status: 500 });
  }
}
