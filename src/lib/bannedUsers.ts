/**
 * Suspended account ids for the public Daily and Weekly boards, kept in memory for a short
 * while so a page load does not wait on one more round trip before its board queries. A ban
 * reaches these boards within BANNED_TTL_MS. Anything that pays out (weekly prizes) queries
 * the database directly instead.
 */

import type mongoose from 'mongoose';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';

const BANNED_TTL_MS = 30_000;

let cached: { at: number; ids: Promise<mongoose.Types.ObjectId[]> } | null = null;

export function bannedUserIds(): Promise<mongoose.Types.ObjectId[]> {
  const now = Date.now();
  if (cached && now - cached.at < BANNED_TTL_MS) return cached.ids;
  const ids = (async () => {
    await dbConnect();
    return (await User.find({ banned: true }).distinct('_id')) as mongoose.Types.ObjectId[];
  })();
  const entry = { at: now, ids };
  cached = entry;
  // A failed lookup is not remembered: the next request asks again.
  ids.catch(() => {
    if (cached === entry) cached = null;
  });
  return ids;
}
