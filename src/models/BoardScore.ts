/**
 * BoardScore: one row per player on a time-boxed leaderboard — the season XP board
 * (`season:s1`) and each event's featured-game board (`event:christmas-2026`).
 * Values only go up ($max), and rows outlive the board so final ranks can be settled later.
 */

import mongoose, { Schema, type Document, type Model } from 'mongoose';

export interface IBoardScore extends Document {
  board: string;
  userId: mongoose.Types.ObjectId;
  username: string;
  value: number;
  updatedAt: Date;
}

const BoardScoreSchema = new Schema<IBoardScore>(
  {
    board: { type: String, required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    username: { type: String, default: '' },
    value: { type: Number, default: 0 },
  },
  { timestamps: true },
);

BoardScoreSchema.index({ board: 1, userId: 1 }, { unique: true });
BoardScoreSchema.index({ board: 1, value: -1, updatedAt: 1 });

if (process.env.NODE_ENV === 'development' && mongoose.models.BoardScore) {
  delete mongoose.models.BoardScore;
}

const BoardScore: Model<IBoardScore> =
  mongoose.models.BoardScore || mongoose.model<IBoardScore>('BoardScore', BoardScoreSchema);

export default BoardScore;
