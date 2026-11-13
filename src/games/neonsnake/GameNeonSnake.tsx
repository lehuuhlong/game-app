"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useSnakeEngine, CANVAS_SIZE } from "./useSnakeEngine";
import { LoginModal } from "@/components/auth/LoginModal";
import { useAuth } from "@/components/auth";
import { useGameSession } from "@/hooks/useGameSession";
import { NeonSnakeIcon } from "@/components/landing/GameIcons";

export function GameNeonSnake() {
  const { user, refreshUser } = useAuth();
  const { startSession, ensureSessionToken, getElapsedDuration } =
    useGameSession("neonsnake");

  const {
    canvasRef,
    gameState,
    startGame,
    pauseGame,
    resetGame,
    changeDirection,
    isMuted,
    toggleMute,
    isShaking,
    floatingScores,
  } = useSnakeEngine();

  const [showLogin, setShowLogin] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const [canvasScale, setCanvasScale] = useState(1);
  const scoreSavedRef = useRef(false);
  const wasPlayingRef = useRef(false);

  // Initialize game session on mount
  useEffect(() => {
    startSession(user?.id, user?.username);
  }, [startSession, user?.id, user?.username]);

  // Auto-renew session when starting a run
  useEffect(() => {
    if (gameState.status === "PLAYING" && !wasPlayingRef.current) {
      startSession(user?.id, user?.username, true);
      scoreSavedRef.current = false;
    }
    wasPlayingRef.current = gameState.status === "PLAYING";
  }, [gameState.status, startSession, user?.id, user?.username]);

  // Responsive canvas scale for small screens
  useEffect(() => {
    function handleResize() {
      if (!containerRef.current) return;
      const containerW = containerRef.current.clientWidth;
      const targetSize = CANVAS_SIZE;
      const scale = Math.min(1, Math.max(0.5, (containerW - 24) / targetSize));
      setCanvasScale(scale);
    }
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Show login modal prompt on Game Over if guest
  useEffect(() => {
    if (gameState.status === "GAME_OVER" && !user && gameState.score >= 50) {
      const t = setTimeout(() => setShowLogin(true), 600);
      return () => clearTimeout(t);
    }
  }, [gameState.status, gameState.score, user]);

  // Save score & match history on Game Over
  useEffect(() => {
    if (gameState.status !== "GAME_OVER") {
      scoreSavedRef.current = false;
      return;
    }
    if (scoreSavedRef.current) return;
    scoreSavedRef.current = true;

    (async () => {
      try {
        const sessionToken = await ensureSessionToken(user?.id, user?.username);
        const elapsed = getElapsedDuration();

        // 1. Record Match History
        fetch("/api/matches", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            gameType: "neonsnake",
            sessionToken,
            players: [
              {
                userId: user?.id,
                username: user ? user.username : "Guest",
                score: gameState.score,
                result: gameState.score >= 200 ? "win" : "loss",
              },
            ],
            duration: elapsed,
            gameData: {
              score: gameState.score,
              speed: gameState.speed,
              length: gameState.length,
              cellsAbsorbed: gameState.foodEaten,
              reason: gameState.gameOverReason,
            },
          }),
        }).catch((err) => console.error("Failed to save Neon Snake match:", err));

        // 2. Save high score to user profile if logged in
        if (!user) return;

        fetch(`/api/users/${user.id}/score`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            game: "neonsnake",
            score: gameState.score,
            sessionToken,
            duration: elapsed,
          }),
        })
          .then((r) => r.json())
          .then((d) => {
            if (d.bestScoreNeonSnake !== undefined) {
              refreshUser({ bestScoreNeonSnake: d.bestScoreNeonSnake });
            }
          })
          .catch((err) => console.error("Failed to update Neon Snake score:", err));
      } catch (err) {
        console.error("Match session save error:", err);
      }
    })();
  }, [
    gameState.status,
    gameState.score,
    gameState.speed,
    gameState.length,
    gameState.foodEaten,
    gameState.gameOverReason,
    user,
    refreshUser,
    ensureSessionToken,
    getElapsedDuration,
  ]);

  const displayHighScore = user
    ? Math.max(user.bestScoreNeonSnake || 0, gameState.highScore)
    : gameState.highScore;

  return (
    <>
      {showLogin && (
        <LoginModal
          title="Save your score!"
          subtitle={`You scored ${gameState.score} in Neon Snake! Sign in to save your score to the leaderboard.`}
          onSuccess={() => setShowLogin(false)}
          onClose={() => setShowLogin(false)}
        />
      )}

      <div className="flex flex-col items-center gap-5 w-full max-w-xl mx-auto select-none">
        {/* ── Top Header ────────────────────────────────────────────────────── */}
        <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shadow-xs">
              <NeonSnakeIcon size={24} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
                  Neon Snake
                </h1>
                <span className="px-2 py-0.5 text-[10px] font-mono font-bold tracking-wider uppercase rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
                  Cyber Arcade
                </span>
              </div>
              <p className="text-xs text-foreground-secondary mt-0.5">
                Absorb glowing energy cells across the 20×20 cyber grid.
              </p>
            </div>
          </div>

          {/* Controls & Sound Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleMute}
              aria-label={isMuted ? "Unmute Audio" : "Mute Audio"}
              className={`p-2 rounded-xl border transition-all active:scale-95 cursor-pointer ${
                isMuted
                  ? "bg-surface border-border text-foreground-muted hover:text-foreground"
                  : "bg-cyan-500/10 border-cyan-500/40 text-cyan-400 shadow-xs"
              }`}
            >
              {isMuted ? (
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <line x1="23" y1="9" x2="17" y2="15" />
                  <line x1="17" y1="9" x2="23" y2="15" />
                </svg>
              ) : (
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                  <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                </svg>
              )}
            </button>

            {gameState.status === "PLAYING" || gameState.status === "PAUSED" ? (
              <button
                type="button"
                onClick={pauseGame}
                aria-label={gameState.status === "PAUSED" ? "Resume" : "Pause"}
                className="px-3 py-1.5 rounded-xl border border-border bg-surface hover:bg-surface-hover text-foreground-secondary text-xs font-semibold flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer shadow-xs"
              >
                {gameState.status === "PAUSED" ? (
                  <>
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                    >
                      <polygon points="5 3 19 12 5 21 5 3" />
                    </svg>
                    <span>Resume</span>
                  </>
                ) : (
                  <>
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                    >
                      <rect x="6" y="4" width="4" height="16" rx="1" />
                      <rect x="14" y="4" width="4" height="16" rx="1" />
                    </svg>
                    <span>Pause</span>
                  </>
                )}
              </button>
            ) : null}
          </div>
        </div>

        {/* ── Scoreboard Row ────────────────────────────────────────────────── */}
        <div className="w-full grid grid-cols-3 gap-3">
          <div className="flex flex-col items-center rounded-xl border border-border bg-surface px-4 py-2.5 shadow-xs">
            <span className="text-[10px] uppercase tracking-wider text-foreground-muted font-semibold">
              Score
            </span>
            <span className="text-xl font-mono font-bold text-foreground tabular-nums">
              {gameState.score}
            </span>
          </div>

          <div className="flex flex-col items-center rounded-xl border border-border bg-surface px-4 py-2.5 shadow-xs">
            <span className="text-[10px] uppercase tracking-wider text-foreground-muted font-semibold">
              Best
            </span>
            <span
              className="text-xl font-mono font-bold text-accent tabular-nums"
              suppressHydrationWarning
            >
              {displayHighScore}
            </span>
          </div>

          <div className="flex flex-col items-center rounded-xl border border-border bg-surface px-4 py-2.5 shadow-xs">
            <span className="text-[10px] uppercase tracking-wider text-foreground-muted font-semibold">
              Length
            </span>
            <span className="text-xl font-mono font-bold text-cyan-400 tabular-nums">
              {gameState.length}
            </span>
          </div>
        </div>

        {/* ── Controls Hint Row ────────────────────────────────────────────── */}
        <div className="w-full flex items-center justify-between text-xs text-foreground-muted">
          <div className="flex flex-wrap items-center gap-1.5">
            <kbd className="px-1.5 py-0.5 rounded border border-border bg-surface text-foreground-secondary font-mono text-[10px]">
              W A S D
            </kbd>
            <span>/</span>
            <kbd className="px-1.5 py-0.5 rounded border border-border bg-surface text-foreground-secondary font-mono text-[10px]">
              ↑ ↓ ← →
            </kbd>
            <span>to steer</span>
            <span className="mx-1 text-border">|</span>
            <kbd className="px-1.5 py-0.5 rounded border border-border bg-surface text-foreground-secondary font-mono text-[10px]">
              Space
            </kbd>
            <span>pause</span>
            <span className="mx-1 text-border">|</span>
            <kbd className="px-1.5 py-0.5 rounded border border-border bg-surface text-foreground-secondary font-mono text-[10px]">
              M
            </kbd>
            <span>mute</span>
          </div>
        </div>

        {/* ── Canvas Viewport Container ─────────────────────────────────────── */}
        <div
          ref={containerRef}
          className="w-full flex justify-center items-center relative"
        >
          <div
            className={`relative rounded-2xl border border-cyan-500/30 bg-[#050a18] overflow-hidden shadow-xl transition-transform ${
              isShaking ? "animate-[shake_0.25s_ease-in-out]" : ""
            }`}
            style={{
              width: CANVAS_SIZE * canvasScale,
              height: CANVAS_SIZE * canvasScale,
            }}
          >
            {/* 500x500 Hardware Canvas */}
            <canvas
              ref={canvasRef}
              width={CANVAS_SIZE}
              height={CANVAS_SIZE}
              className="block w-full h-full cursor-pointer"
              onClick={() => {
                if (gameState.status === "IDLE" || gameState.status === "GAME_OVER") {
                  startGame();
                }
              }}
            />

            {/* Floating Score Indicators */}
            <AnimatePresence>
              {floatingScores.map((item) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 1, y: 0, scale: 0.8 }}
                  animate={{ opacity: 0, y: -24, scale: 1.2 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.6, ease: "easeOut" }}
                  style={{
                    position: "absolute",
                    left: item.x * canvasScale,
                    top: item.y * canvasScale,
                    pointerEvents: "none",
                  }}
                  className="font-mono font-black text-sm text-cyan-300 drop-shadow-md select-none"
                >
                  {item.text}
                </motion.div>
              ))}
            </AnimatePresence>

            {/* ── Overlay: Start Game (IDLE) ───────────────────────────────── */}
            {gameState.status === "IDLE" && (
              <div className="absolute inset-0 bg-[#050a18]/90 backdrop-blur-[2px] flex flex-col items-center justify-center p-6 text-center z-10">
                <div className="w-14 h-14 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 mb-3 shadow-md">
                  <NeonSnakeIcon size={32} />
                </div>
                <h2 className="text-2xl font-black text-foreground tracking-tight mb-1">
                  Ready to Glide?
                </h2>
                <p className="text-xs text-foreground-secondary max-w-[280px] mb-5 leading-relaxed">
                  Guide your neon serpent through the cyber grid. Absorb glowing energy cells without colliding into the perimeter or your own trail.
                </p>
                <button
                  type="button"
                  onClick={startGame}
                  className="px-6 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white font-bold text-sm tracking-wide shadow-md transition-all active:scale-95 cursor-pointer flex items-center gap-2"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                    <polygon points="5 3 19 12 5 21 5 3" />
                  </svg>
                  Start Run
                </button>
              </div>
            )}

            {/* ── Overlay: Paused ─────────────────────────────────────────── */}
            {gameState.status === "PAUSED" && (
              <div className="absolute inset-0 bg-[#050a18]/85 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center z-10">
                <span className="text-[10px] font-mono uppercase tracking-widest text-cyan-400 mb-1">
                  System Paused
                </span>
                <h2 className="text-2xl font-black text-foreground mb-4">
                  Run Suspended
                </h2>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={pauseGame}
                    className="px-5 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white font-bold text-xs shadow-md transition-all active:scale-95 cursor-pointer flex items-center gap-1.5"
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                      <polygon points="5 3 19 12 5 21 5 3" />
                    </svg>
                    Resume
                  </button>
                  <button
                    type="button"
                    onClick={resetGame}
                    className="px-4 py-2 rounded-xl border border-border bg-surface hover:bg-surface-hover text-foreground-secondary font-semibold text-xs transition-all active:scale-95 cursor-pointer"
                  >
                    Quit
                  </button>
                </div>
              </div>
            )}

            {/* ── Overlay: Game Over ───────────────────────────────────────── */}
            {gameState.status === "GAME_OVER" && (
              <div className="absolute inset-0 bg-[#050a18]/92 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center z-10 animate-in fade-in duration-200">
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-rose-500 mb-1">
                  {gameState.gameOverReason === "WALL_COLLISION"
                    ? "Perimeter Boundary Impact"
                    : gameState.gameOverReason === "SELF_COLLISION"
                    ? "Self-Trajectory Collision"
                    : gameState.gameOverReason === "VICTORY"
                    ? "Cyberspace Mastered — Victory!"
                    : "Signal Lost"}
                </span>

                <h2 className="text-2xl font-black text-foreground mb-3">
                  Game Over
                </h2>

                <div className="grid grid-cols-3 gap-2.5 w-full max-w-[280px] mb-5">
                  <div className="flex flex-col items-center p-2 rounded-xl border border-border bg-surface">
                    <span className="text-[9px] uppercase text-foreground-muted font-semibold">
                      Score
                    </span>
                    <span className="text-lg font-mono font-bold text-foreground">
                      {gameState.score}
                    </span>
                  </div>
                  <div className="flex flex-col items-center p-2 rounded-xl border border-border bg-surface">
                    <span className="text-[9px] uppercase text-foreground-muted font-semibold">
                      Best
                    </span>
                    <span className="text-lg font-mono font-bold text-accent">
                      {displayHighScore}
                    </span>
                  </div>
                  <div className="flex flex-col items-center p-2 rounded-xl border border-border bg-surface">
                    <span className="text-[9px] uppercase text-foreground-muted font-semibold">
                      Length
                    </span>
                    <span className="text-lg font-mono font-bold text-cyan-400">
                      {gameState.length}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={startGame}
                  className="px-6 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white font-bold text-sm tracking-wide shadow-md transition-all active:scale-95 flex items-center gap-2 cursor-pointer"
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  >
                    <polyline points="1 4 1 10 7 10" />
                    <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
                  </svg>
                  Play Again
                </button>
              </div>
            )}
          </div>
        </div>

        {/* ── Mobile/Touch D-Pad Controls ──────────────────────────────────── */}
        <div className="w-full flex flex-col items-center sm:hidden mt-2">
          <div className="grid grid-cols-3 gap-2 w-48">
            <div />
            <button
              type="button"
              onClick={() => changeDirection("UP")}
              aria-label="Move Up"
              className="h-11 flex items-center justify-center rounded-xl bg-surface border border-border text-foreground-secondary active:bg-surface-hover hover:border-accent/40 transition-colors shadow-xs cursor-pointer"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="18 15 12 9 6 15" />
              </svg>
            </button>
            <div />

            <button
              type="button"
              onClick={() => changeDirection("LEFT")}
              aria-label="Move Left"
              className="h-11 flex items-center justify-center rounded-xl bg-surface border border-border text-foreground-secondary active:bg-surface-hover hover:border-accent/40 transition-colors shadow-xs cursor-pointer"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>

            <div />

            <button
              type="button"
              onClick={() => changeDirection("RIGHT")}
              aria-label="Move Right"
              className="h-11 flex items-center justify-center rounded-xl bg-surface border border-border text-foreground-secondary active:bg-surface-hover hover:border-accent/40 transition-colors shadow-xs cursor-pointer"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>

            <div />
            <button
              type="button"
              onClick={() => changeDirection("DOWN")}
              aria-label="Move Down"
              className="h-11 flex items-center justify-center rounded-xl bg-surface border border-border text-foreground-secondary active:bg-surface-hover hover:border-accent/40 transition-colors shadow-xs cursor-pointer"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>
            <div />
          </div>
        </div>
      </div>
    </>
  );
}
