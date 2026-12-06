'use client';

import { useRef, useCallback, useEffect } from 'react';

/**
 * Client side of the run tokens (src/lib/gameSession.ts).
 *
 * - `startSession(userId, username, force, preserveStartTime)`:
 *   - no `force`: reuse the current token (renewed first if it belongs to a guest and a player
 *     has signed in since);
 *   - `force`: a new run (new run id, seed and start time);
 *   - `force` + `preserveStartTime`: a fresh token for the same run (`/renew`): same run id,
 *     seed and server start time. Falls back to a new run if the server refuses.
 * - While a token is held, it is renewed in the background at 75 % of its lifetime, so long
 *   runs never meet an expired token. `ensureSessionToken` also renews a token that is due.
 * - `resumeSession(token)`: continue a saved run from the token it started with.
 * - `getSeed()` is the run's seed for seeded games; `getElapsedDuration()` counts from the
 *   run's start on the server clock (corrected to this device's clock).
 */

interface SessionResponse {
  sessionId: string;
  runId: string;
  sessionToken: string;
  startTime: number;
  issuedAt: number;
  expiresAt: number;
  seed: string;
  userId: string | null;
}

const RENEW_AT = 0.75;

export function useGameSession(gameType: string) {
  const sessionTokenRef = useRef<string | null>(null);
  const sessionIdRef = useRef<string | null>(null);
  const runIdRef = useRef<string | null>(null);
  const seedRef = useRef<string | null>(null);
  /** Account the token is bound to (null = guest). */
  const ownerRef = useRef<string | null>(null);
  /** Run start and renewal time, on this device's clock. */
  const startTimeRef = useRef<number>(0);
  const renewAtRef = useRef<number>(0);
  const lastUserRef = useRef<{ id?: string | null; name?: string | null }>({});
  const inFlightPromiseRef = useRef<Promise<string | null> | null>(null);
  /** Bumped by every new run or clear; replies for an older generation are ignored. */
  const generationRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const renewRef = useRef<(() => Promise<string | null>) | null>(null);

  const clearTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const adopt = useCallback((data: SessionResponse, generation: number, keepStart: number | null) => {
    if (generation !== generationRef.current) return false;
    // Server timestamps → this device's clock (the offset absorbs clock skew and latency).
    const offset = Date.now() - data.issuedAt;
    sessionTokenRef.current = data.sessionToken;
    sessionIdRef.current = data.sessionId;
    runIdRef.current = data.runId;
    seedRef.current = data.seed;
    ownerRef.current = data.userId;
    startTimeRef.current = keepStart ?? data.startTime + offset;
    renewAtRef.current = data.issuedAt + offset + (data.expiresAt - data.issuedAt) * RENEW_AT;
    clearTimer();
    const delay = Math.max(5_000, renewAtRef.current - Date.now());
    // Timers beyond ~24.8 days overflow; no token lives that long.
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      void renewRef.current?.();
    }, Math.min(delay, 2 ** 31 - 1));
    return true;
  }, []);

  const request = useCallback(
    async (path: string, body: Record<string, unknown>): Promise<SessionResponse | null> => {
      try {
        const res = await fetch(path, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ gameType, ...body }),
        });
        if (res.ok) return (await res.json()) as SessionResponse;
      } catch (err) {
        console.error(`Game session request failed for ${gameType}:`, err);
      }
      return null;
    },
    [gameType]
  );

  /** A new run. */
  const issue = useCallback(
    (userId?: string | null, keepClientStart = false): Promise<string | null> => {
      const generation = ++generationRef.current;
      const keepStart = keepClientStart && startTimeRef.current ? startTimeRef.current : null;
      const promise = (async () => {
        const data = await request('/api/games/session', { userId: userId ?? undefined });
        if (data && adopt(data, generation, keepStart)) return data.sessionToken;
        return generation === generationRef.current ? null : sessionTokenRef.current;
      })();
      inFlightPromiseRef.current = promise;
      void promise.finally(() => {
        if (inFlightPromiseRef.current === promise) inFlightPromiseRef.current = null;
      });
      return promise;
    },
    [adopt, request]
  );

  /** A fresh token for the current run; a new run if there is none or the server refuses. */
  const renew = useCallback(
    (userId?: string | null): Promise<string | null> => {
      const token = sessionTokenRef.current;
      if (!token) return issue(userId, true);
      const generation = generationRef.current;
      const promise = (async () => {
        const data = await request('/api/games/session/renew', { sessionToken: token, userId: userId ?? undefined });
        if (data && adopt(data, generation, null)) return data.sessionToken;
        if (generation !== generationRef.current) return sessionTokenRef.current;
        // Refused (run too old, another player's run): start over, keeping the local clock.
        inFlightPromiseRef.current = null;
        return issue(userId, true);
      })();
      inFlightPromiseRef.current = promise;
      void promise.finally(() => {
        if (inFlightPromiseRef.current === promise) inFlightPromiseRef.current = null;
      });
      return promise;
    },
    [adopt, issue, request]
  );

  useEffect(() => {
    renewRef.current = () => (inFlightPromiseRef.current ? inFlightPromiseRef.current : renew(lastUserRef.current.id));
  }, [renew]);

  useEffect(() => clearTimer, []);

  /** The token must be renewed before use: due, or bound to a guest while a player is signed in. */
  const needsRenewal = useCallback(
    (userId?: string | null) => Date.now() >= renewAtRef.current || (Boolean(userId) && ownerRef.current !== userId),
    []
  );

  const startSession = useCallback(
    async (userId?: string | null, username?: string | null, force = false, preserveStartTime = false): Promise<string | null> => {
      lastUserRef.current = { id: userId, name: username };
      if (force && !preserveStartTime) {
        clearTimer();
        return issue(userId);
      }
      if (inFlightPromiseRef.current) return inFlightPromiseRef.current;
      if (force) return renew(userId);
      if (sessionTokenRef.current) {
        return needsRenewal(userId) ? renew(userId) : sessionTokenRef.current;
      }
      return issue(userId);
    },
    [issue, renew, needsRenewal]
  );

  /**
   * Continue a saved run: renew the token the run started with (same run, seed and server
   * start time). Starts a new run if the server refuses it (e.g. the run is too old).
   */
  const resumeSession = useCallback(
    (token: string, userId?: string | null, username?: string | null): Promise<string | null> => {
      lastUserRef.current = { id: userId, name: username };
      generationRef.current++;
      clearTimer();
      inFlightPromiseRef.current = null;
      sessionTokenRef.current = token;
      startTimeRef.current = 0;
      return renew(userId);
    },
    [renew]
  );

  /** Synchronously get the current session token if available. */
  const getSessionToken = useCallback(() => sessionTokenRef.current, []);

  /**
   * A token ready to submit: awaits one in flight, renews one that is due (or still bound to a
   * guest after sign-in), or starts a run when there is none.
   */
  const ensureSessionToken = useCallback(
    async (userId?: string | null, username?: string | null): Promise<string | null> => {
      if (userId !== undefined) lastUserRef.current = { id: userId, name: username };
      if (inFlightPromiseRef.current) {
        const token = await inFlightPromiseRef.current;
        if (token && !needsRenewal(userId)) return token;
      }
      if (sessionTokenRef.current) {
        return needsRenewal(userId) ? renew(userId) : sessionTokenRef.current;
      }
      return issue(userId);
    },
    [issue, renew, needsRenewal]
  );

  const getElapsedDuration = useCallback(() => {
    return startTimeRef.current === 0 ? 0 : Math.max(0, Math.round((Date.now() - startTimeRef.current) / 1000));
  }, []);

  /** The run's seed (shared by every token of the run), or null before the first token. */
  const getSeed = useCallback(() => seedRef.current, []);
  const getRunId = useCallback(() => runIdRef.current, []);

  const clearSession = useCallback(() => {
    generationRef.current++;
    clearTimer();
    sessionTokenRef.current = null;
    sessionIdRef.current = null;
    runIdRef.current = null;
    seedRef.current = null;
    ownerRef.current = null;
    inFlightPromiseRef.current = null;
  }, []);

  return {
    startSession,
    resumeSession,
    getSessionToken,
    ensureSessionToken,
    getElapsedDuration,
    getSeed,
    getRunId,
    clearSession,
    sessionTokenRef,
  };
}

export type UseGameSessionReturn = ReturnType<typeof useGameSession>;
