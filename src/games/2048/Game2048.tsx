"use client";

import { useEffect, useCallback, useRef, useState } from "react";
import { use2048Logic } from "./use2048Logic";
import { Board } from "./Board";
import { ScoreBoard } from "./ScoreBoard";
import { GameOverlay } from "./GameOverlay";
import { LoginModal } from "@/components/auth/LoginModal";
import { useAuth } from "@/components/auth";
import { useGameSession } from "@/hooks/useGameSession";
import type { Direction } from "./types";
import { localSeed } from "@/lib/seededRandom";
import { useDailyMode } from "@/components/daily/DailyContext";
import { isTypingTarget } from "@/lib/keyTargets";
import { useTranslations } from "next-intl";

export function Game2048() {
  const t = useTranslations("play.2048");
  const tc = useTranslations("play.common");
  const {
    tiles,
    score,
    bestScore,
    gameStatus,
    moveCount,
    gridSize,
    winTile,
    move,
    start,
    continuePlaying,
    getMoveLog,
  } = use2048Logic();

  const { user, refreshUser } = useAuth();
  const daily = useDailyMode();
  const { startSession, ensureSessionToken, getElapsedDuration, getSeed } = useGameSession("2048");
  const boardRef = useRef<HTMLDivElement>(null);
  const scoreSavedRef = useRef(false);
  // The match is posted once; a guest result waits (scoreSavedRef unset) until the player signs in.
  const matchRecordedRef = useRef(false);
  const [showLogin, setShowLogin] = useState(false);
  const startedRef = useRef(false);
  const userRef = useRef(user);
  useEffect(() => {
    userRef.current = user;
  }, [user]);

  /** The current run's match is recorded (once per run). */
  const matchSavedRef = useRef(false);

  /** A new run: a new run token, then a board dealt from its seed. */
  const newRun = useCallback(async () => {
    const u = userRef.current;
    matchSavedRef.current = false;
    await startSession(u?.id, u?.username, true);
    start(getSeed() ?? localSeed());
  }, [startSession, start, getSeed]);

  /**
   * Record the run in match history (and towards quests) once: on game over, or when the player
   * leaves a run that already reached 2048 for a new game. The board is read now; `tokenPromise`
   * must be taken before a new run can replace the token.
   */
  const recordMatch = useCallback(
    (tokenPromise: Promise<string | null>) => {
      if (matchSavedRef.current) return;
      matchSavedRef.current = true;
      const u = userRef.current;
      const highestTile = Math.max(...tiles.map((t) => t.value), 0);
      const gameData = { score, highestTile, moveCount, moves: getMoveLog() };
      const elapsed = getElapsedDuration();
      void (async () => {
        const sessionToken = await tokenPromise;
        fetch("/api/matches", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            gameType: "2048",
            sessionToken,
            players: [
              {
                userId: u?.id,
                username: u ? u.username : "Guest",
                score,
                result: highestTile >= 2048 ? "win" : "loss",
              },
            ],
            duration: elapsed,
            gameData,
          }),
        }).catch((err) => console.error("Failed to save 2048 match:", err));
      })();
    },
    [tiles, score, moveCount, getMoveLog, getElapsedDuration]
  );

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    void newRun();
  }, [newRun]);

  // Signing in mid-run moves the run's token to the account (same run and seed).
  useEffect(() => {
    if (startedRef.current && user?.id) startSession(user.id, user.username);
  }, [startSession, user?.id, user?.username]);

  // Show login prompt when game ends and user is not logged in
  useEffect(() => {
    if (gameStatus === "lost" && !user) {
      // Small delay so the game-over overlay renders first
      const t = setTimeout(() => setShowLogin(true), 600);
      return () => clearTimeout(t);
    }
  }, [gameStatus, user]);

  // Save score and match history when game ends
  useEffect(() => {
    if (gameStatus === "playing") {
      scoreSavedRef.current = false;
      matchRecordedRef.current = false;
      return;
    }

    if (gameStatus !== "lost" && gameStatus !== "won") return;
    if (scoreSavedRef.current) return;
    if (user) scoreSavedRef.current = true;
    else if (matchRecordedRef.current) return;
    const recordNow = !matchRecordedRef.current;
    matchRecordedRef.current = true;

    (async () => {
      const highestTile = Math.max(...tiles.map((t) => t.value), 0);
      const sessionToken = await ensureSessionToken(user?.id, user?.username);
      const elapsed = getElapsedDuration();
      const isGameOver = gameStatus === "lost";

      // Save to global matches history on final game over (lost)
      if (isGameOver && recordNow) recordMatch(Promise.resolve(sessionToken));

      if (!user) return;

      // Update user score in MongoDB (isFinal: false on won milestone, true on lost)
      fetch(`/api/users/${user.id}/score`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          game: "2048",
          score,
          highestTile,
          moves: getMoveLog(),
          sessionToken,
          duration: elapsed,
          isFinal: isGameOver,
        }),
      })
        .then((r) => r.json())
        .then((d) => {
          if (d.bestScore2048 !== undefined) {
            refreshUser({ bestScore2048: d.bestScore2048, highest2048Tile: d.highest2048Tile });
          }
        })
        .catch((err) => console.error("Failed to save score:", err));
    })();
  }, [gameStatus, score, tiles, user, refreshUser, ensureSessionToken, getElapsedDuration, getMoveLog, recordMatch]);

  const displayBestScore = user ? Math.max(user.bestScore2048 || 0, score) : bestScore;

  const handleRestart = useCallback(() => {
    // A run that reached 2048 is a finished result even when the player starts over instead of
    // playing on to game over: record it with this run's token before the new run replaces it.
    // (In the Daily Challenge a restart ends the ranked attempt instead.)
    if (!daily && gameStatus !== "lost" && Math.max(...tiles.map((t) => t.value), 0) >= 2048) {
      const u = userRef.current;
      recordMatch(ensureSessionToken(u?.id, u?.username));
    }
    scoreSavedRef.current = false;
    matchRecordedRef.current = false;
    setShowLogin(false);
    void newRun();
  }, [newRun, daily, gameStatus, tiles, recordMatch, ensureSessionToken]);

  // ── Keyboard Controls ──────────────────────────────────────────
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return; // never hijack the sign-in dialog or other text fields
      const keyMap: Record<string, Direction> = {
        ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right",
        w: "up", s: "down", a: "left", d: "right",
      };
      const direction = keyMap[e.key];
      if (direction) { e.preventDefault(); move(direction); }
    },
    [move]
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  // ── Touch / Swipe Controls ─────────────────────────────────────
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }, []);

  const handleTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      if (!touchStart.current) return;
      const dx = e.changedTouches[0].clientX - touchStart.current.x;
      const dy = e.changedTouches[0].clientY - touchStart.current.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 30) return;
      move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up"));
      touchStart.current = null;
    },
    [move]
  );

  return (
    <>
      {/* Login modal shown after game over when not logged in */}
      {showLogin && (
        <LoginModal
          title={tc("saveTitle")}
          subtitle={tc("saveSubtitle", { score: score.toLocaleString() })}
          onSuccess={() => setShowLogin(false)}
          onClose={() => setShowLogin(false)}
        />
      )}

      <div className="flex flex-col items-center gap-6">
        <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h1 className="font-hand text-[clamp(2rem,4.4vw,2.75rem)] font-bold leading-tight tracking-[-0.005em] text-accent">2048</h1>
            <p className="text-sm text-foreground-secondary mt-0.5">
              {t.rich("tagline", { b: (c) => <span className="hl font-bold text-foreground">{c}</span> })}
            </p>
          </div>
          <ScoreBoard score={score} bestScore={displayBestScore} moveCount={moveCount} />
        </div>

        <div className="w-full flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-foreground-muted">
            <kbd className="px-1.5 py-0.5 rounded border border-border bg-surface text-foreground-secondary font-mono text-[10px]">←↑↓→</kbd>
            <span>{tc("or")}</span>
            <kbd className="px-1.5 py-0.5 rounded border border-border bg-surface text-foreground-secondary font-mono text-[10px]">WASD</kbd>
            <span>{tc("toMove")}</span>
          </div>
          <button
            onClick={handleRestart}
            className="btn-pencil h-9 min-h-9 gap-2 border-[1.5px] px-3.5 text-[13px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <polyline points="1 4 1 10 7 10" />
              <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
            </svg>
            {tc("newGame")}
          </button>
        </div>

        <div
          ref={boardRef}
          className="relative select-none touch-none"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <Board tiles={tiles} gridSize={gridSize} />
          <GameOverlay
            status={gameStatus}
            score={score}
            winTile={winTile}
            onRestart={handleRestart}
            onContinue={continuePlaying}
          />
        </div>

        <p className="sm:hidden text-xs text-foreground-muted text-center">{t("swipe")}</p>
      </div>
    </>
  );
}
