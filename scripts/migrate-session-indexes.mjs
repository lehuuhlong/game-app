#!/usr/bin/env node
/**
 * One-off migration for the run-token (session v2) release.
 *
 *   node scripts/migrate-session-indexes.mjs           # dry run: report only
 *   node scripts/migrate-session-indexes.mjs --apply   # make the changes
 *
 * Run it AFTER the release is live (the old code would recreate the old index).
 *
 * gamesessions used to expire 2 hours after a token was consumed (TTL index on createdAt), while
 * tokens stay valid for up to 24 hours: a consumed token could be replayed once its record was
 * gone. Records now carry the token's own expiry (`expiresAt`, TTL index created by the app).
 *
 * 1. Give records without `expiresAt` one: createdAt + 25 h (longer than any token lifetime).
 * 2. Drop the old `createdAt_1` TTL index.
 *
 * Reads MONGODB_URI from the environment or .env.local. Safe to run more than once.
 */

import { readFileSync, existsSync } from "node:fs";
import mongoose from "mongoose";

const APPLY = process.argv.includes("--apply");
const LEGACY_KEEP_MS = 25 * 60 * 60 * 1000;

function loadUri() {
  if (process.env.MONGODB_URI) return process.env.MONGODB_URI;
  if (existsSync(".env.local")) {
    for (const line of readFileSync(".env.local", "utf8").split("\n")) {
      const m = line.match(/^\s*MONGODB_URI\s*=\s*(.+)\s*$/);
      if (m) return m[1].replace(/^['"]|['"]$/g, "");
    }
  }
  throw new Error("MONGODB_URI is not set (env or .env.local)");
}

async function main() {
  await mongoose.connect(loadUri());
  const sessions = mongoose.connection.db.collection("gamesessions");
  console.log(APPLY ? "Applying changes." : "Dry run (add --apply to make changes).");

  const missing = await sessions.countDocuments({ $or: [{ expiresAt: { $exists: false } }, { expiresAt: null }] });
  console.log(`\n1. ${missing} record(s) without expiresAt.`);
  if (APPLY && missing) {
    const res = await sessions.updateMany(
      { $or: [{ expiresAt: { $exists: false } }, { expiresAt: null }] },
      [{ $set: { expiresAt: { $add: [{ $ifNull: ["$createdAt", "$$NOW"] }, LEGACY_KEEP_MS] } } }]
    );
    console.log(`   set on ${res.modifiedCount}.`);
  }

  const indexes = await sessions.indexes();
  const legacy = indexes.find((i) => i.name === "createdAt_1" && typeof i.expireAfterSeconds === "number");
  const current = indexes.find((i) => i.key?.expiresAt === 1);
  console.log(`\n2. old createdAt TTL index: ${legacy ? `present (${legacy.expireAfterSeconds}s)` : "absent"}`);
  console.log(`   expiresAt TTL index: ${current ? "present" : "absent (created by the app on its first connection)"}`);
  if (APPLY && legacy) {
    await sessions.dropIndex("createdAt_1");
    console.log("   dropped createdAt_1.");
  }

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
