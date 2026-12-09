/**
 * POST /api/games/minesweeper/act — play one action of a seeded Minesweeper run.
 * Body: { sessionToken, prior: MinesweeperAction[] (answered so far), action, difficulty }
 * `action` is [kind, row, col]: "r" reveal, "f" flag, "c" chord, "v" coin continue, or
 * ["x", 0, 0] to end a finished run and read its mines ("x" is not stored).
 * Returns: { status, cells: [row, col, adjacentMines][], hit?: [row, col], mines?: [row, col][] }
 * (`mines` only once the game is over for good: a win, a loss with no continue left, or "x").
 *
 * See src/lib/minesweeperServer.ts. `prior` is checked against the stored history before
 * anything is replayed (checkHistory), and each run has one action history (recordAction);
 * rate limited per IP.
 */

import { NextResponse } from 'next/server';
import { checkUsableToken } from '@/lib/gameSession';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';
import { DIFFICULTIES, type MinesweeperAction } from '@/games/minesweeper/engine';
import type { Difficulty } from '@/games/minesweeper/types';
import { actReviveCap, answerAction, checkHistory, minesweeperMineSeed, recordAction } from '@/lib/minesweeperServer';

/** Longest action history a run may build (no real game comes close). */
const MAX_ACTIONS = 5_000;
const KINDS = ['r', 'f', 'c', 'v'];

function isAction(a: unknown): a is MinesweeperAction {
  return (
    Array.isArray(a) &&
    a.length === 3 &&
    KINDS.includes(a[0]) &&
    Number.isInteger(a[1]) &&
    Number.isInteger(a[2]) &&
    a[1] >= 0 &&
    a[2] >= 0 &&
    a[1] < 64 &&
    a[2] < 64
  );
}

const isEnd = (a: unknown) => Array.isArray(a) && a.length === 3 && a[0] === 'x' && a[1] === 0 && a[2] === 0;

export async function POST(request: Request) {
  try {
    const rate = await checkRateLimit(`minesweeper_act:${getClientIp(request)}`, 600, 60_000);
    if (!rate.success) {
      return NextResponse.json({ error: 'Too many moves. Please slow down.' }, { status: 429 });
    }
    const body = await request.json().catch(() => ({}));
    const token = checkUsableToken(body?.sessionToken, 'minesweeper');
    if (token.error !== undefined) return NextResponse.json({ error: token.error }, { status: token.status });
    const { runId, seed } = token.claims;
    if (!seed) return NextResponse.json({ error: 'This run has no seed' }, { status: 400 });

    const difficulty = body?.difficulty as Difficulty;
    if (!DIFFICULTIES.includes(difficulty)) return NextResponse.json({ error: 'Unknown difficulty' }, { status: 400 });
    const prior: unknown = body?.prior;
    if (!Array.isArray(prior) || prior.length >= MAX_ACTIONS || !prior.every(isAction)) {
      return NextResponse.json({ error: 'Malformed action history' }, { status: 400 });
    }
    const end = isEnd(body?.action);
    if (!end && !isAction(body?.action)) return NextResponse.json({ error: 'Malformed action' }, { status: 400 });
    const action: MinesweeperAction | null = end ? null : (body.action as MinesweeperAction);

    // The history is checked before any replay: a `prior` the run never played gets the same
    // 409 whatever the mines are, so probing branches tells nothing (and costs no replay).
    const history = await checkHistory(runId, difficulty, prior, action);
    if (history === 'conflict') {
      return NextResponse.json({ error: 'Action history does not match this game' }, { status: 409 });
    }
    if (history === 'ended') return NextResponse.json({ error: 'This game is over' }, { status: 400 });

    const answer = answerAction(minesweeperMineSeed(seed), difficulty, prior, action, actReviveCap(token.claims));
    if (!answer.ok) return NextResponse.json({ error: answer.error }, { status: 400 });

    // The answer is sent only once the step is stored as this run's one history.
    const recorded = await recordAction(runId, difficulty, prior, action);
    if (recorded === 'ended') return NextResponse.json({ error: 'This game is over' }, { status: 400 });
    if (recorded === 'conflict') {
      return NextResponse.json({ error: 'Action history does not match this game' }, { status: 409 });
    }

    return NextResponse.json({
      status: answer.status,
      cells: answer.cells,
      ...(answer.hit ? { hit: answer.hit } : {}),
      ...(answer.mines ? { mines: answer.mines } : {}),
    });
  } catch (error) {
    console.error('POST /api/games/minesweeper/act error:', error);
    return NextResponse.json({ error: 'Failed to play the move' }, { status: 500 });
  }
}
