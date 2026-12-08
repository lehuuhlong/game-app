"use client";

import { useState } from "react";
import { useAuth } from "@/components/auth";
import { BotSaveNote } from "@/components/shared/BotSetupCard";
import { ResultNote } from "@/components/notebook/ResultNote";
import { BTN_PRIMARY, FOCUS, LABEL } from "@/components/wall/ui";
import type { BotLevel } from "@/lib/botMatch";
import type { ChessColor } from "@/types/socket";
import { ChessBoard } from "./ChessBoard";
import { PlayerCard } from "./PlayerCard";
import { MoveHistory } from "./MoveHistory";
import { useChessBot, type BotEndReason } from "./useChessBot";
import { useTranslations } from "next-intl";

type BotEndKey = "checkmateWin" | "checkmateLoss" | "resignation" | "stalemate" | "threefold" | "insufficient" | "draw";

function endKey(reason: BotEndReason | null, won: boolean): BotEndKey | null {
  if (!reason) return null;
  if (reason === "checkmate") return won ? "checkmateWin" : "checkmateLoss";
  return reason;
}

interface ChessBotGameProps {
  level: BotLevel;
  playerColor: ChessColor;
  onExit: () => void;
}

export function ChessBotGame({ level, playerColor, onExit }: ChessBotGameProps) {
  const { user } = useAuth();
  const [confirmResign, setConfirmResign] = useState(false);
  const t = useTranslations("play.chess");
  const tr = useTranslations("play.room");
  const botName = tr(`botNames.${level}`);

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
  const endK = endKey(endReason, won);
  const endDetail = endK === "resignation" ? tr("resigned") : endK ? t(`bot.${endK}`, { bot: botName }) : "";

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
            {t("practiceVs", { bot: botName })}
          </span>
          <span className="rounded-md border border-border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-foreground-secondary">
            {tr("unranked")}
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
            username={user?.username || tr("youName")}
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
          <ResultNote
            outcome={won ? "win" : draw ? "draw" : "loss"}
            title={won ? tr("victoryPlain") : draw ? tr("draw") : tr("defeat")}
            detail={endDetail}
          >
            <dl className="space-y-1.5 rounded-[4px] border border-[#2b2614]/15 bg-paper/60 p-3 text-left text-xs text-[#5b5230]">
              <div className="flex justify-between gap-3">
                <dt>{t("opponent")}</dt>
                <dd className="font-semibold text-[#2b2614]">{botName}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt>{t("youPlayed")}</dt>
                <dd className="font-semibold text-[#2b2614]">{isWhite ? t("white") : t("black")}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt>{t("totalMoves")}</dt>
                <dd className="font-mono font-semibold tabular-nums text-[#2b2614]">{moveHistory.length}</dd>
              </div>
            </dl>
            <BotSaveNote state={saveState} />
            <button type="button" onClick={handleRestart} className={`${BTN_PRIMARY} w-full`}>
              {tr("playAgain")}
            </button>
            <button type="button" onClick={onExit} className={`btn-pencil h-10 min-h-10 w-full text-[13px] ${FOCUS}`}>
              {tr("changeDifficulty")}
            </button>
          </ResultNote>
        ) : (
          <div className="sheet relative rounded-[6px] p-4 text-center" aria-live="polite">
            <div className={`${LABEL} text-foreground-muted`}>{t("currentStatus")}</div>
            <div
              className={`mt-1 font-hand text-[18px] font-bold leading-snug ${
                isMyTurn ? (isCheck ? "text-pen" : "text-accent") : "text-foreground-secondary"
              }`}
            >
              {isMyTurn ? (
                isCheck ? (
                  t("yourTurnCheck")
                ) : (
                  <span className="hl">{t("yourTurnMove")}</span>
                )
              ) : (
                tr("botThinking", { bot: botName })
              )}
            </div>
          </div>
        )}

        <div className="flex-1 min-h-[180px]">
          <MoveHistory moves={moveHistory} />
        </div>

        {!finished &&
          (confirmResign ? (
            <div className="sticky-note relative space-y-2 p-3 [--note-color:var(--sticky-pink)] [--note-rot:-0.6deg]">
              <p className="text-center font-hand text-[16px] font-bold">
                {moveHistory.length === 0 ? tr("confirmLeave") : tr("confirmResign")}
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
                  {moveHistory.length === 0 ? tr("leave") : tr("resign")}
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmResign(true)}
              className={`min-h-10 rounded-[10px] border-[1.5px] border-border bg-surface px-4 text-sm font-semibold text-foreground-secondary transition-colors hover:border-pen hover:text-pen ${FOCUS}`}
            >
              {moveHistory.length === 0 ? tr("leaveGame") : tr("resign")}
            </button>
          ))}
      </div>
    </div>
  );
}
