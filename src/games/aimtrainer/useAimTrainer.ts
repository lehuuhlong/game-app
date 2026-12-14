import { useState, useEffect, useCallback, useRef } from 'react';
import { useGameSession } from '@/hooks/useGameSession';
import { useAuth } from '@/components/auth';

export type GameState = 'menu' | 'playing' | 'finished';

export interface Target {
  id: number;
  x: number; // percentage 0-100
  y: number; // percentage 0-100
}

export function useAimTrainer() {
  const [gameState, setGameState] = useState<GameState>('menu');
  const [score, setScore] = useState(0);
  const [misses, setMisses] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [target, setTarget] = useState<Target | null>(null);
  
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const spawnTarget = useCallback(() => {
    // Generate random coordinates between 5% and 95% to keep it within bounds
    const x = 5 + Math.random() * 90;
    const y = 5 + Math.random() * 90;
    setTarget({ id: Date.now(), x, y });
  }, []);

  const scoreSavedRef = useRef(false);
  const pendingRef = useRef<{ score: number; misses: number; duration: number } | null>(null);
  const [showLogin, setShowLogin] = useState(false);
  const [loginScore, setLoginScore] = useState(0);
  const { user, refreshUser } = useAuth();
  const { startSession, ensureSessionToken, getElapsedDuration } = useGameSession('aimtrainer');

  const startGame = useCallback(() => {
    scoreSavedRef.current = false;
    pendingRef.current = null;
    setGameState('playing');
    setScore(0);
    setMisses(0);
    setTimeLeft(60);
    spawnTarget();
    void startSession(user?.id, user?.username, true);
  }, [spawnTarget, startSession, user?.id, user?.username]);

  const scoreRef = useRef(score);
  scoreRef.current = score;
  const missesRef = useRef(misses);
  missesRef.current = misses;

  const submitScore = useCallback(
    async (
      userId: string,
      username: string,
      finalScore: number,
      finalMisses: number,
      duration: number
    ) => {
      try {
        const totalShots = finalScore + finalMisses;
        const accuracy = totalShots > 0 ? Math.round((finalScore / totalShots) * 100) : 0;
        const sessionToken = await ensureSessionToken(userId, username);

        // Record match session
        fetch('/api/matches', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            gameType: 'aimtrainer',
            sessionToken,
            players: [{ userId, username, score: finalScore, result: 'win' }],
            duration,
            gameData: { accuracy, misses: finalMisses },
          }),
        }).catch((err) => console.error('Failed to save Aim Trainer match:', err));

        // Update user score
        const res = await fetch(`/api/users/${userId}/score`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            game: 'aimtrainer',
            score: finalScore,
            accuracy,
            sessionToken,
            duration,
          }),
        });
        const d = await res.json().catch(() => ({}));
        if (d.aimTrainerBestScore !== undefined) {
          refreshUser({
            aimTrainerBestScore: d.aimTrainerBestScore,
            aimTrainerBestAccuracy: d.aimTrainerBestAccuracy,
          });
        }
      } catch (err) {
        console.error('Failed to save Aim Trainer score:', err);
      }
    },
    [ensureSessionToken, refreshUser]
  );

  const userId = user?.id;
  const username = user?.username;
  const saveScore = useCallback(
    (finalScore: number, finalMisses: number) => {
      if (scoreSavedRef.current) return;
      scoreSavedRef.current = true;
      const duration = getElapsedDuration() || 60;

      if (userId) {
        void submitScore(userId, username ?? "", finalScore, finalMisses, duration);
      } else if (finalScore > 0) {
        // Guest: keep the result and offer sign-in; it is saved once the account is known.
        pendingRef.current = { score: finalScore, misses: finalMisses, duration };
        setLoginScore(finalScore);
        setShowLogin(true);
      }
    },
    [getElapsedDuration, submitScore, userId, username]
  );

  // A guest signed in after the run: save the pending result on their account.
  useEffect(() => {
    const pending = pendingRef.current;
    if (!user?.id || !pending) return;
    pendingRef.current = null;
    void submitScore(user.id, user.username, pending.score, pending.misses, pending.duration);
  }, [user?.id, user?.username, submitScore]);

  const endGame = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setGameState('finished');
    setTarget(null);
    saveScore(scoreRef.current, missesRef.current);
  }, [saveScore]);

  useEffect(() => {
    if (gameState === 'playing') {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [gameState]);

  useEffect(() => {
    if (gameState === 'playing' && timeLeft === 0) {
      endGame();
    }
  }, [gameState, timeLeft, endGame]);

  const handleTargetClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation(); // prevent miss click
    if (gameState !== 'playing') return;
    setScore((prev) => prev + 1);
    spawnTarget();
  }, [gameState, spawnTarget]);

  const handleMissClick = useCallback(() => {
    if (gameState !== 'playing') return;
    setMisses((prev) => prev + 1);
  }, [gameState]);

  return {
    gameState,
    score,
    misses,
    timeLeft,
    target,
    startGame,
    handleTargetClick,
    handleMissClick,
    setGameState,
    showLogin,
    setShowLogin,
    loginScore,
  };
}
