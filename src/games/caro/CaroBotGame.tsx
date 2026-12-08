"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { CaroBoard } from "./CaroBoard";
import { checkWin } from "./winDetection";
import { chooseCaroMove } from "./caroBot";
import type { CellValue, Player } from "./types";
import { useAuth } from "@/components/auth";
import { BotSaveNote, type BotSaveState } from "@/components/shared/BotSetupCard";
import { ResultNote } from "@/components/notebook/ResultNote";
import { BTN_PRIMARY, FOCUS, LABEL } from "@/components/wall/ui";
import {
  createBotGameId,
  recordBotMatch,
  type BotLevel,
} from "@/lib/botMatch";
import { useTranslations } from "next-intl";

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
  const t = useTranslations("play.caro");
  const tr = useTranslations("play.room");
  const botName = tr(`botNames.${level}`);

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
  const resultTitle = outcome === "win" ? tr("victoryPlain") : outcome === "loss" ? tr("defeat") : tr("draw");
  const resultDetail =
    endReason === "resignation"
      ? tr("resigned")
      : endReason === "full"
      ? t("bot.full")
      : outcome === "win"
      ? t("bot.win", { bot: botName })
      : t("bot.loss", { bot: botName });

  const sidePlayers: { symbol: Player; name: string; isBot: boolean }[] = [
    {
      symbol: "X",
      name: playerSymbol === "X" ? user?.username || tr("youName") : botName,
      isBot: botSymbol === "X",
    },
    {
      symbol: "O",
      name: playerSymbol === "O" ? user?.username || tr("youName") : botName,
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
          <ResultNote outcome={outcome} title={resultTitle} detail={resultDetail}>
            <BotSaveNote state={saveState} />
            <button type="button" onClick={handlePlayAgain} className={`${BTN_PRIMARY} w-full`}>
              {tr("playAgain")}
            </button>
            <button type="button" onClick={onExit} className={`btn-pencil h-10 min-h-10 w-full text-[13px] ${FOCUS}`}>
              {tr("changeDifficulty")}
            </button>
          </ResultNote>
        ) : (
          <div className="sheet relative rounded-[6px] p-4 text-center" aria-live="polite">
            <p className={`${LABEL} mb-1 text-foreground-muted`}>{tr("status")}</p>
            <p className={`font-hand text-[18px] font-bold ${isMyTurn ? "text-accent" : "text-pen"}`}>
              {isMyTurn ? <span className="hl">{tr("yourTurn")}</span> : tr("botThinking", { bot: botName })}
            </p>
          </div>
        )}

        <div className="sheet relative space-y-3 rounded-[6px] p-4">
          <div className="flex items-center justify-between">
            <span className={`${LABEL} text-pen`}>
              {tr("practice")}
            </span>
            <span className="stamp h-auto w-auto rounded-[6px] border-2 px-2 py-0.5 text-[12px] uppercase tracking-[0.08em] [--stamp-rot:-4deg]">
              {tr("unranked")}
            </span>
          </div>
          {sidePlayers.map((p) => {
            const active = !outcome && turn === p.symbol;
            return (
              <div
                key={p.symbol}
                className={`flex items-center gap-3 rounded-[4px] border px-3 py-2 transition-colors ${
                  active ? "border-pen/45 bg-[rgb(255_219_51/0.3)]" : "border-transparent"
                }`}
              >
                <span
                  className={`font-hand text-[22px] font-bold leading-none ${p.symbol === "X" ? "text-accent" : "text-pen"}`}
                >
                  {p.symbol}
                </span>
                <p className="flex-1 min-w-0 text-sm font-semibold text-foreground truncate">
                  {p.name}{" "}
                  {!p.isBot && <span className="text-xs text-foreground-muted font-normal">{tr("you")}</span>}
                </p>
              </div>
            );
          })}
        </div>

        <div className="sheet relative rounded-[6px] p-4">
          <p className={`${LABEL} mb-1 text-pen`}>{tr("moves")}</p>
          <p className="text-2xl font-extrabold text-foreground font-mono tabular-nums">{moveCount}</p>
        </div>

        {!outcome &&
          (confirmResign ? (
            <div className="sticky-note relative space-y-2 p-3 [--note-color:var(--sticky-pink)] [--note-rot:-0.6deg]">
              <p className="text-center font-hand text-[16px] font-bold">
                {moveCount === 0 ? tr("confirmLeave") : tr("confirmResign")}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmResign(false)}
                  className={`btn-pencil h-10 min-h-10 px-2 text-[13px] ${FOCUS}`}
                >
                  {tr("cancel")}
                </button>
                <button
                  type="button"
                  onClick={handleResign}
                  className={`btn-pen h-10 min-h-10 px-2 text-[13px] ${FOCUS}`}
                >
                  {moveCount === 0 ? tr("leave") : tr("resign")}
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmResign(true)}
              className={`w-full rounded-[10px] border-[1.5px] border-border bg-surface py-2 text-sm font-semibold text-foreground-muted transition-colors hover:border-pen hover:text-pen ${FOCUS}`}
            >
              {moveCount === 0 ? tr("leaveGame") : tr("resign")}
            </button>
          ))}
      </div>
    </div>
  );
}
