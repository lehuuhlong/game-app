/**
 * GET   /api/auth/login?id=…  — refresh the signed-in player (rolls the sign-in cookie)
 * POST  /api/auth/login       — sign in / register with a 4-digit PIN
 * PATCH /api/auth/login       — change username
 *
 * Accounts created before PINs existed (no `pinHash`) can be reached by name only until
 * LEGACY_CLAIM_UNTIL, and are read-only until a PIN is set; after that date only a device
 * that already holds their cookie can reach them (see src/lib/authSession.ts).
 */

import { NextResponse } from "next/server";
import mongoose from "mongoose";
import dbConnect from "@/lib/mongodb";
import User from "@/models/User";
import Match from "@/models/Match";
import { avatarSrc } from "@/lib/avatar";
import {
  PIN_LOCK_MS,
  PIN_MAX_ATTEMPTS,
  getAuthClaims,
  hashPin,
  isValidPin,
  isWeakPin,
  legacyClaimOpen,
  requireOwner,
  setAuthCookie,
  verifyPinHash,
} from "@/lib/authSession";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { sanitizeUsername, usernameKey, validateUsername } from "@/lib/username";

/** PIN guesses one network may make per hour, across all accounts (guessing one PIN on many accounts). */
const PIN_TRIES_PER_IP_PER_HOUR = 40;

const LEGACY_CLOSED_ERROR =
  "This account has no PIN and can only be opened from a device that signed in to it before.";

type UserDoc = InstanceType<typeof User>;

/** Exact stored name first (also finds old accounts without a key), then the same-name key. */
async function findByName(name: string, select: string): Promise<UserDoc | null> {
  const exact = await User.findOne({ username: name }).select(select);
  if (exact) return exact;
  const key = usernameKey(name);
  return key ? User.findOne({ usernameKey: key }).select(select) : null;
}

/** Whether this request may sign in to `user`, an account without a PIN. */
function canOpenLegacy(request: Request, user: UserDoc): boolean {
  const claims = getAuthClaims(request);
  const signedIn = claims?.userId === user._id.toString() && claims.pinVersion === (user.pinVersion ?? 0);
  return signedIn || legacyClaimOpen();
}

/**
 * Names typed to sign in: only the length is checked here, so accounts whose old names
 * predate today's character rules can still sign in. New names use validateUsername.
 */
function validateLoginName(username: unknown): string | null {
  const u = sanitizeUsername(username);
  if (!u) return "Username is required";
  if (u.length > 30) return "Username must be 2–30 characters";
  return null;
}

function toClientUser(user: InstanceType<typeof User>, hasPin: boolean) {
  return {
    id: user._id.toString(),
    username: user.username,
    hasPin,
    avatarUrl: avatarSrc(user),
    bestScore2048: user.bestScore2048 ?? 0,
    highest2048Tile: user.highest2048Tile ?? 0,
    caroWins: user.caroWins ?? 0,
    caroTotal: user.caroTotal ?? 0,
    msBestBeginner: user.msBestBeginner ?? 0,
    msBestIntermediate: user.msBestIntermediate ?? 0,
    msBestExpert: user.msBestExpert ?? 0,
    wordleWins: user.wordleWins ?? 0,
    wordleTotal: user.wordleTotal ?? 0,
    wordleGuesses1: user.wordleGuesses1 ?? 0,
    wordleGuesses2: user.wordleGuesses2 ?? 0,
    wordleGuesses3: user.wordleGuesses3 ?? 0,
    wordleGuesses4: user.wordleGuesses4 ?? 0,
    wordleGuesses5: user.wordleGuesses5 ?? 0,
    wordleGuesses6: user.wordleGuesses6 ?? 0,
    bestScoreTrex: user.bestScoreTrex ?? 0,
    bestScoreFlappy: user.bestScoreFlappy ?? 0,
    wordchainWins: user.wordchainWins ?? 0,
    wordchainTotal: user.wordchainTotal ?? 0,
    sudokuBestEasy: user.sudokuBestEasy ?? 0,
    sudokuBestMedium: user.sudokuBestMedium ?? 0,
    sudokuBestHard: user.sudokuBestHard ?? 0,
    chessWins: user.chessWins ?? 0,
    chessTotal: user.chessTotal ?? 0,
    aimTrainerBestScore: user.aimTrainerBestScore ?? 0,
    aimTrainerBestAccuracy: user.aimTrainerBestAccuracy ?? 0,
    battleshipWins: user.battleshipWins ?? 0,
    battleshipTotal: user.battleshipTotal ?? 0,
    monopolyWins: user.monopolyWins ?? 0,
    monopolyTotal: user.monopolyTotal ?? 0,
    pikachuBestScore: user.pikachuBestScore ?? 0,
    pikachuHighestLevel: user.pikachuHighestLevel ?? 0,
    pikachuSavedGame: user.pikachuSavedGame ?? null,
    billiardsWins: user.billiardsWins ?? 0,
    billiardsTotal: user.billiardsTotal ?? 0,
    bestScoreLine98: user.bestScoreLine98 ?? 0,
    bestScoreNeonSnake: user.bestScoreNeonSnake ?? 0,
    bestScoreBlockDrop: user.bestScoreBlockDrop ?? 0,
    bestScoreEggPop: user.bestScoreEggPop ?? 0,
    bestScoreNonogram: user.bestScoreNonogram ?? 0,
    bestScoreBrickBreaker: user.bestScoreBrickBreaker ?? 0,
    bestScoreSpaceInvaders: user.bestScoreSpaceInvaders ?? 0,
    bestScoreTypeComet: user.bestScoreTypeComet ?? 0,
    typecometWins: user.typecometWins ?? 0,
    typecometTotal: user.typecometTotal ?? 0,
    bestScoreTankBattle: user.bestScoreTankBattle ?? 0,
    bestScoreMazeMuncher: user.bestScoreMazeMuncher ?? 0,
    bestScoreLatticeBurst: user.bestScoreLatticeBurst ?? 0,
    nonogramBestEasy: user.nonogramBestEasy ?? 0,
    nonogramBestMedium: user.nonogramBestMedium ?? 0,
    nonogramBestHard: user.nonogramBestHard ?? 0,
  };
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const username = searchParams.get("username");

    if (!id && !username) {
      return NextResponse.json({ error: "id or username is required" }, { status: 400 });
    }

    await dbConnect();

    let user: UserDoc | null = null;
    if (id && mongoose.Types.ObjectId.isValid(id)) {
      user = await User.findById(id).select("+pinHash");
    }
    if (!user && username) {
      user = await findByName(sanitizeUsername(username), "+pinHash");
    }

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const hasPin = Boolean(user.pinHash);
    const claims = getAuthClaims(request);
    const userId = user._id.toString();
    const signedIn = claims?.userId === userId && claims.pinVersion === (user.pinVersion ?? 0);
    if (hasPin ? !signedIn : !canOpenLegacy(request, user)) {
      // Only the device that entered the PIN (or, for an old account, already holds its
      // cookie) is refreshed.
      return NextResponse.json(
        {
          error: hasPin ? "Please enter your PIN to sign in again" : LEGACY_CLOSED_ERROR,
          requiresPin: hasPin,
          username: user.username,
        },
        { status: 401 }
      );
    }

    const res = NextResponse.json({ user: toClientUser(user, hasPin) });
    // Rolling cookie: keeps a signed-in device signed in.
    setAuthCookie(res, userId, user.pinVersion ?? 0);
    return res;
  } catch (error) {
    console.error("GET /api/auth/login error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const { username, pin } = body as { username?: string; pin?: unknown };
    const err = validateLoginName(username);
    if (err) return NextResponse.json({ error: err }, { status: 400 });

    const ip = getClientIp(request);
    const rate = await checkRateLimit(`login:${ip}`, 30, 60_000);
    if (!rate.success) {
      return NextResponse.json({ error: "Too many sign-in attempts. Please wait a minute." }, { status: 429 });
    }

    await dbConnect();

    const cleanUsername = sanitizeUsername(username);
    let user = await findByName(cleanUsername, "+pinHash +pinFailCount +pinLockedUntil");

    if (!user) {
      // New account: the name must pass today's rules, and a 4-digit PIN is required from the start.
      const nameErr = validateUsername(cleanUsername);
      if (nameErr) return NextResponse.json({ error: nameErr }, { status: 400 });
      if (pin === undefined || pin === null || pin === "") {
        return NextResponse.json({ step: "create", username: cleanUsername });
      }
      if (!isValidPin(pin)) {
        return NextResponse.json({ error: "PIN must be exactly 4 digits" }, { status: 400 });
      }
      if (isWeakPin(pin)) {
        return NextResponse.json({ error: "That PIN is too easy to guess. Please choose another." }, { status: 400 });
      }
      try {
        user = await User.create({ username: cleanUsername, pinHash: await hashPin(pin), pinVersion: 1 });
      } catch (createErr: unknown) {
        const mongoErr = createErr as { code?: number };
        if (mongoErr && mongoErr.code === 11000) {
          return NextResponse.json({ error: "That username was just taken. Please sign in instead." }, { status: 409 });
        }
        throw createErr;
      }
      const res = NextResponse.json({ user: toClientUser(user, true), created: true });
      setAuthCookie(res, user._id.toString(), user.pinVersion ?? 1);
      return res;
    }

    if (user.pinHash) {
      if (pin === undefined || pin === null || pin === "") {
        return NextResponse.json({ step: "pin", username: user.username });
      }
      // Guessing one common PIN across many accounts is capped per network, on top of the
      // per-account lock below.
      const tries = await checkRateLimit(`pin_try:${ip}`, PIN_TRIES_PER_IP_PER_HOUR, 60 * 60_000);
      if (!tries.success) {
        return NextResponse.json(
          { error: "Too many PIN attempts from this network. Please try again later." },
          { status: 429, headers: { "Retry-After": String(tries.retryAfter ?? 3600) } }
        );
      }
      // Reserve one attempt atomically before checking the PIN, so parallel guesses can never
      // exceed PIN_MAX_ATTEMPTS per lock window.
      const now = new Date();
      const reserved = await User.findOneAndUpdate(
        {
          _id: user._id,
          pinFailCount: { $not: { $gte: PIN_MAX_ATTEMPTS } },
          $or: [{ pinLockedUntil: null }, { pinLockedUntil: { $lte: now } }],
        },
        { $inc: { pinFailCount: 1 } },
        { new: true }
      ).select("+pinFailCount +pinLockedUntil");
      if (!reserved) {
        const locked = await User.findById(user._id).select("+pinLockedUntil +pinFailCount").lean();
        let until = locked?.pinLockedUntil ? new Date(locked.pinLockedUntil).getTime() : 0;
        if (until <= Date.now()) {
          // Attempts used up but the lock was not written yet (a parallel request is doing it).
          until = Date.now() + PIN_LOCK_MS;
          await User.updateOne({ _id: user._id }, { $set: { pinFailCount: 0, pinLockedUntil: new Date(until) } });
        }
        const mins = Math.max(1, Math.ceil((until - Date.now()) / 60_000));
        return NextResponse.json(
          { error: `Too many wrong PINs. Try again in ${mins} minute${mins > 1 ? "s" : ""}.` },
          { status: 423 }
        );
      }

      if (!isValidPin(pin) || !(await verifyPinHash(pin, user.pinHash))) {
        const fails = reserved.pinFailCount ?? PIN_MAX_ATTEMPTS;
        const lock = fails >= PIN_MAX_ATTEMPTS;
        if (lock) {
          await User.updateOne(
            { _id: user._id },
            { $set: { pinFailCount: 0, pinLockedUntil: new Date(Date.now() + PIN_LOCK_MS) } }
          );
        }
        return NextResponse.json(
          {
            error: lock
              ? "Too many wrong PINs. This account is locked for 15 minutes."
              : `Wrong PIN. ${PIN_MAX_ATTEMPTS - fails} attempt${PIN_MAX_ATTEMPTS - fails > 1 ? "s" : ""} left.`,
          },
          { status: lock ? 423 : 401 }
        );
      }
      // Correct PIN: give the reserved attempt back and clear any old lock.
      await User.updateOne({ _id: user._id }, { $set: { pinFailCount: 0, pinLockedUntil: null } });
    } else if (!canOpenLegacy(request, user)) {
      return NextResponse.json({ error: LEGACY_CLOSED_ERROR, legacyClosed: true }, { status: 403 });
    }

    // Old accounts without a PIN: signed in, but read-only until a PIN is set (the client
    // asks for one at once).
    const res = NextResponse.json({ user: toClientUser(user, Boolean(user.pinHash)) });
    setAuthCookie(res, user._id.toString(), user.pinVersion ?? 0);
    return res;
  } catch (error) {
    console.error("POST /api/auth/login error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const { id, newUsername } = body as { id?: unknown; newUsername?: unknown };
    const err = validateUsername(newUsername);
    if (err) return NextResponse.json({ error: err }, { status: 400 });

    if (typeof id !== "string" || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid user ID" }, { status: 400 });
    }

    await dbConnect();
    const auth = await requireOwner(request, id);
    if (!auth.ok) return NextResponse.json({ error: auth.error, needsPin: auth.needsPin }, { status: auth.status });

    const cleanUsername = sanitizeUsername(newUsername);
    const key = usernameKey(cleanUsername);
    // Another account with this name, in any case or look-alike spelling, already has it
    const existing = await User.findOne({ $or: [{ username: cleanUsername }, { usernameKey: key }] }).select("_id");
    if (existing && existing._id.toString() !== id) {
      return NextResponse.json({ error: "Username already taken" }, { status: 409 });
    }

    const user = await User.findById(id);
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const oldUsername = user.username;
    user.username = cleanUsername;
    try {
      await user.save();
    } catch (saveErr) {
      // Another account took the name between the check and the save (unique indexes)
      if ((saveErr as { code?: number })?.code === 11000) {
        return NextResponse.json({ error: "Username already taken" }, { status: 409 });
      }
      throw saveErr;
    }

    // 1. Update all matches where this user played by userId
    await Match.updateMany(
      { "players.userId": user._id },
      { $set: { "players.$[elem].username": cleanUsername } },
      { arrayFilters: [{ "elem.userId": user._id }] }
    );

    // 2. Old matches stored only the name: claim the ones under the old name that no account
    //    owns yet (never rows already linked to another player).
    if (oldUsername && oldUsername !== cleanUsername) {
      const unowned = { username: oldUsername, isBot: { $ne: true }, userId: null };
      await Match.updateMany(
        { players: { $elemMatch: unowned } },
        {
          $set: {
            "players.$[elem].username": cleanUsername,
            "players.$[elem].userId": user._id,
          },
        },
        { arrayFilters: [{ "elem.username": oldUsername, "elem.isBot": { $ne: true }, "elem.userId": null }] }
      );
    }

    return NextResponse.json({ user: toClientUser(user, auth.hasPin) });
  } catch (error) {
    console.error("PATCH /api/auth/login error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
