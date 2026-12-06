/**
 * Fire-and-forget recording of OpsEvents (src/models/OpsEvent.ts) for the admin page.
 *
 * Never awaited by callers and never throws: a logging failure must not change the response
 * of the request that triggered it. Inside a request the write runs in `after()`, so the
 * serverless function stays alive until it is done; elsewhere (instrumentation) it is awaited
 * by `writeOpsEvent`. Rejections are recorded after the route's own rate limit,
 * so a client cannot write more rows than it can send requests.
 */

import mongoose from 'mongoose';
import { after } from 'next/server';
import dbConnect from '@/lib/mongodb';
import OpsEvent, { type OpsEventKind } from '@/models/OpsEvent';

export interface OpsEventInput {
  kind: OpsEventKind;
  reason: string;
  game?: string | null;
  userId?: string | null;
  where?: string | null;
  mode?: string | null;
  digest?: string | null;
}

const clip = (s: string | null | undefined, n: number) => (s ? String(s).slice(0, n) : null);

/** Write one event now; resolves even when the write fails. */
export async function writeOpsEvent(input: OpsEventInput): Promise<void> {
  try {
    await dbConnect();
    await OpsEvent.create({
      kind: input.kind,
      reason: clip(input.reason, 300) || 'unknown',
      game: clip(input.game, 40),
      userId: input.userId && mongoose.Types.ObjectId.isValid(input.userId) ? input.userId : null,
      where: clip(input.where, 200),
      mode: clip(input.mode, 16),
      digest: clip(input.digest, 64),
    });
  } catch (err) {
    console.warn('[opsLog] could not record event:', (err as Error)?.message);
  }
}

/** Record an event after the current response is sent. */
export function recordOpsEvent(input: OpsEventInput): void {
  try {
    after(() => writeOpsEvent(input));
  } catch {
    // Outside a request scope: write without blocking.
    void writeOpsEvent(input);
  }
}
