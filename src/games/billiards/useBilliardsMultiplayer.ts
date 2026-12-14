"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Socket } from "socket.io-client";
import { connectGameSocket } from "@/lib/gameSocket";
import { useRoomRequest } from "@/hooks/useRoomRequest";
import { useRoomLink } from "@/hooks/useRoomLink";
import type {
  ClientToServerEvents,
  ServerToClientEvents,
  Room,
  Player,
  BilliardsAimData,
  BilliardsShotData,
  BilliardsSettledData,
  BilliardsBallInHandData,
  BilliardsConfirmBallInHandData,
  BilliardsPhysicsSyncData,
  SignedMatchResult,
} from "@/types/socket";
import { useAuth } from "@/components/auth/AuthProvider";

type GameSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

const SOCKET_URL =
  process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:4000";

/** The lobby status line, as `play.billiards.lobby.status` (or `play.room`) keys. */
export type BilliardsStatus =
  | { key: "waitingJoin" | "opponentLeftRoom" | "opponentLeftWaiting" }
  | { key: "joined"; name: string };

export type MultiplayerScreen = "lobby" | "waiting" | "playing";

interface UseBilliardsMultiplayerOptions {
  onRemoteAim?: (data: BilliardsAimData) => void;
  onRemoteShoot?: (data: BilliardsShotData) => void;
  onRemoteSettled?: (data: BilliardsSettledData) => void;
  onRemoteBallInHandMove?: (data: BilliardsBallInHandData) => void;
  onRemoteBallInHandConfirm?: (data: BilliardsConfirmBallInHandData) => void;
  onRemoteSyncPhysics?: (data: BilliardsPhysicsSyncData) => void;
  onGameStarted?: () => void;
  onGameRestarted?: () => void;
  /** The server could not get both clients to agree on the rack's winner: no result is recorded. */
  onUnconfirmed?: () => void;
  onGameOver?: (data: { winner: 1 | 2; reason: string }) => void;
  /** The server-signed result (final shot or forfeit): the only thing /api/matches records. */
  onMatchResult?: (result: SignedMatchResult) => void;
  onMatchSaved?: (data: { users: any[] }) => void;
}

export function useBilliardsMultiplayer(options: UseBilliardsMultiplayerOptions = {}) {
  const { user } = useAuth();
  const username = user?.username || "Guest";

  const [screen, setScreen] = useState<MultiplayerScreen>("lobby");
  const [room, setRoom] = useState<Room | null>(null);
  const [roomId, setRoomId] = useState<string>("");
  const [myPlayerNum, setMyPlayerNum] = useState<1 | 2 | null>(null);
  const [statusMsg, setStatusMsg] = useState<BilliardsStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);
  const roomRequest = useRoomRequest();

  const socketRef = useRef<GameSocket | null>(null);
  const roomIdRef = useRef<string>("");
  // The rack has a result on screen: a rejoin must not throw the player to the lobby
  const rackOverRef = useRef(false);
  // billiards_game_restarted precedes the restart's billiards_game_started
  const restartedRef = useRef(false);
  const playerIdRef = useRef<string>("");
  const screenRef = useRef<MultiplayerScreen>("lobby");
  const myPlayerNumRef = useRef<1 | 2 | null>(null);
  const originalPlayersRef = useRef<Player[]>([]);
  // The two halves of the cross-check on a final shot (undefined: not known yet)
  const localWinnerRef = useRef<1 | 2 | null | undefined>(undefined);
  const remoteWinnerRef = useRef<1 | 2 | null | undefined>(undefined);
  const optionsRef = useRef(options);
  optionsRef.current = options;

  useEffect(() => {
    screenRef.current = screen;
  }, [screen]);

  useEffect(() => {
    myPlayerNumRef.current = myPlayerNum;
  }, [myPlayerNum]);

  // ── Get or create socket ──────────────────────────────────────────────
  const getSocket = useCallback(() => {
    if (!socketRef.current) {
      socketRef.current = connectGameSocket(SOCKET_URL, {
        transports: ["websocket", "polling"],
        autoConnect: true,
      });
    }
    return socketRef.current;
  }, []);

  // Once both the shooter's report and this client's own result for the shot are known, answer a
  // winning report with the winner found locally (the server signs only when both name the same one).
  const answerShooter = useCallback(() => {
    const remote = remoteWinnerRef.current;
    const local = localWinnerRef.current;
    if (remote === undefined || local === undefined) return;
    remoteWinnerRef.current = undefined;
    localWinnerRef.current = undefined;
    if (remote === null || !socketRef.current || !roomIdRef.current) return;
    socketRef.current.emit("billiards_settled_ack", { roomId: roomIdRef.current, winner: local });
  }, []);

  // ── Setup socket listeners ────────────────────────────────────────────
  const setupSocket = useCallback((socket: GameSocket) => {
    socket.removeAllListeners();

    socket.on("room_joined", ({ room: r, playerId }) => {
      setRoom(r);
      playerIdRef.current = playerId;
      setError(null);
      setJoinError(null);

      if (r.players.length === 1) {
        setScreen("waiting");
        setStatusMsg({ key: "waitingJoin" });
        setMyPlayerNum(1);
      } else if (r.players.length === 2) {
        // Player 2 joined
        const pNum = r.players[0].id === playerId ? 1 : 2;
        setMyPlayerNum(pNum);
        setScreen("playing");
        setStatusMsg(null);
      }
    });

    socket.on("player_joined", ({ player, room: r }) => {
      setRoom(r);
      setStatusMsg({ key: "joined", name: player.username });
    });

    socket.on("player_left", ({ room: r }) => {
      setRoom(r);
      if (screenRef.current === "playing") {
        setStatusMsg({ key: "opponentLeftRoom" });
        setError("Opponent disconnected.");
        // Fallback: if in game and opponent left, award win to remaining player
        if (myPlayerNumRef.current) {
          optionsRef.current.onGameOver?.({
            winner: myPlayerNumRef.current,
            reason: "disconnect",
          });
        }
      } else if (r.status === "waiting") {
        setStatusMsg({ key: "opponentLeftWaiting" });
      }
    });

    socket.on("billiards_game_started", ({ room: r, player1Id, player2Id }) => {
      // A start while a rack is in progress is a resync after a reconnect: the table is not
      // restored from the server, so it must never reset the local rack.
      if (screenRef.current === "playing" && !rackOverRef.current && !restartedRef.current) return;
      restartedRef.current = false;
      setRoom(r);
      originalPlayersRef.current = [...r.players];
      setRoomId(r.id);
      roomIdRef.current = r.id;
      rackOverRef.current = false;

      const currentPId = playerIdRef.current;
      const isP1 =
        currentPId === player1Id ||
        (r.players[0] && (r.players[0].id === currentPId || r.players[0].username === username));

      const assignedNum: 1 | 2 = isP1 ? 1 : 2;
      setMyPlayerNum(assignedNum);
      myPlayerNumRef.current = assignedNum;
      setScreen("playing");
      setStatusMsg(null);
      setError(null);
      optionsRef.current.onGameStarted?.();
    });

    socket.on("billiards_game_over", ({ winner, reason, result }) => {
      rackOverRef.current = true;
      optionsRef.current.onGameOver?.({ winner, reason });
      if (result) optionsRef.current.onMatchResult?.(result);
    });

    socket.on("billiards_unconfirmed", () => {
      optionsRef.current.onUnconfirmed?.();
    });

    socket.on("billiards_match_result", ({ result }) => {
      optionsRef.current.onMatchResult?.(result);
    });

    socket.on("billiards_remote_aim", (data) => {
      optionsRef.current.onRemoteAim?.(data);
    });

    socket.on("billiards_remote_shoot", (data) => {
      localWinnerRef.current = undefined;
      remoteWinnerRef.current = undefined;
      optionsRef.current.onRemoteShoot?.(data);
    });

    socket.on("billiards_remote_settled", (data) => {
      remoteWinnerRef.current = data.winner ?? null;
      answerShooter();
      optionsRef.current.onRemoteSettled?.(data);
    });

    socket.on("billiards_remote_ball_in_hand_move", (data) => {
      optionsRef.current.onRemoteBallInHandMove?.(data);
    });

    socket.on("billiards_remote_ball_in_hand_confirm", (data) => {
      optionsRef.current.onRemoteBallInHandConfirm?.(data);
    });

    socket.on("billiards_remote_sync_physics", (data) => {
      optionsRef.current.onRemoteSyncPhysics?.(data);
    });

    socket.on("billiards_game_restarted", () => {
      restartedRef.current = true;
      rackOverRef.current = false;
      optionsRef.current.onGameRestarted?.();
    });

    socket.on("match_saved" as any, ({ users }: { users: any[] }) => {
      optionsRef.current.onMatchSaved?.({ users });
    });

    socket.on("room_expired", ({ message }) => {
      setScreen("lobby");
      setRoom(null);
      setRoomId("");
      roomIdRef.current = "";
      setMyPlayerNum(null);
      setError(message || "Room expired.");
      setJoinError(message || "Room expired.");
    });

    socket.on("error", ({ message }) => {
      setError(message);
      if (screenRef.current === "lobby") {
        setJoinError(message);
      }
    });
  }, [username, answerShooter]);

  // ── Actions ───────────────────────────────────────────────────────────
  const createRoom = useCallback((explicitUsername?: string) => {
    if (roomRequest.busy()) return;
    setError(null);
    setJoinError(null);
    const code = Math.random().toString(36).substring(2, 8).toUpperCase();
    roomIdRef.current = code;
    setRoomId(code);
    const uName = explicitUsername || username || "Guest";

    const socket = getSocket();
    setupSocket(socket);
    roomRequest.begin(socket, setJoinError);

    socket.emit("join_room", {
      roomId: code,
      gameType: "billiards",
      username: uName,
      userId: user?.id || (user as any)?._id,
      action: "create",
    });
  }, [username, user, getSocket, setupSocket, roomRequest]);

  const joinRoom = useCallback(
    (code: string, explicitUsername?: string) => {
      if (roomRequest.busy()) return;
      setError(null);
      setJoinError(null);
      const cleanCode = code.trim().toUpperCase();
      if (!cleanCode) {
        setJoinError("Please enter a room code.");
        return;
      }

      roomIdRef.current = cleanCode;
      setRoomId(cleanCode);
      const uName = explicitUsername || username || "Guest";

      const socket = getSocket();
      setupSocket(socket);
      roomRequest.begin(socket, setJoinError);

      socket.emit("join_room", {
        roomId: cleanCode,
        gameType: "billiards",
        username: uName,
        userId: user?.id || (user as any)?._id,
        action: "join",
      });
    },
    [username, user, getSocket, setupSocket, roomRequest]
  );

  const leaveRoom = useCallback(() => {
    if (socketRef.current && roomIdRef.current) {
      socketRef.current.emit("leave_room", { roomId: roomIdRef.current });
      socketRef.current.disconnect();
      socketRef.current = null;
    }
    setScreen("lobby");
    setRoom(null);
    setRoomId("");
    roomIdRef.current = "";
    setMyPlayerNum(null);
    setError(null);
    setJoinError(null);
    setStatusMsg(null);
  }, []);

  const restartOnlineGame = useCallback(() => {
    if (room?.players && room.players.length < 2) {
      setError("Cannot restart: Opponent has left the room.");
      return;
    }
    if (socketRef.current && roomIdRef.current) {
      socketRef.current.emit("billiards_restart", { roomId: roomIdRef.current });
    }
  }, [room]);

  // Connection loss, the opponent's grace window and rematch votes (shared with the other 1v1 games)
  const link = useRoomLink({
    socketRef,
    roomIdRef,
    gameType: "billiards",
    active: screen !== "lobby",
    username,
    restartEvents: ["billiards_game_started", "billiards_game_restarted"],
    onGone: (_reason, message) => {
      if (rackOverRef.current) return;
      leaveRoom();
      setJoinError(message);
    },
  });

  // ── Relay Emitters ───────────────────────────────────────────────────
  const sendAim = useCallback((data: { cueAngle: number; aimDir: { x: number; y: number }; power: number }) => {
    if (!socketRef.current || !roomIdRef.current) return;
    socketRef.current.emit("billiards_aim", {
      roomId: roomIdRef.current,
      ...data,
    });
  }, []);

  const sendShoot = useCallback((data: Omit<BilliardsShotData, "roomId">) => {
    if (!socketRef.current || !roomIdRef.current) return;
    socketRef.current.emit("billiards_shoot", {
      roomId: roomIdRef.current,
      ...data,
    });
  }, []);

  const sendSettled = useCallback((data: Omit<BilliardsSettledData, "roomId">) => {
    if (!socketRef.current || !roomIdRef.current) return;
    socketRef.current.emit("billiards_settled", {
      roomId: roomIdRef.current,
      ...data,
    });
  }, []);

  /** The non-shooter's own result for the shot just played (winner or null), once its balls stopped. */
  const noteLocalWinner = useCallback((winner: 1 | 2 | null) => {
    localWinnerRef.current = winner;
    answerShooter();
  }, [answerShooter]);

  const sendBallInHandMove = useCallback((pos: { x: number; y: number }) => {
    if (!socketRef.current || !roomIdRef.current) return;
    socketRef.current.emit("billiards_ball_in_hand_move", {
      roomId: roomIdRef.current,
      ...pos,
    });
  }, []);

  const sendBallInHandConfirm = useCallback((pos: { x: number; y: number }) => {
    if (!socketRef.current || !roomIdRef.current) return;
    socketRef.current.emit("billiards_ball_in_hand_confirm", {
      roomId: roomIdRef.current,
      ...pos,
    });
  }, []);

  const sendPhysicsTick = useCallback(
    (data: Omit<BilliardsPhysicsSyncData, "roomId">) => {
      if (!socketRef.current || !roomIdRef.current) return;
      socketRef.current.emit("billiards_sync_physics", {
        roomId: roomIdRef.current,
        ...data,
      });
    },
    []
  );

  const sendMatchSaved = useCallback((users: any[]) => {
    if (!socketRef.current || !roomIdRef.current) return;
    socketRef.current.emit("match_saved" as any, {
      roomId: roomIdRef.current,
      users,
    });
  }, []);

  // Opponent player info
  const opponent =
    room?.players.find((p) => p.socketId !== socketRef.current?.id && p.id !== playerIdRef.current) ||
    null;

  // Turn check
  const isMyTurn = useCallback(
    (currentPlayer: 1 | 2): boolean => {
      if (!room || room.players.length < 2) return false;
      return myPlayerNum === currentPlayer;
    },
    [myPlayerNum, room]
  );

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (socketRef.current) {
        if (roomIdRef.current) {
          socketRef.current.emit("leave_room", { roomId: roomIdRef.current });
        }
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, []);

  return {
    screen,
    room,
    roomId,
    myPlayerNum,
    opponent,
    statusMsg,
    error,
    joinError,
    createRoom,
    joinRoom,
    roomPending: roomRequest.pending,
    openSocket: getSocket,
    leaveRoom,
    restartOnlineGame,
    link,
    sendAim,
    sendShoot,
    sendSettled,
    noteLocalWinner,
    sendBallInHandMove,
    sendBallInHandConfirm,
    sendPhysicsTick,
    sendMatchSaved,
    isMyTurn,
    originalPlayers: originalPlayersRef.current,
  };
}
