/**
 * Match model for MongoDB.
 *
 * Records individual game sessions for leaderboard and history.
 * The `gameData` field uses a flexible Mixed type to accommodate
 * different game-specific payloads (e.g. final 2048 board vs.
 * Caro move history).
 */

import mongoose, { Schema, type Document, type Model } from "mongoose";
export type AllGameType =
  | "2048"
  | "caro"
  | "wordchain"
  | "battleship"
  | "monopoly"
  | "chess"
  | "aimtrainer"
  | "minesweeper"
  | "wordle"
  | "trex"
  | "flappybird"
  | "sudoku"
  | "pikachu"
  | "billiards"
  | "line98"
  | "neonsnake"
  | "blockdrop"
  | "tettreats"
  | "goattrails"
  | "eggpop"
  | "nonogram"
  | "brickbreaker"
  | "spaceinvaders"
  | "typecomet"
  | "tankbattle"
  | "mazemuncher"
  | "latticeburst";

export interface IMatchPlayer {
  userId?: mongoose.Types.ObjectId | null;
  username: string;
  score?: number;
  result: "win" | "loss" | "draw";
  /** True for the computer opponent in a practice game (never a real user). */
  isBot?: boolean;
  /** Elo after this match and its change (rated 1v1 games only, src/lib/elo.ts). */
  rating?: number;
  ratingDelta?: number;
}

export interface IMatch extends Document {
  gameType: AllGameType;
  players: IMatchPlayer[];
  duration: number; // in seconds
  gameData: Record<string, unknown>; // game-specific payload
  createdAt: Date;
  updatedAt: Date;
}

const MatchSchema = new Schema<IMatch>(
  {
    gameType: {
      type: String,
      required: true,
      enum: [
        "2048",
        "caro",
        "wordchain",
        "battleship",
        "monopoly",
        "chess",
        "aimtrainer",
        "minesweeper",
        "wordle",
        "trex",
        "flappybird",
        "sudoku",
        "pikachu",
        "billiards",
        "line98",
        "neonsnake",
        "blockdrop",
        "tettreats",
        "goattrails",
        "eggpop",
        "nonogram",
        "brickbreaker",
        "spaceinvaders",
        "typecomet",
        "tankbattle",
        "mazemuncher",
        "latticeburst",
      ],
    },
    players: [
      {
        userId: {
          type: Schema.Types.ObjectId,
          ref: "User",
          default: null,
        },
        username: { type: String, required: true },
        score: { type: Number, default: 0 },
        result: {
          type: String,
          enum: ["win", "loss", "draw"],
          required: true,
        },
        isBot: { type: Boolean, default: false },
        rating: { type: Number, default: undefined },
        ratingDelta: { type: Number, default: undefined },
      },
    ],
    duration: {
      type: Number,
      default: 0,
    },
    gameData: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for Head-to-Head & Leaderboard queries
// Unfiltered newest-first feeds (landing activity, leaderboard history)
MatchSchema.index({ createdAt: -1 });
MatchSchema.index({ gameType: 1, createdAt: -1 });
MatchSchema.index({ "players.username": 1, createdAt: -1 });
MatchSchema.index({ "players.username": 1, gameType: 1, createdAt: -1 });
MatchSchema.index({ "players.userId": 1, createdAt: -1 });
// Each signed result can be stored once, enforced by the database (the in-process lock in
// the matches route does not span server instances). Partial: unsigned matches are free.
// Existing databases: run `npm run migrate:match-indexes` once to replace the old sparse indexes.
// Signed Keystroke Comet duel results
MatchSchema.index(
  { "gameData.signature": 1 },
  { name: "uniq_duel_signature", unique: true, partialFilterExpression: { "gameData.signature": { $type: "string" } } }
);
// Signed online multiplayer results (Caro, Chess, Battleship, Word Chain, Monopoly, Billiards)
MatchSchema.index(
  { "gameData.signed.signature": 1 },
  { name: "uniq_signed_signature", unique: true, partialFilterExpression: { "gameData.signed.signature": { $type: "string" } } }
);

// Always rebuild during dev to pick up schema changes
if (process.env.NODE_ENV === "development" && mongoose.models.Match) {
  delete mongoose.models.Match;
}

const Match: Model<IMatch> =
  mongoose.models.Match || mongoose.model<IMatch>("Match", MatchSchema);

export default Match;
