/**
 * DailyEntry: a player's ranked attempt at one day's Daily Challenge. Created when the run
 * starts (the unique day + user key is what allows one attempt a day), finished once by the
 * run's match record (POST /api/matches), which is replayed on the server first.
 *
 * `outcome`:
 *   ranked      on the board, ordered by `rankValue` (higher is better) then `finishedAt`
 *   lost        finished without a result to rank (Minesweeper mine, Wordle out of guesses)
 *   unverified  the input log did not replay to the reported result, the difficulty was wrong,
 *               or the result failed the score route's plausibility checks (src/lib/gameSecurity.ts)
 * An entry still `started` after its day never finished (left or restarted mid-run).
 */

import mongoose, { Schema, type Document, type Model } from 'mongoose';

export type DailyOutcome = 'ranked' | 'lost' | 'unverified';

export interface IDailyEntry extends Document {
  day: string;
  userId: mongoose.Types.ObjectId;
  username: string;
  game: string;
  runId: string;
  status: 'started' | 'finished';
  outcome: DailyOutcome | null;
  rankValue: number | null;
  score: number | null;
  timeSec: number | null;
  guesses: number | null;
  /** Consecutive days finished, this one included. */
  streak: number;
  coins: number;
  startedAt: Date;
  finishedAt: Date | null;
  /** The verified run's input log, for the replay viewer (src/lib/replay/stored.ts). Not
   *  selected by default: board queries never need it. */
  replay?: Record<string, unknown> | null;
}

const DailyEntrySchema = new Schema<IDailyEntry>(
  {
    day: { type: String, required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    username: { type: String, default: '' },
    game: { type: String, required: true },
    runId: { type: String, required: true },
    status: { type: String, enum: ['started', 'finished'], default: 'started' },
    outcome: { type: String, enum: ['ranked', 'lost', 'unverified', null], default: null },
    rankValue: { type: Number, default: null },
    score: { type: Number, default: null },
    timeSec: { type: Number, default: null },
    guesses: { type: Number, default: null },
    streak: { type: Number, default: 0 },
    coins: { type: Number, default: 0 },
    startedAt: { type: Date, default: Date.now },
    finishedAt: { type: Date, default: null },
    replay: { type: Schema.Types.Mixed, default: undefined, select: false },
  },
  { versionKey: false },
);

DailyEntrySchema.index({ day: 1, userId: 1 }, { unique: true });
DailyEntrySchema.index({ day: 1, outcome: 1, rankValue: -1, finishedAt: 1 });
DailyEntrySchema.index({ userId: 1, day: -1 });

if (process.env.NODE_ENV === 'development' && mongoose.models.DailyEntry) {
  delete mongoose.models.DailyEntry;
}

const DailyEntry: Model<IDailyEntry> =
  mongoose.models.DailyEntry || mongoose.model<IDailyEntry>('DailyEntry', DailyEntrySchema);

export default DailyEntry;
