"use client";

import React, { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/components/auth";
import { LoginModal } from "@/components/auth/LoginModal";
import { useChess } from "./useChess";
import { ChessBoard } from "./ChessBoard";
import { PlayerCard } from "./PlayerCard";
import { MoveHistory } from "./MoveHistory";
import { HeadToHeadBadge } from "@/components/shared/HeadToHeadBadge";
import { BotSetupCard } from "@/components/shared/BotSetupCard";
import { ChessBotGame } from "./ChessBotGame";
import type { BotLevel } from "@/lib/botMatch";
import type { ChessColor } from "@/types/socket";
import { ResultNote } from "@/components/notebook/ResultNote";
import { BTN_PRIMARY, FOCUS, HEADING, INPUT, LABEL } from "@/components/wall/ui";
import { useRoomDeepLink } from "@/lib/roomDeepLink";

function formatEndReason(
  reason: string | null,
  isWinner: boolean,
  isDraw: boolean
): string {
  switch (reason) {
    case "checkmate":
      return isWinner
        ? "Victory by Checkmate! You delivered checkmate."
        : "Defeat by Checkmate — Your King was checkmated.";
    case "stalemate":
      return "Draw by Stalemate — No legal moves available.";
    case "threefold":
      return "Draw by Threefold Repetition — Position repeated 3 times.";
    case "insufficient":
      return "Draw by Insufficient Material — Neither side has mating material.";
    case "resignation":
      return isWinner
        ? "Victory — Opponent resigned from the match."
        : "Defeat — You resigned from the match.";
    case "timeout":
      return isWinner
        ? "Victory on Time — Opponent ran out of time."
        : "Defeat on Time — Turn timer expired.";
    case "disconnect":
      return isWinner
        ? "Victory — Opponent disconnected from the match."
        : "Defeat — You disconnected from the match.";
    case "draw":
      return "The match ended in a draw.";
    default:
      return isWinner
        ? "You won the game!"
        : isDraw
        ? "The game ended in a draw."
        : "Opponent won the game.";
  }
}

export function GameChess() {
  const { user, isLoading } = useAuth();
  const [showLogin, setShowLogin] = useState(false);
  const [joinInput, setJoinInput] = useState("");
  const [copied, setCopied] = useState(false);
  const [showResignConfirm, setShowResignConfirm] = useState(false);
  const [botGame, setBotGame] = useState<{ level: BotLevel; color: ChessColor } | null>(null);

  const {
    screen,
    room,
    roomId,
    playerId,
    myColor,
    myInfo,
    opponentInfo,
    orientation,
    isMyTurn,
    fen,
    gameState,
    lastMove,
    capturedPieces,
    winner,
    endReason,
    error,
    joinError,
    statusMsg,
    whiteTime,
    blackTime,
    myTime,
    opponentTime,
    timeLeft,
    timerActive,
    createRoom,
    joinRoom,
    leaveRoom,
    onPieceDrop,
    getPossibleMoves,
    resign,
    rematch,
  } = useChess(user?.username || "Guest");

  const handleCreateRoom = useCallback(() => {
    if (!user) {
      setShowLogin(true);
      return;
    }
    createRoom();
  }, [user, createRoom]);

  const handleJoinRoom = useCallback(() => {
    if (!user) {
      setShowLogin(true);
      return;
    }
    joinRoom(joinInput);
  }, [user, joinInput, joinRoom]);

  // Invite links (/games/chess?room=CODE): fill the code in and join like the Join button
  useRoomDeepLink({
    active: !isLoading && !botGame && screen === "lobby",
    canJoin: !!user,
    onCode: setJoinInput,
    onJoin: joinRoom,
    onNeedIdentity: () => setShowLogin(true),
  });

  const handleCopyCode = useCallback(() => {
    if (!roomId) return;
    navigator.clipboard.writeText(roomId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [roomId]);

  const handleConfirmResign = useCallback(() => {
    setShowResignConfirm(false);
    resign();
  }, [resign]);

  // Determine opponent player info & my info
  const whitePlayer = gameState?.whitePlayer;
  const blackPlayer = gameState?.blackPlayer;
  const isWhite = myColor === "w";

  // Check if I won or lost
  const isWinner = winner && myColor && winner === myColor;
  const isLoser = winner && myColor && winner !== "draw" && winner !== myColor;
  const isDrawGame = winner === "draw";

  return (
    <>
      {showLogin && (
        <LoginModal
          title="Enter your username"
          subtitle="You need a username to play online Chess"
          onSuccess={() => setShowLogin(false)}
          onClose={() => setShowLogin(false)}
        />
      )}

      <div className="flex flex-col items-center gap-6 mx-auto max-w-5xl">
        {/* Header */}
        <div className="w-full text-center sm:text-left">
          <h1 className="font-hand text-[clamp(2rem,4.4vw,2.75rem)] font-bold leading-tight tracking-[-0.005em] text-accent">Chess</h1>
          <p className="text-sm text-foreground-secondary mt-0.5">
            {botGame
              ? "Standard rules • Practice vs bot • Untimed"
              : "Standard rules • Online 2-player or practice vs bot • 15:00 clock per player online"}
          </p>
        </div>

        {/* ── PRACTICE VS BOT ───────────────────────────────────── */}
        {botGame && (
          <ChessBotGame
            key={`${botGame.level}-${botGame.color}`}
            level={botGame.level}
            playerColor={botGame.color}
            onExit={() => setBotGame(null)}
          />
        )}

        {/* ── LOBBY ─────────────────────────────────────────────── */}
        {!botGame && screen === "lobby" && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="sheet taped relative divide-y divide-dashed divide-border-hover [--tape-rot:2deg] [--tape-x:30%] w-full max-w-md mx-auto"
          >
            <BotSetupCard<ChessColor>
              sides={[
                { id: "w", label: "White" },
                { id: "b", label: "Black" },
              ]}
              defaultSide="w"
              signedIn={!!user}
              section
              onStart={(level, color) => setBotGame({ level, color })}
            />

            <div className="relative space-y-4 p-5 sm:p-6">
              <h2 className={`${HEADING} text-[1.6rem] leading-none`}>Create a Room</h2>
              <p className="text-sm text-foreground-secondary">
                Start a new game and share the room code with your friend.
              </p>
              <button
                onClick={handleCreateRoom}
                className={`${BTN_PRIMARY} w-full`}
              >
                Create Room
              </button>
            </div>

            <div className="relative space-y-3 p-5 sm:p-6">
              <h2 className={`${HEADING} text-[1.6rem] leading-none`}>Join a Room</h2>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={joinInput}
                  onChange={(e) => setJoinInput(e.target.value.toUpperCase())}
                  onKeyDown={(e) => e.key === "Enter" && handleJoinRoom()}
                  placeholder="Room code..."
                  maxLength={6}
                  className={`${INPUT} min-w-0 flex-1 font-mono uppercase tracking-widest`}
                />
                <button
                  onClick={handleJoinRoom}
                  className={`btn-pencil h-11 shrink-0 px-4 text-[14px] ${FOCUS}`}
                >
                  Join
                </button>
              </div>
              {joinError && <p role="alert" className="font-hand text-[15px] font-bold text-pen">{joinError}</p>}
            </div>
          </motion.div>
        )}

        {/* ── WAITING ─────────────────────────────────────────────── */}
        {screen === "waiting" && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md mx-auto text-center"
          >
            <div className="sheet taped relative space-y-5 rounded-[6px] p-8">
              <div className="mx-auto h-12 w-12 rounded-full border-[3px] border-accent border-t-transparent motion-safe:animate-spin" />
              <h2 className={`${HEADING} text-[1.7rem] leading-tight`}>
                {statusMsg || "Waiting for opponent..."}
              </h2>

              <div className="sticky-note relative mx-auto max-w-xs p-5 [--note-rot:-1.5deg]">
                <p className={`${LABEL} mb-1 text-[#5b5230]`}>Room code</p>
                <div className="flex items-center justify-center gap-3">
                  <p className="text-4xl font-extrabold text-accent font-mono tracking-widest">
                    {roomId}
                  </p>
                  <button
                    onClick={handleCopyCode}
                    className={`rounded-[8px] border-[1.5px] border-accent/40 bg-paper/70 p-2 text-accent transition-colors hover:bg-paper ${FOCUS}`}
                    title="Copy Room Code"
                    aria-label="Copy room code"
                  >
                    {copied ? (
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <polyline points="20 6 9 17 4 12"></polyline>
                      </svg>
                    ) : (
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                      </svg>
                    )}
                  </button>
                </div>
                <p className="mt-2 font-hand text-[15px] text-[#5b5230]">Share it with your friend</p>
                <p className="mt-1 font-hand text-[14px] font-bold text-pen">The room closes in 3 minutes if the match does not start</p>
              </div>

              <div className="space-y-1 text-sm text-foreground-secondary">
                {room?.players.map((p, i) => (
                  <div key={p.id} className="flex items-center justify-center gap-2">
                    <div className="h-2 w-2 rounded-full bg-accent" />
                    <span className="font-semibold text-foreground">{p.username}</span>
                    <span className="font-hand text-[15px] font-bold text-foreground-muted">
                      ({i === 0 ? "White" : "Black"})
                    </span>
                  </div>
                ))}
                {user?.username && room && room.players.length >= 2 && (
                  <div className="pt-2 flex justify-center">
                    <HeadToHeadBadge
                      player1={user.username}
                      player2={room.players.find((p) => p.username !== user.username)?.username || ""}
                      gameType="chess"
                      compact
                    />
                  </div>
                )}
              </div>

              <button
                onClick={leaveRoom}
                className={`font-hand text-[16px] font-bold text-foreground-secondary underline decoration-dashed underline-offset-4 transition-colors hover:text-pen ${FOCUS}`}
              >
                Cancel
              </button>
            </div>
          </motion.div>
        )}

        {/* ── PLAYING & FINISHED SCREENS ──────────────────────────── */}
        {(screen === "playing" || screen === "finished") && (
          <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Main Left/Center Board Column */}
            <div className="lg:col-span-8 flex flex-col items-center space-y-3 w-full">
              {/* Rival Badge if 2 players */}
              {user?.username && (
                <div className="w-full max-w-[540px] flex justify-between items-center px-1">
                  <span className={`${LABEL} text-foreground-muted`}>Room <span className="font-mono text-accent">{roomId}</span></span>
                  <HeadToHeadBadge
                    player1={user.username}
                    player2={
                      isWhite
                        ? blackPlayer?.username || opponentInfo?.username || ""
                        : whitePlayer?.username || opponentInfo?.username || ""
                    }
                    gameType="chess"
                    compact
                  />
                </div>
              )}

              {/* Top: Opponent Card */}
              <div className="w-full max-w-[540px]">
                <PlayerCard
                  username={
                    isWhite
                      ? blackPlayer?.username || opponentInfo?.username || "Opponent"
                      : whitePlayer?.username || opponentInfo?.username || "Opponent"
                  }
                  color={isWhite ? "b" : "w"}
                  isCurrentTurn={gameState?.currentTurn === (isWhite ? "b" : "w")}
                  isMe={false}
                  capturedPieces={
                    isWhite
                      ? capturedPieces.capturedByBlack
                      : capturedPieces.capturedByWhite
                  }
                  timeLeft={opponentTime}
                  timerActive={timerActive}
                />
              </div>

              {/* Interactive Chessboard */}
              <ChessBoard
                fen={fen}
                orientation={orientation}
                isMyTurn={isMyTurn}
                myColor={myColor}
                lastMove={lastMove}
                onPieceDrop={onPieceDrop}
                getPossibleMoves={getPossibleMoves}
                disabled={screen === "finished"}
              />

              {/* Bottom: Local Player Card */}
              <div className="w-full max-w-[540px]">
                <PlayerCard
                  username={myInfo?.username || user?.username || "You"}
                  avatarUrl={user?.avatarUrl || null}
                  color={myColor || "w"}
                  isCurrentTurn={isMyTurn}
                  isMe={true}
                  capturedPieces={
                    isWhite
                      ? capturedPieces.capturedByWhite
                      : capturedPieces.capturedByBlack
                  }
                  timeLeft={myTime}
                  timerActive={timerActive}
                />
              </div>
            </div>

            {/* Right Column: Move History & Match Controls */}
            <div className="lg:col-span-4 flex flex-col space-y-4 w-full max-w-[540px] lg:max-w-none mx-auto self-stretch">
              {/* Turn Status Banner / Game Over Result Card */}
              {screen === "finished" ? (
                <ResultNote
                  outcome={isWinner ? "win" : isDrawGame ? "draw" : "loss"}
                  title={isWinner ? "Victory!" : isDrawGame ? "Draw Game" : "Defeat"}
                  detail={formatEndReason(endReason, !!isWinner, !!isDrawGame)}
                >
                  <dl className="space-y-1.5 rounded-[4px] border border-[#2b2614]/15 bg-paper/60 p-3 text-left text-xs text-[#5b5230]">
                    <div className="flex justify-between gap-3">
                      <dt>White</dt>
                      <dd className="truncate font-semibold text-[#2b2614]">{whitePlayer?.username || "Player 1"}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt>Black</dt>
                      <dd className="truncate font-semibold text-[#2b2614]">{blackPlayer?.username || "Player 2"}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt>Total moves</dt>
                      <dd className="font-mono font-semibold tabular-nums text-[#2b2614]">{gameState?.moveHistory.length || 0}</dd>
                    </div>
                  </dl>
                  <button onClick={rematch} className={`${BTN_PRIMARY} w-full`}>
                    Rematch (switch colors)
                  </button>
                  <button onClick={leaveRoom} className={`btn-pencil h-10 min-h-10 w-full text-[13px] ${FOCUS}`}>
                    Back to Lobby
                  </button>
                </ResultNote>
              ) : (
                <div className="sheet relative rounded-[6px] p-4 text-center" aria-live="polite">
                  <div className={`${LABEL} text-foreground-muted`}>Current status</div>
                  <div className="mt-1 font-hand text-[18px] font-bold leading-snug">
                    {isMyTurn ? (
                      gameState?.isCheck && !gameState?.isCheckmate ? (
                        <span className="inline-flex items-center justify-center gap-2 text-pen">
                          <span className="inline-block h-2.5 w-2.5 rounded-full bg-pen motion-safe:animate-ping" />
                          Your turn — you are in check!
                        </span>
                      ) : (
                        <span className="hl text-accent">Your turn — make a move</span>
                      )
                    ) : gameState?.isCheck && !gameState?.isCheckmate ? (
                      <span className="text-foreground-secondary">Waiting for opponent (in check)</span>
                    ) : (
                      <span className="text-foreground-secondary">Waiting for opponent…</span>
                    )}
                  </div>
                </div>
              )}

              {/* Move History */}
              <div className="flex-1 min-h-[180px]">
                <MoveHistory moves={gameState?.moveHistory || []} />
              </div>

              {/* Actions Bar (Playing Only) */}
              {screen === "playing" && (
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <button
                    onClick={() => setShowResignConfirm(true)}
                    className={`min-h-10 rounded-[10px] border-[1.5px] border-border bg-surface px-4 text-sm font-semibold text-foreground-secondary transition-colors hover:border-pen hover:text-pen ${FOCUS}`}
                  >
                    Resign
                  </button>

                  <button
                    onClick={leaveRoom}
                    className={`min-h-10 rounded-[10px] border-[1.5px] border-border bg-surface px-4 text-sm font-semibold text-foreground-secondary transition-colors hover:border-border-hover hover:text-foreground ${FOCUS}`}
                  >
                    Leave Game
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── RESIGN CONFIRMATION MODAL ───────────────────────────── */}
        <AnimatePresence>
          {showResignConfirm && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-[rgb(30_26_20/0.45)] p-4 backdrop-blur-[2px]"
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="chess-resign-title"
                className="sheet taped relative w-full max-w-sm space-y-4 rounded-[6px] p-6 pt-8 text-center"
              >
                <h3 id="chess-resign-title" className={`${HEADING} text-[1.7rem] leading-none`}>
                  Resign the match?
                </h3>
                <p className="text-sm text-foreground-secondary">
                  Resigning will concede the victory to your opponent immediately.
                </p>
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <button
                    onClick={() => setShowResignConfirm(false)}
                    className={`btn-pencil h-11 text-[14px] ${FOCUS}`}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleConfirmResign}
                    className={`btn-pen h-11 text-[14px] ${FOCUS}`}
                  >
                    Yes, Resign
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
