#!/usr/bin/env node
/**
 * Rebuilds every Elo rating (users.ratings.<game>) from the stored signed 1v1 results, oldest
 * first, and writes each rated match's `players.rating` / `players.ratingDelta`.
 *
 *   node scripts/backfill-elo-2026-12.mjs           # dry run: report only
 *   node scripts/backfill-elo-2026-12.mjs --apply   # write the ratings
 *
 * Run it once right after the Elo release is live, so the Rating boards start from the
 * existing history instead of empty. The result is computed from the full history, so running
 * it again gives the same ratings (a match rated by the app while this runs may be counted a
 * second time by the live update: run it at a quiet moment). Reads MONGODB_URI from the
 * environment or .env.local.
 *
 * Rated matches follow the app's rule (src/lib/elo.ts): a signed result (gameData.signed for
 * online games, gameData.signature for Keystroke Comet duels) between two different registered
 * accounts, no bot, results that agree.
 */

import { readFileSync, existsSync } from "node:fs";
import mongoose from "mongoose";

const APPLY = process.argv.includes("--apply");

// ── Keep in step with src/config/elo.ts ────────────────────────────
const ELO_GAMES = ["caro", "chess", "battleship", "wordchain", "billiards", "typecomet"];
const ELO = { start: 1200, floor: 100, kNew: 40, kSettled: 24, settledAfter: 20 };
const expectedScore = (rating, opponent) => 1 / (1 + 10 ** ((opponent - rating) / 400));
function eloDelta(rating, games, opponent, score) {
  const k = games < ELO.settledAfter ? ELO.kNew : ELO.kSettled;
  return Math.round(k * (score - expectedScore(rating, opponent)));
}
const SCORE = { win: 1, draw: 0.5, loss: 0 };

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

function consistent(a, b) {
  return (
    (a.result === "draw" && b.result === "draw") ||
    (a.result === "win" && b.result === "loss") ||
    (a.result === "loss" && b.result === "win")
  );
}

async function main() {
  await mongoose.connect(loadUri());
  const db = mongoose.connection.db;
  const matches = db.collection("matches");
  const users = db.collection("users");
  console.log(APPLY ? "Applying changes." : "Dry run (add --apply to write the ratings).");

  const userIds = new Set((await users.find({}, { projection: { _id: 1 } }).toArray()).map((u) => String(u._id)));
  const signed = {
    $or: [
      { gameType: { $in: ELO_GAMES.filter((g) => g !== "typecomet") }, "gameData.signed.signature": { $type: "string" } },
      { gameType: "typecomet", "gameData.signature": { $type: "string" } },
    ],
  };
  const cursor = matches
    .find(signed, { projection: { gameType: 1, players: 1, createdAt: 1 } })
    .sort({ createdAt: 1, _id: 1 });

  /** `${game}:${userId}` → { rating, games, wins, losses, draws, peak } */
  const table = new Map();
  const matchWrites = [];
  const counts = Object.fromEntries(ELO_GAMES.map((g) => [g, { rated: 0, skipped: 0 }]));

  for await (const m of cursor) {
    const game = m.gameType;
    const players = Array.isArray(m.players) ? m.players : [];
    const [a, b] = players;
    const ids = players.map((p) => (p?.userId ? String(p.userId) : ""));
    const ok =
      players.length === 2 &&
      !players.some((p) => p?.isBot) &&
      ids.every((id) => id && userIds.has(id)) &&
      ids[0] !== ids[1] &&
      consistent(a, b);
    if (!ok) {
      counts[game].skipped++;
      continue;
    }
    const cur = ids.map((id) => table.get(`${game}:${id}`) ?? { rating: ELO.start, games: 0, wins: 0, losses: 0, draws: 0, peak: ELO.start });
    const set = {};
    const filters = [];
    const after = [];
    for (let i = 0; i < 2; i++) {
      const me = cur[i];
      const p = players[i];
      const delta = eloDelta(me.rating, me.games, cur[1 - i].rating, SCORE[p.result]);
      const rating = Math.max(ELO.floor, me.rating + delta);
      const next = {
        rating,
        games: me.games + 1,
        wins: me.wins + (p.result === "win" ? 1 : 0),
        losses: me.losses + (p.result === "loss" ? 1 : 0),
        draws: me.draws + (p.result === "draw" ? 1 : 0),
        peak: Math.max(me.peak, rating),
      };
      set[`players.$[p${i}].rating`] = rating;
      set[`players.$[p${i}].ratingDelta`] = rating - me.rating;
      filters.push({ [`p${i}.userId`]: players[i].userId });
      after.push(next);
    }
    // Both changes come from the ratings before this match.
    table.set(`${game}:${ids[0]}`, after[0]);
    table.set(`${game}:${ids[1]}`, after[1]);
    matchWrites.push({ updateOne: { filter: { _id: m._id }, update: { $set: set }, arrayFilters: filters } });
    counts[game].rated++;
  }

  for (const g of ELO_GAMES) {
    const rows = [...table.entries()].filter(([k]) => k.startsWith(`${g}:`));
    const top = rows.sort((x, y) => y[1].rating - x[1].rating).slice(0, 3);
    console.log(
      `${g.padEnd(10)} rated ${String(counts[g].rated).padStart(5)}  skipped ${String(counts[g].skipped).padStart(5)}  players ${rows.length}` +
        (top.length ? `  top: ${top.map(([k, v]) => `${k.split(":")[1].slice(-6)}=${v.rating}`).join(", ")}` : "")
    );
  }

  if (!APPLY) {
    console.log(`\nWould set ${table.size} ratings on users and ${matchWrites.length} rated matches.`);
    await mongoose.disconnect();
    return;
  }

  const userWrites = [...table.entries()].map(([k, v]) => {
    const [game, id] = k.split(":");
    return { updateOne: { filter: { _id: new mongoose.Types.ObjectId(id) }, update: { $set: { [`ratings.${game}`]: v } } } };
  });
  for (let i = 0; i < userWrites.length; i += 500) await users.bulkWrite(userWrites.slice(i, i + 500), { ordered: false });
  for (let i = 0; i < matchWrites.length; i += 500) await matches.bulkWrite(matchWrites.slice(i, i + 500), { ordered: false });
  console.log(`\nSet ${userWrites.length} ratings and rated ${matchWrites.length} matches.`);
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error(err);
  process.exitCode = 1;
  await mongoose.disconnect().catch(() => {});
});
