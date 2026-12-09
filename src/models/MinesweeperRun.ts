/**
 * MinesweeperRun: the actions the server has answered for one seeded Minesweeper run
 * (src/lib/minesweeperServer.ts, POST /api/games/minesweeper/act). One document per run id;
 * each action is appended atomically only when the stored list equals the list the client
 * sent, so a run has exactly one action history and the mines cannot be probed by branching
 * from an earlier step. `ended` is set when the client ends a lost run to see its mines; no
 * action is accepted after that. Expires after MINESWEEPER_RUN_TTL_DAYS (longer than any run
 * lives).
 */

import mongoose, { Schema, type Document, type Model } from 'mongoose';

export const MINESWEEPER_RUN_TTL_DAYS = 3;

/** One stored action: [kind, row, col] (see MinesweeperAction in src/games/minesweeper/engine.ts). */
export type StoredMinesweeperAction = [string, number, number];

export interface IMinesweeperRun extends Document {
  runId: string;
  /** The board size of the run, fixed by its first action. */
  difficulty: string;
  actions: StoredMinesweeperAction[];
  ended: boolean;
  createdAt: Date;
}

const MinesweeperRunSchema = new Schema<IMinesweeperRun>(
  {
    runId: { type: String, required: true, unique: true },
    difficulty: { type: String, required: true },
    // Mixed: an array of [kind, row, col] tuples, compared and appended as plain values.
    actions: { type: Schema.Types.Mixed, default: [] },
    ended: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false },
);

MinesweeperRunSchema.index({ createdAt: 1 }, { expireAfterSeconds: MINESWEEPER_RUN_TTL_DAYS * 24 * 60 * 60 });

if (process.env.NODE_ENV === 'development' && mongoose.models.MinesweeperRun) {
  delete mongoose.models.MinesweeperRun;
}

const MinesweeperRun: Model<IMinesweeperRun> =
  mongoose.models.MinesweeperRun || mongoose.model<IMinesweeperRun>('MinesweeperRun', MinesweeperRunSchema);

export default MinesweeperRun;
