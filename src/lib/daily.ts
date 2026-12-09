/**
 * Daily Challenge, server side.
 *
 * - The day's board: one DailyChallenge row per Vietnam day (game, difficulty, seed), created
 *   by the first request of the day.
 * - Start (POST /api/games/session with `daily: true`): a signed-in player with a PIN gets a run
 *   token dealt from the day's seed and marked with the day (`dy` claim). The DailyEntry row is
 *   created at the same time; its unique day + user key is the "one ranked attempt" rule.
 * - Finish (POST /api/matches): the run's single match record finishes the entry. The run is
 *   replayed on the server whatever REPLAY_MODE says; only verified results are ranked. Coins
 *   (plus a streak bonus) are granted once, for any finished result that verified (a loss
 *   included); an unverified run earns nothing and breaks the streak.
 * - Board (GET /api/daily): ranked entries by `rankValue` (higher is better), then by who
 *   finished first; suspended accounts are left out.
 */

import crypto from 'crypto';
import mongoose from 'mongoose';
import dbConnect from '@/lib/mongodb';
import DailyChallenge, { type IDailyChallenge } from '@/models/DailyChallenge';
import DailyEntry, { type DailyOutcome, type IDailyEntry } from '@/models/DailyEntry';
import User from '@/models/User';
import { DAILY_BOARD_SIZE, dailyCoins, dailyRuleFor, type DailyGameRule } from '@/config/daily';
import { getGameDisplayTitle } from '@/config/games';
import { dayIndexFromKey, dayKeyFromIndex, nextVnReset, vnDayKey } from '@/lib/vnTime';
import { issueDailySession, type IssueSessionResult, type SessionClaims } from '@/lib/gameSession';
import { replayPasses } from '@/lib/replay';
import { storedReplayOf } from '@/lib/replay/stored';
import { validateGameScore } from '@/lib/gameSecurity';
import { grant, withProgress } from '@/lib/progression/core';
import { recordOpsEvent } from '@/lib/opsLog';
import { bannedUserIds } from '@/lib/bannedUsers';

/** Wordle rank: fewer guesses first, then faster (seconds capped below one guess step). */
const GUESS_STEP = 100_000;

function previousDay(day: string): string {
  return dayKeyFromIndex(dayIndexFromKey(day) - 1);
}

export type ChallengeRow = Pick<IDailyChallenge, 'day' | 'game' | 'difficulty' | 'seed'>;

/** A challenge row never changes once created, so the last few days stay in memory. */
const challengeCache = new Map<string, ChallengeRow>();

function rememberChallenge(doc: ChallengeRow): ChallengeRow {
  const row: ChallengeRow = { day: doc.day, game: doc.game, difficulty: doc.difficulty ?? null, seed: doc.seed };
  challengeCache.set(row.day, row);
  if (challengeCache.size > 4) challengeCache.delete(challengeCache.keys().next().value as string);
  return row;
}

/** The day's board, created on first use: read first, so only the day's first request writes. */
export async function getChallenge(day: string = vnDayKey()): Promise<ChallengeRow> {
  const cached = challengeCache.get(day);
  if (cached) return cached;
  await dbConnect();
  const found = await DailyChallenge.findOne({ day }).select('day game difficulty seed').lean();
  if (found) return rememberChallenge(found);
  const rule = dailyRuleFor(day);
  const doc = await DailyChallenge.findOneAndUpdate(
    { day },
    {
      $setOnInsert: {
        day,
        game: rule.id,
        difficulty: rule.difficulty ?? null,
        seed: crypto.randomBytes(12).toString('base64url'),
      },
    },
    { upsert: true, returnDocument: 'after' }
  )
    .lean()
    .catch(async (err) => {
      // Two first requests raced on the unique day: read the winner's row.
      if ((err as { code?: number })?.code === 11000) return DailyChallenge.findOne({ day }).lean();
      throw err;
    });
  if (!doc) throw new Error(`Daily challenge for ${day} could not be created`);
  return rememberChallenge(doc);
}

export type StartDailyResult =
  | { ok: true; session: IssueSessionResult; difficulty: string | null }
  | { ok: false; status: number; error: string };

/** Start today's ranked run for a signed-in player (one per day). */
export async function startDailyRun(userId: string, gameType: string): Promise<StartDailyResult> {
  const challenge = await getChallenge();
  if (challenge.game !== gameType) {
    return { ok: false, status: 400, error: 'This is not today’s Daily Challenge game' };
  }
  const user = await User.findById(userId).select('username banned').lean();
  if (!user) return { ok: false, status: 401, error: 'Account not found' };
  if (user.banned) return { ok: false, status: 403, error: 'This account is suspended' };

  const session = issueDailySession(gameType, userId, challenge.day, challenge.seed);
  try {
    await DailyEntry.create({
      day: challenge.day,
      userId: new mongoose.Types.ObjectId(userId),
      username: user.username,
      game: gameType,
      runId: session.runId,
    });
  } catch (err) {
    if ((err as { code?: number })?.code === 11000) {
      return { ok: false, status: 409, error: 'You already played today’s Daily Challenge' };
    }
    throw err;
  }
  return { ok: true, session, difficulty: challenge.difficulty };
}

const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

export interface Scored {
  outcome: DailyOutcome;
  rankValue: number | null;
  score: number | null;
  timeSec: number | null;
  guesses: number | null;
}

/**
 * Turn a finished run into its ranked value. `data` is the match gameData + score + result.
 * Shared with the Weekly Tournament (src/lib/weekly.ts), which ranks by the same rules.
 */
export function scoreRun(
  rule: DailyGameRule,
  claims: SessionClaims,
  data: Record<string, unknown>,
  elapsedSec: number,
  serverLogMatches?: boolean
): Scored {
  const timeSec = Math.max(1, Math.round(elapsedSec));
  const base: Scored = { outcome: 'unverified', rankValue: null, score: null, timeSec, guesses: null };
  if (rule.difficulty) {
    const reported = String(data.difficulty ?? data.level ?? '').toLowerCase();
    if (reported !== rule.difficulty) return base;
  }
  // Minesweeper: the log must also be the one the act route answered (checkMinesweeperLog);
  // a caller that did not check it never ranks a Minesweeper run.
  const logMatches = serverLogMatches ?? rule.id !== 'minesweeper';
  if (!logMatches || !replayPasses(rule.id, claims, data)) return base;

  // A reported loss is never a win: the Sudoku and Minesweeper verifiers skip a loss (nothing to
  // prove), so `won: true` next to `result: 'loss'` would otherwise rank an unsolved board.
  const won = data.result !== 'loss' && (data.result === 'win' || data.won === true);
  // The same plausibility rules as the score route (a replay proves the moves are legal, not
  // that a person made them at that speed), on the server's clock.
  const plausible = (score: number) =>
    validateGameScore(rule.id, score, timeSec, { ...data, time: timeSec, elapsedSeconds: timeSec }).valid;
  switch (rule.metric) {
    case 'score': {
      const score = Math.max(0, Math.floor(num(data.score) ?? 0));
      if (!plausible(score)) return base;
      return { ...base, outcome: 'ranked', rankValue: score, score };
    }
    case 'time':
      // The server's clock from the run's first token: reloading or pausing cannot shorten it.
      if (!won) return { ...base, outcome: 'lost' };
      if (!plausible(rule.id === 'nonogram' ? Math.max(0, num(data.score) ?? 0) : timeSec)) return base;
      return { ...base, outcome: 'ranked', rankValue: -timeSec };
    case 'guesses': {
      const guesses = num(data.guessesCount);
      if (!won || guesses === null || guesses < 1 || guesses > 6) return { ...base, outcome: 'lost' };
      if (!plausible(guesses)) return base;
      return {
        ...base,
        outcome: 'ranked',
        guesses,
        rankValue: (7 - guesses) * GUESS_STEP - Math.min(timeSec, GUESS_STEP - 1),
      };
    }
  }
}

export interface DailyFinish {
  outcome: DailyOutcome;
  coins: number;
  streak: number;
}

/**
 * Finish the Daily Challenge entry of a run, once. Called by POST /api/matches after the run's
 * token was consumed. Never throws: a failure here must not lose the match record.
 */
export async function finishDailyRun(
  claims: SessionClaims,
  data: Record<string, unknown>,
  elapsedSec: number,
  serverLogMatches?: boolean
): Promise<DailyFinish | null> {
  if (!claims.day || claims.userSegment === 'guest' || !mongoose.Types.ObjectId.isValid(claims.userSegment)) return null;
  try {
    const rule = dailyRuleFor(claims.day);
    if (rule.id !== claims.gameType) return null;
    const userId = new mongoose.Types.ObjectId(claims.userSegment);
    const scored = scoreRun(rule, claims, data, elapsedSec, serverLogMatches);

    // A run that did not verify earns nothing and breaks the streak.
    const verified = scored.outcome !== 'unverified';
    const prev = verified
      ? await DailyEntry.findOne({ userId, day: previousDay(claims.day), status: 'finished' }).select('streak').lean()
      : null;
    const streak = verified ? (prev?.streak ?? 0) + 1 : 0;
    const coins = verified ? dailyCoins(streak) : 0;

    // Verified runs keep their input log for the replay viewer.
    const replay = verified ? storedReplayOf(rule.id, data) : null;
    const entry = await DailyEntry.findOneAndUpdate(
      { day: claims.day, userId, runId: claims.runId, status: 'started' },
      { $set: { ...scored, status: 'finished', streak, coins, finishedAt: new Date(), ...(replay ? { replay } : {}) } },
      { returnDocument: 'after' }
    );
    if (!entry) return null; // already finished, or not this player's ranked run

    if (!verified) {
      recordOpsEvent({ kind: 'score_rejected', game: rule.id, userId: claims.userSegment, reason: 'Daily Challenge run did not verify', where: 'daily' });
      return { outcome: scored.outcome, coins, streak };
    }
    try {
      await withProgress(claims.userSegment, (p, ctx) => {
        grant(p, ctx, { coins }, {
          kind: 'reward',
          title: 'Daily Challenge',
          detail: `${streak}-day streak`,
          msg: { t: [{ k: 'dailyChallenge' }], d: [{ k: 'streakDays', v: { count: streak } }] },
        });
      });
    } catch (err) {
      console.error('Daily Challenge coins failed:', err);
    }
    return { outcome: scored.outcome, coins, streak };
  } catch (err) {
    console.error('finishDailyRun failed:', err);
    return null;
  }
}

// ── Reading ─────────────────────────────────────────────────────────

export interface DailyRow {
  rank: number;
  username: string;
  score: number | null;
  timeSec: number | null;
  guesses: number | null;
}

export interface DailyMe {
  status: 'started' | 'finished';
  outcome: DailyOutcome | null;
  rank: number | null;
  score: number | null;
  timeSec: number | null;
  guesses: number | null;
  coins: number;
  streak: number;
}

export interface DailyState {
  day: string;
  game: string;
  title: string;
  metric: DailyGameRule['metric'];
  difficulty: string | null;
  goal: string;
  resetsAt: number;
  players: number;
  ranked: number;
  board: DailyRow[];
  me: DailyMe | null;
  /** Consecutive finished days up to yesterday, for a player who has not finished today. */
  streak: number;
  /** The day's seed, only for a player who finished it (practice the same board). */
  seed: string | null;
}

function row(e: Pick<IDailyEntry, 'username' | 'score' | 'timeSec' | 'guesses'>, rank: number): DailyRow {
  return { rank, username: e.username, score: e.score, timeSec: e.timeSec, guesses: e.guesses };
}

/** Whether the player has used today's ranked attempt (started or finished): the /games banner hides then. */
export async function hasPlayedDaily(userId: string, day: string = vnDayKey()): Promise<boolean> {
  if (!mongoose.Types.ObjectId.isValid(userId)) return false;
  await dbConnect();
  return Boolean(await DailyEntry.exists({ day, userId: new mongoose.Types.ObjectId(userId) }));
}

export async function getDailyState(userId: string | null, day: string = vnDayKey()): Promise<DailyState> {
  await dbConnect();
  const rule = dailyRuleFor(day);
  const banned = await bannedUserIds();
  const rankedFilter = { day, outcome: 'ranked' as const, userId: { $nin: banned } };
  const player = userId && mongoose.Types.ObjectId.isValid(userId) ? new mongoose.Types.ObjectId(userId) : null;

  // One round trip for everything that does not depend on the player's own entry.
  const [challenge, top, ranked, players, mine, prev] = await Promise.all([
    getChallenge(day),
    DailyEntry.find(rankedFilter)
      .sort({ rankValue: -1, finishedAt: 1 })
      .limit(DAILY_BOARD_SIZE)
      .select('username score timeSec guesses')
      .lean(),
    DailyEntry.countDocuments(rankedFilter),
    DailyEntry.countDocuments({ day }),
    player ? DailyEntry.findOne({ day, userId: player }).lean() : null,
    // Yesterday's finished entry: the streak still alive when today's run is not finished yet.
    player ? DailyEntry.findOne({ userId: player, day: previousDay(day), status: 'finished' }).select('streak').lean() : null,
  ]);

  let me: DailyMe | null = null;
  let streak = 0;
  if (mine) {
    let rank: number | null = null;
    if (mine.outcome === 'ranked' && mine.rankValue !== null) {
      rank =
        (await DailyEntry.countDocuments({
          ...rankedFilter,
          $or: [
            { rankValue: { $gt: mine.rankValue } },
            { rankValue: mine.rankValue, finishedAt: { $lt: mine.finishedAt } },
          ],
        })) + 1;
    }
    me = {
      status: mine.status,
      outcome: mine.outcome,
      rank,
      score: mine.score,
      timeSec: mine.timeSec,
      guesses: mine.guesses,
      coins: mine.coins,
      streak: mine.streak,
    };
    streak = mine.status === 'finished' ? mine.streak : 0;
  }
  // Not finished today: the streak so far (up to yesterday), still alive until the daily reset.
  if (mine?.status !== 'finished' && player) streak = prev?.streak ?? 0;

  return {
    day,
    game: challenge.game,
    title: getGameDisplayTitle(challenge.game),
    metric: rule.metric,
    difficulty: challenge.difficulty,
    goal: rule.goal,
    resetsAt: nextVnReset(),
    players,
    ranked,
    board: top.map((e, i) => row(e, i + 1)),
    me,
    streak,
    seed: me?.status === 'finished' ? challenge.seed : null,
  };
}
