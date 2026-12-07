/**
 * Socket.io connection for online games. On every (re)connect the handshake carries:
 * - `token`: a fresh identity token for the signed-in account (GET /api/auth/socket-token),
 *   or null for guests; the socket server plays the socket as that account;
 * - `clientId`: a random id kept for this browser tab session, which lets a guest reclaim
 *   their own seat (and nobody else's).
 * See socket-server/core/socketAuth.ts.
 */

import { io, type ManagerOptions, type Socket, type SocketOptions } from 'socket.io-client';

export const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:4000';

const CLIENT_ID_KEY = 'gp-socket-client-id';

function clientId(): string {
  try {
    const existing = sessionStorage.getItem(CLIENT_ID_KEY);
    if (existing) return existing;
    const id = crypto.randomUUID().replace(/-/g, '');
    sessionStorage.setItem(CLIENT_ID_KEY, id);
    return id;
  } catch {
    return crypto.randomUUID().replace(/-/g, '');
  }
}

async function fetchToken(): Promise<string | null> {
  try {
    const res = await fetch('/api/auth/socket-token', { cache: 'no-store', credentials: 'same-origin' });
    if (!res.ok) return null;
    const data = (await res.json()) as { token?: unknown };
    return typeof data.token === 'string' ? data.token : null;
  } catch {
    return null;
  }
}

/**
 * A Socket.io client for an online game, authenticated as described above. `purpose: "presence"`
 * marks the tab's friends connection (src/components/friends/FriendsProvider.tsx), which never
 * takes a seat and is not counted as a player online.
 */
export function connectGameSocket(
  url: string = SOCKET_URL,
  opts: Partial<ManagerOptions & SocketOptions> = {},
  purpose?: 'presence'
): Socket {
  return io(url, {
    transports: ['websocket', 'polling'],
    ...opts,
    auth: (cb) => {
      void fetchToken().then((token) => cb({ token, clientId: clientId(), ...(purpose ? { purpose } : {}) }));
    },
  });
}
