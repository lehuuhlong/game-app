#!/usr/bin/env node
/**
 * One-off migration for the December 2026 security & database audit release.
 *
 *   node scripts/migrate-audit-2026-12.mjs           # dry run: report only
 *   node scripts/migrate-audit-2026-12.mjs --apply   # make the changes
 *
 * Run it right AFTER the release is live (name search, match history and avatars of old
 * records depend on steps 1–3). Reads MONGODB_URI from the environment or .env.local. Safe
 * to run more than once.
 *
 * 1. users.usernameKey: the folded name (case, full-width and look-alike letters; same rules
 *    as src/lib/username.ts). When two existing accounts fold to the same key, one that
 *    already has it (made since the release) or else the oldest keeps it and the others are listed and left without one (they still sign in by their
 *    exact name; renaming gives them a key).
 * 2. users.avatarVersion = 1 for pictures uploaded before versions existed (this used to run
 *    on every request).
 * 3. matches: players stored by name only get the userId of the account with that exact name,
 *    so match history, rivals and head-to-head can query by userId alone.
 * 4. gamesessions: drop indexes nothing reads (gameType_1, completed_1, sessionId_1_completed_1).
 */

import { readFileSync, existsSync } from "node:fs";
import mongoose from "mongoose";

const APPLY = process.argv.includes("--apply");

// ── Keep in step with src/lib/username.ts ──────────────────────────
const INVISIBLE = /[­͏؜ᅟᅠ឴឵᠋-᠏​-‏‪-‮⁠-⁯ㅤ︀-️﻿ﾠ]/g;
const CONFUSABLES = {
  а: "a", в: "b", е: "e", ё: "e", к: "k", м: "m", н: "h", о: "o", р: "p", с: "c", т: "t", у: "y", х: "x",
  ѕ: "s", і: "i", ї: "i", ј: "j", һ: "h", ԁ: "d", ԛ: "q", ԝ: "w", ӏ: "l", ɡ: "g",
  α: "a", β: "b", ε: "e", η: "n", ι: "i", κ: "k", ν: "v", ο: "o", ρ: "p", τ: "t", υ: "u", χ: "x", ϲ: "c",
  ı: "i", ℓ: "l",
};
const CONFUSABLE_RE = new RegExp(`[${Object.keys(CONFUSABLES).join("")}]`, "g");
function usernameKey(name) {
  return String(name ?? "")
    .normalize("NFC")
    .replace(INVISIBLE, "")
    .trim()
    .replace(/\s+/g, " ")
    .normalize("NFKC")
    .toLowerCase()
    .replace(CONFUSABLE_RE, (ch) => CONFUSABLES[ch] ?? ch)
    .normalize("NFC");
}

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

async function usernameKeys(users) {
  console.log("\n1. usernameKey");
  const owners = new Map(); // key -> _id of the account that holds it
  const toSet = [];
  const collisions = [];
  const all = await users
    .find({}, { projection: { _id: 1, username: 1, usernameKey: 1 } })
    .sort({ _id: 1 }) // oldest first keeps the key
    .toArray();
  // Accounts that already hold a key (created or renamed since the release) keep it.
  for (const u of all) {
    if (u.usernameKey) owners.set(u.usernameKey, { id: u._id, username: u.username });
  }
  for (const u of all) {
    if (u.usernameKey) continue;
    const key = usernameKey(u.username);
    if (!key) continue;
    const holder = owners.get(key);
    if (holder && String(holder.id) !== String(u._id)) {
      collisions.push({ username: u.username, sameAs: holder.username });
      continue;
    }
    owners.set(key, { id: u._id, username: u.username });
    toSet.push({ _id: u._id, key });
  }
  console.log(`   ${all.length} account(s); ${toSet.length} key(s) to write; ${collisions.length} same-name collision(s).`);
  for (const c of collisions.slice(0, 50)) console.log(`   - "${c.username}" folds to the same name as "${c.sameAs}" (left without a key)`);
  if (APPLY && toSet.length) {
    const res = await users.bulkWrite(
      toSet.map(({ _id, key }) => ({ updateOne: { filter: { _id }, update: { $set: { usernameKey: key } } } })),
      { ordered: false }
    );
    console.log(`   wrote ${res.modifiedCount}.`);
  }
}

async function avatarVersions(users) {
  console.log("\n2. avatarVersion");
  const filter = { avatarUrl: { $type: "string", $ne: "" }, avatarVersion: { $exists: false } };
  const n = await users.countDocuments(filter);
  console.log(`   ${n} picture(s) without a version.`);
  if (APPLY && n) {
    const res = await users.updateMany(filter, { $set: { avatarVersion: 1 } });
    console.log(`   set on ${res.modifiedCount}.`);
  }
}

async function matchUserIds(users, matches) {
  console.log("\n3. matches.players.userId");
  const names = await matches.distinct("players.username", {
    players: { $elemMatch: { userId: null, isBot: { $ne: true } } },
  });
  let linked = 0;
  let rows = 0;
  for (const name of names) {
    const user = await users.findOne({ username: name }, { projection: { _id: 1 } });
    if (!user) continue;
    linked += 1;
    const filter = { players: { $elemMatch: { username: name, userId: null, isBot: { $ne: true } } } };
    if (APPLY) {
      const res = await matches.updateMany(
        filter,
        { $set: { "players.$[elem].userId": user._id } },
        { arrayFilters: [{ "elem.username": name, "elem.userId": null, "elem.isBot": { $ne: true } }] }
      );
      rows += res.modifiedCount;
    } else {
      rows += await matches.countDocuments(filter);
    }
  }
  console.log(`   ${names.length} name(s) without userId; ${linked} match an account; ${rows} match(es) ${APPLY ? "updated" : "to update"}.`);
}

async function sessionIndexes(sessions) {
  console.log("\n4. gamesessions indexes");
  const unused = ["gameType_1", "completed_1", "sessionId_1_completed_1"];
  const present = (await sessions.indexes()).map((i) => i.name).filter((n) => unused.includes(n));
  console.log(`   unused present: ${present.length ? present.join(", ") : "none"}`);
  if (APPLY) {
    for (const name of present) {
      await sessions.dropIndex(name);
      console.log(`   dropped ${name}.`);
    }
  }
}

async function main() {
  await mongoose.connect(loadUri());
  const db = mongoose.connection.db;
  console.log(APPLY ? "Applying changes." : "Dry run (add --apply to make changes).");
  const users = db.collection("users");
  await usernameKeys(users);
  await avatarVersions(users);
  await matchUserIds(users, db.collection("matches"));
  await sessionIndexes(db.collection("gamesessions"));
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
