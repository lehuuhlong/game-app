"use client";

import { useEffect, useRef, useState } from "react";
import { useFlappyBird } from "./useFlappyBird";
import { LoginModal } from "@/components/auth/LoginModal";
import { useAuth } from "@/components/auth";
import { useGameSession } from "@/hooks/useGameSession";
import { ContinueOffer, useContinue } from "@/components/progress";
import { Glyph } from "@/components/notebook/Glyph";

/** Sticky-note colors of the strategy tips, in order. */
const TIP_NOTES = ["var(--sticky)", "var(--sticky-blue)", "var(--sticky-green)"];

export function GameFlappyBird() {
  const { user, refreshUser } = useAuth();
  const { startSession, getSessionToken, ensureSessionToken, getElapsedDuration } = useGameSession("flappybird");
  const {
    canvasRef,
    gameState,
    startGame,
    revive,
    flap,
    config,
    getActionLog,
  } = useFlappyBird(user?.bestScoreFlappy || 0);
  const cont = useContinue("flappybird", Boolean(user));
  const revivingRef = useRef(false);
  /** The run is over for good: no continue pending (declined, timed out or unavailable). */
  const runEnded = gameState.isGameOver && cont.settled;

  const matchSavedRef = useRef(false);
  const userScoreSavedRef = useRef(false);
  const lastScoreRef = useRef(0);
  const [showLogin, setShowLogin] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const wasPlayingRef = useRef(false);

  useEffect(() => {
    startSession(user?.id, user?.username);
  }, [startSession, user?.id, user?.username]);

  // ── Auto-renew session on game start/restart (Space, W, ↑, tap canvas, or restart button) ──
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
      const scale = Math.min(1, (containerW - 8) / config.canvasWidth);
      setCanvasScale(scale);
    }
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [config.canvasWidth]);

  // ── Helper to save score to database ────────────────────────────
  const saveUserScore = async (targetUser: typeof user, finalScore: number) => {
    if (!targetUser || finalScore <= 0) return;
    const currentDbBest = targetUser.bestScoreFlappy || 0;
    // Strictly only update if the new score exceeds the DB best score
    if (finalScore <= currentDbBest) return;

    try {
      const sessionToken = await ensureSessionToken(targetUser.id, targetUser.username);
      const elapsed = getElapsedDuration();
      const actionLog = getActionLog();
      const res = await fetch(`/api/users/${targetUser.id}/score`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          game: "flappybird",
          score: finalScore,
          sessionToken,
          duration: elapsed,
          actionLog,
        }),
      });
      const d = await res.json();
      if (d.bestScoreFlappy !== undefined) {
        refreshUser({ bestScoreFlappy: d.bestScoreFlappy });
        // Also ensure localStorage reflects the updated high score
        if (typeof window !== "undefined") {
          const local = Number.parseInt(localStorage.getItem("flappy-bird-high-score") || "0", 10);
          if (d.bestScoreFlappy > local) {
            localStorage.setItem("flappy-bird-high-score", String(d.bestScoreFlappy));
          }
        }
      }
    } catch (err) {
      console.error("Failed to save Flappy Bird score:", err);
    }
  };

  // ── Login prompt on game over if not logged in ──────────────────
  useEffect(() => {
    if (gameState.isGameOver) {
      lastScoreRef.current = gameState.score;
      if (!user && gameState.score > 0) {
        const t = setTimeout(() => setShowLogin(true), 650);
        return () => clearTimeout(t);
      }
    } else {
      matchSavedRef.current = false;
      userScoreSavedRef.current = false;
    }
  }, [gameState.isGameOver, user, gameState.score]);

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
    if (!runEnded) return;

    const currentScore = gameState.score;

    // Record match history once per game over
    if (!matchSavedRef.current && currentScore > 0) {
      matchSavedRef.current = true;
      (async () => {
        const sessionToken = await ensureSessionToken(user?.id, user?.username);
        const elapsed = getElapsedDuration();
        fetch("/api/matches", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            gameType: "flappybird",
            sessionToken,
            players: [
              {
                userId: user?.id,
                username: user ? user.username : "Guest",
                score: currentScore,
                result: currentScore >= 10 ? "win" : "loss",
              },
            ],
            duration: elapsed,
            gameData: { score: currentScore },
          }),
        }).catch((err) => console.error("Failed to save Flappy Bird match:", err));
      })();
    }

    // Save to user account only if user is logged in AND score exceeds their DB high score
    const userDbBest = user?.bestScoreFlappy || 0;
    if (user && !userScoreSavedRef.current && currentScore > userDbBest && currentScore > 0) {
      userScoreSavedRef.current = true;
      saveUserScore(user, currentScore);
    }
  }, [runEnded, gameState.score, user]);

  const displayHighScore = Math.max(
    user?.bestScoreFlappy || 0,
    gameState.highScore
  );

  // Medal for score milestones
  const getMedalBadge = (score: number) => {
    if (score >= 50) return { name: "Platinum Medal", icon: "gem" as const, color: "text-cyan-400 border-cyan-400/40 bg-cyan-500/10" };
    if (score >= 30) return { name: "Gold Medal", icon: "medal" as const, color: "text-amber-400 border-amber-400/40 bg-amber-500/10" };
    if (score >= 15) return { name: "Silver Medal", icon: "medal" as const, color: "text-slate-300 border-slate-300/40 bg-slate-500/10" };
    if (score >= 5) return { name: "Bronze Medal", icon: "medal" as const, color: "text-amber-600 border-amber-600/40 bg-amber-700/10" };
    return null;
  };

  const currentMedal = getMedalBadge(gameState.score);

  return (
    <>
      <ContinueOffer controller={cont} />
      {showLogin && (
        <LoginModal
          title="Save your score!"
          subtitle={`You scored ${lastScoreRef.current || gameState.score}! Enter a username to save it to the global leaderboard.`}
          onSuccess={() => {
            setShowLogin(false);
          }}
          onClose={() => setShowLogin(false)}
        />
      )}

      <div className="flex flex-col items-center gap-6">
        {/* ── Header ──────────────────────────────────────────────── */}
        <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h1 className="font-hand text-[clamp(2rem,4.4vw,2.75rem)] font-bold leading-tight tracking-[-0.005em] text-accent">
              Flappy Bird
            </h1>
            <p className="text-sm text-foreground-secondary mt-0.5">
              Weave through pipes, master your rhythm, and chase your high score.
            </p>
          </div>

          {/* Scoreboard */}
          <div className="flex items-center gap-3">
            <div className="flex flex-col items-center rounded-[6px] border-[1.5px] border-pen/55 bg-paper/60 px-4 py-1.5 min-w-[80px]">
              <span className="font-hand text-[12px] font-bold uppercase leading-tight tracking-[0.1em] text-pen">
                Score
              </span>
              <span className="font-mono text-lg font-bold text-foreground tabular-nums">
                {gameState.score}
              </span>
            </div>
            <div className="flex flex-col items-center rounded-[6px] border-[1.5px] border-pen/55 bg-paper/60 px-4 py-1.5 min-w-[80px]">
              <span className="font-hand text-[12px] font-bold uppercase leading-tight tracking-[0.1em] text-pen">
                Best
              </span>
              <span className="font-mono text-lg font-bold text-accent tabular-nums" suppressHydrationWarning>
                {displayHighScore}
              </span>
            </div>
          </div>
        </div>

        {/* ── Controls Bar ────────────────────────────────────────── */}
        <div className="w-full flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-foreground-muted">
            <kbd className="px-1.5 py-0.5 rounded border border-border bg-surface text-foreground-secondary font-mono text-[10px]">
              Space
            </kbd>
            <span>/</span>
            <kbd className="px-1.5 py-0.5 rounded border border-border bg-surface text-foreground-secondary font-mono text-[10px]">
              ↑
            </kbd>
            <span>/</span>
            <kbd className="px-1.5 py-0.5 rounded border border-border bg-surface text-foreground-secondary font-mono text-[10px]">
              W
            </kbd>
            <span>flap</span>
            <span className="mx-1 text-border">|</span>
            <span>touch to fly</span>
          </div>

          <button
            type="button"
            onClick={startGame}
            className="flex items-center gap-2 px-4 py-2 rounded-lg border border-border bg-surface text-sm font-medium text-foreground-secondary hover:bg-surface-hover hover:text-foreground transition-all hover:-translate-y-0.5"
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
            Restart
          </button>
        </div>

        {/* ── Canvas Container ────────────────────────────────────── */}
        <div ref={containerRef} className="w-full flex justify-center">
          <div
            className="relative rounded-2xl border border-border bg-slate-950 overflow-hidden shadow-xl"
            style={{
              width: config.canvasWidth * canvasScale,
              height: config.canvasHeight * canvasScale,
            }}
          >
            <canvas
              ref={canvasRef}
              width={config.canvasWidth}
              height={config.canvasHeight}
              onPointerDown={(event) => {
                event.preventDefault();
                flap();
              }}
              className="block cursor-pointer touch-none select-none"
              style={{
                width: config.canvasWidth * canvasScale,
                height: config.canvasHeight * canvasScale,
              }}
              aria-label="Flappy Bird game arena"
            />

            {/* Pre-game Overlay */}
            {!gameState.isPlaying && !gameState.isGameOver && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-slate-950/20 backdrop-blur-[2px] p-6">
                <div className="pointer-events-auto w-full max-w-[300px] rounded-3xl border border-white/20 bg-slate-950/85 p-6 text-center text-white shadow-2xl backdrop-blur-md">
                  <div className="flex justify-center text-amber-300 motion-safe:animate-bounce">
                    <Glyph name="bird" size={48} />
                  </div>
                  <h2 className="mt-2 text-2xl font-black tracking-tight">Ready to Fly?</h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                    Press Space, ↑, or tap anywhere to flap upwards through the pipes.
                  </p>
                  <button
                    type="button"
                    onClick={startGame}
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-cta hover:bg-cta-hover px-5 py-3 text-sm font-black text-cta-foreground shadow-lg transition-all hover:scale-[1.02] active:scale-[0.98]"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                      <polygon points="5 3 19 12 5 21 5 3" />
                    </svg>
                    Start Game
                  </button>
                </div>
              </div>
            )}

            {/* Game Over Overlay */}
            {gameState.isGameOver && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-slate-950/40 backdrop-blur-[3px] p-6">
                <div className="pointer-events-auto w-full max-w-[310px] rounded-3xl border border-white/20 bg-slate-950/90 p-6 text-center text-white shadow-2xl backdrop-blur-md animate-in fade-in zoom-in-95 duration-200">
                  <div className="text-xs font-bold uppercase tracking-[0.24em] text-rose-400">
                    Game Over
                  </div>

                  {gameState.isNewHighScore && (
                    <div className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-400/15 px-3 py-1 text-xs font-black text-amber-300 animate-pulse">
                      <Glyph name="sparkle" size={13} /> New High Score! <Glyph name="sparkle" size={13} />
                    </div>
                  )}

                  <div className="mt-3 text-5xl font-black tracking-tight tabular-nums text-white">
                    {gameState.score}
                  </div>

                  {currentMedal && (
                    <div className={`mt-2 inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold ${currentMedal.color}`}>
                      <Glyph name={currentMedal.icon} size={14} />
                      <span>{currentMedal.name}</span>
                    </div>
                  )}

                  <p className="mt-2 text-xs font-medium text-slate-300">
                    Best: <span className="font-bold text-amber-400 tabular-nums">{displayHighScore}</span>
                  </p>

                  <button
                    type="button"
                    onClick={startGame}
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-cta hover:bg-cta-hover px-5 py-3 text-sm font-black text-cta-foreground shadow-lg transition-all hover:scale-[1.02] active:scale-[0.98]"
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
                    Play Again
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── Mobile hint ─────────────────────────────────────────── */}
        <p className="sm:hidden text-xs text-foreground-muted text-center">
          Tap anywhere on screen to flap
        </p>

        {/* ── Speed indicator ─────────────────────────────────────── */}
        {gameState.isPlaying && (
          <div className="flex items-center gap-2 text-xs text-foreground-muted">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
            </svg>
            <span>Speed increases as you progress</span>
          </div>
        )}

        {/* ── Strategy Guide Tips ──────────────────────────────────── */}
        <div className="grid w-full max-w-[680px] gap-3 sm:grid-cols-3">
          {[
            [
              "01",
              "Timing is Everything",
              "Don't spam taps — let the bird dip slightly to maintain smooth vertical rhythm.",
            ],
            [
              "02",
              "Look Ahead",
              "Focus your eyes on the next pipe opening rather than just staring at the bird.",
            ],
            [
              "03",
              "Dynamic Challenge",
              "Speed accelerates and pipe gaps narrow gradually as your score climbs.",
            ],
          ].map(([number, title, copy], i) => (
            <div
              key={number}
              className="sticky-note relative p-4 pt-5"
              style={{ "--note-color": TIP_NOTES[i % TIP_NOTES.length], "--note-rot": `${i % 2 ? 0.9 : -1.1}deg` } as React.CSSProperties}
            >
              <div className="font-hand text-[22px] font-bold leading-none text-pen">
                {number}
              </div>
              <h3 className="mt-1 font-hand text-[17px] font-bold leading-snug">{title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-[#5b5230]">
                {copy}
              </p>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
