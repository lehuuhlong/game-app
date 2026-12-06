/**
 * DailyChallenge: one row per Vietnam calendar day — the day's game, its fixed difficulty and
 * the seed every player's ranked run is dealt from. Created by the first request of the day
 * (upsert), so the seed stays the same all day even if server keys rotate. The seed is sent
 * only inside a run token, and to players who have finished the day's run (practice mode).
 */

import mongoose, { Schema, type Document, type Model } from 'mongoose';

export interface IDailyChallenge extends Document {
  day: string;
  game: string;
  difficulty: string | null;
  seed: string;
  createdAt: Date;
}

const DailyChallengeSchema = new Schema<IDailyChallenge>(
  {
    day: { type: String, required: true, unique: true },
    game: { type: String, required: true },
    difficulty: { type: String, default: null },
    seed: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false },
);

if (process.env.NODE_ENV === 'development' && mongoose.models.DailyChallenge) {
  delete mongoose.models.DailyChallenge;
}

const DailyChallenge: Model<IDailyChallenge> =
  mongoose.models.DailyChallenge || mongoose.model<IDailyChallenge>('DailyChallenge', DailyChallengeSchema);

export default DailyChallenge;
