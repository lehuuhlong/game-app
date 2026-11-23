"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { useAuth } from "@/components/auth";
import { BotSaveNote } from "@/components/shared/BotSetupCard";
import { botDisplayName, type BotLevel } from "@/lib/botMatch";
import type { ChessColor } from "@/types/socket";
import { ChessBoard } from "./ChessBoard";
import { PlayerCard } from "./PlayerCard";
import { MoveHistory } from "./MoveHistory";
import { useChessBot, type BotEndReason } from "./useChessBot";

function describeEnd(reason: BotEndReason | null, won: boolean, botName: string): string {
  switch (reason) {
    case "checkmate":
      return won ? `You checkmated the ${botName}.` : `The ${botName} delivered checkmate.`;
    case "resignation":
      return "You resigned.";
    case "stalemate":
      return "Draw by stalemate: no legal moves left.";
    case "threefold":
      return "Draw by threefold repetition.";
    case "insufficient":
      return "Draw by insufficient material.";
    case "draw":
      return "Draw by the fifty-move rule.";
    default:
      return "";
  }
}

interface ChessBotGameProps {
  level: BotLevel;
  playerColor: ChessColor;
  onExit: () => void;
}

export function ChessBotGame({ level, playerColor, onExit }: ChessBotGameProps) {
  const { user } = useAuth();
  const [confirmResign, setConfirmResign] = useState(false);
  const botName = botDisplayName(level);

  const {
    fen,
    turn,
    botColor,
    isMyTurn,
    isCheck,
    moveHistory,
    lastMove,
    capturedPieces,
    winner,
    endReason,
    saveState,
    onPieceDrop,
    getPossibleMoves,
    resign,
    restart,
  } = useChessBot(level, playerColor, user ? { id: user.id, username: user.username } : null);

  const isWhite = playerColor === "w";
  const finished = winner !== null;
  const won = winner === playerColor;
  const draw = winner === "draw";

  const handleResign = () => {
    setConfirmResign(false);
    if (moveHistory.length === 0) {
      onExit();
      return;
    }
    resign();
  };

  const handleRestart = () => {
    setConfirmResign(false);
    restart();
  };

  return (
    <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <div className="lg:col-span-8 flex flex-col items-center space-y-3 w-full">
        <div className="w-full max-w-[540px] flex justify-between items-center px-1">
          <span className="text-xs font-bold uppercase tracking-wider text-foreground-muted">
            Practice vs {botName}
          </span>
          <span className="rounded-md border border-border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-foreground-secondary">
            Unranked
          </span>
        </div>

        <div className="w-full max-w-[540px]">
          <PlayerCard
            username={botName}
            color={botColor}
            isCurrentTurn={!finished && turn === botColor}
            isMe={false}
            capturedPieces={isWhite ? capturedPieces.capturedByBlack : capturedPieces.capturedByWhite}
            timeLeft={0}
            timerActive={false}
            showClock={false}
          />
        </div>

        <ChessBoard
          fen={fen}
          orientation={isWhite ? "white" : "black"}
          isMyTurn={isMyTurn}
          myColor={playerColor}
          lastMove={lastMove}
          onPieceDrop={onPieceDrop}
          getPossibleMoves={getPossibleMoves}
          disabled={finished}
        />

        <div className="w-full max-w-[540px]">
          <PlayerCard
            username={user?.username || "You"}
            avatarUrl={user?.avatarUrl || null}
            color={playerColor}
            isCurrentTurn={isMyTurn}
            isMe={true}
            capturedPieces={isWhite ? capturedPieces.capturedByWhite : capturedPieces.capturedByBlack}
            timeLeft={0}
            timerActive={false}
            showClock={false}
          />
        </div>
      </div>

      <div className="lg:col-span-4 flex flex-col space-y-4 w-full max-w-[540px] lg:max-w-none mx-auto self-stretch">
        {finished ? (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`p-5 rounded-2xl border text-center space-y-4 ${
              won
                ? "border-emerald-500/40 bg-emerald-500/10"
                : draw
                ? "border-border bg-surface"
                : "border-rose-500/40 bg-rose-500/10"
            }`}
            role="status"
          >
            <div>
              <h2
                className={`text-2xl font-extrabold ${
                  won ? "text-emerald-400" : draw ? "text-foreground" : "text-rose-400"
                }`}
              >
                {won ? "Victory" : draw ? "Draw" : "Defeat"}
              </h2>
              <p className="text-xs text-foreground-secondary font-medium mt-1.5">
                {describeEnd(endReason, won, botName)}
              </p>
            </div>
            <div className="p-3 bg-background/60 border border-border rounded-xl text-xs space-y-1.5 text-foreground-secondary text-left">
              <div className="flex justify-between">
                <span>Opponent</span>
                <span className="font-semibold text-foreground">{botName}</span>
              </div>
              <div className="flex justify-between">
                <span>You played</span>
                <span className="font-semibold text-foreground">{isWhite ? "White" : "Black"}</span>
              </div>
              <div className="flex justify-between">
                <span>Total moves</span>
                <span className="font-semibold text-foreground font-mono tabular-nums">
                  {moveHistory.length}
                </span>
              </div>
            </div>
            <BotSaveNote state={saveState} />
            <div className="space-y-2">
              <button
                type="button"
                onClick={handleRestart}
                className="w-full py-3 px-4 rounded-xl bg-cta text-cta-foreground hover:bg-cta-hover font-bold text-sm transition-colors"
              >
                Play Again
              </button>
              <button
                type="button"
                onClick={onExit}
                className="w-full py-2.5 px-4 bg-surface hover:bg-surface-hover text-foreground font-semibold rounded-xl border border-border transition-colors text-xs"
              >
                Change Difficulty
              </button>
            </div>
          </motion.div>
        ) : (
          <div
            className={`p-4 rounded-2xl border text-center transition-colors ${
              isMyTurn && isCheck
                ? "bg-red-500/10 border-red-500/40"
                : isMyTurn
                ? "bg-emerald-500/10 border-emerald-500/40"
                : "bg-surface border-border"
            }`}
            aria-live="polite"
          >
            <div className="text-xs uppercase tracking-wider font-semibold text-foreground-muted">
              Current Status
            </div>
            <div
              className={`text-base font-bold mt-1 ${
                isMyTurn ? (isCheck ? "text-red-400" : "text-emerald-400") : "text-foreground-secondary"
              }`}
            >
              {isMyTurn
                ? isCheck
                  ? "Your turn — you are in check"
                  : "Your turn — make a move"
                : `${botName} is thinking...`}
            </div>
          </div>
        )}

        <div className="flex-1 min-h-[180px]">
          <MoveHistory moves={moveHistory} />
        </div>

        {!finished &&
          (confirmResign ? (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/5 p-3 space-y-2">
              <p className="text-xs text-foreground-secondary text-center">
                {moveHistory.length === 0
                  ? "Leave this game?"
                  : "Resign? This game is saved as a loss."}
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
                  {moveHistory.length === 0 ? "Leave" : "Resign"}
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmResign(true)}
              className="py-2.5 px-4 bg-surface hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/40 text-foreground-secondary font-semibold rounded-xl border border-border transition-colors text-xs"
            >
              {moveHistory.length === 0 ? "Leave Game" : "Resign"}
            </button>
          ))}
      </div>
    </div>
  );
}
