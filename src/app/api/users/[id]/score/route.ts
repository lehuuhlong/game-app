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
import { validateGameScore, validateActionLog } from '@/lib/gameSecurity';

const VALID_GAMES = [
  '2048',
  'caro',
  'minesweeper',
  'wordle',
  'trex',
  'flappybird',
  'wordchain',
  'sudoku',
  'chess',
  'aimtrainer',
  'battleship',
  'monopoly',
  'pikachu',
  'line98',
  'neonsnake',
  'blockdrop',
  'eggpop',
  'nonogram',
  'brickbreaker',
  'spaceinvaders',
  'typecomet',
  'tankbattle',
  'mazemuncher',
  'latticeburst',
];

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
    const rateCheck = checkRateLimit(`score_update:${id}:${clientIp}`, 15, 60_000);
    if (!rateCheck.success) {
      return NextResponse.json(
        { error: 'Too many score update requests. Please slow down.' },
        { status: 429, headers: { 'Retry-After': String(rateCheck.retryAfter) } }
      );
    }

    const body = await request.json().catch(() => ({}));
    const { game, sessionToken } = body;

    if (!game || !VALID_GAMES.includes(game)) {
      return NextResponse.json({ error: 'Invalid game type' }, { status: 400 });
    }

    // 2. Cryptographic Game Session Verification
    if (!sessionToken || typeof sessionToken !== 'string') {
      return NextResponse.json(
        { error: 'Game session token is required to submit score' },
        { status: 403 }
      );
    }

    const sessionVerification = await verifyAndConsumeGameSession(
      sessionToken,
      game,
      { userId: id, action: 'score', isFinal: body.isFinal !== false }
    );

    if (!sessionVerification.valid) {
      return NextResponse.json(
        { error: sessionVerification.error || 'Invalid game session' },
        { status: sessionVerification.status || 400 }
      );
    }

    const reportedDuration =
      typeof body.duration === 'number' && body.duration >= 0
        ? body.duration
        : typeof body.time === 'number' && body.time >= 0
        ? body.time
        : sessionVerification.elapsedSeconds || 0;

    const isProgressiveGame =
      game === 'pikachu' ||
      game === '2048' ||
      game === 'brickbreaker' ||
      game === 'tankbattle' ||
      game === 'mazemuncher' ||
      game === 'latticeburst';
    const isPuzzleOrLongGame =
      isProgressiveGame ||
      game === 'minesweeper' ||
      game === 'sudoku' ||
      game === 'line98' ||
      game === 'blockdrop' ||
      game === 'spaceinvaders' ||
      game === 'typecomet' || // runs > 45 min renew the token (75 % of the 60 min TTL)
      game === 'brickbreaker';

    const elapsedSeconds = isPuzzleOrLongGame
      ? Math.max(sessionVerification.elapsedSeconds || 0, reportedDuration)
      : (sessionVerification.elapsedSeconds || reportedDuration);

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
        return NextResponse.json(
          { error: actionLogCheck.reason || 'Action log verification failed' },
          { status: 400 }
        );
      }
    }

    // Extra check for time-based puzzles: elapsed server time cannot be significantly smaller than reported puzzle time
    if ((game === 'minesweeper' || game === 'sudoku') && typeof body.time === 'number') {
      if (elapsedSeconds < body.time * 0.7) {
        return NextResponse.json(
          { error: 'Reported puzzle time is inconsistent with session duration' },
          { status: 400 }
        );
      }
    }

    await dbConnect();
    const user = await User.findById(id);
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // 4. Update Game Records
    if (game === '2048') {
      const { score, highestTile } = body;
      if (score > user.bestScore2048) {
        user.bestScore2048 = score;
      }
      if (typeof highestTile === 'number' && highestTile > (user.highest2048Tile || 0)) {
        user.highest2048Tile = highestTile;
      }
    } else if (game === 'caro') {
      const { won } = body;
      user.caroTotal = (user.caroTotal || 0) + 1;
      if (won === true) user.caroWins = (user.caroWins || 0) + 1;
    } else if (game === 'minesweeper') {
      const { difficulty, time } = body;
      const field = MS_FIELD_MAP[difficulty];
      if (!field) {
        return NextResponse.json({ error: 'Invalid difficulty' }, { status: 400 });
      }
      const current = user[field] as number;
      if (current === 0 || time < current) {
        user[field] = time;
      }
    } else if (game === 'wordle') {
      const { won, guessesCount } = body;
      user.wordleTotal = (user.wordleTotal || 0) + 1;
      if (won === true) {
        user.wordleWins = (user.wordleWins || 0) + 1;
        if (typeof guessesCount === 'number' && guessesCount >= 1 && guessesCount <= 6) {
          const field = `wordleGuesses${guessesCount}` as
            | 'wordleGuesses1'
            | 'wordleGuesses2'
            | 'wordleGuesses3'
            | 'wordleGuesses4'
            | 'wordleGuesses5'
            | 'wordleGuesses6';
          user[field] = (user[field] || 0) + 1;
        }
      }
    } else if (game === 'trex') {
      const { score } = body;
      if (score > (user.bestScoreTrex || 0)) {
        user.bestScoreTrex = score;
      }
    } else if (game === 'flappybird') {
      const { score } = body;
      const currentBest = typeof user.bestScoreFlappy === 'number' ? user.bestScoreFlappy : 0;
      if (score > currentBest) {
        user.bestScoreFlappy = score;
      }
    } else if (game === 'wordchain') {
      const { won } = body;
      user.wordchainTotal = (user.wordchainTotal || 0) + 1;
      if (won === true) user.wordchainWins = (user.wordchainWins || 0) + 1;
    } else if (game === 'sudoku') {
      const { difficulty, time } = body;
      const field = SUDOKU_FIELD_MAP[difficulty];
      if (!field) {
        return NextResponse.json({ error: 'Invalid difficulty' }, { status: 400 });
      }
      const current = user[field] as number;
      if (current === 0 || time < current) {
        user[field] = time;
      }
    } else if (game === 'chess') {
      const { won } = body;
      user.chessTotal = (user.chessTotal || 0) + 1;
      if (won === true) {
        user.chessWins = (user.chessWins || 0) + 1;
      }
    } else if (game === 'aimtrainer') {
      const { score, accuracy } = body;
      if (score > (user.aimTrainerBestScore || 0)) {
        user.aimTrainerBestScore = score;
        if (typeof accuracy === 'number') {
          user.aimTrainerBestAccuracy = accuracy;
        }
      } else if (score === (user.aimTrainerBestScore || 0) && typeof accuracy === 'number') {
        if (accuracy > (user.aimTrainerBestAccuracy || 0)) {
          user.aimTrainerBestAccuracy = accuracy;
        }
      }
    } else if (game === 'battleship') {
      const { won } = body;
      user.battleshipTotal = (user.battleshipTotal || 0) + 1;
      if (won === true) {
        user.battleshipWins = (user.battleshipWins || 0) + 1;
      }
    } else if (game === 'monopoly') {
      const { won } = body;
      user.monopolyTotal = (user.monopolyTotal || 0) + 1;
      if (won === true) {
        user.monopolyWins = (user.monopolyWins || 0) + 1;
      }
    } else if (game === 'pikachu') {
      const { score, level, savedGame } = body;
      if (score > (user.pikachuBestScore || 0)) {
        user.pikachuBestScore = score;
      }
      if (typeof level === 'number' && level > (user.pikachuHighestLevel || 0)) {
        user.pikachuHighestLevel = level;
      }
      if (savedGame !== undefined) {
        user.pikachuSavedGame = savedGame;
      } else if (body.isFinal === true) {
        user.pikachuSavedGame = null;
      }
    } else if (game === 'line98') {
      const { score } = body;
      if (score > (user.bestScoreLine98 || 0)) {
        user.bestScoreLine98 = score;
      }
    } else if (game === 'neonsnake') {
      const { score } = body;
      if (score > (user.bestScoreNeonSnake || 0)) {
        user.bestScoreNeonSnake = score;
      }
    } else if (game === 'blockdrop') {
      const { score } = body;
      if (score > (user.bestScoreBlockDrop || 0)) {
        user.bestScoreBlockDrop = score;
      }
    } else if (game === 'eggpop') {
      const { score } = body;
      if (score > (user.bestScoreEggPop || 0)) {
        user.bestScoreEggPop = score;
      }
    } else if (game === 'nonogram') {
      const { score, time, level } = body;
      const field = level ? NONOGRAM_FIELD_MAP[level.toLowerCase()] : undefined;
      if (field && typeof time === 'number' && time > 0) {
        const currentBest = user[field] || 0;
        if (currentBest === 0 || time < currentBest) {
          user[field] = Math.round(time);
        }
      }
      if (typeof score === 'number' && score > (user.bestScoreNonogram || 0)) {
        user.bestScoreNonogram = score;
      }
    } else if (game === 'brickbreaker') {
      const { score } = body;
      if (typeof score === 'number' && score > (user.bestScoreBrickBreaker || 0)) {
        user.bestScoreBrickBreaker = score;
      }
    } else if (game === 'spaceinvaders') {
      const { score } = body;
      if (typeof score === 'number' && score > (user.bestScoreSpaceInvaders || 0)) {
        user.bestScoreSpaceInvaders = score;
      }
    } else if (game === 'typecomet') {
      const { score } = body;
      if (typeof score === 'number' && score > (user.bestScoreTypeComet || 0)) {
        user.bestScoreTypeComet = score;
      }
    } else if (game === 'tankbattle') {
      const { score } = body;
      if (typeof score === 'number' && score > (user.bestScoreTankBattle || 0)) {
        user.bestScoreTankBattle = score;
      }
    } else if (game === 'mazemuncher') {
      const { score } = body;
      if (typeof score === 'number' && score > (user.bestScoreMazeMuncher || 0)) {
        user.bestScoreMazeMuncher = score;
      }
    } else if (game === 'latticeburst') {
      const { score } = body;
      if (typeof score === 'number' && score > (user.bestScoreLatticeBurst || 0)) {
        user.bestScoreLatticeBurst = score;
      }
    }

    await user.save();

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
