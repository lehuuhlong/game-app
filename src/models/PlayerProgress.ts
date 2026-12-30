/**
 * PlayerProgress: everything the rewards system tracks for one player — XP and level, coins,
 * check-in streak, daily/weekly quest boards, achievements, the season pass, the current
 * event, cosmetics and pending notices. Kept out of User so the leaderboard documents stay
 * small. Writes go through withProgress() (src/lib/progression/store.ts), which retries on
 * version conflicts so two requests can never spend the same coins twice.
 */

import mongoose, { Schema, type Document, type Model } from 'mongoose';
import type { NoticeMsg } from '@/i18n/progressText';

export interface IQuestState {
  id: string;
  kind: string;
  tier: string;
  target: number;
  game?: string;
  featured?: boolean;
  progress: number;
  claimed: boolean;
}

export interface ISeasonQuests {
  wins: number;
  seconds: number;
  weeklyDone: number;
  bestDayWins: number;
  bestDayPlays: number;
  chests: number;
  plays: number;
  games: string[];
  checkins: number;
  dailyDone: number;
  best: number;
  bestVariety: number;
  sweeps: number;
  claimed: string[];
}

export interface INotice {
  kind: 'achievement' | 'level' | 'quest' | 'checkin' | 'season' | 'event' | 'trophy' | 'reward';
  title: string;
  detail?: string;
  coins?: number;
  xp?: number;
  /** The same lines as message ids + values, read in the player's language (progressText.ts). */
  msg?: NoticeMsg;
  at: Date;
}

export interface IPlayerProgress extends Document {
  userId: mongoose.Types.ObjectId;
  username: string;
  xp: number;
  coins: number;
  lifetimeCoins: number;
  stats: {
    plays: number;
    wins: number;
    onlineWins: number;
    minutes: number;
    questsDone: number;
    continues: number;
    checkins: number;
    bestStreak: number;
    nightPlays: number;
    eventsJoined: number;
  };
  gamesPlayed: string[];
  /** Rewarded wins per game since progress began (bot wins capped per day). */
  gameWins: Map<string, number>;
  /** Per-game wins from before progress began (User stat fields), counted once. */
  winBaseline: Map<string, number>;
  winBaselineSet: boolean;
  daily: { day: string; plays: number; xp: number; coins: number; seconds: number; games: string[]; wins: number; botWins: number };
  quests: { day: string; items: IQuestState[]; rerolled: boolean; bonusClaimed: boolean };
  weekly: { week: string; items: IQuestState[]; chestClaimed: boolean; checkinDays: string[]; games: string[] };
  checkIn: { lastDay: string; streak: number; freezes: number; month: string; monthDays: number[]; milestones: number[] };
  achievements: { id: string; at: Date }[];
  season: { id: string; xp: number; claimed: number[]; quests: ISeasonQuests };
  event: {
    id: string;
    plays: number;
    checkins: number;
    dailyDone: number;
    best: number;
    claimed: string[];
    gifts: number[];
  };
  /** `badges`: up to MAX_SHOWCASE_BADGES unlocked achievement ids shown next to the player's name. */
  cosmetics: { owned: string[]; frame: string | null; title: string | null; badges: string[] };
  trophies: { board: string; label: string; rank: number; at: Date }[];
  boards: string[];
  settled: string[];
  /** Legacy single run slot (before per-run entries); still read so runs in flight at deploy count. */
  run: { sessionId: string; continues: number };
  /**
   * Coin continues bought per run (newest last, at most MAX_RUN_ENTRIES, pruned past the run
   * maximum age), so a purchase in one game never overwrites another run's count.
   */
  runs: IRunContinues[];
  notices: INotice[];
  createdAt: Date;
  updatedAt: Date;
}

export interface IRunContinues {
  sessionId: string;
  game: string;
  continues: number;
  at: Date;
}

const QuestSchema = new Schema<IQuestState>(
  {
    id: String,
    kind: String,
    tier: String,
    target: Number,
    game: String,
    featured: Boolean,
    progress: { type: Number, default: 0 },
    claimed: { type: Boolean, default: false },
  },
  { _id: false },
);

const SeasonQuestsSchema = new Schema<ISeasonQuests>(
  {
    wins: { type: Number, default: 0 },
    seconds: { type: Number, default: 0 },
    weeklyDone: { type: Number, default: 0 },
    bestDayWins: { type: Number, default: 0 },
    bestDayPlays: { type: Number, default: 0 },
    chests: { type: Number, default: 0 },
    plays: Number,
    games: [String],
    checkins: Number,
    dailyDone: Number,
    best: Number,
    bestVariety: Number,
    sweeps: Number,
    claimed: [String],
  },
  { _id: false },
);

const PlayerProgressSchema = new Schema<IPlayerProgress>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    username: { type: String, default: '' },
    xp: { type: Number, default: 0 },
    coins: { type: Number, default: 0, min: 0 },
    lifetimeCoins: { type: Number, default: 0 },
    stats: {
      plays: { type: Number, default: 0 },
      wins: { type: Number, default: 0 },
      onlineWins: { type: Number, default: 0 },
      minutes: { type: Number, default: 0 },
      questsDone: { type: Number, default: 0 },
      continues: { type: Number, default: 0 },
      checkins: { type: Number, default: 0 },
      bestStreak: { type: Number, default: 0 },
      nightPlays: { type: Number, default: 0 },
      eventsJoined: { type: Number, default: 0 },
    },
    gamesPlayed: { type: [String], default: [] },
    gameWins: { type: Map, of: Number, default: {} },
    winBaseline: { type: Map, of: Number, default: {} },
    winBaselineSet: { type: Boolean, default: false },
    daily: {
      day: { type: String, default: '' },
      plays: { type: Number, default: 0 },
      xp: { type: Number, default: 0 },
      coins: { type: Number, default: 0 },
      seconds: { type: Number, default: 0 },
      games: { type: [String], default: [] },
      wins: { type: Number, default: 0 },
      botWins: { type: Number, default: 0 },
    },
    quests: {
      day: { type: String, default: '' },
      items: { type: [QuestSchema], default: [] },
      rerolled: { type: Boolean, default: false },
      bonusClaimed: { type: Boolean, default: false },
    },
    weekly: {
      week: { type: String, default: '' },
      items: { type: [QuestSchema], default: [] },
      chestClaimed: { type: Boolean, default: false },
      checkinDays: { type: [String], default: [] },
      games: { type: [String], default: [] },
    },
    checkIn: {
      lastDay: { type: String, default: '' },
      streak: { type: Number, default: 0 },
      freezes: { type: Number, default: 0 },
      month: { type: String, default: '' },
      monthDays: { type: [Number], default: [] },
      milestones: { type: [Number], default: [] },
    },
    achievements: {
      type: [{ id: String, at: Date, _id: false }],
      default: [],
    },
    season: {
      id: { type: String, default: '' },
      xp: { type: Number, default: 0 },
      claimed: { type: [Number], default: [] },
      quests: SeasonQuestsSchema,
    },
    event: {
      id: { type: String, default: '' },
      plays: { type: Number, default: 0 },
      checkins: { type: Number, default: 0 },
      dailyDone: { type: Number, default: 0 },
      best: { type: Number, default: 0 },
      claimed: { type: [String], default: [] },
      gifts: { type: [Number], default: [] },
    },
    cosmetics: {
      owned: { type: [String], default: ['title-rookie'] },
      frame: { type: String, default: null },
      title: { type: String, default: null },
      badges: { type: [String], default: [] },
    },
    trophies: {
      type: [{ board: String, label: String, rank: Number, at: Date, _id: false }],
      default: [],
    },
    boards: { type: [String], default: [] },
    settled: { type: [String], default: [] },
    run: {
      sessionId: { type: String, default: '' },
      continues: { type: Number, default: 0 },
    },
    runs: {
      type: [{ sessionId: String, game: String, continues: Number, at: Date, _id: false }],
      default: [],
    },
    notices: {
      type: [
        {
          kind: String,
          title: String,
          detail: String,
          coins: Number,
          xp: Number,
          msg: Schema.Types.Mixed,
          at: Date,
          _id: false,
        },
      ],
      default: [],
    },
  },
  { timestamps: true, optimisticConcurrency: true },
);

PlayerProgressSchema.index({ 'season.id': 1, 'season.xp': -1 });

if (process.env.NODE_ENV === 'development' && mongoose.models.PlayerProgress) {
  delete mongoose.models.PlayerProgress;
}

const PlayerProgress: Model<IPlayerProgress> =
  mongoose.models.PlayerProgress || mongoose.model<IPlayerProgress>('PlayerProgress', PlayerProgressSchema);

export default PlayerProgress;
