'use client';

/**
 * Keystroke Comet duel: socket layer for the online 1v1 mode (server module: socket-server/games/typecomet.ts).
 *
 * Screens: lobby → waiting (room code shown) → match (countdown, then play) → finished.
 * The engine stays in GameTypeComet; this hook only talks to the server and calls back:
 *   onStart(info, clockOffset) → load the room's word list and engine.startDuel(...) at info.startAt
 *   onIncoming(count)          → engine.receiveAttack(count)
 *   onGameOver(result)         → engine.stopDuel(won)
 * Socket listeners are registered once per connection, so they read live values through refs.
 * The winner (the host on a draw) records the match; the other player arms a 6 s fallback.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Socket } from 'socket.io-client';
import { connectGameSocket } from '@/lib/gameSocket';
import { useRoomRequest } from '@/hooks/useRoomRequest';
import { normalizeRoomCode } from '@/lib/roomDeepLink';
import type { AuthUser } from '@/components/auth';
import type { Room, TypeCometGameOver, TypeCometMatchInfo, TypeCometProgress, TypeCometWords } from '@/types/socket';

export type DuelScreen = 'lobby' | 'waiting' | 'match' | 'finished';

export interface DuelCallbacks {
  onStart(info: TypeCometMatchInfo, clockOffset: number): void;
  onIncoming(count: number): void;
  onGameOver(result: TypeCometGameOver): void;
  /** The socket dropped mid-match (the server counts it as a forfeit). */
  onConnectionLost(): void;
}

interface Identity {
  id: string;
  username: string;
}

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:4000';
const PROGRESS_MIN_GAP_MS = 300;
const MATCH_FALLBACK_MS = 6_000;
/** Mirrors the server's attack limits (socket-server/games/typecomet.ts) so the HUD never claims a dropped attack. */
const ATTACK_MIN_GAP_MS = 1_500;
const MAX_ATTACKS_PER_MATCH = 60;

export function makeRoomCode(): string {
  return Math.random().toString(36).slice(2, 8).toUpperCase().padEnd(6, 'X');
}

export function useTypeCometDuel(
  me: Identity | null,
  callbacks: DuelCallbacks,
  refreshUser: (patch: Partial<AuthUser>) => void,
) {
  const [screen, setScreenState] = useState<DuelScreen>('lobby');
  const [roomId, setRoomId] = useState('');
  const [roomWords, setRoomWords] = useState<TypeCometWords | null>(null);
  const [players, setPlayers] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [match, setMatch] = useState<TypeCometMatchInfo | null>(null);
  const [clockOffset, setClockOffset] = useState(0);
  const [opponent, setOpponent] = useState<TypeCometProgress | null>(null);
  const [result, setResult] = useState<TypeCometGameOver | null>(null);
  /** The socket dropped mid-match: the server already forfeited us and no result will arrive. */
  const [connectionLost, setConnectionLost] = useState(false);
  /** Rematch ready-check: who asked for another round. */
  const [rematchVotes, setRematchVotes] = useState<string[]>([]);

  const socketRef = useRef<Socket | null>(null);
  const roomRequest = useRoomRequest();
  const screenRef = useRef<DuelScreen>('lobby');
  const roomIdRef = useRef('');
  const meRef = useRef(me);
  const callbacksRef = useRef(callbacks);
  const refreshUserRef = useRef(refreshUser);
  const matchRef = useRef<TypeCometMatchInfo | null>(null);
  const lastSentRef = useRef({ at: 0, score: -1, shields: -1, wave: -1 });
  const savedRoundRef = useRef<string | null>(null); // `${roomId}:${round}` already recorded
  const fallbackRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Result whose record is still owed (fallback armed, or the POST failed). */
  const unsavedResultRef = useRef<TypeCometGameOver | null>(null);
  const attackRef = useRef({ at: 0, count: 0 });
  const trailingRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingProgressRef = useRef<{
    score: number;
    shields: number;
    wave: number;
  } | null>(null);

  useEffect(() => {
    meRef.current = me;
    callbacksRef.current = callbacks;
    refreshUserRef.current = refreshUser;
  });

  const setScreen = useCallback((s: DuelScreen) => {
    screenRef.current = s;
    setScreenState(s);
  }, []);

  const clearFallback = useCallback(() => {
    if (fallbackRef.current) clearTimeout(fallbackRef.current);
    fallbackRef.current = null;
    if (trailingRef.current) clearTimeout(trailingRef.current);
    trailingRef.current = null;
    pendingProgressRef.current = null;
  }, []);

  /** POST /api/matches once per round; tells the room so the other client skips its fallback. */
  const recordMatch = useCallback((res: TypeCometGameOver) => {
    const info = matchRef.current;
    const key = `${roomIdRef.current}:${res.round}`;
    if (!info || savedRoundRef.current === key) return;
    savedRoundRef.current = key;
    const roomForRecord = roomIdRef.current;
    const attempt = (retries: number) => {
      const outcome = (name: string) => (res.winner === null ? 'draw' : res.winner === name ? 'win' : 'loss');
      fetch('/api/matches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gameType: 'typecomet',
          duration: res.duration,
          players: res.players.map((p) => ({
            userId: p.userId,
            username: p.username,
            score: p.score,
            result: outcome(p.username),
          })),
          gameData: {
            mode: 'duel',
            roomId: roomForRecord,
            moves: res.round, // de-dupe key: one record per round in this room
            reason: res.reason,
            winner: res.winner,
            lang: info.words.lang,
            wordLevel: info.words.level,
            issuedAt: res.issuedAt, // the server's signed result: the API only counts a verified duel
            signature: res.signature,
          },
        }),
      })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
        .then(
          (data: {
            users?: Array<{
              id: string;
              typecometWins?: number;
              typecometTotal?: number;
            }>;
          }) => {
            const users = Array.isArray(data.users) ? data.users : [];
            if (unsavedResultRef.current?.round === res.round) unsavedResultRef.current = null;
            socketRef.current?.emit('match_saved', {
              roomId: roomForRecord,
              users,
              round: res.round,
            });
            const mine = users.find((u) => u.id === meRef.current?.id);
            if (mine)
              refreshUserRef.current({
                typecometWins: mine.typecometWins,
                typecometTotal: mine.typecometTotal,
              });
          },
        )
        .catch((err) => {
          console.error('[typecomet] duel match record failed:', err);
          // One retry: the server de-dupes on roomId + round, so a doubled POST records once
          if (retries > 0) setTimeout(() => attempt(retries - 1), 2_000);
          else if (savedRoundRef.current === key) savedRoundRef.current = null;
        });
    };
    attempt(1);
  }, []);

  /** Leaving or starting a new round while this client still owes a record: send it now. */
  const flushUnsaved = useCallback(() => {
    const res = unsavedResultRef.current;
    unsavedResultRef.current = null;
    if (res && fallbackRef.current) recordMatch(res);
  }, [recordMatch]);

  const resetRoom = useCallback(() => {
    flushUnsaved();
    clearFallback();
    setConnectionLost(false);
    roomIdRef.current = '';
    matchRef.current = null;
    setRoomId('');
    setRoomWords(null);
    setPlayers([]);
    setMatch(null);
    setOpponent(null);
    setResult(null);
    setRematchVotes([]);
    setScreen('lobby');
  }, [clearFallback, flushUnsaved, setScreen]);

  const getSocket = useCallback((): Socket => {
    if (socketRef.current) return socketRef.current;
    const socket = connectGameSocket(SOCKET_URL, { transports: ['websocket', 'polling'] });
    socketRef.current = socket;

    const applyRoom = (room: Room) => {
      setPlayers(room.players.map((p) => p.username));
      if (room.words) setRoomWords(room.words);
    };

    socket.on('room_joined', ({ room }: { room: Room }) => {
      applyRoom(room);
      if (screenRef.current === 'lobby') setScreen('waiting');
    });
    socket.on('player_joined', ({ room }: { room: Room }) => applyRoom(room));
    socket.on('player_left', ({ room }: { room: Room }) => {
      applyRoom(room);
      setRematchVotes([]);
      if (screenRef.current === 'waiting') setError('');
    });
    socket.on('tc_game_started', (info: TypeCometMatchInfo) => {
      flushUnsaved();
      clearFallback();
      setConnectionLost(false);
      const offset = info.serverNow - Date.now();
      matchRef.current = info;
      lastSentRef.current = { at: 0, score: -1, shields: -1, wave: -1 };
      attackRef.current = { at: 0, count: 0 };
      setMatch(info);
      setClockOffset(offset);
      setResult(null);
      setRematchVotes([]);
      setError('');
      setOpponent(info.players.find((p) => p.username !== meRef.current?.username) ?? null);
      setPlayers(info.players.map((p) => p.username));
      setScreen('match');
      callbacksRef.current.onStart(info, offset);
    });
    socket.on('tc_progress', (p: TypeCometProgress) => {
      if (p.username !== meRef.current?.username) setOpponent(p);
    });
    socket.on('tc_rematch_status', ({ votes }: { votes: string[] }) => setRematchVotes(Array.isArray(votes) ? votes : []));
    socket.on('tc_incoming', ({ count }: { count: number }) => callbacksRef.current.onIncoming(count));
    socket.on('tc_game_over', (res: TypeCometGameOver) => {
      setResult(res);
      setOpponent(res.players.find((p) => p.username !== meRef.current?.username) ?? null);
      setScreen('finished');
      callbacksRef.current.onGameOver(res);
      const name = meRef.current?.username;
      const host = matchRef.current?.players[0]?.username;
      const iRecord = res.winner !== null ? res.winner === name : host === name;
      clearFallback();
      if (iRecord) recordMatch(res);
      else {
        unsavedResultRef.current = res;
        fallbackRef.current = setTimeout(() => {
          fallbackRef.current = null;
          unsavedResultRef.current = null;
          recordMatch(res);
        }, MATCH_FALLBACK_MS);
      }
    });
    socket.on(
      'match_saved',
      ({
        users,
        round,
      }: {
        users: Array<{
          id: string;
          typecometWins?: number;
          typecometTotal?: number;
        }>;
        round?: number;
      }) => {
        // Only the round it was sent for: a late confirmation must not cancel the next round's record
        if (round === undefined || round !== matchRef.current?.round) return;
        clearFallback();
        unsavedResultRef.current = null;
        savedRoundRef.current = `${roomIdRef.current}:${round}`;
        const mine = Array.isArray(users) ? users.find((u) => u.id === meRef.current?.id) : undefined;
        if (mine)
          refreshUserRef.current({
            typecometWins: mine.typecometWins,
            typecometTotal: mine.typecometTotal,
          });
      },
    );
    socket.on('disconnect', () => {
      if (screenRef.current !== 'match') return;
      setConnectionLost(true);
      callbacksRef.current.onConnectionLost();
    });
    socket.on('room_expired', ({ message }: { message: string }) => {
      resetRoom();
      setError(message || 'Room expired: nobody joined within 3 minutes.');
    });
    socket.on('error', ({ message }: { message: string }) => {
      setError(message);
      // A failed join leaves us in the lobby
      if (
        screenRef.current === 'waiting' &&
        (message === 'Room not found.' || message === 'Room is full.' || message.startsWith('Game has already'))
      ) {
        resetRoom();
        setError(message);
      }
    });
    return socket;
  }, [clearFallback, flushUnsaved, recordMatch, resetRoom, setScreen]);

  // Unmount: leave the room, drop timers and the connection
  useEffect(() => {
    return () => {
      flushUnsaved();
      clearFallback();
      const socket = socketRef.current;
      if (socket) {
        if (roomIdRef.current) socket.emit('leave_room', { roomId: roomIdRef.current });
        socket.disconnect();
      }
      socketRef.current = null;
    };
  }, [clearFallback, flushUnsaved]);

  const join = useCallback(
    (code: string, action: 'create' | 'join', words?: TypeCometWords) => {
      const who = meRef.current;
      if (!who || roomRequest.busy()) return;
      const socket = getSocket();
      roomRequest.begin(socket);
      roomIdRef.current = code;
      setRoomId(code);
      setError('');
      if (words) setRoomWords(words);
      setScreen('waiting');
      socket.emit('join_room', {
        roomId: code,
        gameType: 'typecomet',
        username: who.username,
        userId: who.id,
        action,
        words,
      });
    },
    [getSocket, setScreen, roomRequest],
  );

  const createRoom = useCallback((words: TypeCometWords) => join(makeRoomCode(), 'create', words), [join]);

  const joinRoom = useCallback(
    (raw: string) => {
      const code = normalizeRoomCode(raw);
      if (code.length !== 6) {
        setError('Room codes have 6 letters or digits.');
        return;
      }
      join(code, 'join');
    },
    [join],
  );

  const leaveRoom = useCallback(() => {
    if (roomIdRef.current) socketRef.current?.emit('leave_room', { roomId: roomIdRef.current });
    resetRoom();
    setError('');
  }, [resetRoom]);

  /** Ask for another round; it starts once both players asked (server ready-check). */
  const rematch = useCallback(() => {
    if (roomIdRef.current) socketRef.current?.emit('tc_rematch', { roomId: roomIdRef.current });
  }, []);

  /**
   * Live standing, throttled to one report per PROGRESS_MIN_GAP_MS. A shield change goes out at
   * once; a throttled report is sent when the gap ends, so the last score always reaches the server.
   */
  const reportProgress = useCallback((score: number, shields: number, wave: number) => {
    const send = (p: { score: number; shields: number; wave: number }) => {
      const id = roomIdRef.current;
      if (!id || screenRef.current !== 'match') return;
      const last = lastSentRef.current;
      if (last.score === p.score && last.shields === p.shields && last.wave === p.wave) return;
      lastSentRef.current = { at: Date.now(), ...p };
      socketRef.current?.emit('tc_progress', { roomId: id, ...p });
    };
    const next = { score, shields, wave };
    const last = lastSentRef.current;
    const wait = PROGRESS_MIN_GAP_MS - (Date.now() - last.at);
    if (shields !== last.shields || wait <= 0) {
      pendingProgressRef.current = null;
      send(next);
      return;
    }
    pendingProgressRef.current = next;
    if (!trailingRef.current) {
      trailingRef.current = setTimeout(() => {
        trailingRef.current = null;
        const pending = pendingProgressRef.current;
        pendingProgressRef.current = null;
        if (pending) send(pending);
      }, wait);
    }
  }, []);

  /** Returns false when the attack would be over the server's rate limit (nothing is sent). */
  const sendAttack = useCallback((): boolean => {
    if (!roomIdRef.current || screenRef.current !== 'match') return false;
    const now = Date.now();
    const a = attackRef.current;
    if (now - a.at < ATTACK_MIN_GAP_MS + 50 || a.count >= MAX_ATTACKS_PER_MATCH) return false;
    attackRef.current = { at: now, count: a.count + 1 };
    socketRef.current?.emit('tc_attack', { roomId: roomIdRef.current });
    return true;
  }, []);

  /** Station lost, or (`hidden`) the tab stayed hidden too long: the match is forfeited. */
  const sendDefeated = useCallback((reason?: 'hidden') => {
    if (roomIdRef.current)
      socketRef.current?.emit('tc_defeated', {
        roomId: roomIdRef.current,
        reason,
      });
  }, []);

  return {
    screen,
    roomId,
    roomWords,
    players,
    error,
    setError,
    match,
    clockOffset,
    opponent,
    result,
    connectionLost,
    rematchVotes,
    createRoom,
    joinRoom,
    roomPending: roomRequest.pending,
    openSocket: getSocket,
    leaveRoom,
    rematch,
    reportProgress,
    sendAttack,
    sendDefeated,
  };
}
