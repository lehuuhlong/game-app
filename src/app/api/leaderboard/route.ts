/**
 * Leaderboard API route.
 *
 * GET /api/leaderboard?game=2048                       → Top 10 by bestScore2048 (score > 0)
 * GET /api/leaderboard?game=caro                       → Top 10 by caroTotal (total > 0)
 * GET /api/leaderboard?game=minesweeper&level=beginner → Top 10 fastest times
 * GET /api/leaderboard?game=minesweeper&level=intermediate
 * GET /api/leaderboard?game=minesweeper&level=expert
 * GET /api/leaderboard?game=wordle                     → Top 10 by wordleWins (wins > 0)
 * GET /api/leaderboard?game=wordchain                  → Top 10 by wordchainTotal (total > 0)
 * GET /api/leaderboard?game=trex                       → Top 10 by bestScoreTrex (score > 0)
 * GET /api/leaderboard?game=sudoku&level=easy          → Top 10 fastest times for Sudoku Easy
 * GET /api/leaderboard?game=sudoku&level=medium
 * GET /api/leaderboard?game=sudoku&level=hard
 */

import { NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import User from "@/models/User";
import { avatarSrc, ensureAvatarVersions } from "@/lib/avatar";

const MS_FIELD_MAP: Record<string, string> = {
  beginner:     "msBestBeginner",
  intermediate: "msBestIntermediate",
  expert:       "msBestExpert",
};

const SUDOKU_FIELD_MAP: Record<string, string> = {
  easy:   "sudokuBestEasy",
  medium: "sudokuBestMedium",
  hard:   "sudokuBestHard",
};

const NONOGRAM_FIELD_MAP: Record<string, string> = {
  easy:   "nonogramBestEasy",
  medium: "nonogramBestMedium",
  hard:   "nonogramBestHard",
};

export async function GET(request: Request) {
  try {
    await dbConnect();
    await ensureAvatarVersions();

    const { searchParams } = new URL(request.url);
    const game = searchParams.get("game");

    if (game === "2048") {
      const leaderboard = await User.find({ bestScore2048: { $gt: 0 } })
        .select("username avatarVersion bestScore2048 highest2048Tile")
        .sort({ bestScore2048: -1 })
        .limit(10)
        .lean();

      return NextResponse.json({
        game: "2048",
        leaderboard: leaderboard.map((u, i) => ({
          rank: i + 1,
          username: u.username,
          avatarUrl: avatarSrc(u),
          score: u.bestScore2048,
          highestTile: (u as any).highest2048Tile || 0,
        })),
      });
    }

    if (game === "caro") {
      const leaderboard = await User.find({ caroTotal: { $gt: 0 } })
        .select("username avatarVersion caroWins caroTotal")
        .sort({ caroWins: -1, caroTotal: -1 })
        .limit(10)
        .lean();

      return NextResponse.json({
        game: "caro",
        leaderboard: leaderboard.map((u, i) => ({
          rank: i + 1,
          username: u.username,
          avatarUrl: avatarSrc(u),
          wins: u.caroWins,
          total: u.caroTotal,
          winRate: u.caroTotal > 0 ? Math.round((u.caroWins / u.caroTotal) * 100) : 0,
        })),
      });
    }

    if (game === "minesweeper") {
      const level = searchParams.get("level") || "beginner";
      const field = MS_FIELD_MAP[level];
      if (!field) {
        return NextResponse.json({ error: "Invalid level" }, { status: 400 });
      }

      const leaderboard = await User.find({ [field]: { $gt: 0 } })
        .select(`username avatarVersion ${field}`)
        .sort({ [field]: 1 }) // ascending = fastest time first
        .limit(10)
        .lean();

      return NextResponse.json({
        game: "minesweeper",
        level,
        leaderboard: leaderboard.map((u, i) => ({
          rank: i + 1,
          username: u.username,
          avatarUrl: avatarSrc(u),
          time: (u as unknown as Record<string, number>)[field] ?? 0,
        })),
      });
    }

    if (game === "wordle") {
      const level = searchParams.get("level") || "overall";

      if (level === "overall") {
        const leaderboard = await User.find({
          $or: [{ wordleTotal: { $gt: 0 } }, { wordleWins: { $gt: 0 } }],
        })
          .select("username avatarVersion wordleWins wordleTotal wordleGuesses1 wordleGuesses2 wordleGuesses3 wordleGuesses4 wordleGuesses5 wordleGuesses6")
          .sort({ wordleWins: -1, wordleTotal: -1 })
          .limit(10)
          .lean();

        return NextResponse.json({
          game: "wordle",
          level: "overall",
          leaderboard: leaderboard.map((u, i) => {
            const wins = u.wordleWins || 0;
            const total = Math.max(u.wordleTotal || 0, wins);
            const winRate = total > 0 ? Math.round((wins / total) * 100) : 0;
            return {
              rank: i + 1,
              username: u.username,
              avatarUrl: avatarSrc(u),
              wins,
              total,
              winRate,
              guesses1: u.wordleGuesses1 || 0,
              guesses2: u.wordleGuesses2 || 0,
              guesses3: u.wordleGuesses3 || 0,
              guesses4: u.wordleGuesses4 || 0,
              guesses5: u.wordleGuesses5 || 0,
              guesses6: u.wordleGuesses6 || 0,
            };
          }),
        });
      }

      // Specific guess count levels: "1", "2", "3", "4", "5", "6"
      const guessNum = parseInt(level, 10);
      if (isNaN(guessNum) || guessNum < 1 || guessNum > 6) {
        return NextResponse.json({ error: "Invalid level" }, { status: 400 });
      }

      const field = `wordleGuesses${guessNum}` as "wordleGuesses1" | "wordleGuesses2" | "wordleGuesses3" | "wordleGuesses4" | "wordleGuesses5" | "wordleGuesses6";
      const leaderboard = await User.find({ [field]: { $gt: 0 } })
        .select(`username avatarVersion wordleWins wordleTotal ${field}`)
        .sort({ [field]: -1, wordleWins: -1 })
        .limit(10)
        .lean();

      return NextResponse.json({
        game: "wordle",
        level,
        leaderboard: leaderboard.map((u, i) => {
          const count = ((u as any)[field] as number) || 0;
          const wins = u.wordleWins || 0;
          const total = Math.max(u.wordleTotal || 0, wins);
          const share = wins > 0 ? Math.round((count / wins) * 100) : 0;
          return {
            rank: i + 1,
            username: u.username,
            avatarUrl: avatarSrc(u),
            count,
            wins,
            total,
            share,
          };
        }),
      });
    }

    if (game === "trex") {
      const leaderboard = await User.find({ bestScoreTrex: { $gt: 0 } })
        .select("username avatarVersion bestScoreTrex")
        .sort({ bestScoreTrex: -1 })
        .limit(10)
        .lean();

      return NextResponse.json({
        game: "trex",
        leaderboard: leaderboard.map((u, i) => ({
          rank: i + 1,
          username: u.username,
          avatarUrl: avatarSrc(u),
          score: u.bestScoreTrex,
        })),
      });
    }

    if (game === "flappybird") {
      const leaderboard = await User.find({ bestScoreFlappy: { $gt: 0 } })
        .select("username avatarVersion bestScoreFlappy")
        .sort({ bestScoreFlappy: -1 })
        .limit(10)
        .lean();

      return NextResponse.json({
        game: "flappybird",
        leaderboard: leaderboard.map((u, i) => ({
          rank: i + 1,
          username: u.username,
          avatarUrl: avatarSrc(u),
          score: u.bestScoreFlappy,
        })),
      });
    }

    if (game === "neonsnake") {
      const leaderboard = await User.find({ bestScoreNeonSnake: { $gt: 0 } })
        .select("username avatarVersion bestScoreNeonSnake")
        .sort({ bestScoreNeonSnake: -1 })
        .limit(10)
        .lean();

      return NextResponse.json({
        game: "neonsnake",
        leaderboard: leaderboard.map((u, i) => ({
          rank: i + 1,
          username: u.username,
          avatarUrl: avatarSrc(u),
          score: u.bestScoreNeonSnake,
        })),
      });
    }

    if (game === "blockdrop") {
      const leaderboard = await User.find({ bestScoreBlockDrop: { $gt: 0 } })
        .select("username avatarVersion bestScoreBlockDrop")
        .sort({ bestScoreBlockDrop: -1 })
        .limit(10)
        .lean();

      return NextResponse.json({
        game: "blockdrop",
        leaderboard: leaderboard.map((u, i) => ({
          rank: i + 1,
          username: u.username,
          avatarUrl: avatarSrc(u),
          score: u.bestScoreBlockDrop,
        })),
      });
    }

    if (game === "wordchain") {
      const leaderboard = await User.find({ wordchainTotal: { $gt: 0 } })
        .select("username avatarVersion wordchainWins wordchainTotal")
        .sort({ wordchainWins: -1, wordchainTotal: -1 })
        .limit(10)
        .lean();

      return NextResponse.json({
        game: "wordchain",
        leaderboard: leaderboard.map((u, i) => ({
          rank: i + 1,
          username: u.username,
          avatarUrl: avatarSrc(u),
          wins: u.wordchainWins,
          total: u.wordchainTotal,
          winRate: u.wordchainTotal > 0 ? Math.round((u.wordchainWins / u.wordchainTotal) * 100) : 0,
        })),
      });
    }

    if (game === "sudoku") {
      const level = searchParams.get("level") || "easy";
      const field = SUDOKU_FIELD_MAP[level];
      if (!field) {
        return NextResponse.json({ error: "Invalid level" }, { status: 400 });
      }

      const leaderboard = await User.find({ [field]: { $gt: 0 } })
        .select(`username avatarVersion ${field}`)
        .sort({ [field]: 1 }) // ascending = fastest time first
        .limit(10)
        .lean();

      return NextResponse.json({
        game: "sudoku",
        level,
        leaderboard: leaderboard.map((u, i) => ({
          rank: i + 1,
          username: u.username,
          avatarUrl: avatarSrc(u),
          time: (u as unknown as Record<string, number>)[field] ?? 0,
        })),
      });
    }

    if (game === "chess") {
      const leaderboard = await User.find({ chessTotal: { $gt: 0 } })
        .select("username avatarVersion chessWins chessTotal")
        .sort({ chessWins: -1, chessTotal: -1 })
        .limit(10)
        .lean();

      return NextResponse.json({
        game: "chess",
        leaderboard: leaderboard.map((u, i) => ({
          rank: i + 1,
          username: u.username,
          avatarUrl: avatarSrc(u),
          wins: u.chessWins || 0,
          total: u.chessTotal || 0,
          winRate:
            (u.chessTotal || 0) > 0
              ? Math.round(((u.chessWins || 0) / u.chessTotal!) * 100)
              : 0,
        })),
      });
    }

    if (game === "aimtrainer") {
      const leaderboard = await User.find({ aimTrainerBestScore: { $gt: 0 } })
        .select("username avatarVersion aimTrainerBestScore aimTrainerBestAccuracy")
        .sort({ aimTrainerBestScore: -1, aimTrainerBestAccuracy: -1 })
        .limit(10)
        .lean();

      return NextResponse.json({
        game: "aimtrainer",
        leaderboard: leaderboard.map((u, i) => ({
          rank: i + 1,
          username: u.username,
          avatarUrl: avatarSrc(u),
          score: u.aimTrainerBestScore || 0,
          accuracy: u.aimTrainerBestAccuracy || 0,
        })),
      });
    }

    if (game === "battleship") {
      const leaderboard = await User.find({ battleshipTotal: { $gt: 0 } })
        .select("username avatarVersion battleshipWins battleshipTotal")
        .sort({ battleshipWins: -1, battleshipTotal: -1 })
        .limit(10)
        .lean();

      return NextResponse.json({
        game: "battleship",
        leaderboard: leaderboard.map((u, i) => ({
          rank: i + 1,
          username: u.username,
          avatarUrl: avatarSrc(u),
          wins: u.battleshipWins || 0,
          total: u.battleshipTotal || 0,
          winRate:
            (u.battleshipTotal || 0) > 0
              ? Math.round(((u.battleshipWins || 0) / u.battleshipTotal!) * 100)
              : 0,
        })),
      });
    }

    if (game === "monopoly") {
      const leaderboard = await User.find({ monopolyTotal: { $gt: 0 } })
        .select("username avatarVersion monopolyWins monopolyTotal")
        .sort({ monopolyWins: -1, monopolyTotal: -1 })
        .limit(10)
        .lean();

      return NextResponse.json({
        game: "monopoly",
        leaderboard: leaderboard.map((u, i) => ({
          rank: i + 1,
          username: u.username,
          avatarUrl: avatarSrc(u),
          wins: u.monopolyWins || 0,
          total: u.monopolyTotal || 0,
          winRate:
            (u.monopolyTotal || 0) > 0
              ? Math.round(((u.monopolyWins || 0) / u.monopolyTotal!) * 100)
              : 0,
        })),
      });
    }

    if (game === "pikachu") {
      const leaderboard = await User.find({ pikachuBestScore: { $gt: 0 } })
        .select("username avatarVersion pikachuBestScore pikachuHighestLevel")
        .sort({ pikachuBestScore: -1 })
        .limit(10)
        .lean();

      return NextResponse.json({
        game: "pikachu",
        leaderboard: leaderboard.map((u, i) => ({
          rank: i + 1,
          username: u.username,
          avatarUrl: avatarSrc(u),
          score: u.pikachuBestScore,
          highestLevel: (u as any).pikachuHighestLevel || 1,
        })),
      });
    }

    if (game === "billiards") {
      const leaderboard = await User.find({ billiardsTotal: { $gt: 0 } })
        .select("username avatarVersion billiardsWins billiardsTotal")
        .sort({ billiardsWins: -1, billiardsTotal: -1 })
        .limit(10)
        .lean();

      return NextResponse.json({
        game: "billiards",
        leaderboard: leaderboard.map((u, i) => ({
          rank: i + 1,
          username: u.username,
          avatarUrl: avatarSrc(u),
          wins: u.billiardsWins || 0,
          total: u.billiardsTotal || 0,
          winRate:
            (u.billiardsTotal || 0) > 0
              ? Math.round(((u.billiardsWins || 0) / u.billiardsTotal!) * 100)
              : 0,
        })),
      });
    }

    if (game === "line98") {
      const leaderboard = await User.find({ bestScoreLine98: { $gt: 0 } })
        .select("username avatarVersion bestScoreLine98")
        .sort({ bestScoreLine98: -1 })
        .limit(10)
        .lean();

      return NextResponse.json({
        game: "line98",
        leaderboard: leaderboard.map((u, i) => ({
          rank: i + 1,
          username: u.username,
          avatarUrl: avatarSrc(u),
          score: u.bestScoreLine98,
        })),
      });
    }

    if (game === "neonsnake") {
      const leaderboard = await User.find({ bestScoreNeonSnake: { $gt: 0 } })
        .select("username avatarVersion bestScoreNeonSnake")
        .sort({ bestScoreNeonSnake: -1 })
        .limit(10)
        .lean();

      return NextResponse.json({
        game: "neonsnake",
        leaderboard: leaderboard.map((u, i) => ({
          rank: i + 1,
          username: u.username,
          avatarUrl: avatarSrc(u),
          score: u.bestScoreNeonSnake,
        })),
      });
    }

    if (game === "blockdrop") {
      const leaderboard = await User.find({ bestScoreBlockDrop: { $gt: 0 } })
        .select("username avatarVersion bestScoreBlockDrop")
        .sort({ bestScoreBlockDrop: -1 })
        .limit(10)
        .lean();

      return NextResponse.json({
        game: "blockdrop",
        leaderboard: leaderboard.map((u, i) => ({
          rank: i + 1,
          username: u.username,
          avatarUrl: avatarSrc(u),
          score: u.bestScoreBlockDrop,
        })),
      });
    }

    if (game === "eggpop") {
      const leaderboard = await User.find({ bestScoreEggPop: { $gt: 0 } })
        .select("username avatarVersion bestScoreEggPop")
        .sort({ bestScoreEggPop: -1 })
        .limit(10)
        .lean();

      return NextResponse.json({
        game: "eggpop",
        leaderboard: leaderboard.map((u, i) => ({
          rank: i + 1,
          username: u.username,
          avatarUrl: avatarSrc(u),
          score: u.bestScoreEggPop,
        })),
      });
    }

    if (game === "nonogram") {
      const level = searchParams.get("level") || "easy";
      const field = NONOGRAM_FIELD_MAP[level];
      if (!field) {
        return NextResponse.json({ error: "Invalid level" }, { status: 400 });
      }

      const leaderboard = await User.find({ [field]: { $gt: 0 } })
        .select(`username avatarVersion ${field}`)
        .sort({ [field]: 1 }) // ascending = fastest time first
        .limit(10)
        .lean();

      return NextResponse.json({
        game: "nonogram",
        level,
        leaderboard: leaderboard.map((u, i) => ({
          rank: i + 1,
          username: u.username,
          avatarUrl: avatarSrc(u),
          time: (u as unknown as Record<string, number>)[field] ?? 0,
        })),
      });
    }

    if (game === "brickbreaker") {
      const leaderboard = await User.find({ bestScoreBrickBreaker: { $gt: 0 } })
        .select("username avatarVersion bestScoreBrickBreaker")
        .sort({ bestScoreBrickBreaker: -1 })
        .limit(10)
        .lean();

      return NextResponse.json({
        game: "brickbreaker",
        leaderboard: leaderboard.map((u, i) => ({
          rank: i + 1,
          username: u.username,
          avatarUrl: avatarSrc(u),
          score: u.bestScoreBrickBreaker,
        })),
      });
    }

    if (game === "spaceinvaders") {
      const leaderboard = await User.find({ bestScoreSpaceInvaders: { $gt: 0 } })
        .select("username avatarVersion bestScoreSpaceInvaders")
        .sort({ bestScoreSpaceInvaders: -1 })
        .limit(10)
        .lean();

      return NextResponse.json({
        game: "spaceinvaders",
        leaderboard: leaderboard.map((u, i) => ({
          rank: i + 1,
          username: u.username,
          avatarUrl: avatarSrc(u),
          score: u.bestScoreSpaceInvaders,
        })),
      });
    }

    if (game === "typecomet" && searchParams.get("level") === "duel") {
      // Keystroke Comet online duels: ranked like the other 1v1 boards (wins, then games played)
      const leaderboard = await User.find({ typecometTotal: { $gt: 0 } })
        .select("username avatarVersion typecometWins typecometTotal")
        .sort({ typecometWins: -1, typecometTotal: -1 })
        .limit(10)
        .lean();

      return NextResponse.json({
        game: "typecomet",
        level: "duel",
        leaderboard: leaderboard.map((u, i) => ({
          rank: i + 1,
          username: u.username,
          avatarUrl: avatarSrc(u),
          wins: u.typecometWins,
          total: u.typecometTotal,
          winRate: u.typecometTotal > 0 ? Math.round((u.typecometWins / u.typecometTotal) * 100) : 0,
        })),
      });
    }

    if (game === "typecomet") {
      const leaderboard = await User.find({ bestScoreTypeComet: { $gt: 0 } })
        .select("username avatarVersion bestScoreTypeComet")
        .sort({ bestScoreTypeComet: -1 })
        .limit(10)
        .lean();

      return NextResponse.json({
        game: "typecomet",
        leaderboard: leaderboard.map((u, i) => ({
          rank: i + 1,
          username: u.username,
          avatarUrl: avatarSrc(u),
          score: u.bestScoreTypeComet,
        })),
      });
    }

    if (game === "tankbattle") {
      const leaderboard = await User.find({ bestScoreTankBattle: { $gt: 0 } })
        .select("username avatarVersion bestScoreTankBattle")
        .sort({ bestScoreTankBattle: -1 })
        .limit(10)
        .lean();

      return NextResponse.json({
        game: "tankbattle",
        leaderboard: leaderboard.map((u, i) => ({
          rank: i + 1,
          username: u.username,
          avatarUrl: avatarSrc(u),
          score: u.bestScoreTankBattle,
        })),
      });
    }

    if (game === "mazemuncher") {
      const leaderboard = await User.find({ bestScoreMazeMuncher: { $gt: 0 } })
        .select("username avatarVersion bestScoreMazeMuncher")
        .sort({ bestScoreMazeMuncher: -1 })
        .limit(10)
        .lean();

      return NextResponse.json({
        game: "mazemuncher",
        leaderboard: leaderboard.map((u, i) => ({
          rank: i + 1,
          username: u.username,
          avatarUrl: avatarSrc(u),
          score: u.bestScoreMazeMuncher,
        })),
      });
    }

    if (game === "latticeburst") {
      const leaderboard = await User.find({ bestScoreLatticeBurst: { $gt: 0 } })
        .select("username avatarVersion bestScoreLatticeBurst")
        .sort({ bestScoreLatticeBurst: -1 })
        .limit(10)
        .lean();

      return NextResponse.json({
        game: "latticeburst",
        leaderboard: leaderboard.map((u, i) => ({
          rank: i + 1,
          username: u.username,
          avatarUrl: avatarSrc(u),
          score: u.bestScoreLatticeBurst,
        })),
      });
    }

    return NextResponse.json({ error: "Missing or invalid ?game= parameter" }, { status: 400 });
  } catch (error) {
    console.error("GET /api/leaderboard error:", error);
    return NextResponse.json(
      { error: "Failed to fetch leaderboard" },
      { status: 500 }
    );
  }
}
