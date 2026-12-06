import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';
import { requireOwnerIfProtected } from '@/lib/authSession';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!id) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    const { searchParams } = new URL(request.url);
    const game = searchParams.get('game');

    await dbConnect();
    const user = await User.findById(id).select('username pikachuSavedGame');
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    if (game === 'pikachu') {
      return NextResponse.json({
        game: 'pikachu',
        savedGame: user.pikachuSavedGame || null,
      });
    }

    return NextResponse.json({
      pikachuSavedGame: user.pikachuSavedGame || null,
    });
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
    if (!id) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    const body = await request.json().catch(() => ({}));
    const { game, action, savedGame } = body;

    if (!game) {
      return NextResponse.json({ error: 'Game identifier is required' }, { status: 400 });
    }

    await dbConnect();
    const owner = await requireOwnerIfProtected(request, id);
    if (!owner.ok) return NextResponse.json({ error: owner.error }, { status: owner.status });

    if (game === 'pikachu') {
      if (action === 'clear' || savedGame === null) {
        await User.findByIdAndUpdate(id, { $set: { pikachuSavedGame: null } });
        return NextResponse.json({ success: true, savedGame: null });
      }

      if (action === 'save' && savedGame) {
        if (
          typeof savedGame.nextLevelIdx !== 'number' ||
          typeof savedGame.score !== 'number' ||
          typeof savedGame.hintsLeft !== 'number'
        ) {
          return NextResponse.json({ error: 'Invalid save payload structure' }, { status: 400 });
        }

        const cleanSave = {
          nextLevelIdx: savedGame.nextLevelIdx,
          currentLevel: savedGame.currentLevel || savedGame.nextLevelIdx,
          score: savedGame.score,
          hintsLeft: savedGame.hintsLeft,
          accumulatedDuration: savedGame.accumulatedDuration || 0,
          savedAt: savedGame.savedAt || Date.now(),
        };

        const updated = await User.findByIdAndUpdate(
          id,
          { $set: { pikachuSavedGame: cleanSave } },
          { new: true }
        ).select('pikachuSavedGame');

        return NextResponse.json({
          success: true,
          savedGame: updated?.pikachuSavedGame || cleanSave,
        });
      }
    }

    return NextResponse.json({ error: 'Unsupported game or action' }, { status: 400 });
  } catch (error) {
    console.error('POST /api/users/[id]/save error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
