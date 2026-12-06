/**
 * GET /api/admin/users?q=<name or id> — find accounts for the admin page (admins only).
 * An exact name or id first, then names whose same-name key starts with `q` (up to 20).
 */

import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';
import { requireAdmin } from '@/lib/adminAuth';
import { escapeRegex, sanitizeUsername, usernameKey } from '@/lib/username';

export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'no-store' };
const FIELDS = '_id username createdAt banned +pinHash';

export async function GET(request: Request) {
  try {
    await dbConnect();
    const admin = await requireAdmin(request);
    if (!admin.ok) return NextResponse.json({ error: admin.error }, { status: admin.status, headers: NO_STORE });

    const q = (new URL(request.url).searchParams.get('q') ?? '').trim().slice(0, 40);
    if (!q) return NextResponse.json({ users: [] }, { headers: NO_STORE });

    const seen = new Set<string>();
    const found: Array<{ _id: unknown; username: string; createdAt: Date; banned?: boolean; pinHash?: string | null }> = [];
    const add = (rows: typeof found) => {
      for (const u of rows) {
        const id = String(u._id);
        if (!seen.has(id)) {
          seen.add(id);
          found.push(u);
        }
      }
    };

    if (mongoose.Types.ObjectId.isValid(q)) add(await User.find({ _id: q }).select(FIELDS).lean());
    const name = sanitizeUsername(q);
    add(await User.find({ username: name }).select(FIELDS).lean());
    const key = usernameKey(q);
    if (key) {
      add(await User.find({ usernameKey: { $regex: `^${escapeRegex(key)}` } }).select(FIELDS).limit(20).lean());
    }

    return NextResponse.json(
      {
        users: found.slice(0, 20).map((u) => ({
          id: String(u._id),
          username: u.username,
          createdAt: u.createdAt,
          hasPin: Boolean(u.pinHash),
          banned: Boolean(u.banned),
        })),
      },
      { headers: NO_STORE }
    );
  } catch (error) {
    console.error('GET /api/admin/users error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500, headers: NO_STORE });
  }
}
