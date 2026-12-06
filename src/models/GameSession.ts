/**
 * GameSession model for MongoDB: the registry of consumed game-session tokens.
 *
 * Tokens are stateless (see src/lib/gameSession.ts); a document is written the first time a
 * token records a score or a match, so a token can never record the same thing twice, and
 * `runId` lets a renewed token (same run, new token id) find that its run already finished.
 * `expiresAt` is the last moment any token of the run could still be presented (renewals run
 * until the run's maximum age, plus one token lifetime); then the TTL index removes it.
 */

import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface IGameSession extends Document {
  sessionId: string;
  /** The run the token belongs to (renewed tokens of one run share it). */
  runId?: string | null;
  userId?: mongoose.Types.ObjectId | null;
  username?: string | null;
  gameType: string;
  startTime: Date;
  completed: boolean;
  scoreSubmitted?: boolean;
  matchSubmitted?: boolean;
  completedAt?: Date | null;
  expiresAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const GameSessionSchema = new Schema<IGameSession>(
  {
    sessionId: {
      type: String,
      required: true,
      unique: true,
    },
    runId: {
      type: String,
      default: null,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    username: {
      type: String,
      default: null,
    },
    gameType: {
      type: String,
      required: true,
    },
    startTime: {
      type: Date,
      required: true,
      default: Date.now,
    },
    completed: {
      type: Boolean,
      default: false,
    },
    scoreSubmitted: {
      type: Boolean,
      default: false,
    },
    matchSubmitted: {
      type: Boolean,
      default: false,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    // Removed by the TTL index below once the token can no longer be presented.
    expiresAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Every query is by sessionId (unique index above) or by runId; the TTL index removes records
// once no token of their run can be presented. Older databases also carry gameType_1,
// completed_1 and sessionId_1_completed_1, which nothing reads: scripts/migrate-audit-2026-12.mjs
// drops them (each one costs a write on every recorded score and match).
GameSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

if (process.env.NODE_ENV === "development" && mongoose.models.GameSession) {
  delete mongoose.models.GameSession;
}

const GameSession: Model<IGameSession> =
  mongoose.models.GameSession ||
  mongoose.model<IGameSession>("GameSession", GameSessionSchema);

export default GameSession;
