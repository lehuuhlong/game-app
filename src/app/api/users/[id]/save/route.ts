/**
 * GET  /api/users/[id]/save?game=pikachu → the signed-in player's Pikachu cloud checkpoint
 * POST /api/users/[id]/save              → { game: 'pikachu', action: 'clear', sessionToken? } deletes it
 *
 * Checkpoints are written only by PATCH /api/users/[id]/score with a verified run token
 * (src/lib/pikachuSave.ts), so the play time they carry is one the server vouched for.
 * A clear that sends the token of the run resuming the checkpoint hands that play time to
 * the run (`User.pikachuCarry`); a plain clear just deletes it.
 */

import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';
import { getAuthClaims, requireOwner } from '@/lib/authSession';
import { checkUsableToken } from '@/lib/gameSession';
import { carriedPikachuSeconds } from '@/lib/pikachuSave';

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
    const { game, action, sessionToken } = (body ?? {}) as { game?: unknown; action?: unknown; sessionToken?: unknown };
    if (game !== 'pikachu' || action !== 'clear') {
      return NextResponse.json({ error: 'Unsupported game or action' }, { status: 400 });
    }

    await dbConnect();
    const owner = await requireOwner(request, id);
    if (!owner.ok) return NextResponse.json({ error: owner.error, needsPin: owner.needsPin }, { status: owner.status });

    // Resuming: the checkpoint's vouched play time moves to the run that resumed it.
    if (sessionToken !== undefined && sessionToken !== null) {
      const usable = checkUsableToken(sessionToken, 'pikachu');
      if (usable.error !== undefined) {
        return NextResponse.json({ error: usable.error }, { status: usable.status });
      }
      if (usable.claims.userSegment !== id) {
        return NextResponse.json({ error: 'User does not match game session owner' }, { status: 403 });
      }
      const user = await User.findById(id).select('pikachuSavedGame').lean();
      const saved = user?.pikachuSavedGame;
      if (saved) {
        // Conditional on the checkpoint read, so two devices cannot both carry it.
        await User.updateOne(
          { _id: id, 'pikachuSavedGame.savedAt': saved.savedAt },
          {
            $set: {
              pikachuSavedGame: null,
              pikachuCarry: { runId: usable.claims.runId, seconds: carriedPikachuSeconds(saved) },
            },
          }
        );
        return NextResponse.json({ success: true, savedGame: null });
      }
    }

    await User.updateOne({ _id: id }, { $set: { pikachuSavedGame: null } });
    return NextResponse.json({ success: true, savedGame: null });
  } catch (error) {
    console.error('POST /api/users/[id]/save error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
