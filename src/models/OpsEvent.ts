/**
 * OpsEvent: one row per notable server-side event the admin page reports on.
 *
 * - replay_mismatch   a seeded run whose input log did not replay to the reported result
 *                     (recorded in shadow mode too: this is the data for switching to enforce)
 * - score_rejected    the score route refused a result (rate, action log, time consistency)
 * - match_rejected    POST /api/matches refused a signed or session-bound result
 * - server_error      an uncaught server error (instrumentation onRequestError)
 * - client_error      a page error boundary report from a browser
 *
 * Rows are written fire-and-forget (src/lib/opsLog.ts) and expire after 30 days.
 */

import mongoose, { Schema, type Document, type Model } from 'mongoose';

export const OPS_EVENT_KINDS = [
  'replay_mismatch',
  'score_rejected',
  'match_rejected',
  'server_error',
  'client_error',
  'account_claim',
] as const;
export type OpsEventKind = (typeof OPS_EVENT_KINDS)[number];

export interface IOpsEvent extends Document {
  kind: OpsEventKind;
  game?: string | null;
  userId?: mongoose.Types.ObjectId | null;
  /** Short reason or error message (truncated). */
  reason: string;
  /** Where it happened: route path, `score`/`match`, or a page URL path. */
  where?: string | null;
  /** REPLAY_MODE at the time (replay_mismatch only). */
  mode?: string | null;
  /** Next.js error digest (server_error / client_error). */
  digest?: string | null;
  createdAt: Date;
}

const OpsEventSchema = new Schema<IOpsEvent>(
  {
    kind: { type: String, enum: OPS_EVENT_KINDS, required: true },
    game: { type: String, default: null },
    userId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    reason: { type: String, required: true, maxlength: 300 },
    where: { type: String, default: null, maxlength: 200 },
    mode: { type: String, default: null },
    digest: { type: String, default: null, maxlength: 64 },
    createdAt: { type: Date, default: Date.now, expires: 30 * 24 * 60 * 60 },
  },
  { versionKey: false },
);

// The admin overview groups by kind and game over a recent window, and lists the latest rows.
OpsEventSchema.index({ kind: 1, createdAt: -1 });
// The admin page lists one account's events.
OpsEventSchema.index({ userId: 1, createdAt: -1 }, { partialFilterExpression: { userId: { $type: 'objectId' } } });

if (process.env.NODE_ENV === 'development' && mongoose.models.OpsEvent) {
  delete mongoose.models.OpsEvent;
}

const OpsEvent: Model<IOpsEvent> =
  mongoose.models.OpsEvent || mongoose.model<IOpsEvent>('OpsEvent', OpsEventSchema);

export default OpsEvent;
