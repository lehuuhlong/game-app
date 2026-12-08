/**
 * Friends (server only): mutual friendships between registered accounts (src/models/Friendship.ts).
 * Routes: GET/POST /api/friends, POST/DELETE /api/friends/[userId]; the Friends leaderboard
 * scope (`?scope=friends` in /api/leaderboard) reads `friendIdsOf`.
 */

import mongoose from 'mongoose';
import Friendship, { type FriendshipStatus } from '@/models/Friendship';
import User from '@/models/User';
import { avatarSrc } from '@/lib/avatar';
import { sanitizeUsername, usernameKey } from '@/lib/username';
import { EMPTY_LOOK, looksOf, type PlayerLook } from '@/lib/progression/looks';

/** Accepted friends per account. */
export const MAX_FRIENDS = 200;
/** Requests one account may have waiting for an answer. */
export const MAX_OUTGOING_REQUESTS = 50;
/** Requests one account may have waiting in its inbox (stops request floods). */
export const MAX_INCOMING_REQUESTS = 200;

export interface FriendEntry {
  userId: string;
  username: string;
  avatarUrl: string | null;
  /** Equipped frame and title and pinned badges (src/lib/progression/looks.ts). */
  look: PlayerLook;
  /** Accepted (friends) or sent (requests), ISO time. */
  since: string;
}

interface PairDoc {
  _id: unknown;
  low: mongoose.Types.ObjectId;
  high: mongoose.Types.ObjectId;
  requester: mongoose.Types.ObjectId;
  status: FriendshipStatus;
  createdAt: Date;
  acceptedAt: Date | null;
}

export const isObjectId = (id: unknown): id is string => typeof id === 'string' && /^[0-9a-f]{24}$/.test(id);

/** The pair in storage order (see Friendship.ts). */
export function pairOf(a: string, b: string) {
  return a < b ? { low: a, high: b } : { low: b, high: a };
}

const otherOf = (doc: PairDoc, me: string) => (String(doc.low) === me ? String(doc.high) : String(doc.low));

export async function friendIdsOf(userId: string): Promise<string[]> {
  const docs = (await Friendship.find({
    $or: [
      { low: userId, status: 'accepted' },
      { high: userId, status: 'accepted' },
    ],
  })
    .select('low high')
    .lean()) as unknown as PairDoc[];
  return docs.map((d) => otherOf(d, userId));
}

export async function countFriends(userId: string): Promise<number> {
  const [a, b] = await Promise.all([
    Friendship.countDocuments({ low: userId, status: 'accepted' }),
    Friendship.countDocuments({ high: userId, status: 'accepted' }),
  ]);
  return a + b;
}

export async function findPair(a: string, b: string): Promise<PairDoc | null> {
  return (await Friendship.findOne(pairOf(a, b)).lean()) as unknown as PairDoc | null;
}

/** Everything the friends panel shows: friends, requests in and requests out. */
export async function friendLists(userId: string) {
  const docs = (await Friendship.find({ $or: [{ low: userId }, { high: userId }] }).lean()) as unknown as PairDoc[];
  const ids = docs.map((d) => otherOf(d, userId));
  const users = ids.length
    ? await User.find({ _id: { $in: ids } }).select('username avatarVersion').lean()
    : [];
  const byId = new Map(users.map((u) => [String(u._id), u]));
  const looks = await looksOf(ids);

  const friends: FriendEntry[] = [];
  const incoming: FriendEntry[] = [];
  const outgoing: FriendEntry[] = [];
  for (const d of docs) {
    const id = otherOf(d, userId);
    const u = byId.get(id);
    if (!u) continue; // account deleted
    const entry: FriendEntry = {
      userId: id,
      username: u.username,
      avatarUrl: avatarSrc(u),
      look: looks.get(id) ?? EMPTY_LOOK,
      since: new Date(d.status === 'accepted' ? (d.acceptedAt ?? d.createdAt) : d.createdAt).toISOString(),
    };
    if (d.status === 'accepted') friends.push(entry);
    else if (String(d.requester) === userId) outgoing.push(entry);
    else incoming.push(entry);
  }
  friends.sort((a, b) => a.username.localeCompare(b.username));
  incoming.sort((a, b) => b.since.localeCompare(a.since));
  outgoing.sort((a, b) => b.since.localeCompare(a.since));
  return { friends, incoming, outgoing };
}

/** A player by name: the exact name first, then the same-name key (see src/lib/username.ts). */
export async function findPlayerByName(raw: unknown) {
  const name = sanitizeUsername(raw);
  if (!name) return null;
  const exact = await User.findOne({ username: name, banned: { $ne: true } }).select('username avatarVersion').lean();
  if (exact) return exact;
  const key = usernameKey(name);
  return key ? User.findOne({ usernameKey: key, banned: { $ne: true } }).select('username avatarVersion').lean() : null;
}

export class FriendError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

/** Both accounts must have room for one more friend. */
export async function assertRoomForFriend(a: string, b: string) {
  const [na, nb] = await Promise.all([countFriends(a), countFriends(b)]);
  if (na >= MAX_FRIENDS) throw new FriendError(`You already have ${MAX_FRIENDS} friends. Remove one to add another.`, 409);
  if (nb >= MAX_FRIENDS) throw new FriendError('This player has reached the friend limit.', 409);
}

/** Turn the other player's pending request into a friendship. */
export async function acceptRequest(me: string, other: string): Promise<boolean> {
  await assertRoomForFriend(me, other);
  const res = await Friendship.updateOne(
    { ...pairOf(me, other), status: 'pending', requester: other },
    { $set: { status: 'accepted', acceptedAt: new Date() } },
  );
  return res.modifiedCount === 1;
}

/** Send a request, or accept theirs if they already asked. */
export async function requestFriend(me: string, other: string): Promise<'requested' | 'friends'> {
  if (me === other) throw new FriendError("That's you.", 400);
  const existing = await findPair(me, other);
  if (existing) {
    if (existing.status === 'accepted') throw new FriendError('You are already friends.', 409);
    if (String(existing.requester) === me) throw new FriendError('Request already sent.', 409);
    if (await acceptRequest(me, other)) return 'friends';
    throw new FriendError('That request changed. Refresh and try again.', 409);
  }

  const [outgoing, incoming, mine] = await Promise.all([
    Friendship.countDocuments({ requester: me, status: 'pending' }),
    Friendship.countDocuments({ $or: [{ low: other }, { high: other }], status: 'pending', requester: { $ne: other } }),
    countFriends(me),
  ]);
  if (mine >= MAX_FRIENDS) throw new FriendError(`You already have ${MAX_FRIENDS} friends. Remove one to add another.`, 409);
  if (outgoing >= MAX_OUTGOING_REQUESTS) {
    throw new FriendError(`You have ${MAX_OUTGOING_REQUESTS} requests waiting. Cancel some first.`, 409);
  }
  if (incoming >= MAX_INCOMING_REQUESTS) throw new FriendError('This player cannot take more requests right now.', 409);

  try {
    await Friendship.create({ ...pairOf(me, other), requester: me, status: 'pending' });
  } catch (err) {
    // Both asked at the same moment: the unique pair index keeps one document.
    if ((err as { code?: number }).code === 11000) throw new FriendError('That request changed. Refresh and try again.', 409);
    throw err;
  }
  return 'requested';
}

/** Decline, cancel or unfriend: the pair's document goes either way. */
export async function removePair(me: string, other: string): Promise<boolean> {
  const res = await Friendship.deleteOne(pairOf(me, other));
  return res.deletedCount === 1;
}
