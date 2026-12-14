/**
 * WordleRun: the guesses the server has checked for one Wordle run (src/lib/wordleServer.ts).
 * One document per run id; each guess is appended atomically only when the stored list equals
 * the list the client sent, so a run has exactly one guess history and its answer cannot be
 * probed by branching or by replaying earlier indexes. Expires after WORDLE_RUN_TTL_DAYS
 * (longer than any Wordle run lives).
 */

import mongoose, { Schema, type Document, type Model } from 'mongoose';

export const WORDLE_RUN_TTL_DAYS = 3;

export interface IWordleRun extends Document {
  runId: string;
  guesses: string[];
  createdAt: Date;
}

const WordleRunSchema = new Schema<IWordleRun>(
  {
    runId: { type: String, required: true, unique: true },
    guesses: { type: [String], default: [] },
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false },
);

WordleRunSchema.index({ createdAt: 1 }, { expireAfterSeconds: WORDLE_RUN_TTL_DAYS * 24 * 60 * 60 });

if (process.env.NODE_ENV === 'development' && mongoose.models.WordleRun) {
  delete mongoose.models.WordleRun;
}

const WordleRun: Model<IWordleRun> =
  mongoose.models.WordleRun || mongoose.model<IWordleRun>('WordleRun', WordleRunSchema);

export default WordleRun;
