/**
 * ChatMessage: one line of a private chat between two friends (src/lib/chat.ts). `pair` is the
 * two account ids in id order ("low:high"), so one index serves the whole conversation. Messages
 * expire after CHAT_TTL_DAYS; `readAt` is set when the recipient opens the conversation.
 */

import mongoose, { Schema, type Document, type Model } from 'mongoose';

export const CHAT_TTL_DAYS = 90;

export interface IChatMessage extends Document {
  pair: string;
  from: mongoose.Types.ObjectId;
  to: mongoose.Types.ObjectId;
  text: string;
  createdAt: Date;
  readAt: Date | null;
}

const ChatMessageSchema = new Schema<IChatMessage>(
  {
    pair: { type: String, required: true },
    from: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    to: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    text: { type: String, required: true, maxlength: 500 },
    createdAt: { type: Date, default: Date.now },
    readAt: { type: Date, default: null },
  },
  { versionKey: false },
);

// A conversation, newest first (paged by createdAt).
ChatMessageSchema.index({ pair: 1, createdAt: -1 });
// Unread counts: only messages still waiting to be read.
ChatMessageSchema.index({ to: 1, from: 1 }, { name: 'unread_by_sender', partialFilterExpression: { readAt: null } });
ChatMessageSchema.index({ createdAt: 1 }, { expireAfterSeconds: CHAT_TTL_DAYS * 24 * 60 * 60 });

if (process.env.NODE_ENV === 'development' && mongoose.models.ChatMessage) {
  delete mongoose.models.ChatMessage;
}

const ChatMessage: Model<IChatMessage> =
  mongoose.models.ChatMessage || mongoose.model<IChatMessage>('ChatMessage', ChatMessageSchema);

export default ChatMessage;
