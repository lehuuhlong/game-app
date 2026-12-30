/**
 * User model for MongoDB.
 * Username is the only required field — acts as both login key and display name.
 */

import mongoose, { Schema, type Document, type Model } from 'mongoose';
import { usernameKey } from '@/lib/username';
import { ELO_GAMES, type EloGame } from '@/config/elo';

export interface IPikachuSavedGame {
  nextLevelIdx: number;
  currentLevel: number;
  score: number;
  hintsLeft: number;
  accumulatedDuration: number;
  savedAt: number;
}

/**
 * Play time a consumed Pikachu checkpoint vouched for, handed to the run that resumed it
 * (src/lib/pikachuSave.ts). Server-only; never sent to the client.
 */
export interface IPikachuCarry {
  runId: string;
  seconds: number;
}

export interface IUser extends Document {
  username: string;
  /** Case- and look-alike-folded username (src/lib/username.ts); unique. Unset on the rare old
   *  accounts whose name collided with an earlier one when the key was introduced. */
  usernameKey?: string | null;
  avatarUrl?: string | null;
  avatarVersion?: number; // bumps on every avatar upload; cache key of /api/users/<id>/avatar
  bestScore2048: number; // 2048: best score only
  highest2048Tile: number; // 2048: highest tile reached
  caroWins: number; // Caro: total wins
  caroTotal: number; // Caro: total games played
  msBestBeginner: number; // Minesweeper Beginner: best time (seconds, 0 = never won)
  msBestIntermediate: number; // Minesweeper Intermediate: best time
  msBestExpert: number; // Minesweeper Expert: best time
  wordleWins: number; // Wordle: total successful guesses
  wordleTotal: number; // Wordle: total games played
  wordleGuesses1: number; // Wordle: won on 1st guess
  wordleGuesses2: number; // Wordle: won on 2nd guess
  wordleGuesses3: number; // Wordle: won on 3rd guess
  wordleGuesses4: number; // Wordle: won on 4th guess
  wordleGuesses5: number; // Wordle: won on 5th guess
  wordleGuesses6: number; // Wordle: won on 6th guess
  bestScoreTrex: number; // Trex: best score
  bestScoreFlappy: number; // Flappy Bird: best score
  wordchainWins: number; // Wordchain: total wins
  wordchainTotal: number; // Wordchain: total games played
  sudokuBestEasy: number; // Sudoku Easy: best time in seconds (0 = never won)
  sudokuBestMedium: number; // Sudoku Medium: best time in seconds
  sudokuBestHard: number; // Sudoku Hard: best time in seconds
  chessWins: number; // Chess: total wins
  chessTotal: number; // Chess: total games played
  aimTrainerBestScore: number; // Aim Trainer: best score in 60s
  aimTrainerBestAccuracy: number; // Aim Trainer: accuracy %
  battleshipWins: number; // Battleship: total wins
  battleshipTotal: number; // Battleship: total games played
  monopolyWins: number; // Monopoly: total wins
  monopolyTotal: number; // Monopoly: total games played
  pikachuBestScore: number; // Pikachu: best score
  pikachuHighestLevel: number; // Pikachu: highest level reached
  pikachuSavedGame?: IPikachuSavedGame | null; // Pikachu: saved checkpoint across devices
  pikachuCarry?: IPikachuCarry | null; // Pikachu: vouched play time of the checkpoint the current run resumed
  billiardsWins: number; // Billiards: total wins
  billiardsTotal: number; // Billiards: total games played
  bestScoreLine98: number; // Line 98: best score
  bestScoreNeonSnake: number; // Neon Snake: best score
  bestScoreBlockDrop: number; // Retro Block Drop: best score
  bestScoreTetTreats: number;
  bestScoreGoatTrails: number;
  bestScoreEggPop: number; // Dino Egg Pop: best score
  bestScoreNonogram: number; // Neon Nonogram: best score
  bestScoreBrickBreaker: number; // Neon Brick Breaker: best score
  bestScoreSpaceInvaders: number; // Cyber Space Invaders: best score
  bestScoreTypeComet: number; // Keystroke Comet: best score
  typecometWins: number; // Keystroke Comet duel: total wins
  typecometTotal: number; // Keystroke Comet duel: total duels played
  bestScoreTankBattle: number; // Cyber Tank: best score
  bestScoreMazeMuncher: number; // Neon Maze Muncher: best score
  bestScoreLatticeBurst: number; // Lattice Burst: best score
  nonogramBestEasy: number; // Neon Nonogram Easy: best time in seconds (0 = never won)
  nonogramBestMedium: number; // Neon Nonogram Medium: best time in seconds
  nonogramBestHard: number; // Neon Nonogram Hard: best time in seconds
  pinHash?: string | null; // salted scrypt hash of the 4-digit PIN (null = legacy account without a PIN)
  pinVersion?: number; // bumps on every PIN change; signs out cookies issued before it
  pinFailCount?: number; // wrong PIN guesses since the last success
  pinLockedUntil?: Date | null; // PIN check locked until this time after too many wrong guesses
  /** Elo per online 1v1 game (src/config/elo.ts); a game appears after the first rated match. */
  ratings?: Partial<Record<EloGame, IRating>>;
  banned?: boolean; // set from the admin page: hidden from leaderboards, scores refused
  bannedReason?: string | null; // admin note, never sent to clients
  chatClosed?: boolean; // set from /settings: friends cannot send this player chat messages
  createdAt: Date;
  updatedAt: Date;
}

export interface IRating {
  rating: number;
  games: number;
  wins: number;
  losses: number;
  draws: number;
  peak: number;
}

const RatingSchema = new Schema<IRating>(
  {
    rating: { type: Number, required: true },
    games: { type: Number, default: 0 },
    wins: { type: Number, default: 0 },
    losses: { type: Number, default: 0 },
    draws: { type: Number, default: 0 },
    peak: { type: Number, default: 0 },
  },
  { _id: false },
);

const RatingsSchema = new Schema(
  Object.fromEntries(ELO_GAMES.map((g) => [g, { type: RatingSchema, default: undefined }])),
  { _id: false },
);

const UserSchema = new Schema<IUser>(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    usernameKey: { type: String },
    avatarUrl: {
      type: String,
      default: null,
      select: false, // the image is only read by the avatar route; everything else uses avatarVersion
    },
    avatarVersion: { type: Number },
    bestScore2048: { type: Number, default: 0 },
    highest2048Tile: { type: Number, default: 0 },
    caroWins: { type: Number, default: 0 },
    caroTotal: { type: Number, default: 0 },
    msBestBeginner: { type: Number, default: 0 },
    msBestIntermediate: { type: Number, default: 0 },
    msBestExpert: { type: Number, default: 0 },
    wordleWins: { type: Number, default: 0 },
    wordleTotal: { type: Number, default: 0 },
    wordleGuesses1: { type: Number, default: 0 },
    wordleGuesses2: { type: Number, default: 0 },
    wordleGuesses3: { type: Number, default: 0 },
    wordleGuesses4: { type: Number, default: 0 },
    wordleGuesses5: { type: Number, default: 0 },
    wordleGuesses6: { type: Number, default: 0 },
    bestScoreTrex: { type: Number, default: 0 },
    bestScoreFlappy: { type: Number, default: 0 },
    wordchainWins: { type: Number, default: 0 },
    wordchainTotal: { type: Number, default: 0 },
    sudokuBestEasy: { type: Number, default: 0 },
    sudokuBestMedium: { type: Number, default: 0 },
    sudokuBestHard: { type: Number, default: 0 },
    chessWins: { type: Number, default: 0 },
    chessTotal: { type: Number, default: 0 },
    aimTrainerBestScore: { type: Number, default: 0 },
    aimTrainerBestAccuracy: { type: Number, default: 0 },
    battleshipWins: { type: Number, default: 0 },
    battleshipTotal: { type: Number, default: 0 },
    monopolyWins: { type: Number, default: 0 },
    monopolyTotal: { type: Number, default: 0 },
    pikachuBestScore: { type: Number, default: 0 },
    pikachuHighestLevel: { type: Number, default: 0 },
    pikachuSavedGame: {
      type: {
        nextLevelIdx: { type: Number, required: true },
        currentLevel: { type: Number, required: true },
        score: { type: Number, required: true },
        hintsLeft: { type: Number, required: true },
        accumulatedDuration: { type: Number, required: true },
        savedAt: { type: Number, required: true },
      },
      default: null,
      _id: false,
    },
    pikachuCarry: {
      type: {
        runId: { type: String, required: true },
        seconds: { type: Number, required: true },
      },
      default: null,
      _id: false,
    },
    billiardsWins: { type: Number, default: 0 },
    billiardsTotal: { type: Number, default: 0 },
    bestScoreLine98: { type: Number, default: 0 },
    bestScoreNeonSnake: { type: Number, default: 0 },
    bestScoreBlockDrop: { type: Number, default: 0 },
    bestScoreTetTreats: { type: Number, default: 0 },
    bestScoreGoatTrails: { type: Number, default: 0 },
    bestScoreEggPop: { type: Number, default: 0 },
    bestScoreNonogram: { type: Number, default: 0 },
    bestScoreBrickBreaker: { type: Number, default: 0 },
    bestScoreSpaceInvaders: { type: Number, default: 0 },
    bestScoreTypeComet: { type: Number, default: 0 },
    typecometWins: { type: Number, default: 0 },
    typecometTotal: { type: Number, default: 0 },
    bestScoreTankBattle: { type: Number, default: 0 },
    bestScoreMazeMuncher: { type: Number, default: 0 },
    bestScoreLatticeBurst: { type: Number, default: 0 },
    nonogramBestEasy: { type: Number, default: 0 },
    nonogramBestMedium: { type: Number, default: 0 },
    nonogramBestHard: { type: Number, default: 0 },
    pinHash: { type: String, default: null, select: false },
    pinVersion: { type: Number, default: 0 },
    pinFailCount: { type: Number, default: 0, select: false },
    pinLockedUntil: { type: Date, default: null, select: false },
    // Written only by src/lib/elo.ts (atomic pipeline updates); absent until a first rated game.
    ratings: { type: RatingsSchema, default: undefined },
    // No default: only suspended accounts carry the field (queries use `banned: { $ne: true }`).
    banned: { type: Boolean },
    bannedReason: { type: String, default: undefined, select: false },
    // No default either: only players who closed their chat carry it.
    chatClosed: { type: Boolean, select: false },
  },
  { timestamps: true },
);

// Suspended accounts, read on every Daily Challenge board and the admin overview. Partial:
// unbanning unsets the field, so the index holds only the suspended accounts.
UserSchema.index({ banned: 1 }, { name: 'banned_only', partialFilterExpression: { banned: true } });

// Newest-players list (GET /api/users without a filter sorts by createdAt).
UserSchema.index({ createdAt: -1 });

// Same-name check and name lookups. Partial: accounts without a key (see IUser) are skipped.
UserSchema.index(
  { usernameKey: 1 },
  { name: 'uniq_username_key', unique: true, partialFilterExpression: { usernameKey: { $type: 'string' } } }
);

// Keep the key in step with every username written through a document save.
UserSchema.pre('validate', function () {
  if (this.isNew || this.isModified('username')) this.usernameKey = usernameKey(this.username);
});

// Indexes for Leaderboard & Stats queries
UserSchema.index({ bestScore2048: -1 });
UserSchema.index({ bestScoreLine98: -1 });
UserSchema.index({ bestScoreNeonSnake: -1 });
UserSchema.index({ bestScoreBlockDrop: -1 });
UserSchema.index({ bestScoreTetTreats: -1 });
UserSchema.index({ bestScoreGoatTrails: -1 });
UserSchema.index({ bestScoreEggPop: -1 });
UserSchema.index({ bestScoreNonogram: -1 });
UserSchema.index({ bestScoreBrickBreaker: -1 });
UserSchema.index({ bestScoreSpaceInvaders: -1 });
UserSchema.index({ bestScoreTypeComet: -1 });
UserSchema.index({ bestScoreTankBattle: -1 });
UserSchema.index({ bestScoreMazeMuncher: -1 });
UserSchema.index({ bestScoreLatticeBurst: -1 });
UserSchema.index({ pikachuBestScore: -1 });
UserSchema.index({ caroWins: -1, caroTotal: -1 });
UserSchema.index({ chessWins: -1, chessTotal: -1 });
UserSchema.index({ battleshipWins: -1, battleshipTotal: -1 });
UserSchema.index({ monopolyWins: -1, monopolyTotal: -1 });
UserSchema.index({ billiardsWins: -1, billiardsTotal: -1 });
UserSchema.index({ typecometWins: -1, typecometTotal: -1 });
UserSchema.index({ wordchainWins: -1, wordchainTotal: -1 });
UserSchema.index({ bestScoreTrex: -1 });
// Rating boards (api/leaderboard ?level=rating): only rated players are indexed.
for (const g of ELO_GAMES) {
  UserSchema.index(
    { [`ratings.${g}.rating`]: -1, [`ratings.${g}.games`]: -1 },
    { name: `rating_${g}`, partialFilterExpression: { [`ratings.${g}.games`]: { $gt: 0 } } },
  );
}
UserSchema.index({ bestScoreFlappy: -1 });
UserSchema.index({ aimTrainerBestScore: -1, aimTrainerBestAccuracy: -1 });
UserSchema.index({ msBestBeginner: 1 });
UserSchema.index({ msBestIntermediate: 1 });
UserSchema.index({ msBestExpert: 1 });
UserSchema.index({ sudokuBestEasy: 1 });
UserSchema.index({ sudokuBestMedium: 1 });
UserSchema.index({ sudokuBestHard: 1 });
UserSchema.index({ nonogramBestEasy: 1 });
UserSchema.index({ nonogramBestMedium: 1 });
UserSchema.index({ nonogramBestHard: 1 });
UserSchema.index({ wordleWins: -1, wordleTotal: -1 });

// Always rebuild during dev to pick up schema changes
if (process.env.NODE_ENV === 'development' && mongoose.models.User) {
  delete mongoose.models.User;
}

const User: Model<IUser> = mongoose.models.User || mongoose.model<IUser>('User', UserSchema);

export default User;
