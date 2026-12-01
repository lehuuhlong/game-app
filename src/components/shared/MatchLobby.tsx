"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { motion, useReducedMotion } from "framer-motion";
import { getGameById } from "@/config/games";
import { HeadToHeadBadge } from "./HeadToHeadBadge";

const DEFAULT_SOCKET_URL =
  process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:4000";
const DEFAULT_WAIT_SECONDS = 180;

const emptySubscribe = () => () => {};
function useLocationSearch(): string {
  return useSyncExternalStore(
    emptySubscribe,
    () => (typeof window !== "undefined" ? window.location.search : ""),
    () => "",
  );
}

export function normalizeRoomCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 6);
}

export function buildInviteUrl(gameIdOrRoute: string, roomCode: string): string {
  const code = normalizeRoomCode(roomCode);
  const route = gameIdOrRoute.startsWith("/")
    ? gameIdOrRoute
    : (getGameById(gameIdOrRoute)?.route ?? `/games/${gameIdOrRoute}`);
  if (typeof window === "undefined") {
    return `${route}?room=${code}`;
  }
  return `${window.location.origin}${route}?room=${code}`;
}

export function readLobbySearchParams(search?: string): {
  roomCode: string | null;
  wantsMultiplayer: boolean;
} {
  const qs =
    search !== undefined
      ? search
      : typeof window !== "undefined"
        ? window.location.search
        : "";
  if (!qs) {
    return { roomCode: null, wantsMultiplayer: false };
  }
  const params = new URLSearchParams(qs);
  const rawRoom = params.get("room");
  const code = rawRoom ? normalizeRoomCode(rawRoom) : "";
  return {
    roomCode: code.length === 6 ? code : null,
    wantsMultiplayer: params.get("mode") === "multiplayer" || code.length === 6,
  };
}

/**
 * Reads `?room=CODE` and `?mode=multiplayer` from the URL safely without requiring
 * a `<Suspense>` boundary around the game page.
 */
export function useRoomDeepLink(callbacks?: {
  onRoomCode?: (code: string) => void;
  onMultiplayerMode?: () => void;
}) {
  const search = useLocationSearch();
  const deepLink = useMemo(() => readLobbySearchParams(search), [search]);
  const callbacksRef = useRef(callbacks);
  const firedRef = useRef(false);

  useEffect(() => {
    callbacksRef.current = callbacks;
  }, [callbacks]);

  useEffect(() => {
    if (firedRef.current || !search) return;
    firedRef.current = true;
    if (deepLink.wantsMultiplayer) {
      callbacksRef.current?.onMultiplayerMode?.();
    }
    if (deepLink.roomCode) {
      callbacksRef.current?.onRoomCode?.(deepLink.roomCode);
    }
  }, [search, deepLink]);

  return deepLink;
}

export type SocketHealth = "checking" | "online" | "offline";

export function useSocketHealth(
  enabled = true,
  socketUrl = DEFAULT_SOCKET_URL,
): { status: SocketHealth; recheck: () => void } {
  const [status, setStatus] = useState<SocketHealth>(
    enabled ? "checking" : "online",
  );
  const [tick, setTick] = useState(0);

  const recheck = useCallback(() => {
    setStatus("checking");
    setTick((t) => t + 1);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 3500);

    fetch(`${socketUrl}/lobbies`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then((res) => {
        if (!controller.signal.aborted) {
          setStatus(res.ok ? "online" : "offline");
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setStatus("offline");
        }
      })
      .finally(() => {
        window.clearTimeout(timeoutId);
      });

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [enabled, socketUrl, tick]);

  return { status, recheck };
}

export interface LobbyPlayer {
  id: string;
  username: string;
  roleLabel?: string;
}

export interface MatchLobbyProps {
  gameId: string;
  screen: "lobby" | "waiting";
  /** Current signed-in username (used for H2H lookup and `(you)` tag). */
  currentUsername?: string | null;
  /** Create Room handler. */
  onCreateRoom: () => void;
  /** Join Room handler receiving normalized 6-char room code. */
  onJoinRoom: (roomCode: string) => void;
  /** Controlled or initial room code input. */
  joinCode?: string;
  onJoinCodeChange?: (code: string) => void;
  /** Room code once created/joined. */
  roomId?: string;
  /** Players currently inside the waiting room. */
  players?: LobbyPlayer[];
  /** Waiting room heading. */
  statusMsg?: string;
  /** Non-blocking room/socket error message. */
  error?: string | null;
  /** Join form error message. */
  joinError?: string | null;
  /** Leave waiting room handler. */
  onLeaveRoom?: () => void;
  /** Explicit socket connection status; when omitted, checks `/lobbies` automatically. */
  socketStatus?: SocketHealth;
  /** Optional waiting expiry window in seconds (defaults to 180 = 3:00). */
  expiresInSeconds?: number;
  /** Optional ISO/epoch timestamp when the room was created. */
  roomCreatedAt?: string | number | Date;
  /** Optional practice vs bot / local 2P card rendered alongside Create/Join. */
  secondarySlot?: ReactNode;
  /** Optional extra room settings inside Create Room card (e.g. language or difficulty picker). */
  createOptionsSlot?: ReactNode;
  /** Optional waiting room controls (e.g. Monopoly host Start Game button). */
  waitingActionsSlot?: ReactNode;
  createDescription?: string;
}

function formatCountdown(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, "0")}`;
}

export function MatchLobby({
  gameId,
  screen,
  currentUsername,
  onCreateRoom,
  onJoinRoom,
  joinCode,
  onJoinCodeChange,
  roomId = "",
  players = [],
  statusMsg = "Waiting for opponent…",
  error,
  joinError,
  onLeaveRoom,
  socketStatus: explicitSocketStatus,
  expiresInSeconds = DEFAULT_WAIT_SECONDS,
  roomCreatedAt,
  secondarySlot,
  createOptionsSlot,
  waitingActionsSlot,
  createDescription = "Start a new room and share the invite link or 6-character code with a friend.",
}: MatchLobbyProps) {
  const reduceMotion = useReducedMotion();
  const joinInputId = useId();

  const deepLink = useRoomDeepLink({
    onRoomCode: (code) => {
      if (joinCode === "" && onJoinCodeChange) {
        onJoinCodeChange(code);
      }
    },
  });

  const [internalCode, setInternalCode] = useState<string | null>(null);
  const resolvedCode =
    joinCode !== undefined
      ? joinCode
      : (internalCode ?? deepLink.roomCode ?? "");

  const setCode = (next: string) => {
    const clean = normalizeRoomCode(next);
    if (onJoinCodeChange) onJoinCodeChange(clean);
    else setInternalCode(clean);
  };

  const probedHealth = useSocketHealth(
    screen === "lobby" && explicitSocketStatus === undefined,
  );
  const socketStatus = explicitSocketStatus ?? probedHealth.status;

  // Live 3:00 waiting countdown
  const createdMs = useMemo(() => {
    if (!roomCreatedAt) return null;
    const ms = new Date(roomCreatedAt).getTime();
    return Number.isNaN(ms) ? null : ms;
  }, [roomCreatedAt]);

  const waitingKey =
    screen === "waiting" && roomId
      ? `${roomId}:${expiresInSeconds}:${createdMs ?? "now"}`
      : "";

  const [tickState, setTickState] = useState<{
    key: string;
    remaining: number;
  }>({ key: "", remaining: expiresInSeconds });

  useEffect(() => {
    if (!waitingKey) return;

    const getRemaining = () => {
      if (createdMs === null) return expiresInSeconds;
      const elapsed = Math.floor((Date.now() - createdMs) / 1000);
      return Math.max(0, expiresInSeconds - elapsed);
    };

    const startWall = Date.now();
    const initial = getRemaining();

    const id = window.setInterval(() => {
      const elapsed = Math.floor((Date.now() - startWall) / 1000);
      setTickState({
        key: waitingKey,
        remaining: Math.max(0, initial - elapsed),
      });
    }, 1000);

    return () => window.clearInterval(id);
  }, [waitingKey, expiresInSeconds, createdMs]);

  const remainingSeconds =
    tickState.key === waitingKey ? tickState.remaining : expiresInSeconds;

  const [copiedMode, setCopiedMode] = useState<"url" | "code" | null>(null);
  const copyValue = async (mode: "url" | "code") => {
    if (!roomId) return;
    const text = mode === "url" ? buildInviteUrl(gameId, roomId) : roomId;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMode(mode);
      window.setTimeout(() => {
        setCopiedMode((cur) => (cur === mode ? null : cur));
      }, 2000);
    } catch {
      // Clipboard API unavailable; code remains visible on screen
    }
  };

  const opponent = players.find(
    (p) =>
      currentUsername &&
      p.username.toLowerCase() !== currentUsername.toLowerCase(),
  );

  if (screen === "waiting") {
    return (
      <motion.div
        initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
        animate={reduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
        transition={{ duration: reduceMotion ? 0.01 : 0.2 }}
        className="mx-auto w-full max-w-md text-center"
      >
        <div className="space-y-5 rounded-2xl border border-border bg-surface p-6 shadow-surface-md sm:p-8">
          <div
            className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-accent border-t-transparent motion-reduce:animate-none"
            aria-hidden="true"
          />

          <div>
            <h2 className="text-xl font-bold text-foreground">{statusMsg}</h2>
            <p className="mt-1 font-mono text-xs tabular-nums text-foreground-muted">
              {remainingSeconds > 0
                ? `Room expires in ${formatCountdown(remainingSeconds)}`
                : "Room window elapsed — recreate if needed"}
            </p>
          </div>

          <div className="space-y-3 rounded-xl border border-border bg-background p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-foreground-muted">
              Room Code
            </p>
            <div className="flex items-center justify-center gap-3">
              <p className="font-mono text-3xl font-extrabold tabular-nums tracking-[0.25em] text-accent sm:text-4xl">
                {roomId}
              </p>
              <button
                type="button"
                onClick={() => copyValue("code")}
                aria-label="Copy room code"
                title="Copy room code"
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-border bg-surface text-foreground-secondary transition-colors hover:border-border-hover hover:bg-surface-hover hover:text-foreground"
              >
                {copiedMode === "code" ? (
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="text-accent"
                    aria-hidden="true"
                  >
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                ) : (
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                  </svg>
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={() => copyValue("url")}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 text-xs font-semibold text-foreground-secondary transition-colors hover:border-border-hover hover:bg-surface-hover hover:text-foreground"
            >
              {copiedMode === "url" ? (
                <>
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="text-accent"
                    aria-hidden="true"
                  >
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  <span>Invite link copied</span>
                </>
              ) : (
                <>
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                  </svg>
                  <span>Copy invite link</span>
                </>
              )}
            </button>
          </div>

          {players.length > 0 && (
            <div className="space-y-2 text-sm text-foreground-secondary">
              {players.map((p) => {
                const isMe =
                  currentUsername &&
                  p.username.toLowerCase() === currentUsername.toLowerCase();
                return (
                  <div
                    key={p.id}
                    className="flex items-center justify-center gap-2"
                  >
                    <span
                      className="h-2 w-2 rounded-full bg-accent"
                      aria-hidden="true"
                    />
                    <span className="font-semibold text-foreground">
                      {p.username}
                    </span>
                    {isMe && (
                      <span className="text-xs text-foreground-muted">
                        (you)
                      </span>
                    )}
                    {p.roleLabel && (
                      <span className="font-mono text-xs text-accent">
                        ({p.roleLabel})
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {currentUsername && opponent && (
            <div className="flex justify-center">
              <HeadToHeadBadge
                player1={currentUsername}
                player2={opponent.username}
                gameType={gameId}
                compact
              />
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs font-medium text-red-400"
            >
              {error}
            </div>
          )}

          {waitingActionsSlot}

          {onLeaveRoom && (
            <button
              type="button"
              onClick={onLeaveRoom}
              className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-border px-4 text-sm font-medium text-foreground-secondary transition-colors hover:border-border-hover hover:bg-surface-hover hover:text-foreground"
            >
              Leave Room
            </button>
          )}
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
      animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0.01 : 0.2 }}
      className="mx-auto w-full max-w-md space-y-4"
    >
      {/* Honest Socket offline banner */}
      {socketStatus === "offline" && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-2xl border border-border-hover bg-surface px-4 py-3 text-xs text-foreground-secondary"
        >
          <div className="flex items-start gap-2.5">
            <span
              className="mt-1 h-2 w-2 shrink-0 rounded-full bg-foreground-muted"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold text-foreground">
                Multiplayer server offline
              </p>
              <p className="mt-0.5 text-foreground-muted">
                Live rooms are currently unreachable. Offline practice modes still work normally.
              </p>
            </div>
          </div>
          {explicitSocketStatus === undefined && (
            <button
              type="button"
              onClick={probedHealth.recheck}
              className="inline-flex min-h-11 shrink-0 items-center rounded-xl border border-border bg-background px-3 text-xs font-semibold text-foreground-secondary transition-colors hover:border-border-hover hover:text-foreground"
            >
              Retry
            </button>
          )}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-medium text-red-400"
        >
          {error}
        </div>
      )}

      {secondarySlot}

      {/* Create Room */}
      <div className="space-y-4 rounded-2xl border border-border bg-surface p-6 shadow-surface-sm">
        <div>
          <h2 className="text-lg font-bold text-foreground">Create a Room</h2>
          <p className="mt-1 text-sm text-foreground-secondary">
            {createDescription}
          </p>
        </div>

        {createOptionsSlot}

        <button
          type="button"
          onClick={onCreateRoom}
          className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-cta px-4 py-3 text-sm font-bold text-cta-foreground shadow-surface-sm transition-colors hover:bg-cta-hover active:scale-[0.99]"
        >
          Create Room
        </button>
      </div>

      {/* Join Room */}
      <div className="space-y-3 rounded-2xl border border-border bg-surface p-6 shadow-surface-sm">
        <h2 className="text-lg font-bold text-foreground">Join a Room</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (resolvedCode) onJoinRoom(resolvedCode);
          }}
          className="flex gap-2"
        >
          <label htmlFor={joinInputId} className="sr-only">
            6-character room code
          </label>
          <input
            id={joinInputId}
            type="text"
            value={resolvedCode}
            onChange={(e) => setCode(e.target.value)}
            placeholder="ROOM CODE"
            autoComplete="off"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            maxLength={6}
            className="min-h-11 flex-1 rounded-xl border border-border bg-background px-4 py-2.5 font-mono text-sm font-semibold uppercase tracking-[0.24em] text-foreground placeholder:tracking-[0.12em] placeholder:text-foreground-muted focus:border-accent focus:outline-none"
          />
          <button
            type="submit"
            disabled={resolvedCode.length === 0}
            className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-hover px-5 text-sm font-semibold text-foreground transition-colors hover:border-accent hover:bg-cta hover:text-cta-foreground disabled:pointer-events-none disabled:opacity-45"
          >
            Join
          </button>
        </form>
        {joinError && (
          <p role="alert" className="text-sm font-medium text-red-400">
            {joinError}
          </p>
        )}
      </div>
    </motion.div>
  );
}

export interface RematchBarProps {
  me: string | null;
  opponentName: string | null;
  opponentConnected?: boolean;
  rematchVotes: string[];
  onRematch: () => void;
  onLeave: () => void;
  leaveLabel?: string;
  rematchLabel?: string;
  className?: string;
}

/**
 * Shared two-player rematch ready-check bar: both players click to confirm before
 * the room resets, preventing unilateral mid-inspection resets.
 */
export function RematchBar({
  me,
  opponentName,
  opponentConnected = true,
  rematchVotes,
  onRematch,
  onLeave,
  leaveLabel = "Leave",
  rematchLabel = "Rematch",
  className = "",
}: RematchBarProps) {
  const rivalHere = Boolean(opponentName) && opponentConnected;
  const iVoted = Boolean(me && rematchVotes.includes(me));
  const rivalVoted = Boolean(
    opponentName && rematchVotes.includes(opponentName),
  );

  const primaryLabel = iVoted
    ? "Ready"
    : rivalVoted
      ? "Accept Rematch"
      : rematchLabel;

  const statusText = !rivalHere
    ? "Your opponent left the room."
    : iVoted
      ? `Waiting for ${opponentName} to accept…`
      : rivalVoted
        ? `${opponentName} wants a rematch.`
        : "";

  return (
    <div className={`space-y-2 ${className}`}>
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={onLeave}
          className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border bg-surface px-4 text-sm font-semibold text-foreground-secondary transition-colors hover:border-border-hover hover:bg-surface-hover hover:text-foreground"
        >
          {leaveLabel}
        </button>
        <button
          type="button"
          onClick={onRematch}
          disabled={!rivalHere || iVoted}
          aria-pressed={iVoted}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-cta px-4 text-sm font-bold text-cta-foreground transition-colors hover:bg-cta-hover disabled:pointer-events-none disabled:opacity-45"
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
            <path d="M3 3v5h5" />
          </svg>
          <span>{primaryLabel}</span>
        </button>
      </div>
      <p
        className="min-h-4 text-center text-xs text-foreground-secondary"
        role="status"
      >
        {statusText}
      </p>
    </div>
  );
}
