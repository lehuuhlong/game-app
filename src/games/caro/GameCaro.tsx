"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { Socket } from "socket.io-client";
import { connectGameSocket } from "@/lib/gameSocket";
import { CaroBoard } from "./CaroBoard";
import { LoginModal } from "@/components/auth/LoginModal";
import { useAuth } from "@/components/auth";
import { checkWin } from "./winDetection";
import type { CellValue, Player } from "./types";
import { HeadToHeadBadge } from "@/components/shared/HeadToHeadBadge";
import { BotSetupCard } from "@/components/shared/BotSetupCard";
import { CaroBotGame } from "./CaroBotGame";
import { ResultNote, type MatchOutcome } from "@/components/notebook/ResultNote";
import { BTN_PRIMARY, FOCUS, HEADING, INPUT, LABEL } from "@/components/wall/ui";
import type { BotLevel } from "@/lib/botMatch";
import type { SignedMatchResult } from "@/types/socket";
import { isSignedRecorder, relayedStats, signedMatchData, signedMatchPlayers } from "@/lib/signedMatch";
import { useRoomDeepLink } from "@/lib/roomDeepLink";
import { useRoomRequest, useWarmSocket } from "@/hooks/useRoomRequest";
import { useRoomLink } from "@/hooks/useRoomLink";
import { RoomLinkNotice, RematchFromNote } from "@/components/shared/RoomLinkNotice";
import { useTranslations } from "next-intl";
import { useErrorText } from "@/i18n/errorText";

const GRID_SIZE = 25;
const TURN_SECONDS = 30;
type Screen = "lobby" | "waiting" | "playing" | "finished";
type StatusKey = "waiting" | "connected" | "opponentLeftWaiting" | "opponentLeft";
type WinnerKey = "" | "draw" | "timeoutWin" | "disconnectWin" | "fiveWin" | "timeoutLoss" | "disconnectLoss" | "fiveLoss";

function makeEmptyBoard(): CellValue[][] {
  return Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(null));
}

export function GameCaro() {
  const t = useTranslations("play.caro");
  const tr = useTranslations("play.room");
  const errorText = useErrorText();
  const { user, refreshUser, isLoading } = useAuth();
  const userRef = useRef(user);
  userRef.current = user;
  const refreshUserRef = useRef(refreshUser);
  refreshUserRef.current = refreshUser;

  const [showLogin, setShowLogin] = useState(false);
  const [botGame, setBotGame] = useState<{ level: BotLevel; symbol: Player } | null>(null);
  const [screenState, setScreenState] = useState<Screen>("lobby");
  const screenRef = useRef<Screen>("lobby");
  const screen = screenState;
  const setScreen = useCallback((s: Screen) => {
    screenRef.current = s;
    setScreenState(s);
  }, []);
  const [joinInput, setJoinInput] = useState("");
  const [joinError, setJoinError] = useState("");
  const [statusMsg, setStatusMsg] = useState<StatusKey>("waiting");
  const [copied, setCopied] = useState(false);
  const roomRequest = useRoomRequest();

  // Room info
  const roomIdRef = useRef("");
  const myPlayerIdRef = useRef("");
  const mySymbolRef = useRef<Player | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const playersRef = useRef<{ id: string; username: string; userId?: string }[]>([]);
  const allPlayersRef = useRef<{ id: string; username: string; userId?: string }[]>([]);
  const moveCountRef = useRef(0);
  const matchSubmittedToApiRef = useRef(false);
  const matchSavedViaSocketRef = useRef(false);
  const fallbackSubmitTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Game state (kept in refs to avoid stale closure issues + also in state for rendering)
  const boardRef = useRef<CellValue[][]>(makeEmptyBoard());
  const currentTurnRef = useRef<Player>("X");
  const gameStartedRef = useRef(false); // true after first move

  const [board, setBoard] = useState<CellValue[][]>(makeEmptyBoard());
  const [currentTurn, setCurrentTurn] = useState<Player>("X");
  const [winningCells, setWinningCells] = useState<{ row: number; col: number }[]>([]);
  const [lastMove, setLastMove] = useState<{ row: number; col: number } | null>(null);
  const [players, setPlayers] = useState<{ id: string; username: string }[]>([]);
  const [roomId, setRoomId] = useState("");
  const [moveCount, setMoveCount] = useState(0);
  const [winnerMsg, setWinnerMsg] = useState<WinnerKey>("");

  // Timer
  const [timeLeft, setTimeLeft] = useState(TURN_SECONDS);
  const [timerActive, setTimerActive] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setTimerActive(false);
  }, []);

  const startTimer = useCallback(() => {
    stopTimer();
    setTimeLeft(TURN_SECONDS);
    setTimerActive(true);
    timerRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          // Time's up — the player whose turn it is loses
          stopTimer();
          const loser = currentTurnRef.current;
          socketRef.current?.emit("timeout_turn", {
            roomId: roomIdRef.current,
            losingPlayer: loser,
          });
          return 0;
        }
        return t - 1;
      });
    }, 1000);
  }, [stopTimer]);

  const getSocket = useCallback((): Socket => {
    if (!socketRef.current) {
      const socketUrl =
        process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:4000";
      socketRef.current = connectGameSocket(socketUrl, {
        transports: ["websocket", "polling"],
      });
    }
    return socketRef.current;
  }, []);

  const matchSavedRef = useRef(false);

  /**
   * Shows the result. The record is posted only from the server's game_over, which carries the
   * signed result (`signed`); the local win check on move_made just updates the screen early.
   */
  const handleGameOver = useCallback((
    winnerSymbol: string | null,
    reason: "win" | "timeout" | "disconnect" = "win",
    signed?: SignedMatchResult,
  ) => {
    stopTimer();
    setScreen("finished");

    const isDraw = !winnerSymbol || winnerSymbol === "draw";
    const isMe = !isDraw && winnerSymbol === mySymbolRef.current;
    
    if (isDraw) {
      setWinnerMsg("draw");
    } else if (isMe) {
      if (reason === "timeout") {
        setWinnerMsg("timeoutWin");
      } else if (reason === "disconnect") {
        setWinnerMsg("disconnectWin");
      } else {
        setWinnerMsg("fiveWin");
      }
    } else {
      if (reason === "timeout") {
        setWinnerMsg("timeoutLoss");
      } else if (reason === "disconnect") {
        setWinnerMsg("disconnectLoss");
      } else {
        setWinnerMsg("fiveLoss");
      }
    }

    if (!signed || matchSavedRef.current) return;
    matchSavedRef.current = true;
    if (fallbackSubmitTimerRef.current) clearTimeout(fallbackSubmitTimerRef.current);

    // Record match to MongoDB for Match History, Head-to-Head stats & User totals
    {
      const currentUser = userRef.current;

      const submitMatch = () => {
        if (matchSubmittedToApiRef.current) return;
        matchSubmittedToApiRef.current = true;

        fetch("/api/matches", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            gameType: "caro",
            players: signedMatchPlayers(signed),
            duration: signed.duration,
            gameData: {
              roomId: signed.roomId,
              moves: moveCountRef.current,
              winner: isDraw ? "draw" : winnerSymbol,
              reason,
              signed: signedMatchData(signed),
            },
          }),
        })
          .then((r) => r.json())
          .then((data) => {
            if (data && data.users && Array.isArray(data.users)) {
              // 1. Notify other players in the room via socket
              socketRef.current?.emit("match_saved", {
                roomId: roomIdRef.current,
                users: data.users,
              });

              // 2. Update current player's state
              const updatedMe = data.users.find(
                (x: any) =>
                  (currentUser?.id && x.id === currentUser.id) ||
                  (currentUser?.username && x.username === currentUser.username)
              );
              if (updatedMe) {
                refreshUserRef.current(updatedMe);
              }
            }
          })
          .catch((err) => console.error("Failed to post caro match:", err));
      };

      if (isSignedRecorder(signed, currentUser?.username)) {
        submitMatch();
      } else {
        // Fallback for loser: if winner closes tab or drops socket, ensure match is submitted
        // 6000ms gives winner ample time to complete POST and broadcast match_saved
        fallbackSubmitTimerRef.current = setTimeout(() => {
          if (!matchSavedViaSocketRef.current && !matchSubmittedToApiRef.current) {
            submitMatch();
          }
        }, 6000);
      }
    }
  }, [stopTimer, setScreen]);

  const setupSocket = useCallback((socket: Socket) => {
    socket.off("room_joined").off("player_joined").off("player_left")
      .off("game_started").off("move_made").off("game_over").off("error").off("room_expired")
      .off("match_saved");

    socket.on("match_saved", ({ users }: any) => {
      matchSavedViaSocketRef.current = true;
      if (fallbackSubmitTimerRef.current) clearTimeout(fallbackSubmitTimerRef.current);
      if (users && Array.isArray(users)) {
        const currentUser = userRef.current;
        const updatedMe = relayedStats(users, currentUser?.id);
        if (updatedMe) {
          refreshUserRef.current(updatedMe);
        }
      }
    });

    socket.on("room_expired", ({ message }: any) => {
      stopTimer();
      setJoinError(message || "Room expired: Game was not started within 3 minutes.");
      setScreen("lobby");
      roomIdRef.current = "";
      myPlayerIdRef.current = "";
      mySymbolRef.current = null;
      setRoomId("");
      setPlayers([]);
      allPlayersRef.current = [];
    });

    socket.on("room_joined", ({ room, playerId }: any) => {
      myPlayerIdRef.current = playerId;
      setPlayers(room.players);
      playersRef.current = room.players;
      if (room.players.length >= 2) {
        allPlayersRef.current = room.players;
      }
      setStatusMsg(room.players.length < 2 ? "waiting" : "connected");
      setScreen("waiting");
    });

    socket.on("player_joined", ({ room }: any) => {
      setPlayers(room.players);
      playersRef.current = room.players;
      if (room.players.length >= 2) {
        allPlayersRef.current = room.players;
      }
      setStatusMsg("connected");
    });

    socket.on("player_left", ({ room }: any) => {
      setPlayers(room.players);
      playersRef.current = room.players;
      if (screenRef.current === "playing") {
        if (gameStartedRef.current) {
          const mySymbol = mySymbolRef.current;
          handleGameOver(mySymbol, "disconnect");
          
          // Reset board
          const fresh = makeEmptyBoard();
          boardRef.current = fresh;
          currentTurnRef.current = "X";
          gameStartedRef.current = false;
          setBoard(fresh);
          setCurrentTurn("X");
          setWinningCells([]);
          setLastMove(null);
          setMoveCount(0);
          moveCountRef.current = 0;
        } else {
          setScreen("waiting");
          setStatusMsg("opponentLeftWaiting");
        }
      } else {
        setStatusMsg("opponentLeft");
      }
    });

    socket.on("game_started", ({ room, gameState }: any) => {
      // Determine my symbol: first player in room = X, second = O
      const idx = room.players.findIndex((p: any) => p.id === myPlayerIdRef.current);
      mySymbolRef.current = idx === 0 ? "X" : "O";
      setPlayers(room.players);
      playersRef.current = room.players;
      allPlayersRef.current = room.players;

      // Reset board
      matchSavedRef.current = false;
      matchSubmittedToApiRef.current = false;
      matchSavedViaSocketRef.current = false;
      if (fallbackSubmitTimerRef.current) clearTimeout(fallbackSubmitTimerRef.current);
      const fresh = makeEmptyBoard();
      boardRef.current = fresh;
      currentTurnRef.current = "X";
      gameStartedRef.current = false;
      setBoard(fresh);
      setCurrentTurn("X");
      setWinningCells([]);
      setLastMove(null);
      setMoveCount(0);
      moveCountRef.current = 0;
      setWinnerMsg("");
      setScreen("playing");
      // A resync after a reconnect carries the moves already played: restore them
      const played = gameState?.moveHistory?.length ?? 0;
      if (played > 0 && Array.isArray(gameState.board)) {
        const restored: CellValue[][] = gameState.board.map((r: CellValue[]) => [...r]);
        const last = gameState.moveHistory[played - 1];
        boardRef.current = restored;
        currentTurnRef.current = gameState.currentTurn === "O" ? "O" : "X";
        gameStartedRef.current = true;
        moveCountRef.current = played;
        setBoard(restored);
        setCurrentTurn(currentTurnRef.current);
        setMoveCount(played);
        if (last) setLastMove({ row: last.x, col: last.y });
        startTimer();
      }
      // The server turn clock runs from the start (first move included), so the timer starts now
      else startTimer();
    });

    socket.on("move_made", ({ move, gameState }: any) => {
      // Apply the move locally
      const newBoard = boardRef.current.map(r => [...r]);
      newBoard[move.x][move.y] = move.player;
      boardRef.current = newBoard;

      const newTurn: Player = move.player === "X" ? "O" : "X";
      currentTurnRef.current = newTurn;

      setBoard(newBoard);
      setCurrentTurn(newTurn);
      setLastMove({ row: move.x, col: move.y });
      setMoveCount((c) => {
        const next = c + 1;
        moveCountRef.current = next;
        return next;
      });

      // Check win
      const winning = checkWin(newBoard, move.x, move.y, move.player as Player);
      if (winning) {
        setWinningCells(winning);
        handleGameOver(move.player, "win");
        return;
      }

      // Start/restart timer after each move (game starts after first move)
      gameStartedRef.current = true;
      startTimer();
    });

    socket.on("game_over", ({ winner, reason, result }: any) => {
      handleGameOver(winner, reason || "timeout", result);
    });

    socket.on("error", ({ message }: any) => {
      setJoinError(message);
    });
  }, [stopTimer, startTimer, handleGameOver, setScreen]);

  useEffect(() => {
    return () => {
      if (fallbackSubmitTimerRef.current) clearTimeout(fallbackSubmitTimerRef.current);
      stopTimer();
      socketRef.current?.disconnect();
      socketRef.current = null;
    };
  }, [stopTimer]);

  const joinRoom = useCallback((id: string, action: "create" | "join" = "join") => {
    if (!user) { setShowLogin(true); return; }
    if (roomRequest.busy()) return;
    const socket = getSocket();
    roomIdRef.current = id;
    setRoomId(id);
    setupSocket(socket);
    roomRequest.begin(socket, setJoinError);
    socket.emit("join_room", {
      roomId: id,
      gameType: "caro",
      username: user.username,
      userId: user.id,
      action,
    });
  }, [user, getSocket, setupSocket, roomRequest]);

  const handleCreateRoom = () => {
    const newId = Math.random().toString(36).slice(2, 8).toUpperCase();
    joinRoom(newId, "create");
  };

  const joinByCode = (code: string) => {
    const id = code.trim().toUpperCase();
    if (!id) { setJoinError("Please enter a room code."); return; }
    setJoinError("");
    joinRoom(id, "join");
  };
  const handleJoinRoom = () => joinByCode(joinInput);

  // Connect while the signed-in player reads the lobby, so a click only waits for the room.
  useWarmSocket(!isLoading && !!user && !botGame && screen === "lobby", getSocket);

  // Invite links (/games/caro?room=CODE): fill the code in and join like the Join button
  useRoomDeepLink({
    active: !isLoading && !botGame && screen === "lobby",
    canJoin: !!user,
    onCode: setJoinInput,
    onJoin: joinByCode,
    onNeedIdentity: () => setShowLogin(true),
  });

  const handleCellClick = (row: number, col: number) => {
    if (screen !== "playing") return;
    if (currentTurnRef.current !== mySymbolRef.current) return;
    if (boardRef.current[row][col] !== null) return;

    socketRef.current?.emit("make_move", {
      roomId: roomIdRef.current,
      x: row,
      y: col,
      player: mySymbolRef.current,
    });
  };

  const handleLeaveRoom = () => {
    if (fallbackSubmitTimerRef.current) clearTimeout(fallbackSubmitTimerRef.current);
    stopTimer();
    socketRef.current?.emit("leave_room", { roomId: roomIdRef.current });
    socketRef.current?.disconnect();
    socketRef.current = null;
    roomIdRef.current = "";
    myPlayerIdRef.current = "";
    mySymbolRef.current = null;
    boardRef.current = makeEmptyBoard();
    currentTurnRef.current = "X";
    gameStartedRef.current = false;
    setScreen("lobby");
    setBoard(makeEmptyBoard());
    setCurrentTurn("X");
    setWinningCells([]);
    setLastMove(null);
    setMoveCount(0);
    setPlayers([]);
    setRoomId("");
    setWinnerMsg("");
    setJoinInput("");
    setJoinError("");
  };

  // Asking for a rematch only sends the vote: game_started (after both agreed) resets the board
  const handleRematch = () => {
    if (fallbackSubmitTimerRef.current) {
      clearTimeout(fallbackSubmitTimerRef.current);
      fallbackSubmitTimerRef.current = null;
    }
    matchSubmittedToApiRef.current = true;
    socketRef.current?.emit("restart_game", { roomId: roomIdRef.current });
  };

  // Connection loss, the opponent's grace window and rematch votes (shared with the other 1v1 games)
  const link = useRoomLink({
    socketRef,
    roomIdRef,
    gameType: "caro",
    active: screen !== "lobby",
    username: user?.username,
    restartEvents: ["game_started"],
    onGone: (_reason, message) => {
      if (screenRef.current === "finished") return;
      handleLeaveRoom();
      setJoinError(message);
    },
  });

  const isMyTurn = currentTurn === mySymbolRef.current;
  const timerPercent = (timeLeft / TURN_SECONDS) * 100;
  const timerColor = timeLeft <= 5 ? "bg-pen" : timeLeft <= 10 ? "bg-tape-gold" : "bg-accent";
  const resultOutcome: MatchOutcome = winnerMsg.endsWith("Win") ? "win" : winnerMsg === "draw" ? "draw" : "loss";

  return (
    <>
      {showLogin && (
        <LoginModal
          title={tr("loginTitle")}
          subtitle={tr("loginSubtitleOnline", { game: "Caro" })}
          onSuccess={() => setShowLogin(false)}
          onClose={() => setShowLogin(false)}
        />
      )}

      <div className="flex flex-col items-center gap-6 mx-auto max-w-5xl">
        {/* Header */}
        <div className="w-full text-center sm:text-left">
          <h1 className="font-hand text-[clamp(2rem,4.4vw,2.75rem)] font-bold leading-tight tracking-[-0.005em] text-accent">Caro</h1>
          <p className="text-sm text-foreground-secondary mt-0.5">
            {botGame
              ? t("subtitleBot")
              : t("subtitle", { seconds: TURN_SECONDS })}
          </p>
        </div>

        <RoomLinkNotice link={link} className="w-full" />

        {/* ── PRACTICE VS BOT ───────────────────────────────────── */}
        {botGame && (
          <CaroBotGame
            key={`${botGame.level}-${botGame.symbol}`}
            level={botGame.level}
            playerSymbol={botGame.symbol}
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
            <BotSetupCard<Player>
              sides={[
                { id: "X", label: t("sideX") },
                { id: "O", label: t("sideO") },
              ]}
              defaultSide="X"
              signedIn={!!user}
              section
              onStart={(level, symbol) => setBotGame({ level, symbol })}
            />

            <div className="relative space-y-4 p-5 sm:p-6">
              <h2 className={`${HEADING} text-[1.6rem] leading-none`}>{tr("createTitle")}</h2>
              <p className="text-sm text-foreground-secondary">{tr("createBody")}</p>
              <button onClick={handleCreateRoom} disabled={roomRequest.pending} aria-busy={roomRequest.pending} className={`${BTN_PRIMARY} w-full`}>
                {tr("create")}
              </button>
            </div>

            <div className="relative space-y-3 p-5 sm:p-6">
              <h2 className={`${HEADING} text-[1.6rem] leading-none`}>{tr("joinTitle")}</h2>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={joinInput}
                  onChange={(e) => setJoinInput(e.target.value.toUpperCase())}
                  onKeyDown={(e) => e.key === "Enter" && handleJoinRoom()}
                  placeholder={tr("codePlaceholder")}
                  maxLength={6}
                  className={`${INPUT} min-w-0 flex-1 font-mono uppercase tracking-widest`}
                />
                <button onClick={handleJoinRoom} disabled={roomRequest.pending} aria-busy={roomRequest.pending} className={`btn-pencil h-11 shrink-0 px-4 text-[14px] ${FOCUS}`}>
                  {tr("join")}
                </button>
              </div>
              {joinError && <p role="alert" className="font-hand text-[15px] font-bold text-pen">{errorText(joinError)}</p>}
            </div>
          </motion.div>
        )}

        {/* ── WAITING ─────────────────────────────────────────────── */}
        {screen === "waiting" && (
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-md mx-auto text-center">
            <div className="sheet taped relative space-y-5 rounded-[6px] p-8">
              <div className="mx-auto h-12 w-12 rounded-full border-[3px] border-accent border-t-transparent motion-safe:animate-spin" />
              <h2 className={`${HEADING} text-[1.7rem] leading-tight`}>{tr(statusMsg)}</h2>

              <div className="sticky-note relative mx-auto max-w-xs p-5 [--note-rot:-1.5deg]">
                <p className={`${LABEL} mb-1 text-[#5b5230]`}>{tr("code")}</p>
                <div className="flex items-center justify-center gap-3">
                  <p className="text-4xl font-extrabold text-accent font-mono tracking-widest">{roomId}</p>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(roomId);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                    }}
                    className={`rounded-[8px] border-[1.5px] border-accent/40 bg-paper/70 p-2 text-accent transition-colors hover:bg-paper ${FOCUS}`}
                    title={tr("copy")}
                    aria-label={tr("copy")}
                  >
                    {copied ? (
                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                    ) : (
                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
                    )}
                  </button>
                </div>
                <p className="mt-2 font-hand text-[15px] text-[#5b5230]">{tr("share")}</p>
                <p className="mt-1 font-hand text-[14px] font-bold text-pen">{tr("closesSoon")}</p>
              </div>

              <div className="space-y-1 text-sm text-foreground-secondary">
                {players.map((p, i) => (
                  <div key={p.id} className="flex items-center justify-center gap-2">
                    <div className="h-2 w-2 rounded-full bg-accent" />
                    <span>{p.username}</span>
                    <span className={`font-hand text-[16px] font-bold ${i === 0 ? "text-accent" : "text-pen"}`}>({i === 0 ? "X" : "O"})</span>
                  </div>
                ))}
              </div>

              <button onClick={handleLeaveRoom} className={`font-hand text-[16px] font-bold text-foreground-secondary underline decoration-dashed underline-offset-4 transition-colors hover:text-pen ${FOCUS}`}>{tr("cancel")}</button>
            </div>
          </motion.div>
        )}

        {/* ── PLAYING / FINISHED ─────────────────────────────────── */}
        {(screen === "playing" || screen === "finished") && (
          <div className="w-full flex flex-col lg:flex-row items-start gap-6">
            {/* Board */}
            <div className="flex-1 flex justify-center relative">
              <CaroBoard
                board={board}
                gridSize={GRID_SIZE}
                winningCells={winningCells}
                lastMove={lastMove ? { row: lastMove.row, col: lastMove.col, player: currentTurn === "X" ? "O" : "X", moveNumber: moveCount } : null}
                onCellClick={handleCellClick}
                disabled={!isMyTurn || screen === "finished"}
              />
            </div>

            {/* Side panel */}
            <div className="w-full lg:w-72 shrink-0 space-y-4">
              {/* Game Over / Result Card */}
              {screen === "finished" && (
                <ResultNote
                  outcome={resultOutcome}
                  title={resultOutcome === "win" ? tr("victory") : resultOutcome === "draw" ? tr("drawGame") : tr("defeat")}
                  detail={winnerMsg ? t(`result.${winnerMsg}`) : ""}
                >
                  <RematchFromNote from={link.rematchSent ? null : link.rematchFrom} />
                  <button
                    onClick={handleRematch}
                    disabled={players.length < 2 || link.rematchSent || link.lost || link.gone}
                    aria-busy={link.rematchSent}
                    className={`${BTN_PRIMARY} w-full`}
                  >
                    {link.rematchSent ? tr("rematchSent") : players.length < 2 ? tr("waiting") : tr("rematch")}
                  </button>
                  <button onClick={handleLeaveRoom} className={`btn-pencil h-10 min-h-10 w-full text-[13px] ${FOCUS}`}>
                    {tr("leaveRoom")}
                  </button>
                </ResultNote>
              )}

              {/* Timer */}
              {timerActive && screen === "playing" && (
                <div className="sheet relative rounded-[6px] p-4 text-center">
                  <p className={`${LABEL} mb-2 ${isMyTurn ? "text-pen" : "text-foreground-muted"}`}>
                    {isMyTurn ? <span className="hl">{tr("yourTurn")}</span> : tr("opponentTurn")}
                  </p>
                  <p className={`font-mono text-4xl font-extrabold tabular-nums ${timeLeft <= 5 ? "text-pen motion-safe:animate-pulse" : "text-foreground"}`}>
                    {tr("seconds", { s: timeLeft })}
                  </p>
                  <div className="mt-2 h-1.5 rounded-full bg-border overflow-hidden">
                    <motion.div
                      className={`h-full rounded-full transition-colors ${timerColor}`}
                      style={{ width: `${timerPercent}%` }}
                      transition={{ duration: 0.5 }}
                    />
                  </div>
                </div>
              )}

              {/* Waiting for first move */}
              {!timerActive && screen === "playing" && (
                <div className="sheet relative rounded-[6px] p-4 text-center">
                  <p className={`font-hand text-[17px] font-bold ${isMyTurn ? "text-accent" : "text-foreground-muted"}`}>
                    {isMyTurn ? <span className="hl">{tr("firstMoveMine")}</span> : tr("firstMoveTheirs")}
                  </p>
                </div>
              )}

              {/* Room + players */}
              <div className="sheet relative space-y-3 rounded-[6px] p-4">
                <div className="flex items-center justify-between">
                  <span className={`${LABEL} text-pen`}>{tr("room")}</span>
                  <span className="font-mono font-bold text-accent text-sm">{roomId}</span>
                </div>

                {user?.username && players.length >= 2 && (
                  <div className="pt-1 pb-1 flex justify-center">
                    <HeadToHeadBadge
                      player1={user.username}
                      player2={players.find((p) => p.username !== user.username)?.username || ""}
                      gameType="caro"
                      compact
                    />
                  </div>
                )}

                {players.map((p, i) => {
                  const symbol: Player = i === 0 ? "X" : "O";
                  const isMySymbol = symbol === mySymbolRef.current;
                  const isTurn = currentTurn === symbol && screen === "playing";
                  return (
                    <div key={p.id} className={`flex items-center gap-3 rounded-[4px] border px-3 py-2 transition-colors ${isTurn ? "border-pen/45 bg-[rgb(255_219_51/0.3)]" : "border-transparent"}`}>
                      <span className={`font-hand text-[22px] font-bold leading-none ${symbol === "X" ? "text-accent" : "text-pen"}`}>{symbol}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-foreground truncate">
                          {p.username} {isMySymbol && <span className="text-xs text-foreground-muted font-normal">{tr("you")}</span>}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="sheet relative rounded-[6px] p-4">
                <p className={`${LABEL} mb-1 text-pen`}>{tr("moves")}</p>
                <p className="font-mono text-2xl font-extrabold tabular-nums text-foreground">{moveCount}</p>
              </div>

              {screen === "playing" && (
                <button onClick={handleLeaveRoom} className={`w-full rounded-[10px] border-[1.5px] border-border bg-surface py-2 text-sm font-semibold text-foreground-muted transition-colors hover:border-pen hover:text-pen ${FOCUS}`}>
                  {tr("leaveRoom")}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
