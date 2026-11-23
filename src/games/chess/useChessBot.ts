"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { Chess, DEFAULT_POSITION, type Square } from "chess.js";
import type { ChessColor, ChessMoveRecord } from "@/types/socket";
import type { BotSaveState } from "@/components/shared/BotSetupCard";
import { chooseChessMove } from "./chessBot";
import { deriveCapturedPieces } from "./useChess";
import {
  playMoveSound,
  playCaptureSound,
  playCheckSound,
  playVictorySound,
  playDefeatSound,
} from "./soundEffects";
import { createBotGameId, recordBotMatch, type BotLevel } from "@/lib/botMatch";

export type BotEndReason =
  | "checkmate"
  | "stalemate"
  | "threefold"
  | "insufficient"
  | "draw"
  | "resignation";

/** Minimum time the bot "thinks" so its reply doesn't land mid-animation. */
const BOT_DELAY_MS = 450;

interface BotUser {
  id?: string;
  username: string;
}

/**
 * Local chess game against the built-in bot. No sockets, no clock:
 * the position lives in a chess.js instance and the bot replies after
 * each player move. Finished games are recorded as unranked bot matches.
 */
export function useChessBot(level: BotLevel, playerColor: ChessColor, user: BotUser | null) {
  const botColor: ChessColor = playerColor === "w" ? "b" : "w";

  const chessRef = useRef(new Chess());
  const finishedRef = useRef(false);
  const gameIdRef = useRef(createBotGameId());
  const startedAtRef = useRef<number | null>(null);

  const [fen, setFen] = useState(DEFAULT_POSITION);
  const [moveHistory, setMoveHistory] = useState<ChessMoveRecord[]>([]);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [winner, setWinner] = useState<ChessColor | "draw" | null>(null);
  const [endReason, setEndReason] = useState<BotEndReason | null>(null);
  const [saveState, setSaveState] = useState<BotSaveState>("idle");

  const finish = useCallback(
    (result: ChessColor | "draw", reason: BotEndReason) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      setWinner(result);
      setEndReason(reason);
      if (result === playerColor) playVictorySound();
      else if (result !== "draw") playDefeatSound();

      if (!user) {
        setSaveState("guest");
        return;
      }
      setSaveState("saving");
      const startedAt = startedAtRef.current ?? Date.now();
      recordBotMatch(gameIdRef.current, {
        gameType: "chess",
        botLevel: level,
        user,
        result: result === "draw" ? "draw" : result === playerColor ? "win" : "loss",
        playerSide: playerColor,
        moves: chessRef.current.history().length,
        durationSeconds: Math.round((Date.now() - startedAt) / 1000),
        reason,
      }).then((ok) => setSaveState(ok ? "saved" : "failed"));
    },
    [user, level, playerColor]
  );

  /** Sync React state from the chess instance and detect the end of the game. */
  const afterMove = useCallback(
    (move: { from: string; to: string; san: string; color: ChessColor; captured?: string; promotion?: string }) => {
      const chess = chessRef.current;
      const nextFen = chess.fen();
      if (startedAtRef.current === null) startedAtRef.current = Date.now();
      setFen(nextFen);
      setLastMove({ from: move.from, to: move.to });
      setMoveHistory((prev) => [
        ...prev,
        {
          from: move.from,
          to: move.to,
          san: move.san,
          color: move.color,
          captured: move.captured,
          promotion: move.promotion,
          fen: nextFen,
        },
      ]);

      if (chess.isCheckmate()) {
        finish(move.color, "checkmate");
        return;
      }
      if (chess.isStalemate()) return finish("draw", "stalemate");
      if (chess.isThreefoldRepetition()) return finish("draw", "threefold");
      if (chess.isInsufficientMaterial()) return finish("draw", "insufficient");
      if (chess.isDraw()) return finish("draw", "draw");

      if (move.captured) playCaptureSound();
      else playMoveSound();
      if (chess.isCheck()) playCheckSound();
    },
    [finish]
  );

  // Bot's turn.
  const turn = fen.split(" ")[1] as ChessColor;
  useEffect(() => {
    if (winner || turn !== botColor) return;
    const timer = setTimeout(() => {
      if (finishedRef.current) return;
      const chess = chessRef.current;
      const choice = chooseChessMove(chess.fen(), level);
      if (!choice) return;
      const move = chess.move(choice);
      afterMove(move);
    }, BOT_DELAY_MS);
    return () => clearTimeout(timer);
  }, [fen, turn, winner, botColor, level, afterMove]);

  const isMyTurn = !winner && turn === playerColor;

  const onPieceDrop = useCallback(
    (sourceSquare: string, targetSquare: string): boolean => {
      if (finishedRef.current) return false;
      const chess = chessRef.current;
      if (chess.turn() !== playerColor) return false;
      const piece = chess.get(sourceSquare as Square);
      const isPromotion =
        piece?.type === "p" &&
        ((piece.color === "w" && targetSquare[1] === "8") ||
          (piece.color === "b" && targetSquare[1] === "1"));
      try {
        const move = chess.move({
          from: sourceSquare,
          to: targetSquare,
          promotion: isPromotion ? "q" : undefined,
        });
        afterMove(move);
        return true;
      } catch {
        return false; // illegal move
      }
    },
    [playerColor, afterMove]
  );

  const getPossibleMoves = useCallback((square: string): string[] => {
    try {
      return chessRef.current.moves({ square: square as Square, verbose: true }).map((m) => m.to);
    } catch {
      return [];
    }
  }, []);

  const resign = useCallback(() => {
    if (finishedRef.current) return;
    finish(botColor, "resignation");
  }, [finish, botColor]);

  const restart = useCallback(() => {
    chessRef.current = new Chess();
    finishedRef.current = false;
    gameIdRef.current = createBotGameId();
    startedAtRef.current = null;
    setFen(DEFAULT_POSITION);
    setMoveHistory([]);
    setLastMove(null);
    setWinner(null);
    setEndReason(null);
    setSaveState("idle");
  }, []);

  const capturedPieces = useMemo(() => deriveCapturedPieces(fen), [fen]);
  const isCheck = useMemo(() => {
    try {
      return new Chess(fen).isCheck();
    } catch {
      return false;
    }
  }, [fen]);

  return {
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
  };
}
