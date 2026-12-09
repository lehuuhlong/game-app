/**
 * Matches API route — full implementation.
 *
 * GET  /api/matches                  → List recent matches
 * GET  /api/matches?gameType=2048    → Filter by game type
 * GET  /api/matches?username=…       → A player's history: their last 30 for the player, the last 5 for anyone else
 * POST /api/matches                  → Record a completed match
 */

import { NextResponse } from "next/server";
import mongoose from "mongoose";
import dbConnect from "@/lib/mongodb";
import Match from "@/models/Match";
import User from "@/models/User";
import { verifyDuelResult, verifyMatchResult } from "@/lib/duelSignature";
import { sanitizeUsername, usernameKey } from "@/lib/username";


// Mutex map to deduplicate concurrent match requests in flight
const inFlightMatchSubmissions = new Map<string, Promise<{ status: number; data: any }>>();

export async function GET(request: Request) {
  try {
    const rate = await checkRateLimit(`matches_get:${getClientIp(request)}`, 120, 60_000);
    if (!rate.success) {
      return NextResponse.json(
        { error: "Too many requests. Please slow down." },
        { status: 429, headers: { "Retry-After": String(rate.retryAfter) } }
      );
    }
    await dbConnect();

    const { searchParams } = new URL(request.url);
    const gameType = searchParams.get("gameType");
    const username = searchParams.get("username");
    const limit = Math.min(Math.max(parseInt(searchParams.get("limit") || "20", 10) || 20, 1), 100);
    const page = Math.min(Math.max(parseInt(searchParams.get("page") || "1", 10) || 1, 1), Math.floor(MAX_SKIP / limit) + 1);
    const skip = (page - 1) * limit;

    const filter: Record<string, unknown> = {};
    if (gameType && gameType !== "all") {
      filter.gameType = gameType;
    }
    // A player's history: the owner reads their last OWNER_HISTORY matches, everyone else the
    // last VISITOR_HISTORY (the totals stay exact; only the rows are capped).
    let historyCap: number | null = null;
    if (username) {
      // Index lookups only: the player's account (exact name, then the same-name key), and
      // their rows by userId. Rows stored before userIds existed are linked by
      // scripts/migrate-audit-2026-12.mjs; a name without an account matches its exact rows.
      const name = sanitizeUsername(username);
      const targetUser =
        (await User.findOne({ username: name }).select("_id").lean()) ??
        (await User.findOne({ usernameKey: usernameKey(name) }).select("_id").lean());
      const viewer = getAuthClaims(request)?.userId;
      historyCap = targetUser && viewer === String(targetUser._id) ? OWNER_HISTORY : VISITOR_HISTORY;
      if (targetUser) {
        filter["players.userId"] = targetUser._id;
      } else {
        // Name matches ignore bot players, so a name equal to a bot's ("Hard Bot") doesn't
        // inherit every bot game.
        filter.players = { $elemMatch: { username: name, isBot: { $ne: true } } };
      }
    }

    const take = historyCap === null ? limit : Math.max(0, Math.min(limit, historyCap - skip));
    const [matches, total] = await Promise.all([
      take === 0
        ? Promise.resolve([])
        : Match.find(filter)
            // Line 98's action log is stored for audits but never shown; keep it off the wire.
            .select("-__v -gameData.actionLog")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(take)
            .lean(),
      // The unfiltered total is a metadata read, not a collection scan.
      Object.keys(filter).length === 0 ? Match.estimatedDocumentCount() : Match.countDocuments(filter),
    ]);
    const listed = historyCap === null ? total : Math.min(total, historyCap);

    // Fetch current profile (username and avatarUrl) by both userId and username
    const userIdsToFetch = Array.from(
      new Set(
        matches
          .flatMap((m) => m.players.map((p) => p.userId?.toString()))
          .filter(Boolean)
      )
    );
    const usernamesToFetch = Array.from(
      new Set(
        matches
          .flatMap((m) => m.players.filter((p) => !p.isBot).map((p) => p.username))
          .filter(Boolean)
      )
    );

    const queryOr: Record<string, unknown>[] = [];
    if (userIdsToFetch.length > 0) {
      queryOr.push({ _id: { $in: userIdsToFetch } });
    }
    if (usernamesToFetch.length > 0) {
      queryOr.push({
        username: {
          $in: usernamesToFetch,
        },
      });
    }

    const users = queryOr.length > 0
      ? await User.find({ $or: queryOr })
          .select("_id username avatarVersion")
          .lean()
      : [];

    const userByIdMap = new Map<string, { username: string; avatarUrl: string | null }>();
    const userByNameMap = new Map<string, { username: string; avatarUrl: string | null }>();

    for (const u of users) {
      const data = { username: u.username, avatarUrl: avatarSrc(u) };
      userByIdMap.set(u._id.toString(), data);
      userByNameMap.set(u.username, data);
    }

    // Map each match participant to their LATEST username and avatarUrl
    const enrichedMatches = matches.map((m) => ({
      ...m,
      players: m.players.map((p) => {
        if (p.isBot) return { ...p, avatarUrl: null };
        const u =
          (p.userId ? userByIdMap.get(p.userId.toString()) : null) ||
          (p.username ? userByNameMap.get(p.username) : null);
        return {
          ...p,
          username: u ? u.username : p.username,
          avatarUrl: u ? u.avatarUrl : null,
        };
      }),
    }));

    return NextResponse.json({
      matches: enrichedMatches,
      pagination: {
        page,
        limit,
        total,
        // Pages past the skip clamp would repeat rows, so the count stops there
        totalPages: Math.min(Math.ceil(listed / limit), Math.floor(MAX_SKIP / limit) + 1),
        /** Rows this viewer may page through (the history cap), or null without one. */
        historyCap,
      },
    });
  } catch (error) {
    console.error("GET /api/matches error:", error);
    return NextResponse.json(
      { error: "Failed to fetch matches" },
      { status: 500 }
    );
  }
}

import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { verifyAndConsumeGameSession } from "@/lib/gameSession";
import { isFastArcade as isFastArcadeGame } from "@/config/gameRules";
import { checkReplay, isReplayedGame, replayMode, withoutReplayLog } from "@/lib/replay";
import { checkMinesweeperLog } from "@/lib/minesweeperServer";
import { CONTINUE_RULES } from "@/config/progression/continues";
import { paidContinues } from "@/lib/progression/actions";
import { finishDailyRun } from "@/lib/daily";
import { finishWeeklyRun } from "@/lib/weekly";
import { recordOpsEvent } from "@/lib/opsLog";
import { BOT_GAMES, botDisplayName, isBotLevel, type BotLevel } from "@/lib/botMatch";
import { avatarSrc } from "@/lib/avatar";
import { awardMatchRewards } from "@/lib/progression/matchRewards";
import { applyMatchRatings } from "@/lib/elo";
import { getAuthClaims } from "@/lib/authSession";

/** Matches of a player's history the player sees on their own profile. */
const OWNER_HISTORY = 30;
/** Matches of a player's history everyone else sees. */
const VISITOR_HISTORY = 5;
/** Deepest skip GET /api/matches allows (a page past it is clamped to the last one). */
const MAX_SKIP = 5_000;
/** Largest table any game seats (Monopoly). */
const MAX_PLAYERS = 6;
/** Largest stored gameData (serialized, without the audit log), after replay logs are stripped. */
const MAX_GAME_DATA_CHARS = 32_000;
/** Most entries in a stored audit log (Line 98 `actionLog`). */
const MAX_ACTION_LOG = 20_000;
/** Largest serialized audit log: Line 98 moves are { t, from: {r,c}, to: {r,c} }, about 70 characters each. */
const MAX_ACTION_LOG_CHARS = 500_000;
/** Games that keep an `actionLog` on the stored match (it predates replay and stays for audits). */
const ACTION_LOG_GAMES: readonly string[] = ["line98"];

/** One audit-log entry: a number, or a flat tuple/record of numbers (nested once, e.g. from/to cells). */
function isSmallEntry(entry: unknown, depth = 0): boolean {
  if (typeof entry === "number") return Number.isFinite(entry);
  if (!entry || typeof entry !== "object" || depth > 1) return false;
  const values = Array.isArray(entry) ? entry : Object.values(entry);
  return values.length <= 8 && values.every((v) => isSmallEntry(v, depth + 1));
}

const MULTIPLAYER_GAMES = [
  "caro",
  "chess",
  "battleship",
  "wordchain",
  "monopoly",
  "billiards",
];

export async function POST(request: Request) {
  try {
    const clientIp = getClientIp(request);
    const body = await request.json().catch(() => ({}));
    const { gameType, players, duration, gameData, sessionToken } = body;

    const isFastArcade = typeof gameType === "string" && isFastArcadeGame(gameType);
    // Keystroke Comet duels count towards win stats: they get the 1v1 limit, not the arcade one
    const limit = isFastArcade && gameData?.mode !== "duel" ? 60 : 25;
    const rateCheck = await checkRateLimit(`match_post:${clientIp}`, limit, 60_000);
    if (!rateCheck.success) {
      return NextResponse.json(
        { error: "Too many match submissions. Please slow down." },
        { status: 429, headers: { "Retry-After": String(rateCheck.retryAfter) } }
      );
    }

    await dbConnect();


    if (!gameType || !players || !Array.isArray(players) || players.length === 0) {
      return NextResponse.json(
        { error: "gameType and players[] are required" },
        { status: 400 }
      );
    }
    // Bounded shapes: no game seats more than MAX_PLAYERS, names are short, and the stored
    // gameData stays small (replay logs are stripped before storing, see withoutReplayLog).
    if (
      players.length > MAX_PLAYERS ||
      players.some((p: unknown) => {
        const name = (p as { username?: unknown } | null)?.username;
        return !p || typeof p !== "object" || (name !== undefined && (typeof name !== "string" || name.length > 40));
      })
    ) {
      return NextResponse.json({ error: "Invalid players" }, { status: 400 });
    }
    if (gameData !== undefined && gameData !== null && (typeof gameData !== "object" || Array.isArray(gameData))) {
      return NextResponse.json({ error: "Invalid gameData" }, { status: 400 });
    }
    // A reported score is a finite number: a string would skip the replay's score comparison and
    // then be cast by Mongoose. Nothing is consumed before this check.
    if (players.some((p: { score?: unknown }) => p.score !== undefined && (typeof p.score !== "number" || !Number.isFinite(p.score)))) {
      return NextResponse.json({ error: "Invalid player score" }, { status: 400 });
    }
    // One account cannot fill two seats, and a run token records exactly one player (a second row
    // would skip the seeded replay, which runs on single-player submissions).
    const seatedIds = players
      .filter((p: { isBot?: unknown; userId?: unknown }) => p.isBot !== true && p.userId)
      .map((p: { userId?: unknown }) => String(p.userId));
    if (new Set(seatedIds).size !== seatedIds.length) {
      return NextResponse.json({ error: "Duplicate players in match" }, { status: 400 });
    }
    if (typeof sessionToken === "string" && sessionToken && players.length !== 1) {
      return NextResponse.json({ error: "A solo run records exactly one player" }, { status: 400 });
    }

    // Practice games against the built-in bot: recorded for match history only,
    // never counted towards the win/total stats behind the leaderboards.
    const isBotPlayer = (p: unknown) => (p as { isBot?: unknown } | null)?.isBot === true;
    const isBotMatch = players.some(isBotPlayer);
    let botLevel: BotLevel | null = null;
    if (isBotMatch) {
      type IncomingPlayer = { username?: unknown; result?: unknown };
      const human = players.find((p: unknown) => !isBotPlayer(p)) as IncomingPlayer | undefined;
      const bot = players.find(isBotPlayer) as IncomingPlayer | undefined;
      const validResults =
        (human?.result === "draw" && bot?.result === "draw") ||
        (human?.result === "win" && bot?.result === "loss") ||
        (human?.result === "loss" && bot?.result === "win");
      if (
        !(BOT_GAMES as readonly string[]).includes(gameType) ||
        players.length !== 2 ||
        !human ||
        typeof human.username !== "string" ||
        !human.username.trim() ||
        !isBotLevel(gameData?.botLevel) ||
        !validResults
      ) {
        return NextResponse.json({ error: "Invalid bot match" }, { status: 400 });
      }
      // Bot games are recorded only for the signed-in player who played them.
      const humanId = (human as { userId?: unknown }).userId;
      if (typeof humanId !== "string" || getAuthClaims(request)?.userId !== humanId) {
        return NextResponse.json({ error: "Please sign in to record bot games" }, { status: 401 });
      }
      botLevel = gameData.botLevel;
    }

    // Keystroke Comet is a solo score game with an online duel mode: only duel records count
    // towards typecometWins / typecometTotal (solo runs post a single player).
    const isTypeCometDuel = gameType === "typecomet" && gameData?.mode === "duel";
    if (isTypeCometDuel) {
      // Results must agree with each other and with the reported winner: one win + one loss, or two draws
      const results = players.map((p: { result?: unknown }) => p?.result);
      const winnerName = gameData?.winner;
      const decided =
        results.includes("win") &&
        results.includes("loss") &&
        typeof winnerName === "string" &&
        players.some((p: { username?: unknown; result?: unknown }) => p?.username === winnerName && p?.result === "win");
      const drawn = results.every((r: unknown) => r === "draw") && winnerName === null;
      if (players.length !== 2 || sessionToken || !(decided || drawn)) {
        return NextResponse.json({ error: "Invalid duel match" }, { status: 400 });
      }
      // The socket server decided this duel and signed the result: only a verified result counts
      const signed = verifyDuelResult(
        {
          roomId: String(gameData.roomId ?? ""),
          round: Number(gameData.moves),
          winner: typeof winnerName === "string" ? winnerName : null,
          reason: String(gameData.reason ?? ""),
          issuedAt: Number(gameData.issuedAt),
          players: players.map((p: { username?: unknown; userId?: unknown; score?: unknown }) => ({
            username: String(p?.username ?? ""),
            userId: p?.userId ? String(p.userId) : undefined,
            score: Number(p?.score),
          })),
        },
        gameData.signature,
      );
      if (!signed) {
        recordOpsEvent({ kind: "match_rejected", game: gameType, reason: "Duel result signature did not verify", where: "match" });
        return NextResponse.json({ error: "Duel result could not be verified" }, { status: 403 });
      }
    }

    // Online multiplayer matches are decided by the socket server, which signs the result
    // (socket-server/core/matchSignature.ts). Only a verified result is recorded, so nobody can
    // POST a made-up win. Bot practice games are history only and stay unsigned.
    const isSignedMultiplayer = MULTIPLAYER_GAMES.includes(gameType) && !isBotMatch;
    if (isSignedMultiplayer) {
      const signed = gameData?.signed;
      if (!signed || typeof signed !== "object" || sessionToken) {
        return NextResponse.json({ error: "Match result is not signed" }, { status: 400 });
      }
      const winnerName = typeof signed.winner === "string" ? signed.winner : null;
      // Every player's result must follow from the signed winner (null = draw)
      const consistent = players.every(
        (p: { username?: unknown; result?: unknown }) =>
          p?.result === (winnerName === null ? "draw" : p?.username === winnerName ? "win" : "loss")
      );
      if (!consistent) {
        return NextResponse.json({ error: "Invalid match result" }, { status: 400 });
      }
      const verified = verifyMatchResult(
        {
          gameType,
          roomId: String(gameData.roomId ?? ""),
          round: Number(signed.round),
          winner: winnerName,
          reason: String(signed.reason ?? ""),
          issuedAt: Number(signed.issuedAt),
          players: players.map((p: { username?: unknown; userId?: unknown; score?: unknown }) => ({
            username: String(p?.username ?? ""),
            userId: p?.userId ? String(p.userId) : undefined,
            score: Number(p?.score),
          })),
        },
        signed.signature,
      );
      if (!verified) {
        recordOpsEvent({ kind: "match_rejected", game: gameType, reason: "Match result signature did not verify", where: "match" });
        return NextResponse.json({ error: "Match result could not be verified" }, { status: 403 });
      }
    }

    // Multiplayer integrity check: At least 2 distinct players, at most 1 winner
    if ((MULTIPLAYER_GAMES.includes(gameType) || isTypeCometDuel) && !isBotMatch) {
      if (players.length < 2) {
        return NextResponse.json(
          { error: "Multiplayer match requires at least 2 distinct players" },
          { status: 400 }
        );
      }
      const p1Name = (players[0].username || "").trim();
      const p2Name = (players[1].username || "").trim();
      // In production, block players from playing against themselves to farm stats
      if (process.env.NODE_ENV === "production" && p1Name && p2Name && p1Name === p2Name) {
        return NextResponse.json(
          { error: "Match cannot be recorded with identical players" },
          { status: 400 }
        );
      }
      const winCount = players.filter((p: any) => p.result === "win").length;
      if (winCount > 1) {
        return NextResponse.json(
          { error: "Multiplayer match cannot have more than 1 winner" },
          { status: 400 }
        );
      }
    }

    // Every other record (solo runs) needs the run's session token: nothing is stored from a
    // bare request, so nobody can write made-up runs into another player's history.
    if (!isBotMatch && !isSignedMultiplayer && !isTypeCometDuel && (typeof sessionToken !== "string" || !sessionToken)) {
      return NextResponse.json({ error: "A game session is required to record this match" }, { status: 403 });
    }
    if (gameData) {
      // Only games that use the audit log may keep one; its entries are small numeric records
      // and its size is bounded. Everything else is bounded by serialized size.
      const { actionLog, ...rest } = withoutReplayLog(gameType, gameData) as Record<string, unknown>;
      const keepsLog = ACTION_LOG_GAMES.includes(gameType) && actionLog !== undefined;
      const badLog =
        keepsLog &&
        (!Array.isArray(actionLog) ||
          actionLog.length > MAX_ACTION_LOG ||
          !actionLog.every((e) => isSmallEntry(e)) ||
          JSON.stringify(actionLog).length > MAX_ACTION_LOG_CHARS);
      if (badLog || JSON.stringify(rest).length > MAX_GAME_DATA_CHARS) {
        return NextResponse.json({ error: "Match data is too large" }, { status: 413 });
      }
    }

    // Cryptographic session verification (solo runs)
    let matchDuration = isBotMatch
      ? Math.min(Math.max(0, Math.floor(Number(duration) || 0)), 24 * 60 * 60)
      : duration || 0;
    // A verified token is single-use (GameSession.matchSubmitted is claimed atomically), so it
    // already guarantees one record per run; time-window duplicate guards must not apply to it.
    let sessionConsumed = false;
    /** Account the consumed token is bound to ("guest" for none). */
    let tokenOwner: string | null = null;
    if (sessionToken && typeof sessionToken === "string") {
      const sessionVerification = await verifyAndConsumeGameSession(
        sessionToken,
        gameType,
        { action: "match" }
      );
      if (!sessionVerification.valid) {
        return NextResponse.json(
          { error: sessionVerification.error || "Invalid game session" },
          { status: sessionVerification.status || 400 }
        );
      }
      // The server's run clock is the duration, even when it is 0: the client's value is never
      // used for a run that carries a token (anti-cheat, rewards and the stored match).
      matchDuration = sessionVerification.elapsedSeconds ?? 0;
      sessionConsumed = true;
      tokenOwner = sessionVerification.claims?.userSegment ?? "guest";
      // Seeded solo games: the run's input log must replay to the posted result
      const soloPlayer = players.length === 1 ? players[0] : null;
      if (soloPlayer) {
        const runData: Record<string, unknown> = { ...(gameData ?? {}), score: soloPlayer.score, result: soloPlayer.result };
        // Revives in the log are accepted only up to the continues this account paid for in this run.
        const matchClaims = sessionVerification.claims;
        let paid = 0;
        if (
          matchClaims && matchClaims.seed && isReplayedGame(gameType) && CONTINUE_RULES[gameType] &&
          !matchClaims.day && !matchClaims.week && matchClaims.userSegment !== "guest"
        ) {
          try {
            paid = await paidContinues(matchClaims.userSegment, matchClaims.runId);
          } catch (err) {
            // The token is already consumed: a lookup failure must not burn the run, so count no paid revives
            console.error("Could not read the paid continues of the run:", err);
          }
        }
        const replayRejection = checkReplay(
          gameType,
          matchClaims,
          runData,
          "match",
          paid
        );
        if (replayRejection) {
          return NextResponse.json({ error: replayRejection }, { status: 400 });
        }
        // Minesweeper: a win's log must be the one the act route answered (its mines are server-only).
        const minesLog =
          gameType === "minesweeper"
            ? await checkMinesweeperLog(matchClaims, runData, "match", replayMode())
            : { matches: true, rejection: null };
        if (minesLog.rejection) {
          return NextResponse.json({ error: minesLog.rejection }, { status: 400 });
        }
        // Daily Challenge run: this record finishes the player's ranked attempt (once).
        if (sessionVerification.claims?.day) {
          await finishDailyRun(
            sessionVerification.claims,
            runData,
            sessionVerification.elapsedSeconds ?? 0,
            minesLog.matches
          );
        }
        // Weekly Tournament run: this record finishes that attempt (once).
        if (sessionVerification.claims?.week) {
          await finishWeeklyRun(
            sessionVerification.claims,
            runData,
            sessionVerification.elapsedSeconds ?? 0,
            minesLog.matches
          );
        }
      }
    }

    // Auto-link user IDs if not provided & load full user models to update stats
    const humanPlayers = players.filter((p: unknown) => !isBotPlayer(p));
    const validUserIds = humanPlayers
      .map((p: any) => p.userId?.toString())
      .filter((id: any) => id && mongoose.Types.ObjectId.isValid(id));
    const usernames = humanPlayers
      .map((p: any) => p.username?.toString())
      .filter(Boolean);
    // Signed online results name their accounts by userId (the socket server takes it from the
    // player's sign-in); a player without one was a guest and is never matched to an account
    // by name.
    const resolveByName = !isSignedMultiplayer && !isTypeCometDuel;

    const queryOr: Record<string, unknown>[] = [];
    if (validUserIds.length > 0) queryOr.push({ _id: { $in: validUserIds } });
    if (usernames.length > 0) {
      queryOr.push({
        username: {
          $in: usernames,
        },
      });
    }

    // Stats are written with $inc below; these documents only resolve ids and names.
    const existingUsers = queryOr.length > 0
      ? await User.find({ $or: queryOr }).select("-pikachuSavedGame")
      : [];

    const userById = new Map<string, any>(
      existingUsers.map((u) => [u._id.toString(), u])
    );
    const userByName = new Map<string, any>(
      existingUsers.map((u) => [u.username, u])
    );

    const formattedPlayers = players.map((p: any) => {
      if (isBotPlayer(p) && botLevel) {
        // The server owns the bot's identity so it can never pose as a real user.
        return {
          userId: null,
          username: botDisplayName(botLevel),
          score: p.result === "win" ? 1 : 0,
          result: p.result,
          isBot: true,
        };
      }
      const u =
        (p.userId && mongoose.Types.ObjectId.isValid(p.userId.toString())
          ? userById.get(p.userId.toString())
          : null) ||
        (p.username && resolveByName ? userByName.get(p.username) : null);
      return {
        userId: u ? u._id : (p.userId && mongoose.Types.ObjectId.isValid(p.userId.toString()) ? p.userId : null),
        username: u ? u.username : p.username,
        score: p.score ?? 0,
        result: p.result,
      };
    });

    // A run token records only for its own player: a guest token cannot post a run for an
    // account, and an account's token cannot post one for somebody else.
    if (tokenOwner !== null) {
      const owner = tokenOwner === "guest" ? null : tokenOwner;
      const foreign = formattedPlayers.some(
        (p: { userId?: unknown; isBot?: boolean }) => !p.isBot && (p.userId ? String(p.userId) : null) !== owner
      );
      if (foreign) {
        return NextResponse.json({ error: "User does not match game session owner" }, { status: 403 });
      }
    }

    // Duel stats need two real, different accounts (not two names on one account)
    if (isTypeCometDuel) {
      const ids = formattedPlayers.map((p: { userId?: unknown }) => (p.userId ? String(p.userId) : ""));
      const known = ids.every((id: string) => id && userById.has(id));
      if (!known || ids[0] === ids[1]) {
        return NextResponse.json({ error: "Duel matches need two different registered players" }, { status: 400 });
      }
    }

    const sanitizeUser = (u: any) => ({
      id: u._id.toString(),
      username: u.username,
      avatarUrl: avatarSrc(u),
      caroWins: u.caroWins ?? 0,
      caroTotal: u.caroTotal ?? 0,
      chessWins: u.chessWins ?? 0,
      chessTotal: u.chessTotal ?? 0,
      battleshipWins: u.battleshipWins ?? 0,
      battleshipTotal: u.battleshipTotal ?? 0,
      wordchainWins: u.wordchainWins ?? 0,
      wordchainTotal: u.wordchainTotal ?? 0,
      monopolyWins: u.monopolyWins ?? 0,
      monopolyTotal: u.monopolyTotal ?? 0,
      billiardsWins: u.billiardsWins ?? 0,
      billiardsTotal: u.billiardsTotal ?? 0,
      typecometWins: u.typecometWins ?? 0,
      typecometTotal: u.typecometTotal ?? 0,
      ratings: u.ratings ?? {},
    });

    const sortedUsernames = usernames
      .map((name: string) => name.trim())
      .sort()
      .join(":");

    const tokenOnly = sessionConsumed && !isTypeCometDuel && !isSignedMultiplayer && !(gameData && gameData.roomId);
    const lockKey = tokenOnly
      ? `session:${sessionToken}`
      : isSignedMultiplayer
      ? `${gameType}:${gameData.signed.signature}`
      : gameData && gameData.roomId
      ? `${gameType}:${gameData.roomId}:${gameData.moves ?? gameData.movesCount ?? ""}`
      : `${gameType}:${sortedUsernames}:${gameData?.moves ?? gameData?.movesCount ?? ""}`;

    // If an identical match post is currently in flight, await its result to avoid duplicate DB insertions
    const existingInFlight = inFlightMatchSubmissions.get(lockKey);
    if (existingInFlight) {
      const res = await existingInFlight;
      return NextResponse.json(res.data, { status: res.status });
    }

    const submissionPromise = (async () => {
      // Server-side duplicate match guard: Prevent saving identical match if posted within 30 seconds
      const thirtySecondsAgo = new Date(Date.now() - 30_000);
      let duplicateQuery: Record<string, unknown> = {
        gameType,
        createdAt: { $gte: thirtySecondsAgo },
      };

      if (isTypeCometDuel) {
        // A signed result counts once, ever (no 30 s window: replays are refused for good)
        duplicateQuery = { gameType, "gameData.signature": gameData.signature };
      } else if (isSignedMultiplayer) {
        duplicateQuery = { gameType, "gameData.signed.signature": gameData.signed.signature };
      } else if (gameData && gameData.roomId) {
        duplicateQuery["gameData.roomId"] = gameData.roomId;
        if (gameData.moves !== undefined) {
          duplicateQuery["gameData.moves"] = gameData.moves;
        }
      } else {
        duplicateQuery["players.username"] = {
          $all: usernames,
        };
        // Tokenless solo posts: only an identical result counts as a resend, so two quick
        // runs (or two guests) with different scores are both kept.
        if (players.length === 1) {
          duplicateQuery["players.score"] = Number(players[0]?.score) || 0;
        }
      }

      const duplicateMatch = tokenOnly ? null : await Match.findOne(duplicateQuery);
      if (duplicateMatch) {
        // Re-fetch users to get their latest saved stats from MongoDB
        const freshUsers = queryOr.length > 0 ? await User.find({ $or: queryOr }) : [];
        return {
          status: 200,
          data: { match: duplicateMatch, users: freshUsers.map(sanitizeUser) },
        };
      }

      let storedGameData =
        isBotMatch && botLevel
          ? {
              roomId: String(gameData.roomId ?? "").slice(0, 64),
              mode: "bot",
              botLevel,
              playerSide: String(gameData.playerSide ?? "").slice(0, 8),
              moves: Math.max(0, Math.floor(Number(gameData.moves) || 0)),
              reason: String(gameData.reason ?? "").slice(0, 32),
            }
          : gameData && typeof gameData === "object"
          ? withoutReplayLog(gameType, gameData)
          : {};
      // The audit log is kept only for the games that use it.
      if (!ACTION_LOG_GAMES.includes(gameType) && "actionLog" in storedGameData) {
        const kept: Record<string, unknown> = { ...storedGameData };
        delete kept.actionLog;
        storedGameData = kept;
      }
      // Only a verified signed result may carry a signature (the unique signature indexes cover
      // every game type): a solo or bot match must not be able to take another result's key.
      if (!isSignedMultiplayer && !isTypeCometDuel) {
        const rest: Record<string, unknown> = { ...storedGameData };
        delete rest.signed;
        delete rest.signature;
        storedGameData = rest;
      }

      let match;
      try {
        match = await Match.create({
          gameType,
          players: formattedPlayers,
          duration: matchDuration,
          gameData: storedGameData,
        });
      } catch (err) {
        // Unique signature index: a concurrent submission of the same signed result won the
        // insert (possibly on another server instance). Report that record instead.
        if ((err as { code?: number })?.code === 11000 && (isTypeCometDuel || isSignedMultiplayer)) {
          const existing = await Match.findOne(duplicateQuery);
          const freshUsers = queryOr.length > 0 ? await User.find({ $or: queryOr }).select("-pikachuSavedGame") : [];
          return { status: 200, data: { match: existing, users: freshUsers.map(sanitizeUser) } };
        }
        throw err;
      }

      // Update User total and wins for all participants in multiplayer/1v1 games.
      // Bot practice games are history only: they never touch leaderboard stats.
      // $inc is atomic, so simultaneous results for the same player all count.
      const STAT_FIELDS: Record<string, [wins: string, total: string]> = {
        caro: ["caroWins", "caroTotal"],
        chess: ["chessWins", "chessTotal"],
        battleship: ["battleshipWins", "battleshipTotal"],
        wordchain: ["wordchainWins", "wordchainTotal"],
        monopoly: ["monopolyWins", "monopolyTotal"],
        billiards: ["billiardsWins", "billiardsTotal"],
      };
      const fields = isTypeCometDuel ? ["typecometWins", "typecometTotal"] : STAT_FIELDS[gameType];
      const updatedIds: string[] = [];
      if (fields && !isBotMatch) {
        const [winsField, totalField] = fields;
        for (const p of formattedPlayers) {
          const u =
            (p.userId && mongoose.Types.ObjectId.isValid(p.userId.toString())
              ? userById.get(p.userId.toString())
              : null) ||
            (p.username && resolveByName ? userByName.get(p.username) : null);
          if (!u) continue;
          await User.updateOne(
            { _id: u._id },
            { $inc: { [totalField]: 1, ...(p.result === "win" ? { [winsField]: 1 } : {}) } }
          );
          updatedIds.push(u._id.toString());
        }
      }
      // Elo: signed 1v1 results between two registered accounts (src/lib/elo.ts). Never throws.
      const ratings =
        (isSignedMultiplayer || isTypeCometDuel) && !isBotMatch
          ? await applyMatchRatings(gameType, match._id, formattedPlayers)
          : null;
      if (ratings) for (const c of ratings) if (!updatedIds.includes(c.userId)) updatedIds.push(c.userId);

      // Rewards progress (XP, quests, events). Never blocks or fails the match record.
      await awardMatchRewards({
        request,
        gameType,
        matchId: String(match._id),
        players: formattedPlayers,
        signature: isTypeCometDuel
          ? String(gameData.signature)
          : isSignedMultiplayer
          ? String(gameData.signed.signature)
          : null,
        isBotMatch,
        sessionToken,
        durationSec: Number(matchDuration) || 0,
        reportedDurationSec: Number(duration) || 0,
        gameData: storedGameData,
      });

      const responseUsers = updatedIds.length
        ? await User.find({ _id: { $in: updatedIds } }).select("-pikachuSavedGame")
        : existingUsers;

      return {
        status: 201,
        data: { match, users: responseUsers.map(sanitizeUser), ...(ratings ? { ratings } : {}) },
      };
    })();

    inFlightMatchSubmissions.set(lockKey, submissionPromise);
    try {
      const outcome = await submissionPromise;
      return NextResponse.json(outcome.data, { status: outcome.status });
    } finally {
      inFlightMatchSubmissions.delete(lockKey);
    }
  } catch (error) {
    console.error("POST /api/matches error:", error);
    return NextResponse.json(
      { error: "Failed to record match" },
      { status: 500 }
    );
  }
}
