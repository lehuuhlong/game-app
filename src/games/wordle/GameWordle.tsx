"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useWordle } from "./useWordle";
import { WordleTile } from "./WordleTile";
import { WordleKeyboard } from "./WordleKeyboard";
import { LoginModal } from "@/components/auth/LoginModal";
import { useAuth } from "@/components/auth";
import { useGameSession } from "@/hooks/useGameSession";
import { useDailyMode } from "@/components/daily/DailyContext";
import { useTranslations } from "next-intl";

export function GameWordle() {
    const t = useTranslations("play.wordle");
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
        <h1 className="font-hand text-[clamp(2rem,4.4vw,2.75rem)] font-bold leading-tight tracking-[-0.005em] text-accent">
          Wor<span className="text-pen">dle</span>
        </h1>
        <p className="text-foreground-secondary text-sm mt-1">
          {t("subtitle")}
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
            {t(`toast.${toast}`)}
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
            className="flex w-full justify-center overflow-hidden px-3 pt-4"
          >
            <div
              role="status"
              className="sticky-note taped relative mb-4 flex flex-col items-center gap-3 px-6 pb-5 pt-7 text-center [--note-rot:-1deg]"
              style={{ "--note-color": gameStatus === "won" ? "var(--sticky-green)" : "var(--sticky-pink)" } as CSSProperties}
            >
              <span aria-hidden="true" className="stamp stamp-in absolute -right-3 -top-4 h-14 w-14 bg-paper/85 text-[14px] [--stamp-delay:0.2s] [--stamp-rot:12deg]">
                {gameStatus === "won" ? t("stampWon") : t("stampLost")}
              </span>
              <div className="flex items-center gap-3">
                <div>
                  <h3 className="font-hand text-[1.6rem] font-bold leading-none">
                    {gameStatus === "won" ? t("wonTitle") : t("lostTitle")}
                  </h3>
                  <p className="mt-1.5 text-sm text-[#5b5230]">
                    {gameStatus === "won"
                      ? t("wonLine", { count: currentRow })
                      : solution
                        ? t.rich("lostLine", {
                            word: () => <span className="hl font-bold uppercase tracking-wider text-[#2b2614]">{solution}</span>,
                          })
                        : t("lostLineHidden")}
                  </p>
                  {gameStatus === "won" && user && (
                    <p className="mt-1 font-hand text-[14px] font-bold text-accent">{t("saved")}</p>
                  )}
                </div>
              </div>
              <button
                onClick={handleRestart}
                className="btn-ink h-10 min-h-10 gap-2 px-6 text-[14px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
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
                {t("newWord")}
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
          subtitle={t("loginSubtitle")}
        />
      )}

      {/* ── Help Text ─────────────────────────────────────────── */}
      <div className="flex items-center justify-center gap-4 text-xs text-foreground-muted">
        <div className="flex items-center gap-1.5">
          <div className="w-4 h-4 rounded bg-emerald-500" />
          <span>{t("legend.correct")}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-4 h-4 rounded bg-amber-500" />
          <span>{t("legend.present")}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-4 h-4 rounded bg-slate-500" />
          <span>{t("legend.absent")}</span>
        </div>
      </div>
    </div>
  );
}
