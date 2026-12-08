"use client";

import { useEffect, useState, useRef, useCallback, useMemo } from "react";
import { useTranslations } from "next-intl";
import { useEggEngine, type EggLabels } from "./useEggEngine";
import { useAuth } from "@/components/auth";
import { LoginModal } from "@/components/auth/LoginModal";
import { useGameSession } from "@/hooks/useGameSession";
import { Link } from "@/i18n/navigation";
import { Glyph } from "@/components/notebook/Glyph";

const STORAGE_KEY = "dino-egg-pop-high-score";

function loadLocalHighScore(): number {
  if (typeof window === "undefined") return 0;
  try {
    const val = localStorage.getItem(STORAGE_KEY);
    return val ? parseInt(val, 10) || 0 : 0;
  } catch {
    return 0;
  }
}

function saveLocalHighScore(score: number): void {
  try {
    localStorage.setItem(STORAGE_KEY, String(score));
  } catch {
    /* noop */
  }
}

// Icons
function ArrowLeftIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="19" y1="12" x2="5" y2="12" />
      <polyline points="12 19 5 12 12 5" />
    </svg>
  );
}

function PauseIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <rect x="6" y="4" width="4" height="16" rx="1" />
      <rect x="14" y="4" width="4" height="16" rx="1" />
    </svg>
  );
}

function PlayIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <polygon points="5 3 19 12 5 21 5 3" />
    </svg>
  );
}

function RotateCcwIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
    </svg>
  );
}

function Volume2Icon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
      <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
      <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
    </svg>
  );
}

function VolumeXIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
      <line x1="23" y1="9" x2="17" y2="15" />
      <line x1="17" y1="9" x2="23" y2="15" />
    </svg>
  );
}

function TrophyIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
      <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
      <path d="M4 22h16" />
      <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
      <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
      <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
    </svg>
  );
}

export function GameEggPop() {
  const t = useTranslations("play.eggpop");
  const tc = useTranslations("play.common");
  const { user, refreshUser } = useAuth();
  const levelName = useCallback((level: number) => t(`levels.l${Math.min(5, Math.max(1, level)) as 1}`), [t]);
  const labels = useMemo<EggLabels>(
    () => ({
      ceilingSliding: t("canvas.ceilingSliding"),
      dropIn: (seconds) => t("canvas.dropIn", { seconds }),
      danger: t("canvas.danger"),
      next: t("canvas.next"),
      dropping: t("canvas.dropping"),
      fouls: t("canvas.fouls"),
      ceilingDropped: t("canvas.ceilingDropped"),
      timeUp: t("canvas.timeUp"),
      missed: t("canvas.missed"),
      combo: (points, mult) => t("canvas.combo", { points, mult }),
      timeBonus: (seconds) => t("canvas.timeBonus", { seconds }),
      levelUp: (level) => t("canvas.levelUp", { level, name: levelName(level).toLocaleUpperCase() }),
      dropBonus: (points) => t("canvas.dropBonus", { points }),
      allCleared: t("canvas.allCleared"),
      victory: t("canvas.victory"),
      gameOver: t("canvas.gameOver"),
      score: (score) => t("canvas.score", { score }),
      level: (level) => t("levelNamed", { level, name: levelName(level) }),
      stats: (popped, dropped, combo) => t("canvas.stats", { popped, dropped, combo }),
      playAgain: t("canvas.playAgain"),
      paused: t("canvas.paused"),
      pausedHint: t("canvas.pausedHint"),
    }),
    [t, levelName],
  );
  const { startSession, ensureSessionToken, getElapsedDuration } =
    useGameSession("eggpop");

  const {
    canvasRef,
    state,
    startGame,
    togglePause,
    toggleMute,
    canvasWidth,
    canvasHeight,
  } = useEggEngine(labels);

  const [localHighScore, setLocalHighScore] = useState(0);
  const [showLogin, setShowLogin] = useState(false);
  
  const userScoreSavedRef = useRef(false);
  const matchSavedRef = useRef(false);
  const prevPhaseRef = useRef(state.phase);

  // Initialize high score from local storage or user profile
  useEffect(() => {
    const saved = loadLocalHighScore();
    const profileBest = user?.bestScoreEggPop || 0;
    const initialBest = Math.max(saved, profileBest);
    setLocalHighScore(initialBest);
  }, [user]);

  // Update high score locally when current score surpasses it
  useEffect(() => {
    if (state.stats.score > localHighScore) {
      setLocalHighScore(state.stats.score);
      saveLocalHighScore(state.stats.score);
    }
  }, [state.stats.score, localHighScore]);

  const displayHighScore = Math.max(user?.bestScoreEggPop || 0, localHighScore);

  // Session start on mount
  useEffect(() => {
    startSession(user?.id, user?.username);
  }, [startSession, user?.id, user?.username]);

  // Restart session when starting a new game after game over / victory
  useEffect(() => {
    const wasFinished = prevPhaseRef.current === "gameover" || prevPhaseRef.current === "victory";
    const isFinished = state.phase === "gameover" || state.phase === "victory";

    if (wasFinished && !isFinished) {
      userScoreSavedRef.current = false;
      matchSavedRef.current = false;
      startSession(user?.id, user?.username, true);
    }
    
    prevPhaseRef.current = state.phase;
  }, [state.phase, startSession, user?.id, user?.username]);

  // Submit high score to backend API upon game over or victory
  const submitUserScore = useCallback(
    async (targetUserId: string, targetScore: number, shotsFired: number) => {
      if (userScoreSavedRef.current || !targetUserId || targetScore <= 0) return;
      
      // LOCK IMMEDIATE TO PREVENT INFINITE LOOP
      userScoreSavedRef.current = true;

      try {
        const sessionToken = await ensureSessionToken(targetUserId, user?.username);
        const elapsed = getElapsedDuration();

        const res = await fetch(`/api/users/${targetUserId}/score`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            game: "eggpop",
            score: targetScore,
            sessionToken,
            duration: elapsed,
            shotsFired: shotsFired,
          }),
        });
        const data = await res.json();
        if (data.bestScoreEggPop !== undefined) {
          setLocalHighScore((prev) => Math.max(prev, data.bestScoreEggPop));
          refreshUser({ bestScoreEggPop: data.bestScoreEggPop });
          try {
            const stored = localStorage.getItem("game-portal-user");
            if (stored) {
              const u = JSON.parse(stored);
              u.bestScoreEggPop = data.bestScoreEggPop;
              localStorage.setItem("game-portal-user", JSON.stringify(u));
            }
            if (typeof window !== "undefined") {
              window.dispatchEvent(new CustomEvent("userProfileUpdated"));
            }
          } catch {}
        }
      } catch (err) {
        console.error("Failed to update Dino Egg Pop score:", err);
        // UNLOCK IF FAILED SO WE CAN RETRY
        userScoreSavedRef.current = false;
      }
    },
    [ensureSessionToken, getElapsedDuration, refreshUser, user?.username],
  );

  // Save match history and submit user score upon game over or victory
  useEffect(() => {
    const isFinished = state.phase === "gameover" || state.phase === "victory";
    if (!isFinished) return;

    const currentScore = state.stats.score;

    // 1. Record Match History in MongoDB once per completed game
    if (!matchSavedRef.current && currentScore > 0) {
      matchSavedRef.current = true;
      (async () => {
        try {
          const sessionToken = await ensureSessionToken(user?.id, user?.username);
          const elapsed = getElapsedDuration();

          fetch("/api/matches", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              gameType: "eggpop",
              sessionToken,
              players: [
                {
                  userId: user?.id || null,
                  username: user ? user.username : "Guest",
                  score: currentScore,
                  result: state.phase === "victory" || currentScore >= 500 ? "win" : "loss",
                },
              ],
              duration: elapsed,
              gameData: {
                score: currentScore,
                level: state.stats.level,
                levelName: state.stats.levelName,
                eggsPopped: state.stats.eggsPopped,
                clustersDropped: state.stats.clustersDropped,
                maxCombo: state.stats.maxCombo,
                shotsFired: state.stats.shotsFired,
              },
            }),
          }).catch((err) => console.error("Failed to save Dino Egg Pop match:", err));
        } catch (err) {
          console.error("Match session save error:", err);
        }
      })();
    }

    // 2. Submit high score to user profile & leaderboard if user is logged in
    if (user?.id && !userScoreSavedRef.current && currentScore > 0) {
      submitUserScore(user.id, currentScore, state.stats.shotsFired);
    }
  }, [
    state.phase,
    state.stats,
    user,
    ensureSessionToken,
    getElapsedDuration,
    submitUserScore,
  ]);

  // Prompt guest with login modal on Game Over / Victory if score > 0
  useEffect(() => {
    const isFinished = state.phase === "gameover" || state.phase === "victory";
    if (isFinished && !user && state.stats.score > 0) {
      const t = setTimeout(() => setShowLogin(true), 600);
      return () => clearTimeout(t);
    }
  }, [state.phase, user, state.stats.score]);

  // If a guest logs in during game over / victory, immediately save their score
  useEffect(() => {
    const isFinished = state.phase === "gameover" || state.phase === "victory";
    if (isFinished && user?.id && !userScoreSavedRef.current && state.stats.score > 0) {
      submitUserScore(user.id, state.stats.score, state.stats.shotsFired);
    }
  }, [state.phase, user?.id, state.stats, submitUserScore]);

  // Auto-start on mount
  useEffect(() => {
    startGame();
  }, [startGame]);

  return (
    <>
      {showLogin && (
        <LoginModal
          title={tc("saveTitle")}
          subtitle={t("loginSubtitle", { score: state.stats.score })}
          onSuccess={() => setShowLogin(false)}
          onClose={() => setShowLogin(false)}
        />
      )}

      <div data-surface="arena" className="dark screen flex flex-col items-center gap-4 p-3 sm:p-5">
        {/* Top Header Bar */}
        <div className="flex w-full items-center justify-between">
          <Link
            href="/games"
            className="flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground-secondary transition-colors hover:bg-surface-hover hover:text-foreground"
          >
            <ArrowLeftIcon size={14} />
            {t("back")}
          </Link>

          <div className="flex items-center gap-2">
            <span className="text-emerald-500"><Glyph name="dino" size={24} /></span>
            <h1 className="font-hand text-xl font-bold text-foreground sm:text-2xl">
              Dino Egg Pop
            </h1>
          </div>

          {/* Quick controls & Leaderboard */}
          <div className="flex items-center gap-2">
            <Link
              href="/leaderboard?game=eggpop"
              className="flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-accent transition-colors hover:bg-surface-hover"
              title={tc("viewLeaderboard")}
            >
              <TrophyIcon size={13} />
              <span className="hidden sm:inline">{t("leaderboard")}</span>
            </Link>

            <button
              onClick={toggleMute}
              title={state.stats.isMuted ? t("unmute") : t("mute")}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-foreground-secondary transition hover:bg-surface-hover hover:text-foreground"
            >
              {state.stats.isMuted ? <VolumeXIcon size={15} /> : <Volume2Icon size={15} />}
            </button>
            <button
              onClick={togglePause}
              title={state.stats.isPaused ? t("resumeKey") : t("pauseKey")}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-foreground-secondary transition hover:bg-surface-hover hover:text-foreground"
            >
              {state.stats.isPaused ? <PlayIcon size={14} /> : <PauseIcon size={14} />}
            </button>
            <button
              onClick={startGame}
              title={t("restartKey")}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-foreground-secondary transition hover:bg-surface-hover hover:text-foreground"
            >
              <RotateCcwIcon size={14} />
            </button>
          </div>
        </div>

        {/* Main Game Layout */}
        <div className="relative flex w-full flex-col items-center gap-4 lg:flex-row lg:items-start lg:gap-6">
          {/* Left Side: Stats Panel */}
          <div className="grid w-full grid-cols-2 gap-2.5 sm:grid-cols-3 lg:w-44 lg:grid-cols-1">
            {/* Level Badge */}
            <div className="rounded-xl border border-border bg-surface p-3 text-center shadow-lg">
              <div className="flex items-center justify-center gap-1.5 font-hand text-[12px] font-bold uppercase tracking-[0.1em] text-pen">
                <Glyph name="dino" size={12} /> {t("level", { level: state.stats.level })}
              </div>
              <div className="mt-1 truncate text-xs font-semibold text-foreground">
                {levelName(state.stats.level)}
              </div>
            </div>

            {/* Current Score */}
            <div className="rounded-xl border border-border bg-surface p-3 text-center shadow-lg">
              <div className="font-hand text-[12px] font-bold uppercase tracking-[0.1em] text-pen">
                {tc("score")}
              </div>
              <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-foreground">
                {state.stats.score.toLocaleString()}
              </div>
            </div>

            {/* High Score */}
            <div className="rounded-xl border border-border bg-surface p-3 text-center shadow-lg">
              <div className="flex items-center justify-center gap-1 font-hand text-[12px] font-bold uppercase tracking-[0.1em] text-pen">
                <TrophyIcon size={12} />
                {tc("best")}
              </div>
              <div className="mt-1 font-mono text-xl font-bold tabular-nums text-accent">
                {displayHighScore.toLocaleString()}
              </div>
            </div>

            {/* Descent Timer & Fouls */}
            <div
              className={`col-span-2 rounded-xl border p-3 text-center shadow-lg transition-all sm:col-span-1 lg:col-span-1 ${
                state.stats.descentTimeLeft <= 3.5 || state.phase === "descending"
                  ? "animate-pulse border-red-500/50 bg-red-950/40 shadow-[0_0_15px_rgba(239,68,68,0.35)]"
                  : "border-border bg-surface"
              }`}
            >
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-widest">
                <span
                  className={
                    state.stats.descentTimeLeft <= 3.5
                      ? "text-red-400"
                      : "text-orange-400"
                  }
                >
                  ⏱️ {t("dropIn")}
                </span>
                <span className="text-[9px] font-medium text-emerald-400">
                  {t("timeOnPop")}
                </span>
              </div>

              <div className="mt-1 flex items-baseline justify-center gap-1">
                <span
                  className={`text-2xl font-black tabular-nums ${
                    state.stats.descentTimeLeft <= 3.5
                      ? "text-red-400"
                      : "text-white"
                  }`}
                >
                  {state.stats.descentTimeLeft.toFixed(1)}
                </span>
                <span className="text-xs text-foreground-secondary">s</span>
              </div>

              {/* Tension Progress Bar */}
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-background">
                <div
                  className={`h-full transition-all duration-100 ${
                    state.stats.descentTimeLeft <= 3.5
                      ? "bg-red-500"
                      : state.stats.descentTimeLeft <= 6.5
                      ? "bg-amber-400"
                      : "bg-emerald-400"
                  }`}
                  style={{
                    width: `${Math.min(
                      100,
                      Math.max(
                        0,
                        (state.stats.descentTimeLeft /
                          state.stats.maxDescentTime) *
                          100,
                      ),
                    )}%`,
                  }}
                />
              </div>

              {/* Fouls indicators */}
              <div className="mt-2 flex items-center justify-between border-t border-border pt-2 text-[10px]">
                <span className="text-foreground-secondary">{t("missTolerance")}</span>
                <div className="flex items-center gap-1">
                  {[...Array(state.stats.maxFouls)].map((_, i) => (
                    <span
                      key={i}
                      className={`h-2 w-2 rounded-full transition-all ${
                        i < state.stats.foulsLeft
                          ? "bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.5)]"
                          : "bg-surface"
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Combo Multiplier */}
            <div className="rounded-xl border border-border bg-surface p-3 text-center shadow-lg">
              <div className="text-[10px] font-bold uppercase tracking-widest text-purple-400">
                {t("combo")}
              </div>
              <div className="mt-1 text-xl font-black text-purple-300">
                {state.stats.combo > 1 ? <span className="inline-flex items-center gap-1">{state.stats.combo}x <Glyph name="flame" size={16} /></span> : "—"}
              </div>
            </div>
          </div>

          {/* Center: Canvas Arena */}
          <div
            className="relative overflow-hidden rounded-2xl border border-border bg-background shadow-xl"
            style={{ width: canvasWidth, maxWidth: "100%" }}
          >
            <canvas
              ref={canvasRef}
              width={canvasWidth}
              height={canvasHeight}
              className="block cursor-crosshair touch-none select-none"
              style={{
                width: canvasWidth,
                height: "auto",
                maxWidth: "100%",
                aspectRatio: `${canvasWidth} / ${canvasHeight}`,
              }}
            />

            {/* Start Screen Overlay */}
            {state.phase === "ready" && (
              <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-background/75 p-6">
                <div className="mb-2 text-emerald-400"><Glyph name="dino" size={48} /></div>
                <h2 className="mb-2 text-3xl font-black text-foreground">
                  Dino Egg Pop
                </h2>
                <p className="mb-6 max-w-xs text-center text-xs text-foreground-secondary">
                  {t("intro")}
                </p>
                <button
                  onClick={startGame}
                  className="cursor-pointer rounded-xl bg-cta hover:bg-cta-hover px-8 py-3 text-base font-bold text-cta-foreground shadow-lg transition-transform hover:scale-105 active:scale-95"
                >
                  {t("playNow")}
                </button>
              </div>
            )}

            {/* Pause Overlay */}
            {state.stats.isPaused && state.phase !== "gameover" && state.phase !== "victory" && (
              <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-background/60">
                <h2 className="mb-2 text-2xl font-bold text-white">{t("paused")}</h2>
                <p className="mb-5 text-xs text-foreground-secondary">{t("pausedHint")}</p>
                <button
                  onClick={togglePause}
                  className="flex cursor-pointer items-center gap-2 rounded-xl bg-cyan-500 px-6 py-2.5 text-sm font-bold text-white shadow-lg transition hover:bg-cyan-400 active:scale-95"
                >
                  <PlayIcon size={14} />
                  {t("resume")}
                </button>
              </div>
            )}

            {/* Game Over / Victory Overlay */}
            {(state.phase === "gameover" || state.phase === "victory") && (
              <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-background/90 p-5 text-center animate-in fade-in zoom-in-95 duration-200">
                <div
                  className={`mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-surface ${
                    state.phase === "victory" ? "text-accent" : "text-pen"
                  }`}
                >
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    {state.phase === "victory" ? (
                      <>
                        <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z" />
                        <path d="M17 6h3v1a3 3 0 0 1-3 3M7 6H4v1a3 3 0 0 0 3 3" />
                      </>
                    ) : (
                      <>
                        <path d="M12 3c-4 0-7 5.5-7 10a7 7 0 0 0 14 0c0-4.5-3-10-7-10z" />
                        <path d="M8 12l2.5 2 2-3 2.5 2.5" />
                      </>
                    )}
                  </svg>
                </div>

                <h2 className="mb-1 font-hand text-2xl font-bold text-foreground sm:text-3xl">
                  {state.phase === "victory" ? t("victoryTitle") : tc("gameOver")}
                </h2>

                <p className="mb-4 text-xs text-foreground-secondary">
                  {state.phase === "victory"
                    ? t("victoryBody")
                    : t("reached", { level: state.stats.level, name: levelName(state.stats.level) })}
                </p>

                {/* Stats Grid */}
                <div className="mb-4 grid w-full max-w-xs grid-cols-3 gap-2">
                  <div className="rounded-xl border border-border bg-surface p-2.5">
                    <div className="font-hand text-[11px] font-bold uppercase tracking-[0.1em] text-pen">
                      {tc("score")}
                    </div>
                    <div className="font-mono text-base font-bold tabular-nums text-foreground">
                      {state.stats.score.toLocaleString()}
                    </div>
                  </div>

                  <div className="rounded-xl border border-border bg-surface p-2.5">
                    <div className="font-hand text-[11px] font-bold uppercase tracking-[0.1em] text-pen">
                      {tc("best")}
                    </div>
                    <div className="font-mono text-base font-bold tabular-nums text-accent">
                      {displayHighScore.toLocaleString()}
                    </div>
                  </div>

                  <div className="rounded-xl border border-border bg-surface p-2.5">
                    <div className="font-hand text-[11px] font-bold uppercase tracking-[0.1em] text-pen">
                      {t("maxCombo")}
                    </div>
                    <div className="font-mono text-base font-bold tabular-nums text-foreground">
                      {state.stats.combo > 1 ? `${state.stats.combo}x` : "1x"}
                    </div>
                  </div>
                </div>

                {/* Secondary Details */}
                <div className="mb-4 flex items-center justify-center gap-3 text-[11px] text-foreground-secondary">
                  <span className="inline-flex items-center gap-1"><Glyph name="burst" size={12} /> {t("popped")} <strong className="font-mono tabular-nums text-foreground">{state.stats.eggsPopped}</strong></span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1"><Glyph name="parachute" size={12} /> {t("dropped")} <strong className="font-mono tabular-nums text-foreground">{state.stats.clustersDropped}</strong></span>
                </div>

                {/* Leaderboard / Auth Status */}
                {!user ? (
                  <button
                    onClick={() => setShowLogin(true)}
                    className="mb-4 flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/20 px-5 py-2 text-xs font-bold text-amber-300 transition-all hover:bg-amber-500/30 active:scale-95"
                  >
                    <Glyph name="bolt" size={12} /> {t("signIn")}
                  </button>
                ) : (
                  <div className="mb-4 flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-1 text-[11px] font-semibold text-emerald-400">
                    <Glyph name="check" size={12} /> {t("saved")}
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex items-center gap-2.5">
                  <button
                    onClick={startGame}
                    className="cursor-pointer rounded-xl bg-cta hover:bg-cta-hover px-6 py-2.5 text-xs font-black uppercase tracking-wider text-cta-foreground shadow-lg transition-transform hover:scale-105 active:scale-95"
                  >
                    {tc("playAgain")}
                  </button>
                  <Link
                    href="/leaderboard?game=eggpop"
                    className="flex items-center gap-1 rounded-xl border border-border bg-surface px-4 py-2.5 text-xs font-bold text-foreground-secondary transition-colors hover:bg-surface-hover hover:text-foreground"
                  >
                    <TrophyIcon size={13} />
                    {t("leaderboard")}
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* Right Side: How to Play & Hotkeys */}
          <div className="hidden w-48 flex-col gap-3 lg:flex">
            <div className="rounded-xl border border-border bg-surface p-4 text-xs text-foreground-secondary">
              <h3 className="mb-2.5 flex items-center gap-1.5 font-bold text-foreground">
                <Glyph name="target" size={13} /> {t("howTo.title")}
              </h3>
              <ul className="space-y-2">
                <li className="flex items-start gap-1.5">
                  <span className="text-cyan-400">•</span>
                  <span>{t.rich("howTo.aim", { b: (c) => <strong className="text-foreground">{c}</strong> })}</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-amber-400">•</span>
                  <span>{t.rich("howTo.timer", { b: (c) => <strong className="text-foreground">{c}</strong> })}</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-emerald-400">•</span>
                  <span>{t.rich("howTo.bonus", { b: (c) => <strong className="text-emerald-300">{c}</strong> })}</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-purple-400">•</span>
                  <span>{t.rich("howTo.levels", { b: (c) => <strong className="text-foreground">{c}</strong> })}</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-red-400">•</span>
                  <span>{t.rich("howTo.danger", { b: (c) => <strong className="text-red-300">{c}</strong> })}</span>
                </li>
              </ul>
            </div>

            <div className="rounded-xl border border-border bg-surface p-3 text-[11px] text-foreground-secondary">
              <div className="font-semibold text-foreground-secondary">{t("keys.title")}</div>
              <div className="mt-1.5 flex justify-between">
                <span>{t("keys.pause")}</span>
                <kbd className="rounded bg-surface px-1.5 py-0.5 text-[10px] text-foreground-secondary">P</kbd>
              </div>
              <div className="mt-1 flex justify-between">
                <span>{t("keys.mute")}</span>
                <kbd className="rounded bg-surface px-1.5 py-0.5 text-[10px] text-foreground-secondary">M</kbd>
              </div>
              <div className="mt-1 flex justify-between">
                <span>{tc("restart")}</span>
                <kbd className="rounded bg-surface px-1.5 py-0.5 text-[10px] text-foreground-secondary">R</kbd>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
