/**
 * Users API route — full CRUD implementation.
 *
 * GET  /api/users          → List users (paginated)
 * GET  /api/users?q=name   → Search by username
 * POST /api/users          → Create a new user
 */

import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';
import { avatarSrc, ensureAvatarVersions } from "@/lib/avatar";

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function GET(request: Request) {
  try {
    await dbConnect();
    await ensureAvatarVersions();

    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q');
    const usernameParam = searchParams.get('username');
    const limit = Math.min(parseInt(searchParams.get('limit') || '20', 10), 100);
    const page = Math.max(parseInt(searchParams.get('page') || '1', 10), 1);
    const skip = (page - 1) * limit;

    // Build query filter
    let filter: Record<string, unknown> = {};
    if (usernameParam) {
      // Exact match first (unique index hit); fall back to a case-insensitive scan.
      const exact = await User.exists({ username: usernameParam.trim() });
      filter = exact
        ? { username: usernameParam.trim() }
        : { username: { $regex: `^${escapeRegex(usernameParam.trim())}$`, $options: 'i' } };
    } else if (q) {
      filter = { username: { $regex: escapeRegex(q.trim()), $options: 'i' } };
    }

    const [users, total] = await Promise.all([
      // Public fields only: no stored image (see avatarSrc) and no private Pikachu checkpoint.
      User.find(filter).select('-__v -pikachuSavedGame -pinVersion').sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      User.countDocuments(filter),
    ]);

    return NextResponse.json({
      users: users.map((u) => ({ ...u, avatarUrl: avatarSrc(u) })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('GET /api/users error:', error);
    return NextResponse.json({ error: 'Failed to fetch users' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    await dbConnect();
    await ensureAvatarVersions();

    const body = await request.json();
    const { username, email } = body;

    if (!username || !email) {
      return NextResponse.json({ error: 'username and email are required' }, { status: 400 });
    }

    // Check for existing user
    const existing = await User.findOne({
      $or: [{ username }, { email }],
    });

    if (existing) {
      return NextResponse.json({ error: 'Username or email already exists' }, { status: 409 });
    }

    const user = await User.create({
      username,
      avatarUrl: body.avatarUrl || null,
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    console.error('POST /api/users error:', error);
    return NextResponse.json({ error: 'Failed to create user' }, { status: 500 });
  }
}
