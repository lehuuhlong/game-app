/**
 * Friendship: one document per pair of accounts, stored in id order (`low` < `high`), so a pair
 * can never have two documents (unique index) whoever asked first.
 *
 * `status`:
 *   pending   `requester` asked, the other account has not answered yet
 *   accepted  friends; either side may remove the friendship (the document is deleted)
 * Declining, cancelling and removing all delete the document. See src/lib/friends.ts.
 */

import mongoose, { Schema, type Document, type Model } from 'mongoose';

export type FriendshipStatus = 'pending' | 'accepted';

export interface IFriendship extends Document {
  low: mongoose.Types.ObjectId;
  high: mongoose.Types.ObjectId;
  requester: mongoose.Types.ObjectId;
  status: FriendshipStatus;
  createdAt: Date;
  acceptedAt: Date | null;
}

const FriendshipSchema = new Schema<IFriendship>(
  {
    low: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    high: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    requester: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: ['pending', 'accepted'], default: 'pending' },
    createdAt: { type: Date, default: Date.now },
    acceptedAt: { type: Date, default: null },
  },
  { versionKey: false },
);

FriendshipSchema.index({ low: 1, high: 1 }, { unique: true });
// "Everyone related to me" is two index scans: as the low side and as the high side.
FriendshipSchema.index({ low: 1, status: 1 });
FriendshipSchema.index({ high: 1, status: 1 });

if (process.env.NODE_ENV === 'development' && mongoose.models.Friendship) {
  delete mongoose.models.Friendship;
}

const Friendship: Model<IFriendship> =
  mongoose.models.Friendship || mongoose.model<IFriendship>('Friendship', FriendshipSchema);

export default Friendship;
