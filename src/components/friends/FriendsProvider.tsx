"use client";

/**
 * Friends on the client: the signed-in player's friend list and requests (/api/friends), the
 * friends' live presence and room invitations (one "presence" socket per tab, see
 * socket-server/core/presence.ts), and toasts for new requests, accepted requests and declined
 * invitations. Mounted once in the root layout, inside ProgressProvider (it reuses its toasts).
 */

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Socket } from "socket.io-client";
import { useTranslations } from "next-intl";
import { useAuth } from "@/components/auth";
import { useProgress } from "@/components/progress";
import { connectGameSocket, SOCKET_URL } from "@/lib/gameSocket";
import type { FriendEntry } from "@/lib/friends";
import type { FriendPresence, RoomInvite } from "@/types/socket";
import { FriendInvites, type ShownInvite } from "./FriendInvites";

export type { FriendEntry };
export type Relation = "self" | "friends" | "incoming" | "outgoing" | "none";

interface FriendLists {
  friends: FriendEntry[];
  incoming: FriendEntry[];
  outgoing: FriendEntry[];
  maxFriends: number;
}

interface FriendsContextValue {
  /** Null until the first load (or when signed out). */
  lists: FriendLists | null;
  loadError: string | null;
  /** Presence by friend id (only while the presence socket is connected). */
  presence: Record<string, FriendPresence>;
  /** The player's own presence: the room they sit in decides whether they can invite. */
  self: FriendPresence | null;
  /** The presence socket is connected and watching. */
  live: boolean;
  refresh: () => Promise<void>;
  request: (username: string) => Promise<{ error?: string; state?: "requested" | "friends" }>;
  accept: (userId: string) => Promise<{ error?: string }>;
  remove: (userId: string) => Promise<{ error?: string }>;
  invite: (userId: string) => Promise<{ error?: string }>;
  relationOf: (userId: string | null | undefined) => Relation;
}

const FriendsContext = createContext<FriendsContextValue | null>(null);

/** Friend list refresh while the tab is visible. */
const POLL_MS = 60_000;
/** How long an invitation card stays up (the server lets it lapse after 60 s too). */
const INVITE_MS = 60_000;

async function call(url: string, init?: RequestInit) {
  try {
    const res = await fetch(url, { cache: "no-store", ...init });
    const data = await res.json().catch(() => null);
    if (!res.ok) return { error: (data?.error as string) ?? "Something went wrong" };
    return { data };
  } catch {
    return { error: "Network error. Please try again." };
  }
}

export function FriendsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { pushToast } = useProgress();
  const t = useTranslations("friends.toasts");
  const userId = user?.id ?? null;

  // Data is stored with the account it belongs to: a sign-out or switch hides it at once.
  const [owned, setOwned] = useState<{ uid: string; lists: FriendLists; token: string | null } | null>(null);
  const current = owned && owned.uid === userId ? owned : null;
  const lists = current?.lists ?? null;
  const token = current?.token ?? null;
  const [loadError, setLoadError] = useState<string | null>(null);
  const [presenceState, setPresenceState] = useState<{
    uid: string;
    self: FriendPresence | null;
    friends: Record<string, FriendPresence>;
    live: boolean;
  } | null>(null);
  const presence = presenceState && presenceState.uid === userId ? presenceState : null;
  const [invites, setInvites] = useState<ShownInvite[]>([]);

  const userIdRef = useRef(userId);
  const tokenRef = useRef<string | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const known = useRef<{ uid: string; incoming: Set<string>; outgoing: Set<string> } | null>(null);
  const lastExpiredRefresh = useRef(0);

  useEffect(() => {
    userIdRef.current = userId;
  }, [userId]);

  const refresh = useCallback(async () => {
    const uid = userIdRef.current;
    if (!uid) return;
    const { data, error } = await call("/api/friends");
    if (userIdRef.current !== uid) return;
    if (error || !data) {
      setLoadError(error ?? "Could not load friends");
      return;
    }
    setLoadError(null);
    const next: FriendLists = {
      friends: data.friends ?? [],
      incoming: data.incoming ?? [],
      outgoing: data.outgoing ?? [],
      maxFriends: data.maxFriends ?? 200,
    };
    // Toasts for what changed since the last load (never for the first load of a session).
    const prev = known.current?.uid === uid ? known.current : null;
    if (prev) {
      for (const r of next.incoming) {
        if (!prev.incoming.has(r.userId)) pushToast({ kind: "friends", title: t("request", { name: r.username }) });
      }
      for (const id of prev.outgoing) {
        const f = next.friends.find((x) => x.userId === id);
        if (f) pushToast({ kind: "friends", title: t("accepted", { name: f.username }) });
      }
    }
    known.current = {
      uid,
      incoming: new Set(next.incoming.map((r) => r.userId)),
      outgoing: new Set(next.outgoing.map((r) => r.userId)),
    };
    setOwned({ uid, lists: next, token: data.presenceToken ?? null });
  }, [pushToast, t]);

  // Load on sign-in, then poll while the tab is visible.
  useEffect(() => {
    if (!userId) return;
    // Loading the signed-in player's friends is this effect's job.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
    const tick = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    const timer = setInterval(tick, POLL_MS);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [userId, refresh]);

  // A new friend list (token) goes to the socket server at once.
  useEffect(() => {
    tokenRef.current = token;
    const s = socketRef.current;
    if (token && s?.connected) s.emit("presence_watch", { token });
  }, [token]);

  // One presence socket per tab for accounts that can have a friends token (PIN set).
  const canWatch = Boolean(userId && token);
  useEffect(() => {
    if (!canWatch || !userId) return;
    const uid = userId;
    const socket = connectGameSocket(SOCKET_URL, { reconnectionDelayMax: 15_000 }, "presence");
    socketRef.current = socket;

    socket.on("connect", () => {
      if (tokenRef.current) socket.emit("presence_watch", { token: tokenRef.current });
    });
    socket.on("disconnect", () => setPresenceState((p) => (p && p.uid === uid ? { ...p, live: false } : p)));
    socket.on("presence_snapshot", ({ self, friends }) => setPresenceState({ uid, self, friends, live: true }));
    socket.on("presence_update", ({ userId: id, presence: next }) =>
      setPresenceState((p) => {
        if (!p || p.uid !== uid) return p;
        return id === uid ? { ...p, self: next } : { ...p, friends: { ...p.friends, [id]: next } };
      }),
    );
    socket.on("presence_error", ({ expired }) => {
      // An old friend list: fetch a new one (at most twice a minute).
      if (expired && Date.now() - lastExpiredRefresh.current > 30_000) {
        lastExpiredRefresh.current = Date.now();
        void refresh();
      }
    });
    socket.on("room_invite_received", (inv: RoomInvite) => {
      setInvites((list) => [
        ...list.filter((x) => !(x.from.userId === inv.from.userId && x.roomId === inv.roomId)).slice(-3),
        { ...inv, shownUntil: Date.now() + INVITE_MS },
      ]);
    });
    socket.on("room_invite_declined", ({ username }) => {
      pushToast({ kind: "friends", title: t("declined", { name: username }) });
    });

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
      if (socketRef.current === socket) socketRef.current = null;
    };
  }, [canWatch, userId, refresh, pushToast, t]);

  const request = useCallback(
    async (username: string) => {
      const { data, error } = await call("/api/friends", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username }),
      });
      if (error) return { error };
      await refresh();
      return { state: data?.state as "requested" | "friends" };
    },
    [refresh],
  );

  const accept = useCallback(
    async (id: string) => {
      const { error } = await call(`/api/friends/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "accept" }),
      });
      await refresh();
      return error ? { error } : {};
    },
    [refresh],
  );

  const remove = useCallback(
    async (id: string) => {
      const { error } = await call(`/api/friends/${id}`, { method: "DELETE" });
      await refresh();
      return error ? { error } : {};
    },
    [refresh],
  );

  const invite = useCallback((id: string) => {
    const socket = socketRef.current;
    if (!socket?.connected) return Promise.resolve({ error: "The game server is offline." });
    return new Promise<{ error?: string }>((resolve) => {
      const done = (r: { error?: string }) => {
        clearTimeout(timer);
        socket.off("room_invite_result", onResult);
        resolve(r);
      };
      const onResult = ({ toUserId, ok, message }: { toUserId: string; ok: boolean; message?: string }) => {
        if (toUserId === id) done(ok ? {} : { error: message ?? "Could not send the invitation." });
      };
      const timer = setTimeout(() => done({ error: "No answer from the game server." }), 6_000);
      socket.on("room_invite_result", onResult);
      socket.emit("room_invite", { toUserId: id, roomId: presence?.self?.room?.id ?? "" });
    });
  }, [presence]);

  const relationOf = useCallback(
    (id: string | null | undefined): Relation => {
      if (!id || !lists) return "none";
      if (id === userId) return "self";
      if (lists.friends.some((f) => f.userId === id)) return "friends";
      if (lists.incoming.some((f) => f.userId === id)) return "incoming";
      if (lists.outgoing.some((f) => f.userId === id)) return "outgoing";
      return "none";
    },
    [lists, userId],
  );

  const answerInvite = useCallback((inv: ShownInvite, join: boolean) => {
    setInvites((list) => list.filter((x) => x.inviteId !== inv.inviteId));
    if (!join) socketRef.current?.emit("room_invite_decline", { inviteId: inv.inviteId });
  }, []);

  const dropInvite = useCallback((inviteId: string) => {
    setInvites((list) => list.filter((x) => x.inviteId !== inviteId));
  }, []);

  const value = useMemo<FriendsContextValue>(
    () => ({
      lists,
      loadError: userId ? loadError : null,
      presence: presence?.friends ?? {},
      self: presence?.self ?? null,
      live: Boolean(presence?.live),
      refresh,
      request,
      accept,
      remove,
      invite,
      relationOf,
    }),
    [lists, loadError, userId, presence, refresh, request, accept, remove, invite, relationOf],
  );

  return (
    <FriendsContext.Provider value={value}>
      {children}
      {userId && <FriendInvites invites={invites} onAnswer={answerInvite} onExpire={dropInvite} />}
    </FriendsContext.Provider>
  );
}

export function useFriends(): FriendsContextValue {
  const ctx = useContext(FriendsContext);
  if (!ctx) throw new Error("useFriends must be used inside FriendsProvider");
  return ctx;
}
