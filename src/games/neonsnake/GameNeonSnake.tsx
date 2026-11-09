"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useSnakeEngine, CANVAS_SIZE } from "./useSnakeEngine";
import { LoginModal } from "@/components/auth/LoginModal";
import { useAuth } from "@/components/auth";
import { useGameSession } from "@/hooks/useGameSession";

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
    draw,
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

  // Renew session when starting a run
  useEffect(() => {
    if (gameState.status === "PLAYING" && !wasPlayingRef.current) {
      startSession(user?.id, user?.username, true);
      scoreSavedRef.current = false;
    }
    wasPlayingRef.current = gameState.status === "PLAYING";
  }, [gameState.status, startSession, user?.id, user?.username]);

  // Responsive canvas scale
  useEffect(() => {
    function handleResize() {
      if (!containerRef.current) return;
      const containerW = containerRef.current.clientWidth;
      const targetSize = CANVAS_SIZE;
      const scale = Math.min(1, Math.max(0.68, (containerW - 24) / targetSize));
      setCanvasScale(scale);
    }
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Prompt guest to save high score
  useEffect(() => {
    if (gameState.status === "GAME_OVER" && !user && gameState.score >= 50) {
      const t = setTimeout(() => setShowLogin(true), 600);
      return () => clearTimeout(t);
    }
  }, [gameState.status, gameState.score, user]);

  // Record score & match on Game Over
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
              applesEaten: gameState.foodEaten,
              reason: gameState.gameOverReason,
            },
          }),
        }).catch((err) => console.error("Failed to save Snake match:", err));

        // 2. Save high score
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
          .catch((err) => console.error("Failed to update Snake score:", err));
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

  const starCount =
    gameState.score >= 200 ? 3 : gameState.score >= 100 ? 2 : 1;

  return (
    <>
      {showLogin && (
        <LoginModal
          title="Save your score!"
          subtitle={`You scored ${gameState.score} points in Snake! Sign in to save your score to the leaderboard.`}
          onSuccess={() => setShowLogin(false)}
          onClose={() => setShowLogin(false)}
        />
      )}

      <div className="flex flex-col items-center gap-5 w-full max-w-xl mx-auto select-none">
        {/* ── Top Header ────────────────────────────────────────────────────── */}
        <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {/* Apple & Snake Solid Icon */}
            <div className="w-11 h-11 rounded-2xl bg-emerald-600 p-0.5 shadow-md flex items-center justify-center">
              <div className="w-full h-full bg-surface rounded-[14px] flex items-center justify-center">
                <span className="text-xl">🍎</span>
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
                  Classic Snake
                </h1>
                <span className="px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                  Garden Meadow
                </span>
              </div>
              <p className="text-xs text-foreground-secondary mt-0.5">
                Guide the green serpent to munch on crisp red apples!
              </p>
            </div>
          </div>

          {/* Quick Sound & Pause Buttons */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleMute}
              aria-label={isMuted ? "Unmute Audio" : "Mute Audio"}
              className={`p-2 rounded-xl border transition-all active:scale-95 cursor-pointer ${
                isMuted
                  ? "bg-surface border-border text-foreground-muted hover:text-foreground"
                  : "bg-emerald-500/10 border-emerald-500/40 text-emerald-600 dark:text-emerald-400 shadow-xs"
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
                      <rect x="6" y="4" width="4" height="16" />
                      <rect x="14" y="4" width="4" height="16" />
                    </svg>
                    <span>Pause</span>
                  </>
                )}
              </button>
            ) : null}
          </div>
        </div>

        {/* ── Modern Scoreboard HUD (Solid Color Accents) ───────────────────── */}
        <div className="w-full grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {/* Card 1: Apples & Score */}
          <div className="flex flex-col rounded-2xl border border-red-500/25 bg-surface px-3.5 py-2.5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-wider text-red-500 font-bold flex items-center gap-1">
                <span>🍎</span> Score
              </span>
              <span className="text-[10px] font-bold text-foreground-muted">
                {gameState.foodEaten} apples
              </span>
            </div>
            <span className="text-2xl font-black text-foreground tabular-nums mt-0.5">
              {gameState.score}
            </span>
          </div>

          {/* Card 2: Best Record */}
          <div className="flex flex-col rounded-2xl border border-amber-500/25 bg-surface px-3.5 py-2.5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-wider text-amber-500 font-bold flex items-center gap-1">
                <span>🏆</span> Best
              </span>
            </div>
            <span
              className="text-2xl font-black text-amber-500 tabular-nums mt-0.5"
              suppressHydrationWarning
            >
              {displayHighScore}
            </span>
          </div>

          {/* Card 3: Speed Level */}
          <div className="flex flex-col rounded-2xl border border-emerald-500/25 bg-surface px-3.5 py-2.5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-wider text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                <span>⚡</span> Speed
              </span>
              <span className="text-[10px] font-mono font-bold text-foreground-muted">
                {gameState.speed}ms
              </span>
            </div>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xl font-black text-foreground tabular-nums">
                Tier {gameState.level}
              </span>
              <div className="flex-1 h-1.5 rounded-full bg-border overflow-hidden">
                <div
                  className="h-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${Math.min(100, gameState.level * 10)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Card 4: Length */}
          <div className="flex flex-col rounded-2xl border border-emerald-600/25 bg-surface px-3.5 py-2.5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-wider text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                <span>🐍</span> Length
              </span>
            </div>
            <span className="text-2xl font-black text-foreground tabular-nums mt-0.5">
              {gameState.length}{" "}
              <span className="text-xs font-semibold text-foreground-muted">
                segments
              </span>
            </span>
          </div>
        </div>

        {/* ── Screen Shake Animated Canvas Viewport (Solid Frame) ───────────── */}
        <motion.div
          animate={
            isShaking
              ? {
                  x: [-5, 5, -3, 3, -1, 1, 0],
                  y: [3, -3, 2, -2, 1, -1, 0],
                }
              : { x: 0, y: 0 }
          }
          transition={{ duration: 0.35, ease: "easeInOut" }}
          ref={containerRef}
          className="w-full flex justify-center items-center relative"
        >
          {/* Garden Fence Solid Frame */}
          <div
            className="relative rounded-3xl p-1 bg-emerald-700/60 dark:bg-emerald-900/60 border-2 border-emerald-600/50 shadow-xl overflow-hidden"
            style={{
              width: CANVAS_SIZE * canvasScale + 8,
              height: CANVAS_SIZE * canvasScale + 8,
            }}
          >
            <div
              className="relative w-full h-full rounded-[22px] overflow-hidden bg-background"
              style={{
                width: CANVAS_SIZE * canvasScale,
                height: CANVAS_SIZE * canvasScale,
              }}
            >
              {/* 400x400 Canvas */}
              <canvas
                ref={canvasRef}
                width={CANVAS_SIZE}
                height={CANVAS_SIZE}
                className="block w-full h-full cursor-pointer"
                onClick={() => {
                  if (
                    gameState.status === "IDLE" ||
                    gameState.status === "GAME_OVER"
                  ) {
                    startGame();
                  }
                }}
              />

              {/* ── Floating Score Popups ───────────────────────────────────── */}
              <AnimatePresence>
                {floatingScores.map((score) => {
                  const displayX =
                    (score.x / CANVAS_SIZE) * (CANVAS_SIZE * canvasScale);
                  const displayY =
                    (score.y / CANVAS_SIZE) * (CANVAS_SIZE * canvasScale);

                  return (
                    <motion.div
                      key={score.id}
                      initial={{ opacity: 1, scale: 0.7, y: 0 }}
                      animate={{ opacity: 0, scale: 1.25, y: -26 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.75, ease: "easeOut" }}
                      className="absolute pointer-events-none font-black text-sm drop-shadow-md z-20"
                      style={{
                        left: displayX,
                        top: displayY,
                        transform: "translate(-50%, -50%)",
                        color: score.color || "#ef4444",
                      }}
                    >
                      {score.text}
                    </motion.div>
                  );
                })}
              </AnimatePresence>

              {/* ── Overlay: Start Game (IDLE) ───────────────────────────────── */}
              {gameState.status === "IDLE" && (
                <div className="absolute inset-0 bg-background/85 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center z-30 animate-in fade-in duration-200">
                  <div className="w-16 h-16 rounded-2xl bg-emerald-600 p-0.5 mb-3 shadow-md flex items-center justify-center">
                    <div className="w-full h-full bg-surface rounded-[14px] flex items-center justify-center">
                      <span className="text-3xl">🍎</span>
                    </div>
                  </div>

                  <h2 className="text-2xl font-black text-foreground tracking-tight mb-1">
                    Ready to Slither?
                  </h2>
                  <p className="text-xs text-foreground-secondary max-w-[260px] mb-5 leading-relaxed">
                    Eat ripe red apples to grow longer. Don&apos;t bump into the perimeter fence or your own tail!
                  </p>

                  <button
                    type="button"
                    onClick={startGame}
                    className="px-7 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm tracking-wide shadow-md transition-all hover:-translate-y-0.5 active:scale-95 cursor-pointer flex items-center gap-2"
                  >
                    <span>PLAY NOW</span>
                    <kbd className="px-1.5 py-0.5 text-[10px] font-mono rounded bg-white/20 text-white font-bold">
                      SPACE
                    </kbd>
                  </button>
                </div>
              )}

              {/* ── Overlay: Paused ─────────────────────────────────────────── */}
              {gameState.status === "PAUSED" && (
                <div className="absolute inset-0 bg-background/85 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center z-30 animate-in fade-in duration-150">
                  <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-500 flex items-center justify-center mb-3 text-xl">
                    ⏸
                  </div>
                  <h2 className="text-2xl font-black text-foreground mb-1">
                    Game Paused
                  </h2>
                  <p className="text-xs text-foreground-secondary mb-5">
                    Take a breath and continue when ready.
                  </p>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={pauseGame}
                      className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs tracking-wide shadow-md transition-all active:scale-95 cursor-pointer"
                    >
                      Resume [Space]
                    </button>
                    <button
                      type="button"
                      onClick={resetGame}
                      className="px-4 py-2.5 rounded-xl border border-border bg-surface hover:bg-surface-hover text-foreground-secondary font-semibold text-xs transition-all active:scale-95 cursor-pointer"
                    >
                      Restart
                    </button>
                  </div>
                </div>
              )}

              {/* ── Overlay: Game Over ───────────────────────────────────────── */}
              {gameState.status === "GAME_OVER" && (
                <div className="absolute inset-0 bg-background/95 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center z-30 animate-in fade-in duration-200">
                  <div className="px-3 py-1 rounded-full bg-red-500/10 border border-red-500/30 text-red-500 font-bold text-[11px] uppercase tracking-wider mb-2">
                    {gameState.gameOverReason === "WALL_COLLISION"
                      ? "Hit the Fence"
                      : gameState.gameOverReason === "SELF_COLLISION"
                      ? "Bit Own Tail"
                      : gameState.gameOverReason === "VICTORY"
                      ? "Garden Champion — Victory!"
                      : "Game Over"}
                  </div>

                  <h2 className="text-3xl font-black text-foreground mb-1.5">
                    Game Over
                  </h2>

                  {/* Star Rating */}
                  <div className="flex items-center gap-1 mb-3.5">
                    {[1, 2, 3].map((star) => (
                      <span
                        key={star}
                        className={`text-lg transition-transform ${
                          star <= starCount
                            ? "text-amber-400 drop-shadow-sm"
                            : "text-foreground-muted/30"
                        }`}
                      >
                        ★
                      </span>
                    ))}
                  </div>

                  {/* Summary Grid */}
                  <div className="grid grid-cols-2 gap-2.5 w-full max-w-[260px] mb-5">
                    <div className="flex flex-col items-center p-2 rounded-xl border border-border bg-surface">
                      <span className="text-[9px] uppercase tracking-wider text-foreground-muted font-bold">
                        Score
                      </span>
                      <span className="text-xl font-black text-foreground tabular-nums">
                        {gameState.score}
                      </span>
                    </div>

                    <div className="flex flex-col items-center p-2 rounded-xl border border-border bg-surface">
                      <span className="text-[9px] uppercase tracking-wider text-foreground-muted font-bold">
                        Best
                      </span>
                      <span className="text-xl font-black text-amber-500 tabular-nums">
                        {displayHighScore}
                      </span>
                    </div>

                    <div className="flex flex-col items-center p-2 rounded-xl border border-border bg-surface">
                      <span className="text-[9px] uppercase tracking-wider text-foreground-muted font-bold">
                        Apples Eaten
                      </span>
                      <span className="text-sm font-bold text-red-500 tabular-nums">
                        {gameState.foodEaten} 🍎
                      </span>
                    </div>

                    <div className="flex flex-col items-center p-2 rounded-xl border border-border bg-surface">
                      <span className="text-[9px] uppercase tracking-wider text-foreground-muted font-bold">
                        Snake Length
                      </span>
                      <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                        {gameState.length} cells
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={startGame}
                    className="px-7 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm tracking-wide shadow-md transition-all hover:-translate-y-0.5 active:scale-95 flex items-center gap-2 cursor-pointer"
                  >
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    >
                      <polyline points="1 4 1 10 7 10" />
                      <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
                    </svg>
                    <span>PLAY AGAIN</span>
                    <kbd className="px-1.5 py-0.5 text-[10px] font-mono rounded bg-white/20 text-white font-bold">
                      SPACE
                    </kbd>
                  </button>
                </div>
              )}
            </div>
          </div>
        </motion.div>

        {/* ── Desktop Controls Hint ────────────────────────────────────────── */}
        <div className="w-full hidden sm:flex items-center justify-between text-xs text-foreground-muted px-1">
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-foreground-secondary">Slither:</span>
            <kbd className="px-1.5 py-0.5 rounded border border-border bg-surface text-foreground-secondary font-mono text-[10px] shadow-xs">
              W
            </kbd>
            <kbd className="px-1.5 py-0.5 rounded border border-border bg-surface text-foreground-secondary font-mono text-[10px] shadow-xs">
              A
            </kbd>
            <kbd className="px-1.5 py-0.5 rounded border border-border bg-surface text-foreground-secondary font-mono text-[10px] shadow-xs">
              S
            </kbd>
            <kbd className="px-1.5 py-0.5 rounded border border-border bg-surface text-foreground-secondary font-mono text-[10px] shadow-xs">
              D
            </kbd>
            <span className="text-foreground-muted">or</span>
            <kbd className="px-1.5 py-0.5 rounded border border-border bg-surface text-foreground-secondary font-mono text-[10px] shadow-xs">
              ↑
            </kbd>
            <kbd className="px-1.5 py-0.5 rounded border border-border bg-surface text-foreground-secondary font-mono text-[10px] shadow-xs">
              ↓
            </kbd>
            <kbd className="px-1.5 py-0.5 rounded border border-border bg-surface text-foreground-secondary font-mono text-[10px] shadow-xs">
              ←
            </kbd>
            <kbd className="px-1.5 py-0.5 rounded border border-border bg-surface text-foreground-secondary font-mono text-[10px] shadow-xs">
              →
            </kbd>
          </div>

          <div className="flex items-center gap-2">
            <kbd className="px-1.5 py-0.5 rounded border border-border bg-surface text-foreground-secondary font-mono text-[10px] shadow-xs">
              SPACE
            </kbd>
            <span>Play/Pause</span>
            <span className="text-border">|</span>
            <kbd className="px-1.5 py-0.5 rounded border border-border bg-surface text-foreground-secondary font-mono text-[10px] shadow-xs">
              M
            </kbd>
            <span>Mute</span>
          </div>
        </div>

        {/* ── Mobile Touch D-Pad ───────────────────────────────────────────── */}
        <div className="w-full flex flex-col items-center sm:hidden mt-1">
          <div className="grid grid-cols-3 gap-2 w-52">
            <div />
            <button
              type="button"
              onClick={() => changeDirection("UP")}
              aria-label="Move Up"
              className="h-12 flex items-center justify-center rounded-2xl bg-surface border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 active:bg-emerald-500/20 active:scale-95 transition-all shadow-md touch-manipulation cursor-pointer"
            >
              <svg
                width="22"
                height="22"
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
              className="h-12 flex items-center justify-center rounded-2xl bg-surface border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 active:bg-emerald-500/20 active:scale-95 transition-all shadow-md touch-manipulation cursor-pointer"
            >
              <svg
                width="22"
                height="22"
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

            <button
              type="button"
              onClick={pauseGame}
              aria-label="Pause or Resume"
              className="h-12 flex items-center justify-center rounded-2xl bg-surface border border-border text-foreground-muted active:bg-surface-hover active:scale-95 transition-all shadow-xs touch-manipulation cursor-pointer"
            >
              <span className="text-[10px] font-black uppercase tracking-wider">
                {gameState.status === "PAUSED" ? "▶" : "❚❚"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => changeDirection("RIGHT")}
              aria-label="Move Right"
              className="h-12 flex items-center justify-center rounded-2xl bg-surface border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 active:bg-emerald-500/20 active:scale-95 transition-all shadow-md touch-manipulation cursor-pointer"
            >
              <svg
                width="22"
                height="22"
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
              className="h-12 flex items-center justify-center rounded-2xl bg-surface border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 active:bg-emerald-500/20 active:scale-95 transition-all shadow-md touch-manipulation cursor-pointer"
            >
              <svg
                width="22"
                height="22"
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
