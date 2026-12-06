/**
 * Applies one rated 1v1 result to both players' Elo (src/config/elo.ts). Called by
 * POST /api/matches right after a signed result is stored, so each result is rated once (the
 * signature is unique in the database).
 *
 * Each player's rating is updated with one pipeline update that reads the stored value, so two
 * results finishing at the same moment both count. The change itself is computed from the
 * ratings read just before; a concurrent result for the same player can make that read a beat
 * old, which only shifts the change by a point or two.
 */

import mongoose from 'mongoose';
import User, { type IRating } from '@/models/User';
import Match from '@/models/Match';
import { ELO, eloDelta, isEloGame, type EloGame } from '@/config/elo';

export interface RatedPlayer {
  userId?: unknown;
  username: string;
  result: 'win' | 'loss' | 'draw';
  isBot?: boolean;
}

export interface RatingChange {
  userId: string;
  username: string;
  before: number;
  rating: number;
  delta: number;
  games: number;
}

const SCORE = { win: 1, draw: 0.5, loss: 0 } as const;

function idOf(p: RatedPlayer): string | null {
  const id = p.userId ? String(p.userId) : '';
  return mongoose.Types.ObjectId.isValid(id) ? id : null;
}

/** Two different registered accounts with results that agree (one win + one loss, or a draw). */
function ratedPair(players: RatedPlayer[]): [RatedPlayer, RatedPlayer] | null {
  if (players.length !== 2 || players.some((p) => p.isBot)) return null;
  const [a, b] = players;
  const ia = idOf(a);
  const ib = idOf(b);
  if (!ia || !ib || ia === ib) return null;
  const consistent =
    (a.result === 'draw' && b.result === 'draw') ||
    (a.result === 'win' && b.result === 'loss') ||
    (a.result === 'loss' && b.result === 'win');
  return consistent ? [a, b] : null;
}

function ratingUpdate(game: EloGame, delta: number, result: RatedPlayer['result']) {
  const base = `$ratings.${game}`;
  const next = { $max: [ELO.floor, { $add: [{ $ifNull: [`${base}.rating`, ELO.start] }, delta] }] };
  const count = (field: string, add: number) => ({ $add: [{ $ifNull: [`${base}.${field}`, 0] }, add] });
  return [
    {
      $set: {
        [`ratings.${game}.rating`]: next,
        [`ratings.${game}.games`]: count('games', 1),
        [`ratings.${game}.wins`]: count('wins', result === 'win' ? 1 : 0),
        [`ratings.${game}.losses`]: count('losses', result === 'loss' ? 1 : 0),
        [`ratings.${game}.draws`]: count('draws', result === 'draw' ? 1 : 0),
        [`ratings.${game}.peak`]: { $max: [{ $ifNull: [`${base}.peak`, ELO.start] }, next] },
      },
    },
  ];
}

/**
 * Rates a stored match. Returns both players' changes, or null when the match is not rated
 * (not an Elo game, a bot, a guest, the same account twice). Never throws: a failure is logged
 * and the match stays recorded without a rating.
 */
export async function applyMatchRatings(
  game: string,
  matchId: unknown,
  players: RatedPlayer[],
): Promise<RatingChange[] | null> {
  if (!isEloGame(game)) return null;
  const pair = ratedPair(players);
  if (!pair) return null;
  try {
    const ids = pair.map((p) => idOf(p) as string);
    const docs = await User.find({ _id: { $in: ids } }).select(`ratings.${game}`).lean();
    if (docs.length !== 2) return null;
    const stored = new Map<string, IRating | undefined>(
      docs.map((d) => [String(d._id), (d.ratings as Partial<Record<EloGame, IRating>> | undefined)?.[game]]),
    );
    const current = ids.map((id) => ({
      rating: stored.get(id)?.rating ?? ELO.start,
      games: stored.get(id)?.games ?? 0,
    }));

    const changes: RatingChange[] = [];
    for (let i = 0; i < 2; i++) {
      const me = current[i];
      const opponent = current[1 - i];
      const delta = eloDelta(me.rating, me.games, opponent.rating, SCORE[pair[i].result]);
      const updated = await User.findOneAndUpdate({ _id: ids[i] }, ratingUpdate(game, delta, pair[i].result), {
        returnDocument: 'after',
        updatePipeline: true,
        projection: { [`ratings.${game}`]: 1 },
      }).lean();
      const after = (updated?.ratings as Partial<Record<EloGame, IRating>> | undefined)?.[game];
      const rating = after?.rating ?? Math.max(ELO.floor, me.rating + delta);
      changes.push({
        userId: ids[i],
        username: pair[i].username,
        before: me.rating,
        rating,
        delta: rating - me.rating,
        games: after?.games ?? me.games + 1,
      });
    }

    // Keep the change on the match itself for the history views.
    await Match.updateOne(
      { _id: String(matchId) },
      {
        $set: Object.fromEntries(
          changes.flatMap((c, i) => [
            [`players.$[p${i}].rating`, c.rating],
            [`players.$[p${i}].ratingDelta`, c.delta],
          ]),
        ),
      },
      { arrayFilters: changes.map((c, i) => ({ [`p${i}.userId`]: new mongoose.Types.ObjectId(c.userId) })) },
    );
    return changes;
  } catch (err) {
    console.error(`[elo] rating ${game} match ${String(matchId)} failed:`, err);
    return null;
  }
}
