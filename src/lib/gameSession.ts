/**
 * Game-session tokens: stateless, signed run tokens.
 *
 * Starting or renewing a session touches no database: the server signs a token and the client
 * keeps it. MongoDB is written only when a token records a score or a match, to make that
 * token single-use (see GameSession).
 *
 * Token v2: `v2.<base64url JSON claims>.<base64url HMAC-SHA256>`, signed with the derived
 * `session` key (src/lib/serverKeys.ts). Claims:
 *   k   key id                 s   token id (one per issue/renewal; the consumed-registry key)
 *   r   run id                 g   game id
 *   u   user id or "guest"     rs  run start (ms, server clock; kept by renewals)
 *   i   issued at (ms)         e   expires at (ms)
 *   sd  run seed (shared by every token of the run; drives seeded games and replays)
 *   dy  Daily Challenge day (YYYY-MM-DD, UTC+7) when the run is that day's ranked attempt;
 *       its seed is the day's shared seed (src/lib/daily.ts). Kept by renewals.
 *   wk  Weekly Tournament week (its Monday, YYYY-MM-DD, UTC+7) and `wa` the attempt number,
 *       when the run is one of the player's ranked attempts that week; its seed is that
 *       attempt's shared seed (src/lib/weekly.ts). Kept by renewals.
 *
 * The user comes from the sign-in cookie when there is one, never from the request alone.
 * A token is bound to one game and one user; a guest token cannot record for an account.
 *
 * Renewing (`renewGameSession`) issues a new token for the same run: same run id, run start,
 * seed and owner. That keeps the server's clock for the whole run however many tokens it uses.
 *
 * Version 1 tokens (`sessionId.startTime.userSegment.hmac`, signed with the raw secret) are
 * still accepted until they expire, so runs in progress during the upgrade can be saved.
 */

import crypto from 'crypto';
import mongoose from 'mongoose';
import dbConnect from '@/lib/mongodb';
import GameSession from '@/models/GameSession';
import { isProgressiveGame, runMaxAgeMs, tokenTtlMs } from '@/config/gameRules';
import { currentKey, hmac, legacyRawSecrets, safeEqual, verificationKeys } from '@/lib/serverKeys';

/** Version 1 tokens are refused after this date (all of them have expired by then). */
const V1_ACCEPTED_UNTIL = Date.UTC(2027, 0, 15);
/** Clock skew allowed between server instances. */
const CLOCK_SKEW_MS = 5000;

export interface SessionClaims {
  version: 1 | 2;
  sessionId: string;
  runId: string;
  gameType: string;
  /** Owner account id, or "guest". */
  userSegment: string;
  /** Start of the run on the server clock (ms). */
  startTime: number;
  issuedAt: number;
  expiresAt: number;
  /** Run seed for seeded games; null for version 1 tokens. */
  seed: string | null;
  /** Daily Challenge day when this run is that day's ranked attempt, else null. */
  day: string | null;
  /** Weekly Tournament week when this run is a ranked attempt that week, else null. */
  week: string | null;
  /** The attempt number (1-based) of a Weekly Tournament run, else null. */
  attempt: number | null;
}

interface V2Payload {
  k: string;
  s: string;
  r: string;
  g: string;
  u: string;
  rs: number;
  i: number;
  e: number;
  sd: string;
  dy?: string;
  wk?: string;
  wa?: number;
}

function isObjectId(v: unknown): v is string {
  return typeof v === 'string' && mongoose.Types.ObjectId.isValid(v);
}

// ── Parsing ─────────────────────────────────────────────────────────

function parseV2(token: string, gameType: string): SessionClaims | null {
  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== 'v2') return null;
  const [, body, sig] = parts;
  let payload: V2Payload;
  try {
    payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
  if (!payload || typeof payload !== 'object' || payload.g !== gameType) return null;
  const key = verificationKeys('session').find((k) => k.kid === payload.k);
  if (!key) return null;
  if (!safeEqual(Buffer.from(sig, 'base64url'), hmac(key.key, `v2.${body}`))) return null;
  const nums = [payload.rs, payload.i, payload.e];
  if (!nums.every((n) => Number.isFinite(n))) return null;
  if (typeof payload.s !== 'string' || typeof payload.r !== 'string' || typeof payload.u !== 'string') return null;
  return {
    version: 2,
    sessionId: payload.s,
    runId: payload.r,
    gameType: payload.g,
    userSegment: payload.u,
    startTime: payload.rs,
    issuedAt: payload.i,
    expiresAt: payload.e,
    seed: typeof payload.sd === 'string' ? payload.sd : null,
    day: typeof payload.dy === 'string' ? payload.dy : null,
    week: typeof payload.wk === 'string' ? payload.wk : null,
    attempt: typeof payload.wk === 'string' && Number.isInteger(payload.wa) ? (payload.wa as number) : null,
  };
}

function parseV1(token: string, gameType: string): SessionClaims | null {
  if (Date.now() > V1_ACCEPTED_UNTIL) return null;
  const parts = token.split('.');
  if (parts.length !== 4) return null;
  const [sessionId, start, userSegment, signature] = parts;
  const startTime = parseInt(start, 10);
  if (!sessionId || !Number.isFinite(startTime) || !userSegment || !/^[0-9a-f]{64}$/.test(signature)) return null;
  const sig = Buffer.from(signature, 'hex');
  const data = `${sessionId}:${startTime}:${gameType}:${userSegment}`;
  if (!legacyRawSecrets('session').some((secret) => safeEqual(sig, hmac(secret, data)))) return null;
  return {
    version: 1,
    sessionId,
    runId: sessionId,
    gameType,
    userSegment,
    startTime,
    issuedAt: startTime,
    expiresAt: startTime + tokenTtlMs(gameType),
    seed: null,
    day: null,
    week: null,
    attempt: null,
  };
}

/**
 * Read a token's claims without consuming it. Checks the signature and the game only: callers
 * decide what expiry means for them (`isUsable`, `renewGameSession`).
 */
export function readGameSessionToken(sessionToken: unknown, gameType: string): SessionClaims | null {
  if (typeof sessionToken !== 'string' || sessionToken.length > 1024) return null;
  try {
    return sessionToken.startsWith('v2.') ? parseV2(sessionToken, gameType) : parseV1(sessionToken, gameType);
  } catch {
    return null;
  }
}

type Rejection = { error: string; status: number };

/** Why a token can no longer record anything, or null when it still can. */
function usabilityError(claims: SessionClaims, now = Date.now()): Rejection | null {
  if (claims.issuedAt > now + CLOCK_SKEW_MS || claims.startTime > now + CLOCK_SKEW_MS) {
    return { error: 'Session token timestamp is invalid', status: 400 };
  }
  if (now > claims.expiresAt) {
    return { error: 'Game session has expired. Please start a new game.', status: 403 };
  }
  if (now - claims.startTime > runMaxAgeMs(claims.gameType) + CLOCK_SKEW_MS) {
    return { error: 'This run is too old to record. Please start a new game.', status: 403 };
  }
  return null;
}

// ── Issuing ─────────────────────────────────────────────────────────

export interface IssueSessionResult {
  sessionId: string;
  runId: string;
  sessionToken: string;
  /** Run start on the server clock (ms). Kept by renewals. */
  startTime: number;
  issuedAt: number;
  expiresAt: number;
  seed: string;
  /** The account the token is bound to, or null for a guest token. */
  userId: string | null;
}

function signV2(payload: V2Payload): string {
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const key = currentKey('session');
  return `v2.${body}.${hmac(key.key, `v2.${body}`).toString('base64url')}`;
}

function newRunSeed(): string {
  return crypto.randomBytes(12).toString('base64url');
}

function issue(
  gameType: string,
  userSegment: string,
  run: { runId: string; startTime: number; seed: string; day?: string | null; week?: string | null; attempt?: number | null }
): IssueSessionResult {
  const now = Date.now();
  const key = currentKey('session');
  const payload: V2Payload = {
    k: key.kid,
    s: crypto.randomUUID(),
    r: run.runId,
    g: gameType,
    u: userSegment,
    rs: run.startTime,
    i: now,
    e: now + tokenTtlMs(gameType),
    sd: run.seed,
    ...(run.day ? { dy: run.day } : {}),
    ...(run.week && run.attempt ? { wk: run.week, wa: run.attempt } : {}),
  };
  return {
    sessionId: payload.s,
    runId: payload.r,
    sessionToken: signV2(payload),
    startTime: payload.rs,
    issuedAt: payload.i,
    expiresAt: payload.e,
    seed: payload.sd,
    userId: userSegment === 'guest' ? null : userSegment,
  };
}

/**
 * The account a new token is bound to: the account of a current sign-in (`requireSignedIn`:
 * cookie signature and current pinVersion), otherwise 'guest'. A user id named in the request
 * body is never trusted, so nobody can start a run, and so write matches and rewards, as
 * another player. A signed-in account without a PIN still owns its token; the score and
 * match routes refuse to record for it until a PIN is set.
 */
export function sessionOwner(auth: { ok: boolean; userId?: string }): string {
  return auth.ok && isObjectId(auth.userId) ? auth.userId : 'guest';
}

/** Start a new run: no database access. */
export function issueGameSession(gameType: string, owner: string): IssueSessionResult {
  return issue(gameType, owner, { runId: crypto.randomUUID(), startTime: Date.now(), seed: newRunSeed() });
}

/** Start a Daily Challenge run: the day's shared seed, marked with the day (src/lib/daily.ts). */
export function issueDailySession(gameType: string, owner: string, day: string, seed: string): IssueSessionResult {
  return issue(gameType, owner, { runId: crypto.randomUUID(), startTime: Date.now(), seed, day });
}

/** Start a Weekly Tournament attempt: that attempt's shared seed, marked with the week and the
 *  attempt number (src/lib/weekly.ts). The run id is the one the attempt was recorded under. */
export function issueWeeklySession(
  gameType: string,
  owner: string,
  run: { runId: string; week: string; attempt: number; seed: string }
): IssueSessionResult {
  return issue(gameType, owner, { runId: run.runId, startTime: Date.now(), seed: run.seed, week: run.week, attempt: run.attempt });
}

/**
 * Issue a fresh token for the run of `sessionToken`, keeping its run id, start and seed.
 * Works on expired tokens while the run is younger than its maximum age, so a run survives
 * a sleeping laptop. A guest run may be claimed by the account that signed in mid-run, but
 * only through `owner` from a verified current sign-in (`sessionOwner`), never from a body
 * field; an account's run never changes hands.
 */
export function renewGameSession(
  sessionToken: unknown,
  gameType: string,
  owner: string
): { ok: true; session: IssueSessionResult } | ({ ok: false } & Rejection) {
  const claims = readGameSessionToken(sessionToken, gameType);
  if (!claims) return { ok: false, error: 'Invalid session token', status: 403 };
  const now = Date.now();
  if (claims.startTime > now + CLOCK_SKEW_MS) return { ok: false, error: 'Session token timestamp is invalid', status: 400 };
  if (now - claims.startTime > runMaxAgeMs(gameType)) {
    return { ok: false, error: 'This run is too old to continue. Please start a new game.', status: 403 };
  }
  let userSegment = claims.userSegment;
  if (owner !== 'guest' && owner !== userSegment) {
    if (userSegment !== 'guest') return { ok: false, error: 'This run belongs to another player', status: 403 };
    userSegment = owner;
  }
  return {
    ok: true,
    session: issue(gameType, userSegment, {
      runId: claims.runId,
      startTime: claims.startTime,
      seed: claims.seed ?? newRunSeed(),
      day: claims.day,
      week: claims.week,
      attempt: claims.attempt,
    }),
  };
}

// ── Consuming ───────────────────────────────────────────────────────

export interface VerifySessionResult {
  valid: boolean;
  error?: string;
  status?: number;
  /** Seconds since the run started, on the server clock. */
  elapsedSeconds?: number;
  sessionStartTime?: number;
  claims?: SessionClaims;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  session?: any;
}

/**
 * Verify a token and claim it for one score or match.
 *
 * - `userId`: the account the result is recorded for; the token must be bound to it.
 * - `action: "score"` records once per token; progressive games may record checkpoint scores
 *   (`isFinal: false`) until the final one.
 * - `action: "match"` records once per token.
 */
export async function verifyAndConsumeGameSession(
  sessionToken: string,
  gameType: string,
  options?: { userId?: string | null; action?: 'score' | 'match'; isFinal?: boolean }
): Promise<VerifySessionResult> {
  if (!sessionToken || typeof sessionToken !== 'string') {
    return { valid: false, error: 'Session token is required', status: 400 };
  }
  const claims = readGameSessionToken(sessionToken, gameType);
  if (!claims) return { valid: false, error: 'Invalid session signature', status: 403 };

  const now = Date.now();
  const unusable = usabilityError(claims, now);
  if (unusable) return { valid: false, ...unusable };

  if (options?.userId !== undefined && options.userId !== null && claims.userSegment !== String(options.userId)) {
    return { valid: false, error: 'User does not match game session owner', status: 403 };
  }

  const action = options?.action || 'score';
  const progressive = isProgressiveGame(gameType);
  // Only progressive games may save checkpoints; every other submission is the final one, so
  // the "run already recorded" check below cannot be skipped with `isFinal: false`.
  const isFinal = progressive ? (options?.isFinal ?? false) : true;
  const { sessionId } = claims;

  await dbConnect();

  // A run is recorded once. Renewing gives the run a new token id, so a finished run is also
  // looked up by its run id: a renewed token cannot record the same run's match, or its final
  // score, a second time, and a progressive run that is completed takes no more checkpoints.
  if (claims.runId !== sessionId) {
    const finished = await GameSession.exists({
      runId: claims.runId,
      sessionId: { $ne: sessionId },
      ...(action === 'match' ? { matchSubmitted: true } : { scoreSubmitted: true, completed: true }),
    });
    if (finished) {
      return {
        valid: false,
        error:
          action === 'match'
            ? 'Match has already been recorded for this run'
            : 'Score has already been recorded for this run',
        status: 409,
      };
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const claimExisting = async (existing: any): Promise<VerifySessionResult> => {
    if (action === 'score' && existing.scoreSubmitted && (!progressive || existing.completed)) {
      return { valid: false, error: 'Score has already been recorded for this game session', status: 409 };
    }
    if (action === 'match' && existing.matchSubmitted) {
      return { valid: false, error: 'Match has already been recorded for this game session', status: 409 };
    }
    // Claim atomically: a concurrent request for the same action finds the flag already set.
    const cond =
      action === 'score'
        ? progressive && !existing.completed
          ? { sessionId, completed: { $ne: true } }
          : { sessionId, scoreSubmitted: { $ne: true } }
        : { sessionId, matchSubmitted: { $ne: true } };
    const set =
      action === 'score'
        ? { scoreSubmitted: true, completed: isFinal, completedAt: new Date() }
        : { matchSubmitted: true, ...(progressive ? {} : { completed: true }), completedAt: new Date() };
    const updated = await GameSession.findOneAndUpdate(cond, { $set: set }, { returnDocument: 'after' });
    if (!updated) {
      return {
        valid: false,
        error:
          action === 'score'
            ? 'Score has already been recorded for this game session'
            : 'Match has already been recorded for this game session',
        status: 409,
      };
    }
    return { valid: true, session: updated };
  };

  let session = await GameSession.findOne({ sessionId });
  if (session) {
    const claimed = await claimExisting(session);
    if (!claimed.valid) return claimed;
    session = claimed.session;
  } else {
    try {
      session = await GameSession.create({
        sessionId,
        runId: claims.runId,
        userId: claims.userSegment !== 'guest' && isObjectId(claims.userSegment) ? claims.userSegment : null,
        gameType,
        startTime: new Date(claims.startTime),
        completed: action === 'match' && progressive ? false : isFinal,
        scoreSubmitted: action === 'score',
        matchSubmitted: action === 'match',
        completedAt: new Date(),
        // Kept until no token of the run could be presented: renewals are issued until the
        // run's maximum age and each lives one token lifetime.
        expiresAt: new Date(
          Math.max(claims.expiresAt, claims.startTime + runMaxAgeMs(gameType) + tokenTtlMs(gameType)) + CLOCK_SKEW_MS
        ),
      });
    } catch (err) {
      if ((err as { code?: number })?.code !== 11000) throw err;
      // Another request for the same token created the record first: claim on it.
      const existing = await GameSession.findOne({ sessionId });
      if (!existing) return { valid: false, error: 'Game session collision occurred', status: 409 };
      const claimed = await claimExisting(existing);
      if (!claimed.valid) return claimed;
      session = claimed.session;
    }
  }

  return {
    valid: true,
    elapsedSeconds: Math.max(0, Math.round((now - claims.startTime) / 1000)),
    sessionStartTime: claims.startTime,
    claims,
    session,
  };
}

/** Rejection for a token the request cannot use, or null. Signature, game and expiry only. */
export function checkUsableToken(sessionToken: unknown, gameType: string): ({ claims: SessionClaims } & { error?: undefined }) | Rejection {
  const claims = readGameSessionToken(sessionToken, gameType);
  if (!claims) return { error: 'Invalid game session', status: 403 };
  const unusable = usabilityError(claims);
  return unusable ?? { claims };
}
