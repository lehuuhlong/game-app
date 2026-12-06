/**
 * GameEvent: one row per run (or per player of a signed match) that the rewards system has
 * counted. The unique key makes counting idempotent — a run reported by both the score and
 * the match endpoints, or a match posted by both players, is only counted once.
 * Rows expire after 40 days.
 */

import mongoose, { Schema, type Document, type Model } from 'mongoose';

export interface IGameEvent extends Document {
  key: string;
  userId: mongoose.Types.ObjectId;
  game: string;
  createdAt: Date;
}

const GameEventSchema = new Schema<IGameEvent>(
  {
    key: { type: String, required: true, unique: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    game: { type: String, required: true },
    createdAt: { type: Date, default: Date.now, expires: 40 * 24 * 60 * 60 },
  },
  { versionKey: false },
);

if (process.env.NODE_ENV === 'development' && mongoose.models.GameEvent) {
  delete mongoose.models.GameEvent;
}

const GameEvent: Model<IGameEvent> =
  mongoose.models.GameEvent || mongoose.model<IGameEvent>('GameEvent', GameEventSchema);

export default GameEvent;
