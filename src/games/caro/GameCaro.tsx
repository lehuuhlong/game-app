"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { io, type Socket } from "socket.io-client";
import { CaroBoard } from "./CaroBoard";
import { LoginModal } from "@/components/auth/LoginModal";
import { useAuth } from "@/components/auth";
import { checkWin } from "./winDetection";
import type { CellValue, Player } from "./types";
import { HeadToHeadBadge } from "@/components/shared/HeadToHeadBadge";
import { BotSetupCard } from "@/components/shared/BotSetupCard";
import { CaroBotGame } from "./CaroBotGame";
import type { BotLevel } from "@/lib/botMatch";

const GRID_SIZE = 25;
const TURN_SECONDS = 30;
type Screen = "lobby" | "waiting" | "playing" | "finished";

function makeEmptyBoard(): CellValue[][] {
  return Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(null));
}

export function GameCaro() {
  const { user, refreshUser } = useAuth();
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
  const [statusMsg, setStatusMsg] = useState("Waiting for opponent...");
  const [copied, setCopied] = useState(false);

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
  const [winnerMsg, setWinnerMsg] = useState("");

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
      socketRef.current = io(socketUrl, {
        transports: ["websocket", "polling"],
      });
    }
    return socketRef.current;
  }, []);

  const matchSavedRef = useRef(false);

  const handleGameOver = useCallback((winnerSymbol: string | null, reason: "win" | "timeout" | "disconnect" = "win") => {
    stopTimer();
    setScreen("finished");

    const isDraw = !winnerSymbol || winnerSymbol === "draw";
    const isMe = !isDraw && winnerSymbol === mySymbolRef.current;
    
    if (isDraw) {
      setWinnerMsg("🤝 It's a draw!");
    } else if (isMe) {
      if (reason === "timeout") {
        setWinnerMsg("⌛ Opponent timed out — You win!");
      } else if (reason === "disconnect") {
        setWinnerMsg("🏃 Opponent left the match — You win!");
      } else {
        setWinnerMsg("🏆 You win! (5 in a row)");
      }
    } else {
      if (reason === "timeout") {
        setWinnerMsg("⌛ Turn time expired — You lose!");
      } else if (reason === "disconnect") {
        setWinnerMsg("🚪 You left the match");
      } else {
        setWinnerMsg("😔 You lose!");
      }
    }

    if (matchSavedRef.current) return;
    matchSavedRef.current = true;
    if (fallbackSubmitTimerRef.current) clearTimeout(fallbackSubmitTimerRef.current);

    // Record match to MongoDB for Match History, Head-to-Head stats & User totals
    const currentPlayers =
      allPlayersRef.current.length >= 2 ? allPlayersRef.current : playersRef.current;
    if (currentPlayers.length >= 2) {
      const p1 = currentPlayers[0];
      const p2 = currentPlayers[1];
      const p1Won = !isDraw && winnerSymbol === "X";
      const p2Won = !isDraw && winnerSymbol === "O";
      const isWinner = isMe;
      const isHostDraw = isDraw && mySymbolRef.current === "X";
      const currentUser = userRef.current;

      const submitMatch = () => {
        if (matchSubmittedToApiRef.current) return;
        matchSubmittedToApiRef.current = true;

        fetch("/api/matches", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            gameType: "caro",
            players: [
              {
                userId: p1.userId || (p1.username === currentUser?.username ? currentUser?.id : undefined),
                username: p1.username,
                result: isDraw ? "draw" : p1Won ? "win" : "loss",
                score: p1Won ? 1 : 0,
              },
              {
                userId: p2.userId || (p2.username === currentUser?.username ? currentUser?.id : undefined),
                username: p2.username,
                result: isDraw ? "draw" : p2Won ? "win" : "loss",
                score: p2Won ? 1 : 0,
              },
            ],
            duration: 0,
            gameData: {
              roomId: roomIdRef.current,
              moves: moveCountRef.current,
              winner: isDraw ? "draw" : winnerSymbol,
              reason,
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

      if (isWinner || isHostDraw) {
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
        const updatedMe = users.find(
          (x: any) =>
            (currentUser?.id && x.id === currentUser.id) ||
            (currentUser?.username && x.username === currentUser.username)
        );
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
      setStatusMsg(room.players.length < 2 ? "Waiting for opponent..." : "2/2 players connected");
      setScreen("waiting");
    });

    socket.on("player_joined", ({ room }: any) => {
      setPlayers(room.players);
      playersRef.current = room.players;
      if (room.players.length >= 2) {
        allPlayersRef.current = room.players;
      }
      setStatusMsg("2/2 players connected");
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
          setStatusMsg("Opponent left. Waiting for another player...");
        }
      } else {
        setStatusMsg("Opponent left.");
      }
    });

    socket.on("game_started", ({ room }: any) => {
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
      // Timer starts after first move — don't start yet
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

    socket.on("game_over", ({ winner, reason }: any) => {
      handleGameOver(winner, reason || "timeout");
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
    const socket = getSocket();
    roomIdRef.current = id;
    setRoomId(id);
    setupSocket(socket);
    socket.emit("join_room", {
      roomId: id,
      gameType: "caro",
      username: user.username,
      userId: user.id,
      action,
    });
  }, [user, getSocket, setupSocket]);

  const handleCreateRoom = () => {
    const newId = Math.random().toString(36).slice(2, 8).toUpperCase();
    joinRoom(newId, "create");
  };

  const handleJoinRoom = () => {
    const id = joinInput.trim().toUpperCase();
    if (!id) { setJoinError("Please enter a room code."); return; }
    setJoinError("");
    joinRoom(id, "join");
  };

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

  const handleRematch = () => {
    if (fallbackSubmitTimerRef.current) {
      clearTimeout(fallbackSubmitTimerRef.current);
      fallbackSubmitTimerRef.current = null;
    }
    matchSubmittedToApiRef.current = true;
    stopTimer();
    socketRef.current?.emit("restart_game", { roomId: roomIdRef.current });
    boardRef.current = makeEmptyBoard();
    currentTurnRef.current = "X";
    gameStartedRef.current = false;
    setBoard(makeEmptyBoard());
    setCurrentTurn("X");
    setWinningCells([]);
    setLastMove(null);
    setMoveCount(0);
    moveCountRef.current = 0;
    setWinnerMsg("");
    setScreen("playing");
  };

  const isMyTurn = currentTurn === mySymbolRef.current;
  const timerPercent = (timeLeft / TURN_SECONDS) * 100;
  const timerColor = timeLeft <= 5 ? "bg-red-500" : timeLeft <= 10 ? "bg-amber-500" : "bg-green-500";

  return (
    <>
      {showLogin && (
        <LoginModal
          title="Enter your username"
          subtitle="You need a username to play online Caro"
          onSuccess={() => setShowLogin(false)}
          onClose={() => setShowLogin(false)}
        />
      )}

      <div className="flex flex-col items-center gap-6 mx-auto max-w-5xl">
        {/* Header */}
        <div className="w-full text-center sm:text-left">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-foreground">Caro</h1>
          <p className="text-sm text-foreground-secondary mt-0.5">
            {botGame
              ? "5 in a row to win — practice vs bot • untimed"
              : `5 in a row to win — online multiplayer or practice vs bot • ${TURN_SECONDS}s per turn online`}
          </p>
        </div>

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
            className="w-full max-w-md mx-auto space-y-4"
          >
            <BotSetupCard<Player>
              sides={[
                { id: "X", label: "X (moves first)" },
                { id: "O", label: "O (moves second)" },
              ]}
              defaultSide="X"
              signedIn={!!user}
              onStart={(level, symbol) => setBotGame({ level, symbol })}
            />

            <div className="rounded-2xl border border-border bg-surface p-6 space-y-4">
              <h2 className="text-lg font-bold text-foreground">Create a Room</h2>
              <p className="text-sm text-foreground-secondary">Start a new game and share the room code with your friend.</p>
              <button onClick={handleCreateRoom} className="w-full rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 py-3 text-sm font-bold text-white hover:from-sky-600 hover:to-blue-700 hover:-translate-y-0.5 transition-all shadow-lg">
                Create Room
              </button>
            </div>

            <div className="rounded-2xl border border-border bg-surface p-6 space-y-3">
              <h2 className="text-lg font-bold text-foreground">Join a Room</h2>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={joinInput}
                  onChange={(e) => setJoinInput(e.target.value.toUpperCase())}
                  onKeyDown={(e) => e.key === "Enter" && handleJoinRoom()}
                  placeholder="Room code..."
                  maxLength={6}
                  className="flex-1 rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground placeholder:text-foreground-muted focus:border-accent focus:outline-none uppercase font-mono tracking-widest"
                />
                <button onClick={handleJoinRoom} className="rounded-xl bg-surface-hover border border-border px-4 py-2.5 text-sm font-semibold text-foreground hover:bg-accent hover:text-white hover:border-accent transition-all">
                  Join
                </button>
              </div>
              {joinError && <p className="text-sm text-red-500">{joinError}</p>}
            </div>
          </motion.div>
        )}

        {/* ── WAITING ─────────────────────────────────────────────── */}
        {screen === "waiting" && (
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-md mx-auto text-center">
            <div className="rounded-2xl border border-border bg-surface p-8 space-y-5">
              <div className="h-12 w-12 rounded-full border-4 border-accent border-t-transparent animate-spin mx-auto" />
              <h2 className="text-xl font-bold text-foreground">{statusMsg}</h2>

              <div className="rounded-xl bg-background border border-border p-5 relative">
                <p className="text-xs text-foreground-muted mb-1">Room Code</p>
                <div className="flex items-center justify-center gap-3">
                  <p className="text-4xl font-extrabold text-accent font-mono tracking-widest">{roomId}</p>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(roomId);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                    }}
                    className="p-2 rounded-lg bg-surface hover:bg-surface-hover text-foreground-secondary hover:text-foreground transition-colors border border-border"
                    title="Copy Room Code"
                  >
                    {copied ? (
                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-green-500"><polyline points="20 6 9 17 4 12"></polyline></svg>
                    ) : (
                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
                    )}
                  </button>
                </div>
                <p className="text-xs text-foreground-muted mt-2">Share with your friend</p>
                <p className="text-xs text-amber-500/90 font-medium mt-1">⏳ Room will automatically close in 3 minutes if not started</p>
              </div>

              <div className="space-y-1 text-sm text-foreground-secondary">
                {players.map((p, i) => (
                  <div key={p.id} className="flex items-center justify-center gap-2">
                    <div className="h-2 w-2 rounded-full bg-green-500" />
                    <span>{p.username}</span>
                    <span className={`text-xs font-bold ${i === 0 ? "text-red-400" : "text-blue-400"}`}>({i === 0 ? "X" : "O"})</span>
                  </div>
                ))}
              </div>

              <button onClick={handleLeaveRoom} className="text-sm text-foreground-muted hover:text-red-500 transition-colors underline">Cancel</button>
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
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`rounded-2xl border p-5 text-center space-y-4 shadow-md ${
                    winnerMsg.includes("win") || winnerMsg.includes("🏆")
                      ? "border-emerald-500/40 bg-emerald-500/10 dark:bg-emerald-950/30"
                      : winnerMsg.includes("draw") || winnerMsg.includes("🤝")
                      ? "border-border bg-surface"
                      : "border-rose-500/40 bg-rose-500/10 dark:bg-rose-950/30"
                  }`}
                >
                  <div className="text-4xl">
                    {winnerMsg.includes("win") || winnerMsg.includes("🏆")
                      ? "🏆"
                      : winnerMsg.includes("draw") || winnerMsg.includes("🤝")
                      ? "🤝"
                      : "💔"}
                  </div>
                  <div>
                    <h3
                      className={`text-xl font-extrabold ${
                        winnerMsg.includes("win") || winnerMsg.includes("🏆")
                          ? "text-emerald-600 dark:text-emerald-400"
                          : winnerMsg.includes("draw") || winnerMsg.includes("🤝")
                          ? "text-foreground"
                          : "text-rose-600 dark:text-rose-400"
                      }`}
                    >
                      {winnerMsg.includes("win") || winnerMsg.includes("🏆")
                        ? "Victory!"
                        : winnerMsg.includes("draw") || winnerMsg.includes("🤝")
                        ? "Draw Game"
                        : "Defeat"}
                    </h3>
                    <p className="text-sm font-medium text-foreground-secondary mt-1">
                      {winnerMsg}
                    </p>
                  </div>

                  <div className="flex flex-col gap-2 pt-1">
                    <button
                      onClick={handleRematch}
                      disabled={players.length < 2}
                      className={`w-full rounded-xl py-3 text-sm font-bold transition-all shadow-md ${
                        players.length < 2
                          ? "bg-surface-hover text-foreground-muted cursor-not-allowed border border-border"
                          : "bg-gradient-to-r from-sky-500 to-blue-600 text-white hover:from-sky-600 hover:to-blue-700 hover:scale-[1.02] active:scale-[0.98]"
                      }`}
                    >
                      {players.length < 2 ? "Waiting for opponent..." : "🔄 Rematch"}
                    </button>
                    <button
                      onClick={handleLeaveRoom}
                      className="w-full rounded-xl border border-border bg-surface hover:bg-surface-hover py-2.5 text-xs font-semibold text-foreground-secondary transition-all"
                    >
                      Leave Room
                    </button>
                  </div>
                </motion.div>
              )}

              {/* Timer */}
              {timerActive && screen === "playing" && (
                <div className={`rounded-xl border p-4 text-center transition-all ${
                  isMyTurn ? "border-accent/50 bg-accent/5" : "border-border bg-surface"
                }`}>
                  <p className="text-xs text-foreground-muted uppercase tracking-wider mb-2">
                    {isMyTurn ? "Your turn" : "Opponent's turn"}
                  </p>
                  <p className={`text-4xl font-extrabold tabular-nums ${timeLeft <= 5 ? "text-red-500 animate-pulse" : "text-foreground"}`}>
                    {timeLeft}s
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
                <div className="rounded-xl border border-border bg-surface p-4 text-center">
                  <p className="text-sm text-foreground-muted">
                    {isMyTurn ? "🎯 Make the first move!" : "⏳ Waiting for first move..."}
                  </p>
                </div>
              )}

              {/* Room + players */}
              <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-foreground-muted uppercase tracking-wider">Room</span>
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
                    <div key={p.id} className={`flex items-center gap-3 rounded-lg px-3 py-2 transition-all ${isTurn ? "bg-accent/10 border border-accent/30" : "bg-background"}`}>
                      <span className={`text-lg font-extrabold ${symbol === "X" ? "text-red-400" : "text-blue-400"}`}>{symbol}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-foreground truncate">
                          {p.username} {isMySymbol && <span className="text-xs text-foreground-muted font-normal">(you)</span>}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-xl border border-border bg-surface p-4">
                <p className="text-xs text-foreground-muted uppercase tracking-wider mb-1">Moves</p>
                <p className="text-2xl font-extrabold text-foreground">{moveCount}</p>
              </div>

              {screen === "playing" && (
                <button onClick={handleLeaveRoom} className="w-full rounded-xl border border-border py-2 text-sm text-foreground-muted hover:border-red-400 hover:text-red-400 transition-all">
                  Leave Room
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
