/**
 * GET /api/users?username=name   → one player's public profile (exact name, then same-name key)
 * GET /api/users?q=prefix        → players whose name starts with the prefix (search box)
 * GET /api/users                 → newest players (paginated)
 *
 * Accounts are created only by POST /api/auth/login (which requires a PIN).
 */

import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';
import { avatarSrc } from '@/lib/avatar';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';
import { escapeRegex, sanitizeUsername, usernameKey } from '@/lib/username';

/** Deepest skip the newest-players list allows (a page past it is clamped to the last one). */
const MAX_SKIP = 5_000;

const PUBLIC_FIELDS = '-__v -pikachuSavedGame -pinVersion -usernameKey -banned';

function intParam(value: string | null, fallback: number, min: number, max: number): number {
  const n = parseInt(value ?? '', 10);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}

export async function GET(request: Request) {
  try {
    const rate = await checkRateLimit(`users_get:${getClientIp(request)}`, 120, 60_000);
    if (!rate.success) {
      return NextResponse.json(
        { error: 'Too many requests. Please slow down.' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfter) } }
      );
    }
    await dbConnect();

    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q');
    const usernameParam = searchParams.get('username');
    const limit = intParam(searchParams.get('limit'), 20, 1, 100);
    const page = intParam(searchParams.get('page'), 1, 1, Math.floor(MAX_SKIP / limit) + 1);
    const skip = (page - 1) * limit;

    // Build query filter (every branch is an index lookup: username or usernameKey)
    let filter: Record<string, unknown> = {};
    if (usernameParam) {
      const name = sanitizeUsername(usernameParam);
      const exact = await User.exists({ username: name });
      filter = exact ? { username: name } : { usernameKey: usernameKey(name) };
    } else if (q) {
      const key = usernameKey(q).slice(0, 30);
      if (!key) return NextResponse.json({ users: [], pagination: { page, limit, total: 0, totalPages: 0 } });
      // Anchored, case-sensitive prefix on the folded key: served by the usernameKey index.
      filter = { usernameKey: { $regex: `^${escapeRegex(key)}` } };
    }

    const [users, total] = await Promise.all([
      // Public fields only: no stored image (see avatarSrc) and no private Pikachu checkpoint.
      User.find(filter).select(PUBLIC_FIELDS).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      User.countDocuments(filter),
    ]);

    return NextResponse.json({
      users: users.map((u) => ({ ...u, avatarUrl: avatarSrc(u) })),
      pagination: {
        page,
        limit,
        total,
        // Pages past the skip clamp would repeat rows, so the count stops there
        totalPages: Math.min(Math.ceil(total / limit), Math.floor(MAX_SKIP / limit) + 1),
      },
    });
  } catch (error) {
    console.error('GET /api/users error:', error);
    return NextResponse.json({ error: 'Failed to fetch users' }, { status: 500 });
  }
}
