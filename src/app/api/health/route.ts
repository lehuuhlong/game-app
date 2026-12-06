/**
 * Health check for uptime monitors and the post-deploy smoke test.
 *
 * GET /api/health →
 *   200 { status: "ok" }        database answers, rate limits shared (or not production)
 *   200 { status: "degraded" }  database answers, but production runs without Upstash Redis,
 *                               so each serverless instance counts rate limits on its own
 *   503 { status: "down" }      the database does not answer within the timeout
 *
 * `commit` is the deployed git commit (Vercel's VERCEL_GIT_COMMIT_SHA), so a monitor can tell
 * which release is live. No secret or connection detail is ever returned.
 */

import { NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import { hasSharedRateLimit } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

const DB_TIMEOUT_MS = 3_000;

async function pingDatabase(): Promise<boolean> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<false>((resolve) => {
    timer = setTimeout(() => resolve(false), DB_TIMEOUT_MS);
  });
  const ping = (async () => {
    const mongoose = await dbConnect();
    const db = mongoose.connection.db;
    if (!db) return false;
    await db.admin().ping();
    return true;
  })().catch(() => false);
  try {
    return await Promise.race([ping, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

export async function GET() {
  const database = await pingDatabase();
  const sharedRateLimit = hasSharedRateLimit();
  const production = process.env.NODE_ENV === "production";

  const status = !database ? "down" : production && !sharedRateLimit ? "degraded" : "ok";
  return NextResponse.json(
    {
      status,
      checks: {
        database: database ? "ok" : "down",
        sharedRateLimit: sharedRateLimit ? "ok" : "missing",
      },
      commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? "local",
      timestamp: new Date().toISOString(),
    },
    { status: database ? 200 : 503, headers: { "Cache-Control": "no-store" } }
  );
}
