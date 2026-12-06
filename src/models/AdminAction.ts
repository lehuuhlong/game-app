/**
 * AdminAction: the audit log of the admin page. One row per change an admin makes to an
 * account (suspend, restore, stat reset, rename). Kept indefinitely.
 */

import mongoose, { Schema, type Document, type Model } from 'mongoose';

export const ADMIN_ACTIONS = ['ban', 'unban', 'reset', 'rename'] as const;
export type AdminActionKind = (typeof ADMIN_ACTIONS)[number];

export interface IAdminAction extends Document {
  adminId: mongoose.Types.ObjectId;
  adminName: string;
  action: AdminActionKind;
  targetId: mongoose.Types.ObjectId;
  targetName: string;
  /** Reset: the stat field and its old value; rename: old and new name. */
  details: Record<string, unknown>;
  reason: string;
  createdAt: Date;
}

const AdminActionSchema = new Schema<IAdminAction>(
  {
    adminId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    adminName: { type: String, required: true },
    action: { type: String, enum: ADMIN_ACTIONS, required: true },
    targetId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    targetName: { type: String, required: true },
    details: { type: Schema.Types.Mixed, default: {} },
    reason: { type: String, required: true, maxlength: 300 },
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false },
);

AdminActionSchema.index({ createdAt: -1 });
AdminActionSchema.index({ targetId: 1, createdAt: -1 });

if (process.env.NODE_ENV === 'development' && mongoose.models.AdminAction) {
  delete mongoose.models.AdminAction;
}

const AdminAction: Model<IAdminAction> =
  mongoose.models.AdminAction || mongoose.model<IAdminAction>('AdminAction', AdminActionSchema);

export default AdminAction;
