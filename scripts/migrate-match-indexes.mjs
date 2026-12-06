#!/usr/bin/env node
/**
 * One-off migration for the match integrity + avatar changes.
 *
 *   node scripts/migrate-match-indexes.mjs           # dry run: report only
 *   node scripts/migrate-match-indexes.mjs --apply   # make the changes
 *
 * 1. matches: replace the old sparse signature indexes with unique partial ones
 *    (aborts if duplicate signatures already exist, listing them), and add { createdAt: -1 }.
 * 2. users: give accounts that uploaded an avatar before `avatarVersion` existed version 1
 *    (the app also does this lazily; running it here makes the first requests cheap).
 *
 * Reads MONGODB_URI from the environment or .env.local. Safe to run more than once.
 */

import { readFileSync, existsSync } from "node:fs";
import mongoose from "mongoose";

const APPLY = process.argv.includes("--apply");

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

const SIGNATURE_INDEXES = [
  { field: "gameData.signature", oldName: "gameData.signature_1", name: "uniq_duel_signature" },
  { field: "gameData.signed.signature", oldName: "gameData.signed.signature_1", name: "uniq_signed_signature" },
];

async function main() {
  await mongoose.connect(loadUri());
  const db = mongoose.connection.db;
  const matches = db.collection("matches");
  const users = db.collection("users");
  console.log(APPLY ? "Applying changes." : "Dry run (add --apply to make changes).");

  const existing = await matches.indexes();
  const names = new Set(existing.map((i) => i.name));

  for (const { field, oldName, name } of SIGNATURE_INDEXES) {
    const dupes = await matches
      .aggregate([
        { $match: { [field]: { $type: "string" } } },
        { $group: { _id: `$${field}`, count: { $sum: 1 }, ids: { $push: "$_id" } } },
        { $match: { count: { $gt: 1 } } },
      ])
      .toArray();
    if (dupes.length) {
      console.error(`\n${field}: ${dupes.length} signature(s) stored more than once. Remove the extra copies first:`);
      for (const d of dupes) console.error(`  ${d._id.slice(0, 16)}…  ×${d.count}  ids: ${d.ids.join(", ")}`);
      process.exitCode = 1;
      continue;
    }

    if (names.has(name)) {
      // The app's autoIndex may have built the unique index next to the old sparse one
      // (same key, different partial filter): the old one is now redundant write overhead.
      if (names.has(oldName)) {
        console.log(`${field}: unique index "${name}" present; drop redundant "${oldName}".`);
        if (APPLY) await matches.dropIndex(oldName);
      } else {
        console.log(`${field}: unique index "${name}" already present.`);
      }
      continue;
    }
    console.log(`${field}: ${names.has(oldName) ? `drop "${oldName}", ` : ""}create unique partial "${name}".`);
    if (APPLY) {
      if (names.has(oldName)) await matches.dropIndex(oldName);
      await matches.createIndex(
        { [field]: 1 },
        { name, unique: true, partialFilterExpression: { [field]: { $type: "string" } } }
      );
    }
  }

  if (!existing.some((i) => JSON.stringify(i.key) === JSON.stringify({ createdAt: -1 }))) {
    console.log("matches: create { createdAt: -1 }.");
    if (APPLY) await matches.createIndex({ createdAt: -1 });
  } else {
    console.log("matches: { createdAt: -1 } already present.");
  }

  const legacyAvatars = { avatarUrl: { $type: "string", $ne: "" }, avatarVersion: { $exists: false } };
  const count = await users.countDocuments(legacyAvatars);
  console.log(`users: ${count} avatar(s) without avatarVersion.`);
  if (APPLY && count) await users.updateMany(legacyAvatars, { $set: { avatarVersion: 1 } });

  await mongoose.disconnect();
  console.log(process.exitCode ? "\nStopped: fix the duplicates above, then run again." : "\nDone.");
}

main().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
