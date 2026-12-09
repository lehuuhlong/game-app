"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useSnakeEngine, CANVAS_SIZE } from "./useSnakeEngine";
import { LoginModal } from "@/components/auth/LoginModal";
import { useAuth } from "@/components/auth";
import { useGameSession } from "@/hooks/useGameSession";
import { ContinueOffer, useContinue } from "@/components/progress";
import { NeonSnakeIcon } from "@/components/landing/GameIcons";
import { useTranslations } from "next-intl";

export function GameNeonSnake() {
  const t = useTranslations("play.neonsnake");
  const tc = useTranslations("play.common");
  const { user, refreshUser } = useAuth();
  const { startSession, getSessionToken, ensureSessionToken, getElapsedDuration } =
    useGameSession("neonsnake");

  const {
    canvasRef,
    gameState,
    startGame,
    reviveGame,
    pauseGame,
    resetGame,
    changeDirection,
    isMuted,
    toggleMute,
    isShaking,
    floatingScores,
  } = useSnakeEngine();
  const cont = useContinue("neonsnake", Boolean(user));
  const revivingRef = useRef(false);
  const isOver = gameState.status === "GAME_OVER";
  /** The run is over for good: no continue pending (declined, timed out or unavailable). */
  const runEnded = isOver && cont.settled;

  const [showLogin, setShowLogin] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const [canvasScale, setCanvasScale] = useState(1);
  const scoreSavedRef = useRef(false);
  const prevStatusRef = useRef(gameState.status);

  // Initialize game session on mount
  useEffect(() => {
    startSession(user?.id, user?.username);
  }, [startSession, user?.id, user?.username]);

  // Auto-renew session when starting a run
  useEffect(() => {
    const prev = prevStatusRef.current;
    prevStatusRef.current = gameState.status;
    if (gameState.status === "PLAYING" && prev !== "PLAYING") {
      // A coin continue resumes the same run: keep its session (and elapsed time).
      if (revivingRef.current) revivingRef.current = false;
      // Resuming from pause is the same run too; only a start from IDLE/GAME_OVER gets a new token.
      else if (prev !== "PAUSED") startSession(user?.id, user?.username, true);
      if (prev !== "PAUSED") scoreSavedRef.current = false;
    }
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

  // Offer a coin continue before the run is final
  useEffect(() => {
    if (!isOver) {
      cont.reset();
      return;
    }
    if (gameState.score <= 0) {
      cont.decline();
      return;
    }
    void cont.offer({
      score: gameState.score,
      getToken: () => getSessionToken(),
      onRevive: () => {
        revivingRef.current = true;
        reviveGame();
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOver]);

  // Save score & match history once the run is final
  useEffect(() => {
    if (gameState.status !== "GAME_OVER") {
      scoreSavedRef.current = false;
      return;
    }
    if (!runEnded) return;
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
    runEnded,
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
      <ContinueOffer controller={cont} />
      {showLogin && (
        <LoginModal
          title={tc("saveTitle")}
          subtitle={t("loginSubtitle", { score: gameState.score })}
          onSuccess={() => setShowLogin(false)}
          onClose={() => setShowLogin(false)}
        />
      )}

      <div className="flex flex-col items-center gap-6 w-full max-w-xl mx-auto select-none">
        {/* ── Header ──────────────────────────────────────────────── */}
        <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h1 className="font-hand text-[clamp(2rem,4.4vw,2.75rem)] font-bold leading-tight tracking-[-0.005em] text-accent">
              Neon Snake
            </h1>
            <p className="text-sm text-foreground-secondary mt-0.5">
              {t("subtitle")}
            </p>
          </div>

          {/* Scoreboard */}
          <div className="flex items-center gap-3">
            <div className="flex flex-col items-center rounded-[6px] border-[1.5px] border-pen/55 bg-paper/60 px-4 py-1.5 min-w-[80px]">
              <span className="font-hand text-[12px] font-bold uppercase leading-tight tracking-[0.1em] text-pen">
                {tc("score")}
              </span>
              <span className="font-mono text-lg font-bold text-foreground tabular-nums">
                {gameState.score}
              </span>
            </div>
            <div className="flex flex-col items-center rounded-[6px] border-[1.5px] border-pen/55 bg-paper/60 px-4 py-1.5 min-w-[80px]">
              <span className="font-hand text-[12px] font-bold uppercase leading-tight tracking-[0.1em] text-pen">
                {tc("best")}
              </span>
              <span
                className="text-lg font-bold text-accent tabular-nums"
                suppressHydrationWarning
              >
                {displayHighScore}
              </span>
            </div>
          </div>
        </div>

        {/* ── Controls Bar ────────────────────────────────────────── */}
        <div className="w-full flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-foreground-muted flex-wrap">
            <kbd className="px-1.5 py-0.5 rounded border border-border bg-surface text-foreground-secondary font-mono text-[10px]">
              WASD
            </kbd>
            <span>/</span>
            <kbd className="px-1.5 py-0.5 rounded border border-border bg-surface text-foreground-secondary font-mono text-[10px]">
              ↑↓←→
            </kbd>
            <span>{t("steer")}</span>
            <span className="mx-1 text-border">|</span>
            <kbd className="px-1.5 py-0.5 rounded border border-border bg-surface text-foreground-secondary font-mono text-[10px]">
              {tc("space")}
            </kbd>
            <span>{t("pauseHint")}</span>
          </div>

          <div className="flex items-center gap-2">
            {(gameState.status === "PLAYING" || gameState.status === "PAUSED") && (
              <button
                type="button"
                onClick={pauseGame}
                aria-label={gameState.status === "PAUSED" ? t("resume") : t("pause")}
                title={gameState.status === "PAUSED" ? t("resumeKey") : t("pauseKey")}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-surface text-xs font-medium text-foreground-secondary hover:bg-surface-hover hover:text-foreground transition-all cursor-pointer shadow-xs active:scale-95"
              >
                {gameState.status === "PAUSED" ? (
                  <>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                      <polygon points="5 3 19 12 5 21 5 3" />
                    </svg>
                    <span>{t("resume")}</span>
                  </>
                ) : (
                  <>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                      <rect x="6" y="4" width="4" height="16" rx="1" />
                      <rect x="14" y="4" width="4" height="16" rx="1" />
                    </svg>
                    <span>{t("pause")}</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={toggleMute}
              aria-label={isMuted ? t("unmute") : t("mute")}
              title={isMuted ? t("unmuteKey") : t("muteKey")}
              className="p-2 rounded-lg border border-border bg-surface text-foreground-secondary hover:bg-surface-hover hover:text-foreground transition-all cursor-pointer shadow-xs active:scale-95"
            >
              {isMuted ? (
                <svg
                  width="16"
                  height="16"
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
                  width="16"
                  height="16"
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

            <button
              type="button"
              onClick={startGame}
              className="flex items-center gap-2 px-4 py-2 rounded-lg border border-border bg-surface text-sm font-medium text-foreground-secondary hover:bg-surface-hover hover:text-foreground transition-all hover:-translate-y-0.5 cursor-pointer shadow-xs active:scale-95"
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
              {tc("restart")}
            </button>
          </div>
        </div>

        {/* ── Canvas Viewport Container ─────────────────────────────────────── */}
        <div
          ref={containerRef}
          className="w-full flex justify-center items-center relative"
        >
          <div
            data-surface="arena"
            className={`dark screen relative overflow-hidden transition-transform ${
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
              <div className="absolute inset-0 bg-background/90 flex flex-col items-center justify-center p-6 text-center z-10">
                <div className="w-14 h-14 rounded-2xl border border-border bg-surface flex items-center justify-center text-accent mb-3">
                  <NeonSnakeIcon size={32} />
                </div>
                <h2 className="text-2xl font-black text-foreground tracking-tight mb-1">
                  {t("ready")}
                </h2>
                <p className="text-xs text-foreground-secondary max-w-[280px] mb-5 leading-relaxed">
                  {t("intro")}
                </p>
                <button
                  type="button"
                  onClick={startGame}
                  className="px-6 py-2.5 rounded-xl bg-cta hover:bg-cta-hover text-cta-foreground font-bold text-sm tracking-wide shadow-md transition-all active:scale-95 cursor-pointer flex items-center gap-2"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                    <polygon points="5 3 19 12 5 21 5 3" />
                  </svg>
                  {t("start")}
                </button>
              </div>
            )}

            {/* ── Overlay: Paused ─────────────────────────────────────────── */}
            {gameState.status === "PAUSED" && (
              <div className="absolute inset-0 bg-background/85 flex flex-col items-center justify-center p-6 text-center z-10">
                <h2 className="text-2xl font-black text-foreground">
                  {t("suspended")}
                </h2>
                <span className="font-hand text-[13px] font-bold uppercase tracking-[0.12em] text-pen mt-1 mb-4">
                  {t("systemPaused")}
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={pauseGame}
                    className="px-5 py-2 rounded-xl bg-cta hover:bg-cta-hover text-cta-foreground font-bold text-xs shadow-md transition-all active:scale-95 cursor-pointer flex items-center gap-1.5"
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                      <polygon points="5 3 19 12 5 21 5 3" />
                    </svg>
                    {t("resume")}
                  </button>
                  <button
                    type="button"
                    onClick={resetGame}
                    className="px-4 py-2 rounded-xl border border-border bg-surface hover:bg-surface-hover text-foreground-secondary font-semibold text-xs transition-all active:scale-95 cursor-pointer"
                  >
                    {t("quit")}
                  </button>
                </div>
              </div>
            )}

            {/* ── Overlay: Game Over ───────────────────────────────────────── */}
            {gameState.status === "GAME_OVER" && (
              <div className="absolute inset-0 bg-background/92 flex flex-col items-center justify-center p-6 text-center z-10 animate-in fade-in duration-200">
                <span className="font-hand text-[13px] font-bold uppercase tracking-[0.12em] text-pen mb-1">
                  {gameState.gameOverReason === "WALL_COLLISION"
                    ? t("reason.wall")
                    : gameState.gameOverReason === "SELF_COLLISION"
                    ? t("reason.self")
                    : gameState.gameOverReason === "VICTORY"
                    ? t("reason.victory")
                    : t("reason.lost")}
                </span>

                <h2 className="text-2xl font-black text-foreground mb-3">
                  {tc("gameOver")}
                </h2>

                <div className="grid grid-cols-3 gap-2.5 w-full max-w-[280px] mb-5">
                  <div className="flex flex-col items-center p-2 rounded-xl border border-border bg-surface">
                    <span className="text-[9px] uppercase text-foreground-muted font-semibold">
                      {tc("score")}
                    </span>
                    <span className="text-lg font-mono font-bold text-foreground">
                      {gameState.score}
                    </span>
                  </div>
                  <div className="flex flex-col items-center p-2 rounded-xl border border-border bg-surface">
                    <span className="text-[9px] uppercase text-foreground-muted font-semibold">
                      {tc("best")}
                    </span>
                    <span className="text-lg font-mono font-bold text-accent">
                      {displayHighScore}
                    </span>
                  </div>
                  <div className="flex flex-col items-center p-2 rounded-xl border border-border bg-surface">
                    <span className="text-[9px] uppercase text-foreground-muted font-semibold">
                      {t("length")}
                    </span>
                    <span className="text-lg font-mono font-bold text-cyan-400">
                      {gameState.length}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={startGame}
                  className="px-6 py-2.5 rounded-xl bg-cta hover:bg-cta-hover text-cta-foreground font-bold text-sm tracking-wide shadow-md transition-all active:scale-95 flex items-center gap-2 cursor-pointer"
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
                  {tc("playAgain")}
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
              aria-label={t("move.up")}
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
              aria-label={t("move.left")}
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
              aria-label={t("move.right")}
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
              aria-label={t("move.down")}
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
