/**
 * GET  /api/users/[id]/save?game=pikachu → the signed-in player's Pikachu cloud checkpoint
 * POST /api/users/[id]/save              → { game: 'pikachu', action: 'clear' } deletes it
 *
 * Checkpoints are written only by PATCH /api/users/[id]/score with a verified run token
 * (src/lib/pikachuSave.ts), so the play time they carry is one the server vouched for.
 */

import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';
import { getAuthClaims, requireOwner } from '@/lib/authSession';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }
    // A checkpoint is private to its player: only a device signed in to the account reads it.
    if (getAuthClaims(request)?.userId !== id) {
      return NextResponse.json({ error: 'Please sign in to this account again' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const game = searchParams.get('game');

    await dbConnect();
    const user = await User.findById(id).select('pikachuSavedGame').lean();
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    if (game === 'pikachu') {
      return NextResponse.json({ game: 'pikachu', savedGame: user.pikachuSavedGame || null });
    }
    return NextResponse.json({ pikachuSavedGame: user.pikachuSavedGame || null });
  } catch (error) {
    console.error('GET /api/users/[id]/save error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const body = await request.json().catch(() => ({}));
    const { game, action } = (body ?? {}) as { game?: unknown; action?: unknown };
    if (game !== 'pikachu' || action !== 'clear') {
      return NextResponse.json({ error: 'Unsupported game or action' }, { status: 400 });
    }

    await dbConnect();
    const owner = await requireOwner(request, id);
    if (!owner.ok) return NextResponse.json({ error: owner.error, needsPin: owner.needsPin }, { status: owner.status });

    await User.updateOne({ _id: id }, { $set: { pikachuSavedGame: null } });
    return NextResponse.json({ success: true, savedGame: null });
  } catch (error) {
    console.error('POST /api/users/[id]/save error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
