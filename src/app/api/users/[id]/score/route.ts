/**
 * PATCH /api/users/[id]/score
 *
 * Updates user high scores and stats for all portal games.
 * Protected with Rate Limiting, Cryptographic Game Session Verification,
 * and Proportional Anti-Cheat Sanity Checks.
 */

import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';
import { verifyAndConsumeGameSession } from '@/lib/gameSession';
import GameSession from '@/models/GameSession';
import { requireOwner } from '@/lib/authSession';
import { recordPersonalBest } from '@/lib/progression/actions';
import { validateGameScore, validateActionLog } from '@/lib/gameSecurity';
import { isProgressiveGame, isScoreGame } from '@/config/gameRules';
import { checkReplay, isReplayedGame, replayMode } from '@/lib/replay';
import { checkMinesweeperLog } from '@/lib/minesweeperServer';
import { CONTINUE_RULES } from '@/config/progression/continues';
import { paidContinues } from '@/lib/progression/actions';
import { recordOpsEvent } from '@/lib/opsLog';
import { sanitizePikachuSave } from '@/lib/pikachuSave';
import { scoreCheckSeconds } from '@/lib/scoreDuration';

/** Time trials whose verifier skips a reported loss: the score route always checks them as a win. */
const WIN_ONLY_REPLAY_GAMES = new Set(['minesweeper', 'sudoku']);

/**
 * How far (seconds) a time-trial's own timer may trail the server's run clock for an honest
 * player. Sudoku and Nonogram start their timer in the same click that deals the puzzle (token
 * request + deal take well under 2 s, so 15 s leaves room for a slow network or a throttled
 * background tab). Minesweeper starts its timer at the first reveal while the token starts when
 * the board appears, so the thinking time before the first click is unbounded; 120 s covers
 * all but the longest pauses; idle before the first reveal beyond 120 s is counted in the recorded
 * time (the time is floored at the server clock minus 120 s).
 */
const TIME_TRIAL_GRACE_S: Record<string, number> = { sudoku: 15, nonogram: 15, minesweeper: 120 };

const MS_FIELD_MAP: Record<string, 'msBestBeginner' | 'msBestIntermediate' | 'msBestExpert'> = {
  beginner: 'msBestBeginner',
  intermediate: 'msBestIntermediate',
  expert: 'msBestExpert',
};

const SUDOKU_FIELD_MAP: Record<string, 'sudokuBestEasy' | 'sudokuBestMedium' | 'sudokuBestHard'> = {
  easy: 'sudokuBestEasy',
  medium: 'sudokuBestMedium',
  hard: 'sudokuBestHard',
};

const NONOGRAM_FIELD_MAP: Record<string, 'nonogramBestEasy' | 'nonogramBestMedium' | 'nonogramBestHard'> = {
  easy: 'nonogramBestEasy',
  medium: 'nonogramBestMedium',
  hard: 'nonogramBestHard',
};

/** Plain "best score" games: one field each, higher is better. */
const SCORE_FIELD: Record<string, string> = {
  trex: 'bestScoreTrex',
  flappybird: 'bestScoreFlappy',
  line98: 'bestScoreLine98',
  neonsnake: 'bestScoreNeonSnake',
  blockdrop: 'bestScoreBlockDrop',
  eggpop: 'bestScoreEggPop',
  brickbreaker: 'bestScoreBrickBreaker',
  spaceinvaders: 'bestScoreSpaceInvaders',
  typecomet: 'bestScoreTypeComet',
  tankbattle: 'bestScoreTankBattle',
  mazemuncher: 'bestScoreMazeMuncher',
  latticeburst: 'bestScoreLatticeBurst',
};

export const POST = PATCH;

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid user ID format' }, { status: 400 });
    }

    // 1. Rate limiting check
    const clientIp = getClientIp(request);
    const rateCheck = await checkRateLimit(`score_update:${id}:${clientIp}`, 15, 60_000);
    if (!rateCheck.success) {
      return NextResponse.json(
        { error: 'Too many score update requests. Please slow down.' },
        { status: 429, headers: { 'Retry-After': String(rateCheck.retryAfter) } }
      );
    }

    const body = await request.json().catch(() => ({}));
    const { game, sessionToken } = body;

    if (typeof game !== 'string' || !isScoreGame(game)) {
      return NextResponse.json({ error: 'Invalid game type' }, { status: 400 });
    }

    // 1.5 PIN-protected accounts only accept scores from a device signed in to them
    await dbConnect();
    const owner = await requireOwner(request, id);
    if (!owner.ok) {
      return NextResponse.json({ error: owner.error, needsPin: owner.needsPin }, { status: owner.status });
    }
    if (await User.exists({ _id: id, banned: true })) {
      return NextResponse.json({ error: 'This account is suspended' }, { status: 403 });
    }

    // 2. Cryptographic Game Session Verification
    if (!sessionToken || typeof sessionToken !== 'string') {
      return NextResponse.json(
        { error: 'Game session token is required to submit score' },
        { status: 403 }
      );
    }

    // Only progressive games save checkpoints; any other submission is the final one, whatever
    // the body says (same rule as verifyAndConsumeGameSession).
    const isFinal = isProgressiveGame(game) ? body.isFinal !== false : true;

    const sessionVerification = await verifyAndConsumeGameSession(
      sessionToken,
      game,
      { userId: id, action: 'score', isFinal }
    );

    if (!sessionVerification.valid) {
      return NextResponse.json(
        { error: sessionVerification.error || 'Invalid game session' },
        { status: sessionVerification.status || 400 }
      );
    }

    // 2.5 Seeded games: the input log must replay, from the run's seed, to the reported result
    // Revives in the log are accepted only up to the continues this account paid for in this run.
    const scoreClaims = sessionVerification.claims;
    let paid = 0;
    if (
      scoreClaims && scoreClaims.seed && isReplayedGame(game) && CONTINUE_RULES[game] &&
      !scoreClaims.day && !scoreClaims.week && scoreClaims.userSegment !== 'guest'
    ) {
      try {
        paid = await paidContinues(scoreClaims.userSegment, scoreClaims.runId);
      } catch (err) {
        // The token is already consumed: a lookup failure must not burn the run, so count no paid revives
        console.error('Could not read the paid continues of the run:', err);
      }
    }
    // Every score submission of a time trial is a win: a body claiming a loss must not skip the
    // replay (the Minesweeper and Sudoku verifiers pass a loss) and still save a best time.
    // Nonogram's verifier ignores `result` and always checks the solved grid.
    const replayBody = WIN_ONLY_REPLAY_GAMES.has(game) ? { ...body, result: 'win' } : body;
    const replayRejection = checkReplay(game, scoreClaims, replayBody, 'score', paid);
    if (replayRejection) {
      return NextResponse.json({ error: replayRejection }, { status: 400 });
    }
    // Minesweeper: the log must be the one the act route answered (its mines are server-only).
    if (game === 'minesweeper') {
      const minesLog = await checkMinesweeperLog(scoreClaims, replayBody, 'score', replayMode());
      if (minesLog.rejection) return NextResponse.json({ error: minesLog.rejection }, { status: 400 });
    }

    const reportedDuration =
      typeof body.duration === 'number' && body.duration >= 0
        ? body.duration
        : typeof body.time === 'number' && body.time >= 0
        ? body.time
        : 0;
    // The play time the score is checked against (src/lib/scoreDuration.ts, shared with the
    // quest credit of POST /api/matches).
    const elapsedSeconds = await scoreCheckSeconds({
      game,
      claims: sessionVerification.claims,
      serverElapsed: sessionVerification.elapsedSeconds || 0,
      reportedDuration,
      userId: id,
    });

    // 3. Proportional Rate of Score & Sanity Checks
    const reportedScore =
      typeof body.score === 'number'
        ? body.score
        : typeof body.time === 'number'
        ? body.time
        : 0;

    const validation = validateGameScore(game, reportedScore, elapsedSeconds, {
      ...body,
      elapsedSeconds,
    });

    if (!validation.valid) {
      recordOpsEvent({ kind: 'score_rejected', game, userId: id, reason: validation.reason || 'validation failed', where: 'score' });
      return NextResponse.json(
        { error: validation.reason || 'Game score validation failed' },
        { status: 400 }
      );
    }

    // 3.1 Proof-of-Play Action Log & Human Timing Verification
    const actionLog = body.actionLog || body.moves;
    const requiresActionLog =
      (game === 'line98' && reportedScore > 200) ||
      (game === 'flappybird' && reportedScore > 5);

    if (requiresActionLog) {
      const sessionStartTime =
        sessionVerification.sessionStartTime ||
        Date.now() - elapsedSeconds * 1000;
      const sessionEndTime = Date.now();
      const actionLogCheck = validateActionLog(
        game,
        reportedScore,
        actionLog,
        sessionStartTime,
        sessionEndTime
      );

      if (!actionLogCheck.valid) {
        recordOpsEvent({ kind: 'score_rejected', game, userId: id, reason: actionLogCheck.reason || 'action log failed', where: 'score' });
        return NextResponse.json(
          { error: actionLogCheck.reason || 'Action log verification failed' },
          { status: 400 }
        );
      }
    }

    // Extra check for time-based puzzles: elapsed server time cannot be significantly smaller than reported puzzle time
    if ((game === 'minesweeper' || game === 'sudoku') && typeof body.time === 'number') {
      if (elapsedSeconds < body.time * 0.7) {
        recordOpsEvent({ kind: 'score_rejected', game, userId: id, reason: 'Reported puzzle time is inconsistent with session duration', where: 'score' });
        return NextResponse.json(
          { error: 'Reported puzzle time is inconsistent with session duration' },
          { status: 400 }
        );
      }
    }

    await dbConnect();

    // A guest who wins and signs in afterwards submits this score long after the run ended: the
    // server clock then includes the result screen and the sign-in. When the run's match was
    // already recorded, its completion time is the end of the clock for the time-trial floor.
    let clockEndSeconds = elapsedSeconds;
    if (TIME_TRIAL_GRACE_S[game] !== undefined && sessionVerification.claims?.runId) {
      try {
        const finished = await GameSession.findOne({
          runId: sessionVerification.claims.runId,
          matchSubmitted: true,
          completedAt: { $ne: null },
        })
          .sort({ completedAt: 1 })
          .select('completedAt')
          .lean();
        if (finished?.completedAt) {
          const sinceDone = (Date.now() - new Date(finished.completedAt).getTime()) / 1000;
          if (Number.isFinite(sinceDone) && sinceDone > 0) clockEndSeconds = Math.max(0, elapsedSeconds - sinceDone);
        }
      } catch (err) {
        console.error('Could not read the run completion time for the time floor:', err);
      }
    }

    // 4. Update game records atomically. Every write is a single MongoDB operator ($max for
    // "higher is better", $inc for counters, a conditional $set for "lower is better" times),
    // so two submissions landing together can never overwrite each other's result.
    const max: Record<string, number> = {};
    const inc: Record<string, number> = {};
    const set: Record<string, unknown> = {};
    /** Best times (0 = never cleared): written only when faster, in their own atomic update. */
    const fasterTimes: [string, number][] = [];

    const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
    // A recorded time-trial best can never be shorter than the server clock allows: the client's
    // timer starts after the run token (Sudoku/Nonogram: right after the deal; Minesweeper: at
    // the first reveal), so it can trail the server clock by `TIME_TRIAL_GRACE_S[game]` at most.
    const trialTime = (v: unknown): number | null => {
      const n = num(v);
      if (n === null) return null;
      const floor = clockEndSeconds - (TIME_TRIAL_GRACE_S[game] ?? 0);
      // Keep the client's time when it already clears the floor; a floored value is a whole second.
      return n >= floor ? n : Math.ceil(floor);
    };
    const bestScore = (field: string, v: unknown) => {
      const n = num(v);
      if (n !== null && n > 0) max[field] = n;
    };

    switch (game) {
      case '2048':
        bestScore('bestScore2048', body.score);
        bestScore('highest2048Tile', body.highestTile);
        break;
      // Online 1v1 games (caro, chess, …) are not score games: their wins come only from
      // signed results in POST /api/matches (SIGNED_RESULT_GAMES in config/gameRules.ts).
      case 'minesweeper':
      case 'sudoku': {
        const field = (game === 'minesweeper' ? MS_FIELD_MAP : SUDOKU_FIELD_MAP)[body.difficulty];
        if (!field) {
          return NextResponse.json({ error: 'Invalid difficulty' }, { status: 400 });
        }
        const time = trialTime(body.time);
        if (time !== null && time > 0) fasterTimes.push([field, time]);
        break;
      }
      case 'nonogram': {
        const field = typeof body.level === 'string' ? NONOGRAM_FIELD_MAP[body.level.toLowerCase()] : undefined;
        const time = trialTime(body.time);
        if (field && time !== null && time > 0) fasterTimes.push([field, Math.round(time)]);
        bestScore('bestScoreNonogram', body.score);
        break;
      }
      case 'wordle': {
        inc.wordleTotal = 1;
        if (body.won === true) {
          inc.wordleWins = 1;
          const g = num(body.guessesCount);
          if (g !== null && Number.isInteger(g) && g >= 1 && g <= 6) inc[`wordleGuesses${g}`] = 1;
        }
        break;
      }
      case 'pikachu':
        bestScore('pikachuBestScore', body.score);
        bestScore('pikachuHighestLevel', body.level);
        if (body.savedGame !== undefined && body.savedGame !== null) {
          const clean = sanitizePikachuSave(body.savedGame, { score: reportedScore, maxDurationS: elapsedSeconds });
          if (!clean) return NextResponse.json({ error: 'Invalid save payload' }, { status: 400 });
          set.pikachuSavedGame = clean;
        } else if (body.savedGame === null || (isFinal && body.isFinal === true)) {
          set.pikachuSavedGame = null;
        }
        break;
      case 'aimtrainer':
        // Handled below: score and accuracy are one record, so they move together.
        break;
      default: {
        const field = SCORE_FIELD[game];
        if (field) bestScore(field, body.score);
      }
    }

    const filterId = new mongoose.Types.ObjectId(id);

    // Stored bests before this save, to tell whether the save improved one (personal-best XP).
    const aimScore = game === 'aimtrainer' ? num(body.score) : null;
    const bestFields = [...Object.keys(max), ...fasterTimes.map(([f]) => f), ...(aimScore !== null ? ['aimTrainerBestScore'] : [])];
    const before = bestFields.length ? await User.findById(filterId).select(bestFields.join(' ')).lean() : null;

    for (const [field, time] of fasterTimes) {
      await User.updateOne(
        { _id: filterId, $or: [{ [field]: { $exists: false } }, { [field]: { $lte: 0 } }, { [field]: { $gt: time } }] },
        { $set: { [field]: time } }
      );
    }

    if (game === 'aimtrainer') {
      const score = num(body.score);
      const accuracy = num(body.accuracy);
      if (score !== null && score > 0) {
        // A better score replaces the record (with its accuracy); an equal score can only
        // improve the accuracy. Each step is a conditional single-document update.
        await User.updateOne(
          { _id: filterId, $or: [{ aimTrainerBestScore: { $exists: false } }, { aimTrainerBestScore: { $lt: score } }] },
          { $set: { aimTrainerBestScore: score, ...(accuracy !== null ? { aimTrainerBestAccuracy: accuracy } : {}) } }
        );
        if (accuracy !== null) {
          await User.updateOne(
            { _id: filterId, aimTrainerBestScore: score, $or: [{ aimTrainerBestAccuracy: { $exists: false } }, { aimTrainerBestAccuracy: { $lt: accuracy } }] },
            { $set: { aimTrainerBestAccuracy: accuracy } }
          );
        }
      }
    }

    const update: Record<string, Record<string, unknown>> = {};
    if (Object.keys(max).length) update.$max = max;
    if (Object.keys(inc).length) update.$inc = inc;
    if (Object.keys(set).length) update.$set = set;

    // Hydrated (not lean) so schema defaults fill fields older documents never stored.
    const user = Object.keys(update).length
      ? await User.findOneAndUpdate({ _id: filterId }, update, { returnDocument: 'after' })
      : await User.findById(filterId);
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Rewards: bonus XP only when this save (checkpoint or final) raised a stored best (a higher score, or a
    // faster time for the time-trial games); once per run, never blocks the save.
    const after = user as unknown as Record<string, unknown>;
    const prev = (before ?? {}) as Record<string, unknown>;
    const improved =
      Object.keys(max).some((f) => Number(after[f]) > (Number(prev[f]) || 0)) ||
      fasterTimes.some(([f]) => {
        const was = Number(prev[f]) || 0;
        const now = Number(after[f]) || 0;
        return now > 0 && (was <= 0 || now < was);
      }) ||
      (aimScore !== null && aimScore > 0 && Number(after.aimTrainerBestScore) > (Number(prev.aimTrainerBestScore) || 0));
    if (improved && sessionVerification.claims) {
      await recordPersonalBest(id, sessionVerification.claims.runId, game);
    }

    return NextResponse.json({
      bestScore2048: user.bestScore2048,
      highest2048Tile: user.highest2048Tile,
      caroWins: user.caroWins,
      caroTotal: user.caroTotal,
      msBestBeginner: user.msBestBeginner,
      msBestIntermediate: user.msBestIntermediate,
      msBestExpert: user.msBestExpert,
      wordleWins: user.wordleWins,
      wordleTotal: user.wordleTotal,
      wordleGuesses1: user.wordleGuesses1,
      wordleGuesses2: user.wordleGuesses2,
      wordleGuesses3: user.wordleGuesses3,
      wordleGuesses4: user.wordleGuesses4,
      wordleGuesses5: user.wordleGuesses5,
      wordleGuesses6: user.wordleGuesses6,
      bestScoreTrex: user.bestScoreTrex,
      bestScoreFlappy: user.bestScoreFlappy,
      wordchainWins: user.wordchainWins,
      wordchainTotal: user.wordchainTotal,
      sudokuBestEasy: user.sudokuBestEasy,
      sudokuBestMedium: user.sudokuBestMedium,
      sudokuBestHard: user.sudokuBestHard,
      chessWins: user.chessWins,
      chessTotal: user.chessTotal,
      aimTrainerBestScore: user.aimTrainerBestScore,
      aimTrainerBestAccuracy: user.aimTrainerBestAccuracy,
      battleshipWins: user.battleshipWins,
      battleshipTotal: user.battleshipTotal,
      monopolyWins: user.monopolyWins,
      monopolyTotal: user.monopolyTotal,
      pikachuBestScore: user.pikachuBestScore,
      pikachuHighestLevel: user.pikachuHighestLevel,
      pikachuSavedGame: user.pikachuSavedGame ?? null,
      bestScoreLine98: user.bestScoreLine98,
      bestScoreNeonSnake: user.bestScoreNeonSnake,
      bestScoreBlockDrop: user.bestScoreBlockDrop,
      bestScoreEggPop: user.bestScoreEggPop,
      bestScoreNonogram: user.bestScoreNonogram,
      bestScoreBrickBreaker: user.bestScoreBrickBreaker,
      bestScoreSpaceInvaders: user.bestScoreSpaceInvaders,
      bestScoreTypeComet: user.bestScoreTypeComet,
      bestScoreTankBattle: user.bestScoreTankBattle,
      bestScoreMazeMuncher: user.bestScoreMazeMuncher,
      bestScoreLatticeBurst: user.bestScoreLatticeBurst,
      typecometWins: user.typecometWins,
      typecometTotal: user.typecometTotal,
      nonogramBestEasy: user.nonogramBestEasy,
      nonogramBestMedium: user.nonogramBestMedium,
      nonogramBestHard: user.nonogramBestHard,
    });
  } catch (error) {
    console.error('PATCH /api/users/[id]/score error:', error);
    return NextResponse.json({ error: 'Failed to update score' }, { status: 500 });
  }
}
