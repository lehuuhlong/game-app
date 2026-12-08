/**
 * WeeklyEntry: a player's attempts at one week's tournament (unique week + user). An attempt is
 * pushed when its run starts (`attemptsUsed` is the attempt number, capped atomically at
 * WEEKLY_ATTEMPTS) and finished once by the run's match record (POST /api/matches), which is
 * replayed on the server first. The `best*` fields hold the best ranked attempt and are what
 * the board sorts by: `bestRankValue` (higher is better), then `bestAt` (who got there first).
 *
 * Attempt `outcome`:
 *   ranked      verified and counted
 *   lost        finished without a result to rank (Minesweeper mine, Wordle out of guesses)
 *   unverified  the input log did not replay, the difficulty was wrong, or the result failed
 *               the score route's plausibility checks (src/lib/gameSecurity.ts)
 *   late        finished after the week closed
 * An attempt still `started` after the week never finished (left or restarted mid-run).
 */

import mongoose, { Schema, type Document, type Model } from 'mongoose';

export type WeeklyOutcome = 'ranked' | 'lost' | 'unverified' | 'late';

export interface IWeeklyAttempt {
  runId: string;
  status: 'started' | 'finished';
  outcome: WeeklyOutcome | null;
  rankValue: number | null;
  score: number | null;
  timeSec: number | null;
  guesses: number | null;
  startedAt: Date;
  finishedAt: Date | null;
}

export interface IWeeklyEntry extends Document {
  week: string;
  userId: mongoose.Types.ObjectId;
  username: string;
  game: string;
  attemptsUsed: number;
  attempts: IWeeklyAttempt[];
  bestRankValue: number | null;
  bestScore: number | null;
  bestTimeSec: number | null;
  bestGuesses: number | null;
  /** 1-based number of the best attempt. */
  bestAttempt: number | null;
  bestAt: Date | null;
}

const AttemptSchema = new Schema<IWeeklyAttempt>(
  {
    runId: { type: String, required: true },
    status: { type: String, enum: ['started', 'finished'], default: 'started' },
    outcome: { type: String, enum: ['ranked', 'lost', 'unverified', 'late', null], default: null },
    rankValue: { type: Number, default: null },
    score: { type: Number, default: null },
    timeSec: { type: Number, default: null },
    guesses: { type: Number, default: null },
    startedAt: { type: Date, default: Date.now },
    finishedAt: { type: Date, default: null },
  },
  { _id: false },
);

const WeeklyEntrySchema = new Schema<IWeeklyEntry>(
  {
    week: { type: String, required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    username: { type: String, default: '' },
    game: { type: String, required: true },
    attemptsUsed: { type: Number, required: true },
    attempts: { type: [AttemptSchema], default: undefined },
    bestRankValue: { type: Number, default: null },
    bestScore: { type: Number, default: null },
    bestTimeSec: { type: Number, default: null },
    bestGuesses: { type: Number, default: null },
    bestAttempt: { type: Number, default: null },
    bestAt: { type: Date, default: null },
  },
  { versionKey: false },
);

WeeklyEntrySchema.index({ week: 1, userId: 1 }, { unique: true });
WeeklyEntrySchema.index({ week: 1, bestRankValue: -1, bestAt: 1 });
WeeklyEntrySchema.index({ userId: 1, week: -1 });

if (process.env.NODE_ENV === 'development' && mongoose.models.WeeklyEntry) {
  delete mongoose.models.WeeklyEntry;
}

const WeeklyEntry: Model<IWeeklyEntry> =
  mongoose.models.WeeklyEntry || mongoose.model<IWeeklyEntry>('WeeklyEntry', WeeklyEntrySchema);

export default WeeklyEntry;
