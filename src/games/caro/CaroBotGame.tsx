"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { motion } from "framer-motion";
import { CaroBoard } from "./CaroBoard";
import { checkWin } from "./winDetection";
import { chooseCaroMove } from "./caroBot";
import type { CellValue, Player } from "./types";
import { useAuth } from "@/components/auth";
import { BotSaveNote, type BotSaveState } from "@/components/shared/BotSetupCard";
import {
  botDisplayName,
  createBotGameId,
  recordBotMatch,
  type BotLevel,
} from "@/lib/botMatch";

const GRID_SIZE = 25;
/** Minimum time the bot "thinks" so its reply doesn't feel instant. */
const BOT_DELAY_MS: Record<BotLevel, number> = { easy: 450, medium: 400, hard: 350 };

type Outcome = "win" | "loss" | "draw";

function makeEmptyBoard(): CellValue[][] {
  return Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(null));
}

interface CaroBotGameProps {
  level: BotLevel;
  playerSymbol: Player;
  onExit: () => void;
}

export function CaroBotGame({ level, playerSymbol, onExit }: CaroBotGameProps) {
  const { user } = useAuth();
  const botSymbol: Player = playerSymbol === "X" ? "O" : "X";
  const botName = botDisplayName(level);

  const [board, setBoard] = useState<CellValue[][]>(makeEmptyBoard);
  const [turn, setTurn] = useState<Player>("X");
  const [winningCells, setWinningCells] = useState<{ row: number; col: number }[]>([]);
  const [lastMove, setLastMove] = useState<{ row: number; col: number; player: Player } | null>(null);
  const [moveCount, setMoveCount] = useState(0);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [endReason, setEndReason] = useState<"five" | "full" | "resignation" | null>(null);
  const [saveState, setSaveState] = useState<BotSaveState>("idle");
  const [confirmResign, setConfirmResign] = useState(false);

  // Refs mirror the latest state for the bot timer and the recorder.
  const boardRef = useRef(board);
  const finishedRef = useRef(false);
  const gameIdRef = useRef(createBotGameId());
  const startedAtRef = useRef<number | null>(null);
  const moveCountRef = useRef(0);

  const finish = useCallback(
    (result: Outcome, reason: "five" | "full" | "resignation") => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      setOutcome(result);
      setEndReason(reason);

      if (!user) {
        setSaveState("guest");
        return;
      }
      setSaveState("saving");
      const startedAt = startedAtRef.current ?? Date.now();
      recordBotMatch(gameIdRef.current, {
        gameType: "caro",
        botLevel: level,
        user: { id: user.id, username: user.username },
        result,
        playerSide: playerSymbol,
        moves: moveCountRef.current,
        durationSeconds: Math.round((Date.now() - startedAt) / 1000),
        reason: reason === "five" ? "win" : reason === "full" ? "draw" : "resignation",
      }).then((ok) => setSaveState(ok ? "saved" : "failed"));
    },
    [user, level, playerSymbol]
  );

  const applyMove = useCallback(
    (row: number, col: number, player: Player) => {
      if (finishedRef.current) return;
      const current = boardRef.current;
      if (current[row][col] !== null) return;
      const next = current.map((r) => [...r]);
      next[row][col] = player;
      boardRef.current = next;
      if (startedAtRef.current === null) startedAtRef.current = Date.now();
      moveCountRef.current += 1;

      setBoard(next);
      setLastMove({ row, col, player });
      setMoveCount(moveCountRef.current);

      const winning = checkWin(next, row, col, player);
      if (winning) {
        setWinningCells(winning);
        finish(player === playerSymbol ? "win" : "loss", "five");
        return;
      }
      if (moveCountRef.current >= GRID_SIZE * GRID_SIZE) {
        finish("draw", "full");
        return;
      }
      setTurn(player === "X" ? "O" : "X");
    },
    [finish, playerSymbol]
  );

  // Bot's turn: think after a short delay so the player's move renders first.
  useEffect(() => {
    if (outcome || turn !== botSymbol) return;
    const timer = setTimeout(() => {
      if (finishedRef.current) return;
      const move = chooseCaroMove(boardRef.current, botSymbol, level);
      if (move) applyMove(move.row, move.col, botSymbol);
      else finish("draw", "full");
    }, BOT_DELAY_MS[level]);
    return () => clearTimeout(timer);
  }, [turn, outcome, botSymbol, level, applyMove, finish]);

  const handleCellClick = (row: number, col: number) => {
    if (outcome || turn !== playerSymbol) return;
    applyMove(row, col, playerSymbol);
  };

  const handleResign = () => {
    setConfirmResign(false);
    if (moveCountRef.current === 0) {
      onExit();
      return;
    }
    finish("loss", "resignation");
  };

  const handlePlayAgain = () => {
    const fresh = makeEmptyBoard();
    boardRef.current = fresh;
    finishedRef.current = false;
    gameIdRef.current = createBotGameId();
    startedAtRef.current = null;
    moveCountRef.current = 0;
    setBoard(fresh);
    setTurn("X");
    setWinningCells([]);
    setLastMove(null);
    setMoveCount(0);
    setOutcome(null);
    setEndReason(null);
    setSaveState("idle");
    setConfirmResign(false);
  };

  const isMyTurn = !outcome && turn === playerSymbol;
  const resultTitle = outcome === "win" ? "Victory" : outcome === "loss" ? "Defeat" : "Draw";
  const resultDetail =
    endReason === "resignation"
      ? "You resigned."
      : endReason === "full"
      ? "The board is full."
      : outcome === "win"
      ? `You beat the ${botName} with five in a row.`
      : `The ${botName} made five in a row.`;

  const sidePlayers: { symbol: Player; name: string; isBot: boolean }[] = [
    {
      symbol: "X",
      name: playerSymbol === "X" ? user?.username || "You" : botName,
      isBot: botSymbol === "X",
    },
    {
      symbol: "O",
      name: playerSymbol === "O" ? user?.username || "You" : botName,
      isBot: botSymbol === "O",
    },
  ];

  return (
    <div className="w-full flex flex-col lg:flex-row items-start gap-6">
      <div className="flex-1 flex justify-center relative w-full min-w-0">
        <CaroBoard
          board={board}
          gridSize={GRID_SIZE}
          winningCells={winningCells}
          lastMove={lastMove ? { ...lastMove, moveNumber: moveCount } : null}
          onCellClick={handleCellClick}
          disabled={!isMyTurn}
        />
      </div>

      <div className="w-full lg:w-72 shrink-0 space-y-4">
        {outcome ? (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`rounded-2xl border p-5 text-center space-y-4 ${
              outcome === "win"
                ? "border-emerald-500/40 bg-emerald-500/10"
                : outcome === "draw"
                ? "border-border bg-surface"
                : "border-rose-500/40 bg-rose-500/10"
            }`}
            role="status"
          >
            <div>
              <h3
                className={`text-xl font-extrabold ${
                  outcome === "win"
                    ? "text-emerald-400"
                    : outcome === "draw"
                    ? "text-foreground"
                    : "text-rose-400"
                }`}
              >
                {resultTitle}
              </h3>
              <p className="text-sm text-foreground-secondary mt-1">{resultDetail}</p>
            </div>
            <BotSaveNote state={saveState} />
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={handlePlayAgain}
                className="w-full rounded-xl bg-cta py-3 text-sm font-bold text-cta-foreground hover:bg-cta-hover transition-colors"
              >
                Play Again
              </button>
              <button
                type="button"
                onClick={onExit}
                className="w-full rounded-xl border border-border bg-surface hover:bg-surface-hover py-2.5 text-xs font-semibold text-foreground-secondary transition-colors"
              >
                Change Difficulty
              </button>
            </div>
          </motion.div>
        ) : (
          <div
            className={`rounded-xl border p-4 text-center transition-colors ${
              isMyTurn ? "border-accent/50 bg-accent/5" : "border-border bg-surface"
            }`}
            aria-live="polite"
          >
            <p className="text-xs text-foreground-muted uppercase tracking-wider mb-1">Status</p>
            <p className="text-sm font-semibold text-foreground">
              {isMyTurn ? "Your turn" : `${botName} is thinking...`}
            </p>
          </div>
        )}

        <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-foreground-muted uppercase tracking-wider">
              Practice
            </span>
            <span className="rounded-md border border-border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-foreground-secondary">
              Unranked
            </span>
          </div>
          {sidePlayers.map((p) => {
            const active = !outcome && turn === p.symbol;
            return (
              <div
                key={p.symbol}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 transition-colors ${
                  active ? "bg-accent/10 border border-accent/30" : "bg-background border border-transparent"
                }`}
              >
                <span
                  className={`text-lg font-extrabold ${p.symbol === "X" ? "text-red-400" : "text-blue-400"}`}
                >
                  {p.symbol}
                </span>
                <p className="flex-1 min-w-0 text-sm font-semibold text-foreground truncate">
                  {p.name}{" "}
                  {!p.isBot && <span className="text-xs text-foreground-muted font-normal">(you)</span>}
                </p>
              </div>
            );
          })}
        </div>

        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-xs text-foreground-muted uppercase tracking-wider mb-1">Moves</p>
          <p className="text-2xl font-extrabold text-foreground font-mono tabular-nums">{moveCount}</p>
        </div>

        {!outcome &&
          (confirmResign ? (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/5 p-3 space-y-2">
              <p className="text-xs text-foreground-secondary text-center">
                {moveCount === 0 ? "Leave this game?" : "Resign? This game is saved as a loss."}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmResign(false)}
                  className="rounded-lg border border-border bg-surface py-2 text-xs font-semibold text-foreground hover:bg-surface-hover transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleResign}
                  className="rounded-lg bg-red-600 py-2 text-xs font-semibold text-white hover:bg-red-700 transition-colors"
                >
                  {moveCount === 0 ? "Leave" : "Resign"}
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmResign(true)}
              className="w-full rounded-xl border border-border py-2 text-sm text-foreground-muted hover:border-red-400 hover:text-red-400 transition-colors"
            >
              {moveCount === 0 ? "Leave Game" : "Resign"}
            </button>
          ))}
      </div>
    </div>
  );
}
