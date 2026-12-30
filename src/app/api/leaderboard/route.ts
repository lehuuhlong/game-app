/**
 * Leaderboard API route: top 10 players of one board.
 *
 * GET /api/leaderboard?game=<id>                    → best score boards (score > 0)
 * GET /api/leaderboard?game=caro                    → 1v1 boards: wins, then games played
 * GET /api/leaderboard?game=caro&level=rating       → Elo board of a rated game (src/config/elo.ts)
 * GET /api/leaderboard?game=minesweeper&level=…     → fastest times (beginner | intermediate | expert)
 * GET /api/leaderboard?game=sudoku&level=…          → fastest times (easy | medium | hard)
 * GET /api/leaderboard?game=nonogram&level=…        → fastest times (easy | medium | hard)
 * GET /api/leaderboard?game=wordle[&level=1…6]      → wins overall, or wins in N guesses
 * GET /api/leaderboard?game=typecomet&level=duel    → Keystroke Comet online duels
 * GET /api/leaderboard?game=typecomet&level=rating  → Keystroke Comet duel Elo
 * …&scope=friends                                   → the same board over the signed-in player and
 *                                                     their friends only (top 50, never cached)
 *
 * Every board is one indexed query on User (see the indexes in src/models/User.ts). Responses
 * are cached briefly at the edge: a board is read far more often than it changes.
 */

import { NextResponse } from "next/server";
import { EMPTY_LOOK, looksOf } from "@/lib/progression/looks";
import dbConnect from "@/lib/mongodb";
import User from "@/models/User";
import { avatarSrc } from "@/lib/avatar";
import { ELO, isEloGame, type EloGame } from "@/config/elo";
import { requireSignedIn } from "@/lib/authSession";
import { friendIdsOf } from "@/lib/friends";

type Row = Record<string, unknown> & { _id: unknown; username: string; avatarVersion?: number };
type Board = {
  /** User fields read besides username and avatar. */
  fields: string[];
  filter: Record<string, unknown>;
  sort: Record<string, 1 | -1>;
  /** Board-specific columns of one row. */
  row: (u: Row) => Record<string, unknown>;
  /** `level` echoed in the response (time, Wordle and duel boards). */
  level?: string;
};

const LIMIT = 10;
/** A friends board lists the player and up to 200 friends: the top 50 of them. */
const FRIENDS_LIMIT = 50;
const CACHE_HEADERS = { "Cache-Control": "public, s-maxage=10, stale-while-revalidate=30" };
const PRIVATE_HEADERS = { "Cache-Control": "private, no-store" };

const num = (u: Row, f: string) => (typeof u[f] === "number" ? (u[f] as number) : 0);

/** Highest score first. */
function scoreBoard(field: string, extra: Record<string, (u: Row) => unknown> = {}, extraFields: string[] = []): Board {
  return {
    fields: [field, ...extraFields],
    filter: { [field]: { $gt: 0 } },
    sort: { [field]: -1 },
    row: (u) => ({ score: num(u, field), ...Object.fromEntries(Object.entries(extra).map(([k, f]) => [k, f(u)])) }),
  };
}

/** 1v1 boards: most wins, then most games. */
function duelBoard(wins: string, total: string, level?: string): Board {
  return {
    fields: [wins, total],
    filter: { [total]: { $gt: 0 } },
    sort: { [wins]: -1, [total]: -1 },
    level,
    row: (u) => {
      const w = num(u, wins);
      const t = num(u, total);
      return { wins: w, total: t, winRate: t > 0 ? Math.round((w / t) * 100) : 0 };
    },
  };
}

/** Elo boards: highest rating, then most rated games. */
function ratingBoard(game: EloGame): Board {
  const path = `ratings.${game}`;
  return {
    fields: [path],
    filter: { [`${path}.games`]: { $gt: 0 } },
    sort: { [`${path}.rating`]: -1, [`${path}.games`]: -1 },
    level: "rating",
    row: (u) => {
      const r = ((u.ratings as Record<string, Record<string, unknown>> | undefined)?.[game] ?? {}) as Row;
      const games = num(r, "games");
      return {
        rating: num(r, "rating"),
        peak: num(r, "peak"),
        games,
        wins: num(r, "wins"),
        losses: num(r, "losses"),
        draws: num(r, "draws"),
        provisional: games < ELO.provisionalGames,
      };
    },
  };
}

/** Fastest time first (0 = never cleared, left out). */
function timeBoard(field: string, level: string): Board {
  return {
    fields: [field],
    filter: { [field]: { $gt: 0 } },
    sort: { [field]: 1 },
    level,
    row: (u) => ({ time: num(u, field) }),
  };
}

const SCORE_BOARDS: Record<string, Board> = {
  "2048": scoreBoard("bestScore2048", { highestTile: (u) => num(u, "highest2048Tile") }, ["highest2048Tile"]),
  trex: scoreBoard("bestScoreTrex"),
  flappybird: scoreBoard("bestScoreFlappy"),
  neonsnake: scoreBoard("bestScoreNeonSnake"),
  blockdrop: scoreBoard("bestScoreBlockDrop"),
  tettreats: scoreBoard("bestScoreTetTreats"),
  goattrails: scoreBoard("bestScoreGoatTrails"),
  line98: scoreBoard("bestScoreLine98"),
  eggpop: scoreBoard("bestScoreEggPop"),
  brickbreaker: scoreBoard("bestScoreBrickBreaker"),
  spaceinvaders: scoreBoard("bestScoreSpaceInvaders"),
  typecomet: scoreBoard("bestScoreTypeComet"),
  tankbattle: scoreBoard("bestScoreTankBattle"),
  mazemuncher: scoreBoard("bestScoreMazeMuncher"),
  latticeburst: scoreBoard("bestScoreLatticeBurst"),
  pikachu: scoreBoard("pikachuBestScore", { highestLevel: (u) => num(u, "pikachuHighestLevel") || 1 }, ["pikachuHighestLevel"]),
  aimtrainer: {
    ...scoreBoard("aimTrainerBestScore", { accuracy: (u) => num(u, "aimTrainerBestAccuracy") }, ["aimTrainerBestAccuracy"]),
    sort: { aimTrainerBestScore: -1, aimTrainerBestAccuracy: -1 },
  },
  caro: duelBoard("caroWins", "caroTotal"),
  chess: duelBoard("chessWins", "chessTotal"),
  battleship: duelBoard("battleshipWins", "battleshipTotal"),
  monopoly: duelBoard("monopolyWins", "monopolyTotal"),
  billiards: duelBoard("billiardsWins", "billiardsTotal"),
  wordchain: duelBoard("wordchainWins", "wordchainTotal"),
};

const TIME_FIELDS: Record<string, { fallback: string; levels: Record<string, string> }> = {
  minesweeper: {
    fallback: "beginner",
    levels: { beginner: "msBestBeginner", intermediate: "msBestIntermediate", expert: "msBestExpert" },
  },
  sudoku: {
    fallback: "easy",
    levels: { easy: "sudokuBestEasy", medium: "sudokuBestMedium", hard: "sudokuBestHard" },
  },
  nonogram: {
    fallback: "easy",
    levels: { easy: "nonogramBestEasy", medium: "nonogramBestMedium", hard: "nonogramBestHard" },
  },
};

const WORDLE_GUESS_FIELDS = [1, 2, 3, 4, 5, 6].map((n) => `wordleGuesses${n}`);

function wordleBoard(level: string): Board | null {
  if (level === "overall") {
    return {
      fields: ["wordleWins", "wordleTotal", ...WORDLE_GUESS_FIELDS],
      filter: { $or: [{ wordleTotal: { $gt: 0 } }, { wordleWins: { $gt: 0 } }] },
      sort: { wordleWins: -1, wordleTotal: -1 },
      level,
      row: (u) => {
        const wins = num(u, "wordleWins");
        const total = Math.max(num(u, "wordleTotal"), wins);
        return {
          wins,
          total,
          winRate: total > 0 ? Math.round((wins / total) * 100) : 0,
          ...Object.fromEntries(WORDLE_GUESS_FIELDS.map((f, i) => [`guesses${i + 1}`, num(u, f)])),
        };
      },
    };
  }
  // Specific guess count levels: "1" … "6"
  const n = Number(level);
  if (!Number.isInteger(n) || n < 1 || n > 6) return null;
  const field = `wordleGuesses${n}`;
  return {
    fields: ["wordleWins", "wordleTotal", field],
    filter: { [field]: { $gt: 0 } },
    sort: { [field]: -1, wordleWins: -1 },
    level,
    row: (u) => {
      const count = num(u, field);
      const wins = num(u, "wordleWins");
      const total = Math.max(num(u, "wordleTotal"), wins);
      return { count, wins, total, share: wins > 0 ? Math.round((count / wins) * 100) : 0 };
    },
  };
}

/** The board a request names, an "invalid level" marker, or null for an unknown game. */
function resolveBoard(game: string, levelParam: string | null): Board | "invalid-level" | null {
  if (levelParam === "rating" && isEloGame(game)) return ratingBoard(game);
  if (game === "typecomet" && levelParam === "duel") return duelBoard("typecometWins", "typecometTotal", "duel");
  if (game === "wordle") return wordleBoard(levelParam || "overall") ?? "invalid-level";
  const timed = TIME_FIELDS[game];
  if (timed) {
    const level = levelParam || timed.fallback;
    const field = timed.levels[level];
    return field ? timeBoard(field, level) : "invalid-level";
  }
  return SCORE_BOARDS[game] ?? null;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const game = searchParams.get("game") ?? "";
    const board = resolveBoard(game, searchParams.get("level"));
    if (board === "invalid-level") {
      return NextResponse.json({ error: "Invalid level" }, { status: 400 });
    }
    if (!board) {
      return NextResponse.json({ error: "Missing or invalid ?game= parameter" }, { status: 400 });
    }

    await dbConnect();
    const friendsScope = searchParams.get("scope") === "friends";
    let scope: Record<string, unknown> = {};
    if (friendsScope) {
      const auth = await requireSignedIn(request);
      if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status, headers: PRIVATE_HEADERS });
      scope = { _id: { $in: [auth.userId, ...(await friendIdsOf(auth.userId))] } };
    }
    // Suspended accounts (admin page) never rank.
    const rows = (await User.find({ ...board.filter, ...scope, banned: { $ne: true } })
      .select(["username", "avatarVersion", ...board.fields].join(" "))
      .sort(board.sort)
      .limit(friendsScope ? FRIENDS_LIMIT : LIMIT)
      .lean()) as unknown as Row[];
    // Everyone sees each player's frame, title and pinned badges.
    const looks = await looksOf(rows.map((u) => String((u as { _id?: unknown })._id ?? "")));

    return NextResponse.json(
      {
        game,
        ...(board.level !== undefined ? { level: board.level } : {}),
        leaderboard: rows.map((u, i) => ({
          rank: i + 1,
          username: u.username,
          avatarUrl: avatarSrc(u as { _id: unknown; avatarVersion?: number }),
          look: looks.get(String((u as { _id?: unknown })._id ?? "")) ?? EMPTY_LOOK,
          ...board.row(u),
        })),
      },
      { headers: friendsScope ? PRIVATE_HEADERS : CACHE_HEADERS }
    );
  } catch (error) {
    console.error("GET /api/leaderboard error:", error);
    return NextResponse.json({ error: "Failed to fetch leaderboard" }, { status: 500 });
  }
}
