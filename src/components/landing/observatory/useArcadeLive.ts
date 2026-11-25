'use client';

import { useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import type { OpenLobby } from '../ActiveRoomsBar';

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:4000';
const MAX_SAMPLES = 24;

export type LiveStatus = 'connecting' | 'live' | 'offline';

export interface ArcadeLive {
  /** 'offline' once the game server has been unreachable; live counts are unknown then. */
  status: LiveStatus;
  connected: boolean;
  loading: boolean;
  online: number | null;
  onlineSamples: number[];
  lobbies: OpenLobby[];
}

/** One shared socket for the landing page: online player count + open lobbies. */
export function useArcadeLive(): ArcadeLive {
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [online, setOnline] = useState<number | null>(null);
  const [onlineSamples, setOnlineSamples] = useState<number[]>([]);
  const [lobbies, setLobbies] = useState<OpenLobby[]>([]);
  const [unreachable, setUnreachable] = useState(false);
  const connectedRef = useRef(false);

  useEffect(() => {
    let cancelled = false;

    const fetchLobbies = async () => {
      try {
        const res = await fetch(`${SOCKET_URL}/lobbies`, { cache: 'no-store' });
        if (cancelled) return;
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (Array.isArray(data.lobbies)) setLobbies(data.lobbies);
        setUnreachable(false);
      } catch {
        // Socket server offline: the lobby list is unknown until it answers again.
        if (!cancelled && !connectedRef.current) setUnreachable(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchLobbies();

    const socket: Socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
      timeout: 4000,
    });

    socket.on('connect', () => {
      connectedRef.current = true;
      setConnected(true);
      setUnreachable(false);
      socket.emit('get_active_lobbies');
    });
    socket.on('disconnect', () => {
      connectedRef.current = false;
      setConnected(false);
    });
    // Reconnection gives up after `reconnectionAttempts`: stop claiming we are connecting.
    socket.io.on('reconnect_failed', () => {
      if (!cancelled) setUnreachable(true);
    });
    socket.on('online_players_count', (count: number) => {
      setOnline(count);
      setOnlineSamples((prev) => [...prev, count].slice(-MAX_SAMPLES));
    });
    socket.on('active_lobbies', (list: OpenLobby[]) => {
      if (!Array.isArray(list)) return;
      setLobbies(list);
      setLoading(false);
    });

    // REST fallback only: the live socket already pushes `active_lobbies`, and a hidden tab needs no refresh.
    const poll = setInterval(() => {
      if (connectedRef.current || document.hidden) return;
      fetchLobbies();
    }, 10000);

    return () => {
      cancelled = true;
      clearInterval(poll);
      socket.disconnect();
    };
  }, []);

  // Re-sample the last known count so the session trace keeps moving in time.
  useEffect(() => {
    if (online === null) return;
    const id = setInterval(() => {
      setOnlineSamples((prev) => [...prev, online].slice(-MAX_SAMPLES));
    }, 15000);
    return () => clearInterval(id);
  }, [online]);

  const status: LiveStatus = connected ? 'live' : unreachable ? 'offline' : 'connecting';
  return { status, connected, loading, online, onlineSamples, lobbies };
}
