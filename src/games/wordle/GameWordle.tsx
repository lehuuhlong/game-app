"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useWordle } from "./useWordle";
import { WordleTile } from "./WordleTile";
import { WordleKeyboard } from "./WordleKeyboard";
import { LoginModal } from "@/components/auth/LoginModal";
import { useAuth } from "@/components/auth";
import { useGameSession } from "@/hooks/useGameSession";
import { useDailyMode } from "@/components/daily/DailyContext";

export function GameWordle() {
  const { user, refreshUser } = useAuth();
  const { startSession, ensureSessionToken, getElapsedDuration } = useGameSession("wordle");
  const userRef = useRef(user);
  useEffect(() => {
    userRef.current = user;
  }, [user]);
  // The run token: its run keeps this game's answer on the server.
  const getToken = useCallback(
    () => ensureSessionToken(userRef.current?.id, userRef.current?.username),
    [ensureSessionToken]
  );

  const {
    guesses,
    currentRow,
    gameStatus,
    solution,
    keyboardStatus,
    toast,
    handleKeyPress,
    restart,
    getProof,
  } = useWordle({ getToken });
  const scoreSavedRef = useRef(false);
  const [showLogin, setShowLogin] = useState(false);

  // Daily Challenge: the first game is the ranked run, so it starts as a new run (a restart then
  // ends the ranked attempt instead of replaying the same word).
  const daily = useDailyMode();
  const dailyStartedRef = useRef(false);
  useEffect(() => {
    if (daily) {
      if (dailyStartedRef.current) return;
      dailyStartedRef.current = true;
      void startSession(user?.id, user?.username, true);
      return;
    }
    startSession(user?.id, user?.username);
  }, [daily, startSession, user?.id, user?.username]);

  const gameOver = gameStatus === "won" || gameStatus === "lost";

  const [showGameOverPopup, setShowGameOverPopup] = useState(false);

  useEffect(() => {
    if (gameOver) {
      const t = setTimeout(() => setShowGameOverPopup(true), 1400);
      return () => clearTimeout(t);
    } else {
      setShowGameOverPopup(false);
    }
  }, [gameOver]);

  // ── Login prompt on game end (if not logged in) ─────────────────
  useEffect(() => {
    if (gameOver && !user) {
      const t = setTimeout(() => setShowLogin(true), 1600);
      return () => clearTimeout(t);
    }
  }, [gameOver, user]);

  // ── Save score and match history on game end ───────────────────
  useEffect(() => {
    if (!gameOver) {
      scoreSavedRef.current = false;
      return;
    }
    if (scoreSavedRef.current) return;
    scoreSavedRef.current = true;

    (async () => {
      const finalGuessesCount = currentRow;
      const sessionToken = await ensureSessionToken(user?.id, user?.username);
      const elapsed = getElapsedDuration();

      // Record match history
      fetch("/api/matches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gameType: "wordle",
          sessionToken,
          players: [
            {
              userId: user?.id,
              username: user ? user.username : "Guest",
              score: gameStatus === "won" ? 1 : 0,
              result: gameStatus === "won" ? "win" : "loss",
            },
          ],
          duration: elapsed,
          gameData: { won: gameStatus === "won", solution, guessesCount: finalGuessesCount, ...getProof() },
        }),
      }).catch((err) => console.error("Failed to save wordle match:", err));

      if (!user) return;

      fetch(`/api/users/${user.id}/score`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          game: "wordle",
          won: gameStatus === "won",
          guessesCount: gameStatus === "won" ? finalGuessesCount : undefined,
          ...getProof(),
          sessionToken,
          duration: elapsed,
        }),
      })
        .then((r) => r.json())
        .then((d) => {
          try {
            if (refreshUser) {
              refreshUser({
                wordleWins: d.wordleWins,
                wordleTotal: d.wordleTotal,
                wordleGuesses1: d.wordleGuesses1,
                wordleGuesses2: d.wordleGuesses2,
                wordleGuesses3: d.wordleGuesses3,
                wordleGuesses4: d.wordleGuesses4,
                wordleGuesses5: d.wordleGuesses5,
                wordleGuesses6: d.wordleGuesses6,
              });
            }
            const stored = localStorage.getItem("game-portal-user");
            if (stored) {
              const u = JSON.parse(stored);
              if (d.wordleWins !== undefined) u.wordleWins = d.wordleWins;
              if (d.wordleTotal !== undefined) u.wordleTotal = d.wordleTotal;
              localStorage.setItem("game-portal-user", JSON.stringify(u));
            }
            if (typeof window !== "undefined") {
              window.dispatchEvent(new CustomEvent("userProfileUpdated"));
            }
          } catch { /* ignore */ }
        })
        .catch((err) => console.error("Failed to save wordle score:", err));
    })();
  }, [gameOver, gameStatus, user, solution, currentRow, refreshUser, ensureSessionToken, getElapsedDuration, getProof]);

  const isRestartingRef = useRef(false);

  const handleRestart = useCallback(() => {
    if (isRestartingRef.current) return;
    isRestartingRef.current = true;

    scoreSavedRef.current = false;
    setShowLogin(false);
    setShowGameOverPopup(false); // Trigger exit animation

    // Wait for the exit animation to finish before resetting the game state
    setTimeout(() => {
      // A new game is a new run (and a new answer on the server)
      startSession(user?.id, user?.username, true);
      restart();
      isRestartingRef.current = false;
    }, 500);
  }, [restart, startSession, user?.id, user?.username]);

  return (
    <div className="flex flex-col items-center gap-6">
      {/* ── Title ─────────────────────────────────────────────── */}
      <div className="text-center">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-foreground">
          Wor<span className="text-accent">dle</span>
        </h1>
        <p className="text-foreground-secondary text-sm mt-1">
          Guess the 5-letter word in 6 tries
        </p>
      </div>

      {/* ── Toast Notification ────────────────────────────────── */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast}
            initial={{ opacity: 0, y: -10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="absolute px-4 py-1.5 rounded-lg bg-foreground text-background text-sm font-semibold shadow-lg"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Game Over Message ─────────────────────────────────── */}
      <AnimatePresence>
        {showGameOverPopup && (
          <motion.div
            initial={{ opacity: 0, height: 0, scale: 0.95 }}
            animate={{ opacity: 1, height: "auto", scale: 1 }}
            exit={{ opacity: 0, height: 0, scale: 0.95 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className="overflow-hidden w-full flex justify-center"
          >
            <div className="flex flex-col items-center gap-3 p-4 mb-4 rounded-xl bg-surface border border-border shadow-md">
              <div className="flex items-center gap-3">
                <span className="text-3xl">
                  {gameStatus === "won" ? "🎉" : "😔"}
                </span>
                <div>
                  <h3 className="text-lg font-bold text-foreground">
                    {gameStatus === "won" ? "Congratulations!" : "Better luck next time!"}
                  </h3>
                  <p className="text-sm text-foreground-secondary">
                    {gameStatus === "won"
                      ? `You got it in ${currentRow} ${currentRow === 1 ? "guess" : "guesses"}!`
                      : (
                        <>
                          The word was{" "}
                          <span className="font-bold text-foreground">{solution}</span>
                        </>
                      )}
                  </p>
                  {gameStatus === "won" && user && (
                    <p className="text-xs text-emerald-500 mt-1">✓ Win saved to leaderboard</p>
                  )}
                </div>
              </div>
              <button
                onClick={handleRestart}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-cta hover:bg-cta-hover px-6 text-sm font-semibold text-cta-foreground shadow-lg transition-all duration-200 hover:shadow-xl hover:-translate-y-0.5"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                >
                  <polyline points="23 4 23 10 17 10" />
                  <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
                </svg>
                New Word
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Letter Grid (6 rows × 5 columns) ─────────────────── */}
      <div className="flex flex-col gap-1.5">
        {guesses.map((row, rowIndex) => {
          const isEvaluated = rowIndex < currentRow;
          const isActive = rowIndex === currentRow;

          return (
            <motion.div
              key={rowIndex}
              className="flex gap-1.5"
              animate={undefined}
            >
              {row.map((tile, colIndex) => (
                <WordleTile
                  key={`${rowIndex}-${colIndex}`}
                  tile={tile}
                  index={colIndex}
                  isEvaluated={isEvaluated}
                  isActive={isActive}
                />
              ))}
            </motion.div>
          );
        })}
      </div>

      {/* ── On-Screen Keyboard ────────────────────────────────── */}
      <div className="w-full">
        <WordleKeyboard
          keyboardStatus={keyboardStatus}
          onKeyPress={handleKeyPress}
        />
      </div>

      {/* ── Login Modal ────────────────────────────────────────── */}
      {showLogin && (
        <LoginModal
          onClose={() => setShowLogin(false)}
          onSuccess={() => setShowLogin(false)}
          subtitle="Log in to save your Wordle wins to the leaderboard!"
        />
      )}

      {/* ── Help Text ─────────────────────────────────────────── */}
      <div className="flex items-center justify-center gap-4 text-xs text-foreground-muted">
        <div className="flex items-center gap-1.5">
          <div className="w-4 h-4 rounded bg-emerald-500" />
          <span>Correct</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-4 h-4 rounded bg-amber-500" />
          <span>Wrong spot</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-4 h-4 rounded bg-slate-500" />
          <span>Not in word</span>
        </div>
      </div>
    </div>
  );
}
