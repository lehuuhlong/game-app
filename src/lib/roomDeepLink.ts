/**
 * Invite links `/games/<id>?room=CODE` (friend room invites, the "Rooms open now" list on the
 * home page, ActiveRoomsBar). Each online game calls useRoomDeepLink from its always-mounted
 * component: the code fills its join input, and the game joins the room the way its Join button
 * does once the player has an identity (a guest is shown the game's username prompt first).
 *
 * The query is read from window.location rather than useSearchParams(), so game pages need no
 * <Suspense> boundary and stay statically prerendered.
 */

import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";

const ROOM_CODE_LENGTH = 6;

export function normalizeRoomCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, ROOM_CODE_LENGTH);
}

/** The 6-character room code in `?room=`, or null when there is none (or it is malformed). */
export function readLobbySearchParams(search?: string): { roomCode: string | null } {
  const qs = search ?? (typeof window !== "undefined" ? window.location.search : "");
  const raw = qs ? new URLSearchParams(qs).get("room") : null;
  const code = raw ? normalizeRoomCode(raw) : "";
  return { roomCode: code.length === ROOM_CODE_LENGTH ? code : null };
}

const emptySubscribe = () => () => {};
function useLocationSearch(): string {
  return useSyncExternalStore(
    emptySubscribe,
    () => window.location.search,
    () => "",
  );
}

export interface RoomDeepLinkOptions {
  /** The lobby is on screen and the sign-in state has loaded (useAuth's isLoading is false). */
  active: boolean;
  /** The player has the identity the game's Join button needs. */
  canJoin: boolean;
  /** Fill the join input with the code (once per code). */
  onCode: (code: string) => void;
  /** Join the room exactly as the Join button does (at most once per code). */
  onJoin: (code: string) => void;
  /** No identity yet: open the game's username prompt (once); the join follows the sign-in. */
  onNeedIdentity?: () => void;
}

interface LinkState {
  code: string;
  /** The lobby has been on screen with this code. */
  seen: boolean;
  prompted: boolean;
  /** Joined, or the player left the lobby before joining: the link is used up. */
  done: boolean;
}

/**
 * Acts on `?room=CODE` as described at the top of this file and returns the code. The join runs
 * on a timer that the effect's cleanup cancels: StrictMode's mount → unmount → mount in
 * development runs the game's own unmount cleanup (which closes its socket) in between, so only
 * the final mount joins, and the `done` flag keeps it to one join.
 */
export function useRoomDeepLink(options: RoomDeepLinkOptions): string | null {
  const search = useLocationSearch();
  const { roomCode } = useMemo(() => readLobbySearchParams(search), [search]);
  const { active, canJoin } = options;

  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  });

  const linkRef = useRef<LinkState | null>(null);
  useEffect(() => {
    if (!roomCode) return;
    let link = linkRef.current;
    if (link?.code !== roomCode) {
      link = { code: roomCode, seen: false, prompted: false, done: false };
      linkRef.current = link;
      optionsRef.current.onCode(roomCode);
    }
    if (link.done) return;
    if (!active) {
      // Left the lobby (a bot game, another room, solo mode) after it showed the code
      if (link.seen) link.done = true;
      return;
    }
    link.seen = true;
    if (!canJoin && link.prompted) return;

    const current = link;
    const timer = setTimeout(() => {
      if (canJoin) {
        current.done = true;
        optionsRef.current.onJoin(current.code);
      } else {
        current.prompted = true;
        optionsRef.current.onNeedIdentity?.();
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [roomCode, active, canJoin]);

  return roomCode;
}
