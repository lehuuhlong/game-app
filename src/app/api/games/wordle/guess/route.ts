/**
 * POST /api/games/wordle/guess — check a Wordle guess against the run's hidden answer.
 * Body: { sessionToken, guesses: string[] (checked so far), proof, guess }
 * Returns: { statuses, won, lost, proof, solution? } (the answer only once the game is over, and
 * never for a ranked Daily/Weekly run).
 *
 * See src/lib/wordleServer.ts. Each guess index is answered for one word only (recordGuess); rate limited per IP.
 */

import { NextResponse } from 'next/server';
import { checkUsableToken } from '@/lib/gameSession';
import { checkGuess, recordGuess, verifyProgress, wordleAnswerKey } from '@/lib/wordleServer';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';

export async function POST(request: Request) {
  try {
    const rate = await checkRateLimit(`wordle_guess:${getClientIp(request)}`, 90, 60_000);
    if (!rate.success) {
      return NextResponse.json({ error: 'Too many guesses. Please slow down.' }, { status: 429 });
    }
    const body = await request.json().catch(() => ({}));
    const token = checkUsableToken(body?.sessionToken, 'wordle');
    if (token.error !== undefined) return NextResponse.json({ error: token.error }, { status: token.status });
    const { runId } = token.claims;

    if (!verifyProgress(runId, body?.guesses, body?.proof)) {
      return NextResponse.json({ error: 'Guess history does not match this game' }, { status: 403 });
    }
    const guess = typeof body?.guess === 'string' ? body.guess.toUpperCase() : '';
    const result = checkGuess(runId, body.guesses, guess, wordleAnswerKey(token.claims));
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
    if (!(await recordGuess(runId, body.guesses, guess))) {
      return NextResponse.json({ error: 'Guess history does not match this game' }, { status: 409 });
    }
    const ranked = !!(token.claims.day || token.claims.week);
    return NextResponse.json({
      statuses: result.statuses,
      won: result.won,
      lost: result.lost,
      proof: result.proof,
      solution: ranked ? undefined : result.solution,
    });
  } catch (error) {
    console.error('POST /api/games/wordle/guess error:', error);
    return NextResponse.json({ error: 'Failed to check the guess' }, { status: 500 });
  }
}
