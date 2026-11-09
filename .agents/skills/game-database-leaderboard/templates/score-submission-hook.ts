/**
 * Client-side Score Submission & Guest Fallback Pattern
 * Use inside Game<Game>.tsx or a dedicated custom hook.
 */

import { useCallback, useRef } from 'react';
import type { UseGameSessionReturn } from '@/hooks/useGameSession';

interface SubmitScoreOptions {
  gameId: string;
  score: number;
  user: { id: string; username?: string | null } | null;
  session: UseGameSessionReturn;
  actionLog?: unknown[];
  metadata?: Record<string, unknown>;
  onSuccess?: () => void;
  onError?: (error: string) => void;
}

export function useSubmitGameScore() {
  const isSubmittingRef = useRef(false);

  const submitScore = useCallback(
    async ({
      gameId,
      score,
      user,
      session,
      actionLog,
      metadata = {},
      onSuccess,
      onError,
    }: SubmitScoreOptions) => {
      if (isSubmittingRef.current) return;
      isSubmittingRef.current = true;

      try {
        // 1. Guest Player Fallback (localStorage)
        if (!user) {
          const storageKey = `portal_${gameId}_best`;
          const currentBest = Number(localStorage.getItem(storageKey) || 0);
          if (score > currentBest) {
            localStorage.setItem(storageKey, String(score));
          }
          onSuccess?.();
          return;
        }

        // 2. Authenticated Submission with Cryptographic Token
        const token = await session.ensureSessionToken(user.id, user.username);
        if (!token) {
          onError?.('No active game session token found.');
          return;
        }

        const duration = session.getElapsedDuration();

        const response = await fetch(`/api/users/${user.id}/score`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            game: gameId,
            score,
            duration,
            sessionToken: token,
            isFinal: true,
            actionLog,
            ...metadata,
          }),
        });

        if (!response.ok) {
          const data = await response.json().catch(() => ({}));
          const errMsg = data.error || 'Failed to submit high score.';
          onError?.(errMsg);
          return;
        }

        onSuccess?.();
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Network error during score submission.';
        onError?.(message);
      } finally {
        isSubmittingRef.current = false;
      }
    },
    []
  );

  return { submitScore };
}
