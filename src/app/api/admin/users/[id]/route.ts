/**
 * Admin view and actions on one account (admins only, see src/lib/adminAuth.ts).
 *
 * GET  /api/admin/users/<id> → the account, its non-zero stats, its recent OpsEvents and the
 *      admin actions taken on it.
 * POST /api/admin/users/<id> → one action, always with a reason (kept in the AdminAction log):
 *      { action: "ban",    reason }                 hide from leaderboards, refuse new scores
 *      { action: "unban",  reason }
 *      { action: "reset",  reason, field }          set one stat field (statFields()) to 0
 *      { action: "rename", reason, newUsername }    same rules as the owner's rename
 */

import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';
import OpsEvent from '@/models/OpsEvent';
import AdminAction, { ADMIN_ACTIONS, type AdminActionKind } from '@/models/AdminAction';
import { requireAdmin } from '@/lib/adminAuth';
import { statFields } from '@/lib/adminStats';
import { renameUser } from '@/lib/renameUser';

export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'no-store' };
type Params = { params: Promise<{ id: string }> };

async function loadAccount(id: string) {
  const fields = statFields();
  const user = await User.findById(id)
    .select(['_id', 'username', 'createdAt', 'updatedAt', 'banned', '+bannedReason', '+pinHash', ...fields].join(' '))
    .lean<Record<string, unknown> & { _id: unknown; username: string }>();
  if (!user) return null;
  const stats = Object.fromEntries(
    fields.filter((f) => typeof user[f] === 'number' && user[f] !== 0).map((f) => [f, user[f] as number])
  );
  return {
    id: String(user._id),
    username: user.username,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    hasPin: Boolean(user.pinHash),
    banned: Boolean(user.banned),
    bannedReason: (user.bannedReason as string | null | undefined) ?? null,
    stats,
  };
}

export async function GET(request: Request, { params }: Params) {
  try {
    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) return NextResponse.json({ error: 'User not found' }, { status: 404 });
    await dbConnect();
    const admin = await requireAdmin(request);
    if (!admin.ok) return NextResponse.json({ error: admin.error }, { status: admin.status, headers: NO_STORE });

    const account = await loadAccount(id);
    if (!account) return NextResponse.json({ error: 'User not found' }, { status: 404, headers: NO_STORE });
    const [events, actions] = await Promise.all([
      OpsEvent.find({ userId: id }).sort({ createdAt: -1 }).limit(30).lean(),
      AdminAction.find({ targetId: id }).sort({ createdAt: -1 }).limit(30).lean(),
    ]);
    return NextResponse.json(
      {
        account,
        statFields: statFields(),
        events: events.map((e) => ({ id: String(e._id), kind: e.kind, game: e.game ?? null, reason: e.reason, where: e.where ?? null, at: e.createdAt })),
        actions: actions.map((a) => ({ id: String(a._id), admin: a.adminName, action: a.action, details: a.details ?? {}, reason: a.reason, at: a.createdAt })),
      },
      { headers: NO_STORE }
    );
  } catch (error) {
    console.error('GET /api/admin/users/[id] error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500, headers: NO_STORE });
  }
}

export async function POST(request: Request, { params }: Params) {
  try {
    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) return NextResponse.json({ error: 'User not found' }, { status: 404 });
    await dbConnect();
    const admin = await requireAdmin(request, { write: true });
    if (!admin.ok) return NextResponse.json({ error: admin.error }, { status: admin.status, headers: NO_STORE });

    const body = (await request.json().catch(() => ({}))) as { action?: unknown; reason?: unknown; field?: unknown; newUsername?: unknown };
    const action = body.action as AdminActionKind;
    if (!ADMIN_ACTIONS.includes(action)) return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
    const reason = typeof body.reason === 'string' ? body.reason.trim().slice(0, 300) : '';
    if (reason.length < 3) return NextResponse.json({ error: 'Give a reason (at least 3 characters)' }, { status: 400 });

    const target = await User.findById(id).select('_id username banned').lean();
    if (!target) return NextResponse.json({ error: 'User not found' }, { status: 404 });
    if (id === admin.adminId && action === 'ban') {
      return NextResponse.json({ error: 'You cannot suspend your own account' }, { status: 400 });
    }

    let details: Record<string, unknown> = {};
    let targetName = target.username;
    if (action === 'ban') {
      await User.updateOne({ _id: id }, { $set: { banned: true, bannedReason: reason } });
    } else if (action === 'unban') {
      await User.updateOne({ _id: id }, { $unset: { banned: 1, bannedReason: 1 } });
    } else if (action === 'reset') {
      const field = typeof body.field === 'string' ? body.field : '';
      if (!statFields().includes(field)) return NextResponse.json({ error: 'Unknown stat field' }, { status: 400 });
      const before = await User.findOneAndUpdate({ _id: id }, { $set: { [field]: 0 } }, { projection: { [field]: 1 } }).lean<Record<string, unknown>>();
      details = { field, previous: before?.[field] ?? null };
    } else {
      const renamed = await renameUser(id, body.newUsername);
      if (!renamed.ok) return NextResponse.json({ error: renamed.error }, { status: renamed.status });
      details = { from: renamed.oldUsername, to: renamed.user.username };
      targetName = renamed.user.username;
    }

    await AdminAction.create({
      adminId: admin.adminId,
      adminName: admin.adminName,
      action,
      targetId: id,
      targetName,
      details,
      reason,
    });
    console.log(`[admin] ${admin.adminName} ${action} ${targetName} (${id}) ${JSON.stringify(details)}`);

    return NextResponse.json({ account: await loadAccount(id) }, { headers: NO_STORE });
  } catch (error) {
    console.error('POST /api/admin/users/[id] error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500, headers: NO_STORE });
  }
}
