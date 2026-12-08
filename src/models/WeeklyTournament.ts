/**
 * WeeklyTournament: one row per Vietnam week (`week` = its Monday, UTC+7) — the week's game, its
 * fixed difficulty and one seed per ranked attempt (attempt N of every player is dealt from
 * `seeds[N - 1]`). Created by the first request of the week (upsert). Seeds are sent only inside
 * run tokens.
 */

import mongoose, { Schema, type Document, type Model } from 'mongoose';

export interface IWeeklyTournament extends Document {
  week: string;
  game: string;
  difficulty: string | null;
  seeds: string[];
  createdAt: Date;
}

const WeeklyTournamentSchema = new Schema<IWeeklyTournament>(
  {
    week: { type: String, required: true, unique: true },
    game: { type: String, required: true },
    difficulty: { type: String, default: null },
    seeds: { type: [String], required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false },
);

if (process.env.NODE_ENV === 'development' && mongoose.models.WeeklyTournament) {
  delete mongoose.models.WeeklyTournament;
}

const WeeklyTournament: Model<IWeeklyTournament> =
  mongoose.models.WeeklyTournament || mongoose.model<IWeeklyTournament>('WeeklyTournament', WeeklyTournamentSchema);

export default WeeklyTournament;
