/**
 * GET /api/admin/overview?days=7 — the admin dashboard's numbers (admins only, see adminAuth).
 *
 * - accounts: total, without a PIN (they lose name-only sign-in at LEGACY_CLAIM_UNTIL),
 *   suspended, new in the window
 * - per game: replay mismatches, score and match rejections in the window, next to the runs
 *   the rewards system counted (GameEvent), so a mismatch rate can be read before turning
 *   REPLAY_MODE to enforce
 * - the latest events and admin actions
 */

import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';
import Match from '@/models/Match';
import GameEvent from '@/models/GameEvent';
import OpsEvent, { OPS_EVENT_KINDS } from '@/models/OpsEvent';
import AdminAction from '@/models/AdminAction';
import { requireAdmin } from '@/lib/adminAuth';
import { replayMode, isReplayedGame } from '@/lib/replay';
import { LEGACY_CLAIM_UNTIL } from '@/lib/authSession';

export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'no-store' };

const flagged = (r: { replay_mismatch: number; score_rejected: number; match_rejected: number }) =>
  r.replay_mismatch + r.score_rejected + r.match_rejected;

export async function GET(request: Request) {
  try {
    await dbConnect();
    const admin = await requireAdmin(request);
    if (!admin.ok) return NextResponse.json({ error: admin.error }, { status: admin.status, headers: NO_STORE });

    const raw = Number(new URL(request.url).searchParams.get('days'));
    const days = Number.isFinite(raw) ? Math.min(30, Math.max(1, Math.round(raw))) : 7;
    const since = new Date(Date.now() - days * 86_400_000);
    const dayAgo = new Date(Date.now() - 86_400_000);
    const noPin = { $or: [{ pinHash: null }, { pinHash: { $exists: false } }] };

    const [total, withoutPin, banned, newUsers, matches24h, eventRows, runRows, recent, actions] = await Promise.all([
      User.estimatedDocumentCount(),
      User.countDocuments(noPin),
      User.countDocuments({ banned: true }),
      User.countDocuments({ createdAt: { $gte: since } }),
      Match.countDocuments({ createdAt: { $gte: dayAgo } }),
      OpsEvent.aggregate<{ _id: { kind: string; game: string | null }; count: number }>([
        { $match: { createdAt: { $gte: since } } },
        { $group: { _id: { kind: '$kind', game: '$game' }, count: { $sum: 1 } } },
      ]),
      GameEvent.aggregate<{ _id: string; count: number }>([
        { $match: { createdAt: { $gte: since } } },
        { $group: { _id: '$game', count: { $sum: 1 } } },
      ]),
      OpsEvent.find({}).sort({ createdAt: -1 }).limit(50).lean(),
      AdminAction.find({}).sort({ createdAt: -1 }).limit(20).lean(),
    ]);

    const byKind: Record<string, number> = Object.fromEntries(OPS_EVENT_KINDS.map((k) => [k, 0]));
    type GameRow = { runs: number; replay_mismatch: number; score_rejected: number; match_rejected: number };
    const games = new Map<string, GameRow>();
    const row = (game: string): GameRow => {
      let r = games.get(game);
      if (!r) games.set(game, (r = { runs: 0, replay_mismatch: 0, score_rejected: 0, match_rejected: 0 }));
      return r;
    };
    for (const e of eventRows) {
      byKind[e._id.kind] = (byKind[e._id.kind] ?? 0) + e.count;
      const kind = e._id.kind;
      if (e._id.game && (kind === 'replay_mismatch' || kind === 'score_rejected' || kind === 'match_rejected')) {
        row(e._id.game)[kind] += e.count;
      }
    }
    for (const r of runRows) if (r._id) row(r._id).runs = r.count;

    return NextResponse.json(
      {
        days,
        replayMode: replayMode(),
        legacyClaimUntil: new Date(LEGACY_CLAIM_UNTIL).toISOString(),
        accounts: { total, withoutPin, banned, newUsers },
        matches24h,
        byKind,
        games: [...games.entries()]
          .map(([game, r]) => ({ game, replayed: isReplayedGame(game), ...r }))
          .sort((a, b) => flagged(b) - flagged(a) || b.runs - a.runs),
        recent: recent.map((e) => ({
          id: String(e._id),
          kind: e.kind,
          game: e.game ?? null,
          userId: e.userId ? String(e.userId) : null,
          reason: e.reason,
          where: e.where ?? null,
          mode: e.mode ?? null,
          digest: e.digest ?? null,
          at: e.createdAt,
        })),
        actions: actions.map((a) => ({
          id: String(a._id),
          admin: a.adminName,
          action: a.action,
          target: a.targetName,
          targetId: String(a.targetId),
          details: a.details ?? {},
          reason: a.reason,
          at: a.createdAt,
        })),
      },
      { headers: NO_STORE }
    );
  } catch (error) {
    console.error('GET /api/admin/overview error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500, headers: NO_STORE });
  }
}
