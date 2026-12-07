/**
 * Turns a freshly recorded match into reward progress (server only). Called by
 * POST /api/matches after the match is saved; never throws.
 *
 * Who gets credit:
 * - signed online matches (and Keystroke Comet duels): every registered player — the socket
 *   server decided the result;
 * - bot practice games and solo runs: the player, only when the request comes from a device
 *   signed in to them, or (solo) when the run's HMAC session token was issued to them.
 * Solo scores count toward score quests only if they pass the anti-cheat rules, checked
 * against the same play time as the score route (src/lib/scoreDuration.ts).
 */

import mongoose from 'mongoose';
import { getAuthClaims } from '@/lib/authSession';
import { readGameSessionToken } from '@/lib/gameSession';
import { validateGameScore } from '@/lib/gameSecurity';
import { scoreCheckSeconds } from '@/lib/scoreDuration';
import { recordOpsEvent } from '@/lib/opsLog';
import { MIN_PLAY_SECONDS } from '@/config/progression/rewards';
import { recordPlay } from './actions';

/** Bot games report their own duration (no server clock), so it is capped. */
const MAX_BOT_MATCH_SECONDS = 45 * 60;

interface MatchPlayerLike {
  userId?: unknown;
  username?: string;
  score?: number;
  result?: 'win' | 'loss' | 'draw';
  isBot?: boolean;
}

export async function awardMatchRewards(opts: {
  request: Request;
  gameType: string;
  matchId: string;
  players: MatchPlayerLike[];
  signature?: string | null;
  isBotMatch: boolean;
  sessionToken?: unknown;
  durationSec: number;
  /** Play time the client reported for a solo run (resumed runs may report more than the server clock). */
  reportedDurationSec?: number;
  gameData?: Record<string, unknown> | null;
}) {
  try {
    const { request, gameType, matchId, players, signature, isBotMatch, durationSec } = opts;
    const idOf = (p: MatchPlayerLike) => (p.userId && mongoose.Types.ObjectId.isValid(String(p.userId)) ? String(p.userId) : null);
    const duration = Number.isFinite(durationSec) ? Math.max(0, durationSec) : 0;

    if (signature) {
      for (const p of players) {
        const userId = idOf(p);
        if (!userId || p.isBot) continue;
        await recordPlay({ userId, key: `sig:${signature}:${userId}`, game: gameType, durationSec: duration, mode: 'online', result: p.result });
      }
      return;
    }

    const claims = getAuthClaims(request);
    if (isBotMatch) {
      const human = players.find((p) => !p.isBot);
      const userId = human ? idOf(human) : null;
      if (!human || !userId || claims?.userId !== userId) return;
      if (duration < MIN_PLAY_SECONDS) return; // instant "matches" earn nothing
      await recordPlay({
        userId,
        key: `m:${matchId}`,
        game: gameType,
        durationSec: Math.min(duration, MAX_BOT_MATCH_SECONDS),
        mode: 'bot',
        result: human.result,
      });
      return;
    }

    if (players.length !== 1) return;
    const player = players[0];
    const userId = idOf(player);
    if (!userId) return;
    // Solo runs count only with a verified session token: its server-side clock is the
    // duration (a run posted without one carries a client-chosen duration).
    const session = readGameSessionToken(opts.sessionToken, gameType);
    if (!session) return;
    const owned = claims?.userId === userId || session.userSegment === userId;
    if (!owned) return;

    let score: number | null = null;
    const raw = Number(player.score);
    if (Number.isFinite(raw) && raw > 0) {
      const checkSeconds = await scoreCheckSeconds({
        game: gameType,
        claims: session,
        serverElapsed: duration,
        reportedDuration: Number(opts.reportedDurationSec) || 0,
        userId,
      });
      const check = validateGameScore(gameType, raw, checkSeconds, { ...(opts.gameData ?? {}), elapsedSeconds: checkSeconds });
      if (check.valid) score = raw;
      else recordOpsEvent({ kind: 'score_rejected', game: gameType, userId, reason: check.reason || 'validation failed', where: 'quest' });
    }
    await recordPlay({
      userId,
      key: `run:${session.runId}`,
      game: gameType,
      durationSec: duration,
      mode: 'solo',
      result: player.result,
      score,
    });
  } catch (err) {
    console.error('awardMatchRewards failed:', err);
  }
}
