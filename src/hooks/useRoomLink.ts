"use client";

/**
 * Connection and rematch state of an online room, shared by the 1v1 games.
 *
 * While the player holds a seat (`active`), the hook watches the socket:
 * - `disconnect` / `connect_error`: `lost` turns on (the game shows "Connection lost"). When the
 *   socket comes back (`connect`) the hook re-emits `join_room` for the current room, so the
 *   server's reconnect branch (socket-server/handlers.ts, 20 s seat grace) rebinds the seat and
 *   resyncs the game. If the room is gone, or already finished while the player was away,
 *   `onGone` runs so the game can leave to its lobby with a message.
 * - `player_disconnected` / `player_reconnected`: `away` holds the opponent's grace window.
 * - `rematch_status`: `rematchVotes` lists the usernames that asked for a rematch; the server also
 *   says whether this seat voted (`youVoted`) and which other seats did (`others`), so the hook
 *   never matches its own display name (the server may have sanitized it). It clears when one of
 *   `restartEvents` arrives (the match restarted) or the opponent leaves.
 * The listeners are separate from each game's own `.on/.off` pairs and are detached on cleanup.
 */

import { useCallback, useEffect, useRef, useState, type MutableRefObject } from "react";
import type { Socket } from "socket.io-client";

export type RoomGoneReason = "missing" | "finished";

export interface RoomLinkOptions {
  socketRef: MutableRefObject<unknown>;
  roomIdRef: MutableRefObject<string>;
  gameType: string;
  /** The player holds a seat in a room (waiting, playing or looking at the result). */
  active: boolean;
  username: string | undefined;
  /** Server events that mean the match (re)started, which ends any pending rematch. */
  restartEvents: string[];
  /** The rejoin found no room (or a finished one): leave to the lobby with this English message. */
  onGone: (reason: RoomGoneReason, message: string) => void;
}

export const ROOM_GONE_MESSAGE = "The match ended or the room closed while you were away.";

export function useRoomLink(options: RoomLinkOptions) {
  const { active } = options;
  const [lost, setLost] = useState(false);
  const [away, setAway] = useState<{ at: number; graceMs: number } | null>(null);
  const [gone, setGone] = useState(false);
  const [rematchVotes, setRematchVotes] = useState<string[]>([]);
  /** Seat-based view of the votes; null when the server predates `youVoted` (match by name then). */
  const [rematchSeat, setRematchSeat] = useState<{ youVoted: boolean; others: string[] } | null>(null);

  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  });

  useEffect(() => {
    if (!active) return;
    const socket = optionsRef.current.socketRef.current as Socket | null;
    if (!socket) return;
    let stopRejoin: (() => void) | null = null;

    const rejoin = () => {
      stopRejoin?.();
      const o = optionsRef.current;
      const roomId = o.roomIdRef.current;
      if (!roomId) return;
      const done = () => {
        socket.off("room_joined", onJoined);
        socket.off("error", onError);
        stopRejoin = null;
      };
      const onJoined = ({ room }: { room?: { status?: string } }) => {
        done();
        setLost(false);
        if (room?.status === "finished") {
          setGone(true);
          optionsRef.current.onGone("finished", ROOM_GONE_MESSAGE);
        }
      };
      const onError = () => {
        done();
        setLost(false);
        setGone(true);
        optionsRef.current.onGone("missing", ROOM_GONE_MESSAGE);
      };
      socket.on("room_joined", onJoined);
      socket.on("error", onError);
      stopRejoin = done;
      socket.emit("join_room", {
        roomId,
        gameType: o.gameType,
        username: o.username,
        action: "join",
      });
    };

    const onDisconnect = (reason: string) => {
      if (reason === "io client disconnect") return;
      setLost(true);
      setAway(null);
      // The server closed the connection: Socket.io does not retry on its own then
      if (reason === "io server disconnect") socket.connect();
    };
    const onConnectError = () => setLost(true);
    const onConnect = () => rejoin();
    const onAway = ({ roomId, graceMs }: { roomId?: string; graceMs?: number }) => {
      if (roomId && roomId !== optionsRef.current.roomIdRef.current) return;
      setAway({ at: Date.now(), graceMs: typeof graceMs === "number" ? graceMs : 20_000 });
    };
    const onBack = () => setAway(null);
    const onVotes = ({ roomId, votes, youVoted, others }: { roomId?: string; votes?: string[]; youVoted?: boolean; others?: string[] }) => {
      if (roomId && roomId !== optionsRef.current.roomIdRef.current) return;
      setRematchVotes(Array.isArray(votes) ? votes : []);
      setRematchSeat(
        typeof youVoted === "boolean"
          ? { youVoted, others: Array.isArray(others) ? others.filter((n) => typeof n === "string") : [] }
          : null,
      );
    };
    const onLeft = () => {
      setAway(null);
      setRematchVotes([]);
      setRematchSeat(null);
    };
    const onRestart = () => {
      setRematchVotes([]);
      setRematchSeat(null);
      setGone(false);
    };

    const restartEvents = optionsRef.current.restartEvents;
    socket.on("disconnect", onDisconnect);
    socket.on("connect_error", onConnectError);
    socket.on("connect", onConnect);
    socket.on("player_disconnected", onAway);
    socket.on("player_reconnected", onBack);
    socket.on("rematch_status", onVotes);
    socket.on("player_left", onLeft);
    for (const ev of restartEvents) socket.on(ev, onRestart);

    return () => {
      stopRejoin?.();
      socket.off("disconnect", onDisconnect);
      socket.off("connect_error", onConnectError);
      socket.off("connect", onConnect);
      socket.off("player_disconnected", onAway);
      socket.off("player_reconnected", onBack);
      socket.off("rematch_status", onVotes);
      socket.off("player_left", onLeft);
      for (const ev of restartEvents) socket.off(ev, onRestart);
      setLost(false);
      setGone(false);
      setAway(null);
      setRematchVotes([]);
      setRematchSeat(null);
    };
  }, [active]);

  const clearRematch = useCallback(() => {
    setRematchVotes([]);
    setRematchSeat(null);
  }, []);
  const me = options.username;
  return {
    lost: active && lost,
    /** The rejoin found the room finished or missing: no rematch is possible. */
    gone: active && gone,
    away: active ? away : null,
    rematchVotes,
    /** This player already asked for a rematch and waits for the opponent. */
    rematchSent: rematchSeat ? rematchSeat.youVoted : !!me && rematchVotes.includes(me),
    /** The opponent asked for a rematch first (their name). */
    rematchFrom: rematchSeat ? (rematchSeat.others[0] ?? null) : (rematchVotes.find((v) => v !== me) ?? null),
    clearRematch,
  };
}

export type RoomLink = ReturnType<typeof useRoomLink>;
