/**
 * Private chat between friends. Rules:
 * - only two accounts that are friends right now (an accepted Friendship) can read or write a
 *   conversation; removing the friend hides it (the messages expire on their own);
 * - writing needs a PIN, a non-empty line of at most CHAT_MAX_LENGTH characters, and both players
 *   must have their chat open (User.chatClosed, set on /settings);
 * - the socket server never sees the text: after a send, the client sends `chat_ping` on its
 *   presence socket so the friend's tabs fetch the new lines (see socket-server/core/presence.ts).
 */

import mongoose from 'mongoose';
import ChatMessage from '@/models/ChatMessage';
import User from '@/models/User';
import { findPair, pairOf } from '@/lib/friends';

export const CHAT_MAX_LENGTH = 500;
export const CHAT_PAGE = 40;
/** Messages a player may send per minute (all conversations together). */
export const CHAT_PER_MINUTE = 20;

export class ChatError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

export const pairKey = (a: string, b: string) => {
  const { low, high } = pairOf(a, b);
  return `${low}:${high}`;
};

/** Trim, fold whitespace runs that span lines, and drop control and format characters. */
export function cleanChatText(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const text = raw
    .replace(/\r\n?/g, '\n')
    .replace(/\t/g, ' ')
    .replace(/[\p{Cc}\p{Cf}](?<!\n)/gu, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  if (!text || Array.from(text).length > CHAT_MAX_LENGTH) return null;
  return text;
}

export async function assertFriends(me: string, other: string) {
  const pair = await findPair(me, other);
  if (!pair || pair.status !== 'accepted') throw new ChatError('You can only chat with friends.', 403);
}

export interface ChatLine {
  id: string;
  from: string;
  text: string;
  at: number;
  read: boolean;
}

type LeanMessage = { _id: mongoose.Types.ObjectId; from: mongoose.Types.ObjectId; text: string; createdAt: Date; readAt: Date | null };

const toLine = (m: LeanMessage): ChatLine => ({
  id: String(m._id),
  from: String(m.from),
  text: m.text,
  at: new Date(m.createdAt).getTime(),
  read: Boolean(m.readAt),
});

/** One page of a conversation, oldest first; marks the lines sent to `me` as read. */
export async function readConversation(me: string, other: string, before?: number) {
  await assertFriends(me, other);
  const filter: Record<string, unknown> = { pair: pairKey(me, other) };
  if (before && Number.isFinite(before)) filter.createdAt = { $lt: new Date(before) };
  const docs = (await ChatMessage.find(filter)
    .sort({ createdAt: -1 })
    .limit(CHAT_PAGE + 1)
    .select('from text createdAt readAt')
    .lean()) as unknown as LeanMessage[];
  const more = docs.length > CHAT_PAGE;
  const lines = docs.slice(0, CHAT_PAGE).reverse().map(toLine);
  await ChatMessage.updateMany({ to: me, from: other, readAt: null }, { $set: { readAt: new Date() } });
  const users = await User.find({ _id: { $in: [me, other] } }).select('_id +chatClosed').lean();
  const closed = (id: string) => Boolean(users.find((u) => String(u._id) === id)?.chatClosed);
  return { messages: lines, more, closed: { me: closed(me), them: closed(other) } };
}

export async function sendChat(me: string, other: string, raw: unknown): Promise<ChatLine> {
  const text = cleanChatText(raw);
  if (!text) throw new ChatError(`Write between 1 and ${CHAT_MAX_LENGTH} characters.`, 400);
  await assertFriends(me, other);
  const users = await User.find({ _id: { $in: [me, other] } }).select('_id +chatClosed').lean();
  if (users.find((u) => String(u._id) === me)?.chatClosed) {
    throw new ChatError('Your chat is turned off. Turn it on in Settings.', 403);
  }
  if (users.find((u) => String(u._id) === other)?.chatClosed) {
    throw new ChatError('This player is not taking messages.', 403);
  }
  const doc = await ChatMessage.create({ pair: pairKey(me, other), from: me, to: other, text });
  return toLine(doc.toObject() as unknown as LeanMessage);
}

/** Unread lines per friend, for the badges (only friends still on the list count). */
export async function unreadCounts(me: string, friendIds: string[]): Promise<Record<string, number>> {
  if (!friendIds.length) return {};
  const rows = (await ChatMessage.aggregate([
    { $match: { to: new mongoose.Types.ObjectId(me), readAt: null } },
    { $group: { _id: '$from', n: { $sum: 1 } } },
  ])) as { _id: mongoose.Types.ObjectId; n: number }[];
  const friends = new Set(friendIds);
  const out: Record<string, number> = {};
  for (const r of rows) if (friends.has(String(r._id))) out[String(r._id)] = r.n;
  return out;
}
