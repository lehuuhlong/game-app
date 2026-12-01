/**
 * GET /api/matches/activity
 *
 * Everything the landing "Live now" panel shows, without shipping match lists:
 * - latest: the newest match of each of the 3 most recently played games (names/scores only)
 * - bins:   matches per hour for the last 24 hours (oldest first, 24 entries)
 * - last24: total matches in the last 24 hours
 * - total:  matches ever recorded
 *
 * Cached for 30 s at the edge and in process; the numbers are ambient, not transactional.
 */

import { NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Match from "@/models/Match";

const HOURS = 24;
const CACHE_TTL_MS = 30_000;

interface ActivityPayload {
  latest: {
    _id: string;
    gameType: string;
    createdAt: string;
    players: { username: string; score?: number; result: string }[];
  }[];
  bins: number[];
  last24: number;
  total: number;
}

let cached: { at: number; data: ActivityPayload } | null = null;
let inFlight: Promise<ActivityPayload> | null = null;

async function compute(): Promise<ActivityPayload> {
  await dbConnect();
  const now = Date.now();
  const since = new Date(now - HOURS * 3_600_000);

  const [latest, hourly, total] = await Promise.all([
    Match.aggregate([
      { $match: { createdAt: { $type: "date" } } },
      { $sort: { createdAt: -1 } },
      { $limit: 200 }, // enough history to find 3 distinct games
      { $group: { _id: "$gameType", doc: { $first: "$$ROOT" } } },
      { $replaceRoot: { newRoot: "$doc" } },
      { $sort: { createdAt: -1 } },
      { $limit: 3 },
      {
        $project: {
          gameType: 1,
          createdAt: 1,
          "players.username": 1,
          "players.score": 1,
          "players.result": 1,
        },
      },
    ]),
    Match.aggregate([
      { $match: { createdAt: { $gte: since } } },
      {
        $group: {
          _id: { $floor: { $divide: [{ $subtract: [new Date(now), "$createdAt"] }, 3_600_000] } },
          count: { $sum: 1 },
        },
      },
    ]),
    Match.estimatedDocumentCount(),
  ]);

  const bins = new Array(HOURS).fill(0) as number[];
  let last24 = 0;
  for (const h of hourly as { _id: number; count: number }[]) {
    const age = Number(h._id);
    if (age < 0 || age >= HOURS) continue;
    bins[HOURS - 1 - age] += h.count;
    last24 += h.count;
  }

  return {
    latest: latest.map((m) => ({
      _id: String(m._id),
      gameType: m.gameType,
      createdAt: new Date(m.createdAt).toISOString(),
      players: m.players ?? [],
    })),
    bins,
    last24,
    total,
  };
}

export async function GET() {
  try {
    if (!cached || Date.now() - cached.at > CACHE_TTL_MS) {
      if (!inFlight) {
        inFlight = compute()
          .then((data) => {
            cached = { at: Date.now(), data };
            return data;
          })
          .finally(() => {
            inFlight = null;
          });
      }
      await inFlight;
    }
    return NextResponse.json(cached!.data, {
      headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60" },
    });
  } catch (error) {
    console.error("GET /api/matches/activity error:", error);
    return NextResponse.json({ error: "Failed to load activity" }, { status: 500 });
  }
}
