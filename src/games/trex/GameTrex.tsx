"use client";

import { useEffect, useRef, useState } from "react";
import { useTrexEngine } from "./useTrexEngine";
import { LoginModal } from "@/components/auth/LoginModal";
import { useAuth } from "@/components/auth";
import { useGameSession } from "@/hooks/useGameSession";
import { ContinueOffer, useContinue } from "@/components/progress";
import { useTranslations } from "next-intl";

export function GameTrex() {
  const t = useTranslations("play.trex");
  const tc = useTranslations("play.common");
  const { canvasRef, gameState, startGame, revive, handleTouch, config } =
    useTrexEngine();
  const { user, refreshUser } = useAuth();
  const { startSession, getSessionToken, ensureSessionToken, getElapsedDuration } = useGameSession("trex");
  const cont = useContinue("trex", Boolean(user));
  const revivingRef = useRef(false);
  /** The run is over for good: no continue pending (declined, timed out or unavailable). */
  const runEnded = gameState.isGameOver && cont.settled;

  const scoreSavedRef = useRef(false);
  const [showLogin, setShowLogin] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const wasPlayingRef = useRef(false);

  useEffect(() => {
    startSession(user?.id, user?.username);
  }, [startSession, user?.id, user?.username]);

  // ── Auto-renew session on game start/restart (Space, ↑, tap canvas, or restart button) ──
  useEffect(() => {
    if (gameState.isPlaying && !wasPlayingRef.current) {
      // A coin continue resumes the same run: keep its session (and elapsed time).
      if (revivingRef.current) revivingRef.current = false;
      else startSession(user?.id, user?.username, true);
    }
    wasPlayingRef.current = gameState.isPlaying;
  }, [gameState.isPlaying, startSession, user?.id, user?.username]);

  // ── Responsive canvas sizing ────────────────────────────────────
  const [canvasScale, setCanvasScale] = useState(1);

  useEffect(() => {
    function handleResize() {
      if (!containerRef.current) return;
      const containerW = containerRef.current.clientWidth;
      const scale = Math.min(1, containerW / config.canvasWidth);
      setCanvasScale(scale);
    }
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [config.canvasWidth]);

  // ── Login prompt on game over if not logged in ──────────────────
  useEffect(() => {
    if (gameState.isGameOver && !user) {
      const t = setTimeout(() => setShowLogin(true), 600);
      return () => clearTimeout(t);
    }
  }, [gameState.isGameOver, user]);

  // ── Offer a coin continue before the run is final ───────────────
  useEffect(() => {
    if (!gameState.isGameOver) {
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
        revive();
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameState.isGameOver]);

  // ── Save score and match history once the run is final ──────────
  useEffect(() => {
    if (!gameState.isGameOver) {
      scoreSavedRef.current = false;
      return;
    }
    if (!runEnded) return;
    if (scoreSavedRef.current) return;
    scoreSavedRef.current = true;

    (async () => {
      // Record match history
      const sessionToken = await ensureSessionToken(user?.id, user?.username);
      const elapsed = getElapsedDuration();
      fetch("/api/matches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gameType: "trex",
          sessionToken,
          players: [
            {
              userId: user?.id,
              username: user ? user.username : "Guest",
              score: gameState.score,
              result: gameState.score >= 500 ? "win" : "loss",
            },
          ],
          duration: elapsed,
          gameData: { score: gameState.score },
        }),
      }).catch((err) => console.error("Failed to save T-Rex match:", err));

      if (!user) return;

      fetch(`/api/users/${user.id}/score`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          game: "trex",
          score: gameState.score,
          sessionToken,
          duration: elapsed,
        }),
      })
        .then((r) => r.json())
        .then((d) => {
          if (d.bestScoreTrex !== undefined) {
            refreshUser({ bestScoreTrex: d.bestScoreTrex });
          }
        })
        .catch((err) => console.error("Failed to save T-Rex score:", err));
    })();
  }, [gameState.isGameOver, runEnded, gameState.score, user, refreshUser, ensureSessionToken, getElapsedDuration]);

  const displayHighScore = user
    ? Math.max(user.bestScoreTrex || 0, gameState.highScore)
    : gameState.highScore;
  // A phone-sized canvas leaves too little room under its prompt for a full-height button;
  // tapping the canvas starts the run there too.
  const overlayButtonSize = canvasScale < 0.6 ? 'h-8 min-h-8 px-3.5 text-[13px]' : 'h-11 px-5 text-[14px]';

  return (
    <>
      <ContinueOffer controller={cont} />
      {showLogin && (
        <LoginModal
          title={tc("saveTitle")}
          subtitle={tc("saveSubtitle", { score: gameState.score })}
          onSuccess={() => setShowLogin(false)}
          onClose={() => setShowLogin(false)}
        />
      )}

      <div className="flex flex-col items-center gap-6">
        {/* ── Header ──────────────────────────────────────────────── */}
        <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h1 className="font-hand text-[clamp(2rem,4.4vw,2.75rem)] font-bold leading-tight tracking-[-0.005em] text-accent">
              T-Rex Runner
            </h1>
            <p className="text-sm text-foreground-secondary mt-0.5">
              {t.rich("tagline", { b: (c) => <span className="font-bold text-foreground">{c}</span> })}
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
              <span className="font-mono text-lg font-bold text-accent tabular-nums" suppressHydrationWarning>
                {displayHighScore}
              </span>
            </div>
          </div>
        </div>

        {/* ── Controls hint ───────────────────────────────────────── */}
        <div className="w-full flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-foreground-muted">
            <kbd className="px-1.5 py-0.5 rounded border border-border bg-surface text-foreground-secondary font-mono text-[10px]">
              {tc("space")}
            </kbd>
            <span>/</span>
            <kbd className="px-1.5 py-0.5 rounded border border-border bg-surface text-foreground-secondary font-mono text-[10px]">
              ↑
            </kbd>
            <span>{t("jump")}</span>
            <span className="mx-1 text-border">|</span>
            <kbd className="px-1.5 py-0.5 rounded border border-border bg-surface text-foreground-secondary font-mono text-[10px]">
              ↓
            </kbd>
            <span>{t("duck")}</span>
          </div>
          <button
            onClick={startGame}
            className="flex items-center gap-2 px-4 py-2 rounded-lg border border-border text-sm font-medium text-foreground-secondary hover:bg-surface-hover hover:text-foreground transition-all hover:-translate-y-0.5"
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

        {/* ── Canvas Container ────────────────────────────────────── */}
        <div
          ref={containerRef}
          className="w-full flex justify-center"
        >
          <div
            className="relative rounded-2xl border border-border bg-white dark:bg-[#f7f7f7] overflow-hidden shadow-md"
            style={{
              width: config.canvasWidth * canvasScale,
              height: config.canvasHeight * canvasScale,
            }}
          >
            <canvas
              ref={canvasRef}
              width={config.canvasWidth}
              height={config.canvasHeight}
              onClick={handleTouch}
              onTouchStart={(e) => {
                e.preventDefault();
                handleTouch();
              }}
              className="block cursor-pointer"
              style={{
                width: config.canvasWidth * canvasScale,
                height: config.canvasHeight * canvasScale,
              }}
            />

            {/* Game-over overlay */}
            {gameState.isGameOver && (
              <div className="absolute inset-0 bg-black/10 backdrop-blur-[2px] rounded-2xl">
                {/* Sits just under the canvas's "Press Space or Tap to restart" line at every scale */}
                <div className="absolute inset-x-0 flex justify-center" style={{ top: Math.round(140 * canvasScale + 6) }}>
                <button
                  onClick={startGame}
                  className={`btn-ink ${overlayButtonSize} focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent`}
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
                    <polyline points="1 4 1 10 7 10" />
                    <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
                  </svg>
                  {tc("playAgain")}
                </button>
                </div>
              </div>
            )}

            {/* Pre-game overlay */}
            {!gameState.isPlaying && !gameState.isGameOver && (
              <div className="absolute inset-0 rounded-2xl">
                {/* Sits just under the canvas's "Press Space or Tap to start" line at every scale */}
                <div className="absolute inset-x-0 flex justify-center" style={{ top: Math.round(132 * canvasScale + 6) }}>
                <button
                  onClick={startGame}
                  className={`btn-ink ${overlayButtonSize} focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent`}
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  >
                    <polygon points="5 3 19 12 5 21 5 3" />
                  </svg>
                  {tc("startGame")}
                </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── Mobile hint ─────────────────────────────────────────── */}
        <p className="sm:hidden text-xs text-foreground-muted text-center">
          {t("tapJump")}
        </p>

        {/* ── Speed indicator ─────────────────────────────────────── */}
        {gameState.isPlaying && (
          <div className="flex items-center gap-2 text-xs text-foreground-muted">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
            </svg>
            <span>{tc("speedUp")}</span>
          </div>
        )}
      </div>
    </>
  );
}
