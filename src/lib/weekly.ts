/**
 * Weekly Tournament, server side.
 *
 * - The week's tournament: one WeeklyTournament row per Vietnam week (game, difficulty, one
 *   seed per attempt), created by the first request of the week.
 * - Start (POST /api/games/session with `weekly: true`): a signed-in player with a PIN takes
 *   their next attempt. The attempt is pushed onto their WeeklyEntry first (the atomic
 *   `attemptsUsed < WEEKLY_ATTEMPTS` guard is the attempt limit), then a run token is issued
 *   from that attempt's shared seed, marked with the week and the attempt number.
 * - Finish (POST /api/matches): the run's single match record finishes the attempt. The run is
 *   replayed on the server whatever REPLAY_MODE says and ranked by the Daily Challenge rules
 *   (`scoreRun`); a better ranked attempt replaces the entry's best. The player is tracked on
 *   the `weekly:<week>` progression board, which pays prizes once the week has closed
 *   (claimed on /rewards: `claimWeekly` in src/lib/progression/actions.ts).
 * - Board (GET /api/weekly): entries by best result, then by who got there first; suspended
 *   accounts are left out.
 */

import crypto from 'crypto';
import mongoose from 'mongoose';
import dbConnect from '@/lib/mongodb';
import WeeklyTournament, { type IWeeklyTournament } from '@/models/WeeklyTournament';
import WeeklyEntry, { type IWeeklyAttempt, type WeeklyOutcome } from '@/models/WeeklyEntry';
import User from '@/models/User';
import PlayerProgress from '@/models/PlayerProgress';
import {
  WEEKLY_ATTEMPTS,
  WEEKLY_BOARD_SIZE,
  WEEKLY_CLOSE_SLACK_MS,
  WEEKLY_PRIZES,
  previousWeek,
  weekEndMs,
  weeklyPrize,
  weeklyRuleFor,
} from '@/config/weekly';
import type { DailyGameRule } from '@/config/daily';
import { getGameDisplayTitle } from '@/config/games';
import { vnWeekKey } from '@/lib/vnTime';
import { issueWeeklySession, type IssueSessionResult, type SessionClaims } from '@/lib/gameSession';
import { scoreRun } from '@/lib/daily';
import { trackBoard, withProgress } from '@/lib/progression/core';
import { recordOpsEvent } from '@/lib/opsLog';
import { bannedUserIds } from '@/lib/bannedUsers';

const isObjectId = (v: unknown): v is string => typeof v === 'string' && mongoose.Types.ObjectId.isValid(v);

/** The progression board a week's prizes are settled on. */
export const weeklyBoard = (week: string) => `weekly:${week}`;

export type TournamentRow = Pick<IWeeklyTournament, 'week' | 'game' | 'difficulty' | 'seeds'>;

/** A tournament row never changes once created, so the last few weeks stay in memory. */
const tournamentCache = new Map<string, TournamentRow>();

function rememberTournament(doc: TournamentRow): TournamentRow {
  const row: TournamentRow = { week: doc.week, game: doc.game, difficulty: doc.difficulty ?? null, seeds: [...doc.seeds] };
  tournamentCache.set(row.week, row);
  if (tournamentCache.size > 4) tournamentCache.delete(tournamentCache.keys().next().value as string);
  return row;
}

/** The week's tournament, created on first use: read first, so only the week's first request writes. */
export async function getTournament(week: string = vnWeekKey()): Promise<TournamentRow> {
  const cached = tournamentCache.get(week);
  if (cached) return cached;
  await dbConnect();
  const found = await WeeklyTournament.findOne({ week }).select('week game difficulty seeds').lean();
  if (found) return rememberTournament(found);
  const rule = weeklyRuleFor(week);
  const doc = await WeeklyTournament.findOneAndUpdate(
    { week },
    {
      $setOnInsert: {
        week,
        game: rule.id,
        difficulty: rule.difficulty ?? null,
        seeds: Array.from({ length: WEEKLY_ATTEMPTS }, () => crypto.randomBytes(12).toString('base64url')),
      },
    },
    { upsert: true, returnDocument: 'after' }
  )
    .lean()
    .catch(async (err) => {
      // Two first requests raced on the unique week: read the winner's row.
      if ((err as { code?: number })?.code === 11000) return WeeklyTournament.findOne({ week }).lean();
      throw err;
    });
  if (!doc) throw new Error(`Weekly tournament for ${week} could not be created`);
  return rememberTournament(doc);
}

export type StartWeeklyResult =
  | { ok: true; session: IssueSessionResult; difficulty: string | null; attempt: number }
  | { ok: false; status: number; error: string };

/** Start the player's next ranked attempt of this week's tournament. */
export async function startWeeklyRun(userId: string, gameType: string): Promise<StartWeeklyResult> {
  const tournament = await getTournament();
  if (tournament.game !== gameType) {
    return { ok: false, status: 400, error: 'This is not this week’s tournament game' };
  }
  const user = await User.findById(userId).select('username banned').lean();
  if (!user) return { ok: false, status: 401, error: 'Account not found' };
  if (user.banned) return { ok: false, status: 403, error: 'This account is suspended' };

  const runId = crypto.randomUUID();
  const attempt: Partial<IWeeklyAttempt> = { runId, status: 'started', startedAt: new Date() };
  let entry;
  try {
    // Upsert on the unique week + user: when the player has used every attempt, the filter
    // misses and the insert collides with their entry (11000), which is the limit.
    entry = await WeeklyEntry.findOneAndUpdate(
      { week: tournament.week, userId: new mongoose.Types.ObjectId(userId), attemptsUsed: { $lt: WEEKLY_ATTEMPTS } },
      {
        $inc: { attemptsUsed: 1 },
        $push: { attempts: attempt },
        $set: { username: user.username },
        $setOnInsert: { game: gameType },
      },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: false }
    );
  } catch (err) {
    if ((err as { code?: number })?.code === 11000) {
      return { ok: false, status: 409, error: `You have used all ${WEEKLY_ATTEMPTS} attempts this week` };
    }
    throw err;
  }
  if (!entry) return { ok: false, status: 500, error: 'The attempt could not start' };
  const n = entry.attempts.findIndex((a) => a.runId === runId) + 1;
  const seed = tournament.seeds[n - 1];
  if (n < 1 || !seed) return { ok: false, status: 500, error: 'The attempt could not start' };

  const session = issueWeeklySession(gameType, userId, { runId, week: tournament.week, attempt: n, seed });
  return { ok: true, session, difficulty: tournament.difficulty, attempt: n };
}

export interface WeeklyFinish {
  outcome: WeeklyOutcome;
  attempt: number;
  best: boolean;
}

/**
 * Finish the Weekly Tournament attempt of a run, once. Called by POST /api/matches after the
 * run's token was consumed. Never throws: a failure here must not lose the match record.
 */
export async function finishWeeklyRun(
  claims: SessionClaims,
  data: Record<string, unknown>,
  elapsedSec: number,
  serverLogMatches?: boolean
): Promise<WeeklyFinish | null> {
  if (!claims.week || !claims.attempt || !isObjectId(claims.userSegment)) return null;
  try {
    const week = claims.week;
    const rule = weeklyRuleFor(week);
    if (rule.id !== claims.gameType) return null;
    const userId = new mongoose.Types.ObjectId(claims.userSegment);
    const now = Date.now();
    const late = now > weekEndMs(week) + WEEKLY_CLOSE_SLACK_MS;
    const scored = late
      ? { outcome: 'late' as const, rankValue: null, score: null, timeSec: Math.max(1, Math.round(elapsedSec)), guesses: null }
      : scoreRun(rule, claims, data, elapsedSec, serverLogMatches);

    const entry = await WeeklyEntry.findOneAndUpdate(
      { week, userId, attempts: { $elemMatch: { runId: claims.runId, status: 'started' } } },
      {
        $set: {
          'attempts.$.status': 'finished',
          'attempts.$.outcome': scored.outcome,
          'attempts.$.rankValue': scored.rankValue,
          'attempts.$.score': scored.score,
          'attempts.$.timeSec': scored.timeSec,
          'attempts.$.guesses': scored.guesses,
          'attempts.$.finishedAt': new Date(now),
        },
      },
      { returnDocument: 'after' }
    );
    if (!entry) return null; // already finished, or not this player's attempt
    const attempt = entry.attempts.findIndex((a) => a.runId === claims.runId) + 1;

    if (scored.outcome === 'unverified') {
      recordOpsEvent({ kind: 'score_rejected', game: rule.id, userId: claims.userSegment, reason: 'Weekly Tournament run did not verify', where: 'weekly' });
    }
    if (scored.outcome !== 'ranked' || scored.rankValue === null) return { outcome: scored.outcome, attempt, best: false };

    // Keep the best attempt; an equal result keeps the earlier one.
    const best = await WeeklyEntry.findOneAndUpdate(
      { _id: entry._id, $or: [{ bestRankValue: null }, { bestRankValue: { $lt: scored.rankValue } }] },
      {
        $set: {
          bestRankValue: scored.rankValue,
          bestScore: scored.score,
          bestTimeSec: scored.timeSec,
          bestGuesses: scored.guesses,
          bestAttempt: attempt,
          bestAt: new Date(now),
        },
      },
      { returnDocument: 'after' }
    );
    try {
      await withProgress(claims.userSegment, (p) => trackBoard(p, weeklyBoard(week)));
    } catch (err) {
      console.error('Weekly Tournament board tracking failed:', err);
    }
    return { outcome: 'ranked', attempt, best: Boolean(best) };
  } catch (err) {
    console.error('finishWeeklyRun failed:', err);
    return null;
  }
}

// ── Reading ─────────────────────────────────────────────────────────

type Ids = mongoose.Types.ObjectId[];

const bannedIds = async (): Promise<Ids> => User.find({ banned: true }).distinct('_id');

const rankedFilter = (week: string, banned: Ids) => ({
  week,
  bestRankValue: { $ne: null },
  userId: { $nin: banned },
});

/**
 * A player's place on a week's board (best result, then who got there first), or null.
 * `banned` may come from the briefly cached list for display; prizes leave it out so the
 * suspended accounts are read fresh.
 */
export async function weeklyRankOf(week: string, userId: string, bannedList?: Ids): Promise<number | null> {
  if (!isObjectId(userId)) return null;
  await dbConnect();
  const [mine, banned] = await Promise.all([
    WeeklyEntry.findOne({ week, userId: new mongoose.Types.ObjectId(userId) }).select('bestRankValue bestAt').lean(),
    bannedList ?? bannedIds(),
  ]);
  if (!mine || mine.bestRankValue === null || mine.bestRankValue === undefined) return null;
  if (banned.some((id) => String(id) === userId)) return null;
  const ahead = await WeeklyEntry.countDocuments({
    ...rankedFilter(week, banned),
    $or: [{ bestRankValue: { $gt: mine.bestRankValue } }, { bestRankValue: mine.bestRankValue, bestAt: { $lt: mine.bestAt } }],
  });
  return ahead + 1;
}

export interface WeeklyRow {
  rank: number;
  username: string;
  score: number | null;
  timeSec: number | null;
  guesses: number | null;
  attempt: number | null;
}

export interface WeeklyAttemptView {
  number: number;
  status: 'started' | 'finished';
  outcome: WeeklyOutcome | null;
  score: number | null;
  timeSec: number | null;
  guesses: number | null;
}

export interface WeeklyMe {
  attemptsUsed: number;
  attempts: WeeklyAttemptView[];
  rank: number | null;
  best: { score: number | null; timeSec: number | null; guesses: number | null; attempt: number | null } | null;
}

export interface WeeklyPrizeRow {
  label: string;
  coins: number;
  trophy: boolean;
  title: boolean;
}

export interface WeeklyLast {
  week: string;
  game: string;
  title: string;
  metric: DailyGameRule['metric'];
  podium: WeeklyRow[];
  ranked: number;
  /** The signed-in player's final place and prize, when they were ranked; `claimed` once the
   *  prize was claimed on /rewards. */
  me: { rank: number; coins: number; title: boolean; trophy: boolean; claimed: boolean } | null;
}

export interface WeeklyState {
  week: string;
  game: string;
  title: string;
  metric: DailyGameRule['metric'];
  difficulty: string | null;
  goal: string;
  endsAt: number;
  attemptsMax: number;
  players: number;
  ranked: number;
  board: WeeklyRow[];
  me: WeeklyMe | null;
  prizes: WeeklyPrizeRow[];
  lastWeek: WeeklyLast | null;
}

type BestFields = { username: string; bestScore: number | null; bestTimeSec: number | null; bestGuesses: number | null; bestAttempt: number | null };

const row = (e: BestFields, rank: number): WeeklyRow => ({
  rank,
  username: e.username,
  score: e.bestScore,
  timeSec: e.bestTimeSec,
  guesses: e.bestGuesses,
  attempt: e.bestAttempt,
});

async function topRows(week: string, banned: Ids, limit: number): Promise<WeeklyRow[]> {
  const top = await WeeklyEntry.find(rankedFilter(week, banned))
    .sort({ bestRankValue: -1, bestAt: 1 })
    .limit(limit)
    .select('username bestScore bestTimeSec bestGuesses bestAttempt')
    .lean();
  return top.map((e, i) => row(e, i + 1));
}

async function lastWeekOf(week: string, userId: string | null, banned: Ids): Promise<WeeklyLast | null> {
  const prev = previousWeek(week);
  // All at once: the queries are cheap when last week had no tournament.
  const [tournament, podium, ranked, rank, claimed] = await Promise.all([
    WeeklyTournament.findOne({ week: prev }).select('game').lean(),
    topRows(prev, banned, 3),
    WeeklyEntry.countDocuments(rankedFilter(prev, banned)),
    userId ? weeklyRankOf(prev, userId, banned) : null,
    userId ? PlayerProgress.exists({ userId: new mongoose.Types.ObjectId(userId), settled: weeklyBoard(prev) }) : null,
  ]);
  if (!tournament) return null;
  const rule = weeklyRuleFor(prev);
  const prize = rank ? weeklyPrize(rank) : null;
  return {
    week: prev,
    game: tournament.game,
    title: getGameDisplayTitle(tournament.game),
    metric: rule.metric,
    podium,
    ranked,
    me: rank && prize ? { rank, coins: prize.coins, title: prize.title, trophy: prize.trophy, claimed: Boolean(claimed) } : null,
  };
}

export async function getWeeklyState(userId: string | null, week: string = vnWeekKey()): Promise<WeeklyState> {
  await dbConnect();
  const rule = weeklyRuleFor(week);
  const banned = await bannedUserIds();
  const signedIn = isObjectId(userId) ? userId : null;

  const [tournament, board, ranked, players, mine, rank, lastWeek] = await Promise.all([
    getTournament(week),
    topRows(week, banned, WEEKLY_BOARD_SIZE),
    WeeklyEntry.countDocuments(rankedFilter(week, banned)),
    WeeklyEntry.countDocuments({ week }),
    signedIn ? WeeklyEntry.findOne({ week, userId: new mongoose.Types.ObjectId(signedIn) }).lean() : null,
    signedIn ? weeklyRankOf(week, signedIn, banned) : null,
    lastWeekOf(week, signedIn, banned),
  ]);

  const me: WeeklyMe | null = mine
    ? {
        attemptsUsed: mine.attemptsUsed,
        attempts: (mine.attempts ?? []).map((a, i) => ({
          number: i + 1,
          status: a.status,
          outcome: a.outcome,
          score: a.score,
          timeSec: a.timeSec,
          guesses: a.guesses,
        })),
        rank,
        best:
          mine.bestRankValue !== null && mine.bestRankValue !== undefined
            ? { score: mine.bestScore, timeSec: mine.bestTimeSec, guesses: mine.bestGuesses, attempt: mine.bestAttempt }
            : null,
      }
    : null;

  return {
    week,
    game: tournament.game,
    title: getGameDisplayTitle(tournament.game),
    metric: rule.metric,
    difficulty: tournament.difficulty,
    goal: rule.goal,
    endsAt: weekEndMs(week),
    attemptsMax: WEEKLY_ATTEMPTS,
    players,
    ranked,
    board,
    me,
    prizes: WEEKLY_PRIZES.map((p) => ({ label: p.label, coins: p.prize.coins, trophy: p.prize.trophy, title: p.prize.title })),
    lastWeek,
  };
}
