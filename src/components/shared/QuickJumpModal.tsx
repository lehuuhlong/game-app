"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { useRouter } from "next/navigation";
import {
  GAMES,
  GAME_DURATIONS,
  GAME_MODES,
  MULTIPLAYER_GAMES,
  isNewGame,
  type GameInfo,
  type GamePlayMode,
} from "@/config/games";
import { getGameSvgIcon } from "@/components/landing/GameIcons";
import { useArcadeLive } from "@/components/landing/observatory/useArcadeLive";
import { PortalDialog } from "./PortalDialog";

export interface QuickJumpModalProps {
  open: boolean;
  onClose: () => void;
}

type FilterKey = "all" | "live" | "bot" | "solo";

interface JumpItem {
  id: string;
  href: string;
  kind: "room" | "game";
  title: string;
  subtitle: string;
  badge?: string;
  gameId: string;
  roomCount?: number;
  isNew?: boolean;
}

const FILTERS: { id: FilterKey; label: string }[] = [
  { id: "all", label: "All" },
  { id: "live", label: "Live Rooms" },
  { id: "bot", label: "vs Bot" },
  { id: "solo", label: "Solo" },
];

const MODE_LABELS: Record<GamePlayMode, string> = {
  solo: "Solo",
  online: "Online",
  bot: "vs Bot",
  local: "Local 2P",
};

function formatModes(game: GameInfo): string {
  const modes = GAME_MODES[game.id] ?? (game.maxPlayers > 1 ? ["online"] : ["solo"]);
  return modes.map((m) => MODE_LABELS[m]).join(" · ");
}

function matchesFilter(game: GameInfo, filter: FilterKey): boolean {
  const modes = GAME_MODES[game.id] ?? [];
  switch (filter) {
    case "live":
      return MULTIPLAYER_GAMES.includes(game.id) || modes.includes("online");
    case "bot":
      return modes.includes("bot");
    case "solo":
      return modes.includes("solo");
    default:
      return true;
  }
}

export function QuickJumpModal({ open, onClose }: QuickJumpModalProps) {
  if (!open) return null;
  return <QuickJumpContent onClose={onClose} />;
}

function QuickJumpContent({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const live = useArcadeLive();

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterKey>("all");
  const [activeIndex, setActiveIndex] = useState(0);

  const inputRef = useRef<HTMLInputElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const titleId = useId();
  const listId = useId();

  const normalizedQuery = query.trim().toLowerCase();
  const roomCodeCandidate = query
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
  const isSixCharCode =
    roomCodeCandidate.length === 6 && /^[A-Z0-9]{6}$/.test(roomCodeCandidate);

  // Open room counts per gameId
  const roomCountByGame = useMemo(() => {
    const map: Record<string, number> = {};
    for (const lobby of live.lobbies) {
      if (lobby.status === "waiting") {
        map[lobby.gameId] = (map[lobby.gameId] ?? 0) + 1;
      }
    }
    return map;
  }, [live.lobbies]);

  const waitingLobbies = useMemo(
    () => live.lobbies.filter((l) => l.status === "waiting"),
    [live.lobbies],
  );

  const filterCounts = useMemo(
    () => ({
      all: GAMES.length,
      live: GAMES.filter((g) => matchesFilter(g, "live")).length,
      bot: GAMES.filter((g) => matchesFilter(g, "bot")).length,
      solo: GAMES.filter((g) => matchesFilter(g, "solo")).length,
    }),
    [],
  );

  const items: JumpItem[] = useMemo(() => {
    const list: JumpItem[] = [];

    // 1. Direct 6-character room code jump targets
    if (isSixCharCode) {
      const exactLobby = waitingLobbies.find(
        (l) => l.roomCode.toUpperCase() === roomCodeCandidate,
      );
      if (exactLobby) {
        list.push({
          id: `exact-room-${exactLobby.id}`,
          href: `${exactLobby.route}?room=${roomCodeCandidate}`,
          kind: "room",
          title: `Join room ${roomCodeCandidate}`,
          subtitle: `${exactLobby.gameTitle} · Hosted by ${exactLobby.hostName} (${exactLobby.currentPlayers}/${exactLobby.maxPlayers})`,
          badge: "Live match",
          gameId: exactLobby.gameId,
        });
      } else {
        // Every game that can host a room: the duel games plus solo games with an online mode
        // (Keystroke Comet), which stay out of MULTIPLAYER_GAMES so their boards rank scores.
        const roomGames = GAMES.filter(
          (g) => MULTIPLAYER_GAMES.includes(g.id) || (GAME_MODES[g.id] ?? []).includes("online")
        ).map((g) => g.id);
        for (const id of roomGames) {
          const game = GAMES.find((g) => g.id === id);
          if (!game) continue;
          list.push({
            id: `code-jump-${id}`,
            href: `${game.route}?room=${roomCodeCandidate}`,
            kind: "room",
            title: `Join ${game.title} room ${roomCodeCandidate}`,
            subtitle: `${formatModes(game)} · Enter room directly`,
            badge: "Code jump",
            gameId: game.id,
          });
        }
      }
    }

    // 2. Live waiting rooms when browsing "Live Rooms" or searching host/code/game
    if (filter === "live" || normalizedQuery.length > 0) {
      for (const lobby of waitingLobbies) {
        if (isSixCharCode && lobby.roomCode.toUpperCase() === roomCodeCandidate) {
          continue;
        }
        const hay =
          `${lobby.roomCode} ${lobby.gameTitle} ${lobby.hostName}`.toLowerCase();
        if (normalizedQuery && !hay.includes(normalizedQuery)) continue;
        list.push({
          id: `lobby-${lobby.id}`,
          href: `${lobby.route}?room=${lobby.roomCode}`,
          kind: "room",
          title: `${lobby.gameTitle} · Room ${lobby.roomCode}`,
          subtitle: `Hosted by ${lobby.hostName} · ${lobby.currentPlayers}/${lobby.maxPlayers} players`,
          badge: "Join room",
          gameId: lobby.gameId,
        });
      }
    }

    // 3. Matching games
    const matchingGames = GAMES.filter((g) => {
      if (!matchesFilter(g, filter)) return false;
      if (!normalizedQuery) return true;
      const modes = (GAME_MODES[g.id] ?? []).join(" ");
      const hay = `${g.title} ${g.id} ${g.tags.join(" ")} ${modes} ${g.description}`.toLowerCase();
      return hay.includes(normalizedQuery);
    }).sort((a, b) => {
      if (filter === "live") {
        const diff = (roomCountByGame[b.id] ?? 0) - (roomCountByGame[a.id] ?? 0);
        if (diff !== 0) return diff;
      }
      return a.title.localeCompare(b.title);
    });

    for (const g of matchingGames) {
      const duration = GAME_DURATIONS[g.id] ?? "—";
      const openCount = roomCountByGame[g.id] ?? 0;
      list.push({
        id: `game-${g.id}`,
        href: filter === "live" ? `${g.route}?mode=multiplayer` : g.route,
        kind: "game",
        title: g.title,
        subtitle: `${formatModes(g)} · ${duration}`,
        gameId: g.id,
        roomCount: openCount,
        isNew: isNewGame(g),
      });
    }

    return list;
  }, [
    filter,
    isSixCharCode,
    normalizedQuery,
    roomCodeCandidate,
    roomCountByGame,
    waitingLobbies,
  ]);

  const safeIndex = items.length === 0 ? -1 : Math.min(activeIndex, items.length - 1);

  useEffect(() => {
    if (safeIndex >= 0) {
      itemRefs.current[safeIndex]?.scrollIntoView({ block: "nearest" });
    }
  }, [safeIndex]);

  const launchItem = useCallback(
    (item: JumpItem | undefined) => {
      if (!item) return;
      onClose();
      router.push(item.href);
    },
    [onClose, router],
  );

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowDown") {
      if (items.length === 0) return;
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % items.length);
    } else if (e.key === "ArrowUp") {
      if (items.length === 0) return;
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + items.length) % items.length);
    } else if (e.key === "Enter") {
      const target = e.target as HTMLElement;
      // Allow filter tab buttons to toggle filter on Enter/Space when focused directly
      if (target.dataset.filterTab === "true") return;
      if (safeIndex >= 0 && items[safeIndex]) {
        e.preventDefault();
        launchItem(items[safeIndex]);
      }
    }
  };

  return (
    <PortalDialog
      open
      onClose={onClose}
      surface="observatory"
      labelledBy={titleId}
      initialFocusRef={inputRef}
      maxWidthClassName="max-w-xl"
      panelClassName="!rounded-[22px] !border-white/[0.12] !bg-[#05070d]/95"
      closeLabel="Close quick jump"
    >
      <div onKeyDown={handleKeyDown} className="flex flex-col">
        {/* Header / Search */}
        <div className="border-b border-white/[0.08] px-4 pb-3 pt-4 pr-14 sm:px-5">
          <h2 id={titleId} className="sr-only">
            Quick Jump to Games and Live Rooms
          </h2>
          <div className="flex items-center gap-3">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="shrink-0 text-blue-300"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActiveIndex(0);
              }}
              placeholder="Search 25 games or enter a 6-char room code…"
              data-autofocus
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              aria-label="Search 25 games or enter a 6-character room code"
              aria-controls={listId}
              aria-activedescendant={
                safeIndex >= 0 && items[safeIndex]
                  ? `${listId}-item-${items[safeIndex].id}`
                  : undefined
              }
              className="min-h-11 w-full bg-transparent text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none focus-visible:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setActiveIndex(0);
                  inputRef.current?.focus();
                }}
                aria-label="Clear search"
                className="inline-flex min-h-11 shrink-0 items-center rounded-full px-2.5 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400 transition-colors hover:text-white"
              >
                Clear
              </button>
            )}
          </div>

          {/* Filter Strip */}
          <div
            role="tablist"
            aria-label="Filter games"
            className="no-scrollbar mt-2 flex items-center gap-1.5 overflow-x-auto pb-0.5"
          >
            {FILTERS.map((f) => {
              const selected = filter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  role="tab"
                  data-filter-tab="true"
                  aria-selected={selected}
                  onClick={() => {
                    setFilter(f.id);
                    setActiveIndex(0);
                  }}
                  className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3.5 font-[family-name:var(--font-display)] text-[11px] uppercase tracking-[0.18em] [font-stretch:112%] transition-colors ${
                    selected
                      ? "border-amber-200/55 bg-amber-300/[0.08] text-amber-100"
                      : "border-white/[0.09] bg-transparent text-slate-400 hover:border-white/25 hover:text-slate-100"
                  }`}
                >
                  <span>{f.label}</span>
                  <span className="font-mono text-[11px] tabular-nums opacity-75">
                    {filterCounts[f.id]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Results list */}
        <div
          id={listId}
          role="listbox"
          aria-label="Matching games and rooms"
          className="max-h-[52vh] overflow-y-auto p-2 sm:p-2.5"
        >
          {items.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <p className="text-sm text-slate-300">
                No games match &ldquo;{query.trim()}&rdquo;.
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Try a game title, tag (Puzzle, Word, Strategy), or a 6-character room code.
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              {items.map((item, idx) => {
                const isSelected = idx === safeIndex;
                return (
                  <button
                    key={item.id}
                    id={`${listId}-item-${item.id}`}
                    ref={(el) => {
                      itemRefs.current[idx] = el;
                    }}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => launchItem(item)}
                    className={`flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border px-3 py-2 text-left transition-colors ${
                      isSelected
                        ? "border-white/25 bg-white/[0.06] text-white"
                        : "border-transparent bg-transparent text-slate-200 hover:bg-white/[0.04]"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        aria-hidden="true"
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border ${
                          item.kind === "room"
                            ? "border-blue-400/40 bg-blue-500/10 text-blue-300"
                            : "border-white/[0.1] bg-[#03050b] text-slate-300"
                        }`}
                      >
                        {getGameSvgIcon(item.gameId, "shrink-0", 17)}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate font-[family-name:var(--font-display)] text-[13px] uppercase tracking-[0.14em] text-slate-100 [font-stretch:112%]">
                            {item.title}
                          </span>
                          {item.isNew && (
                            <span className="shrink-0 rounded-full border border-blue-400/35 bg-blue-500/10 px-2 py-0.5 font-mono text-[11px] uppercase tracking-[0.12em] text-blue-300">
                              New
                            </span>
                          )}
                          {item.badge && (
                            <span className="shrink-0 rounded-full bg-cta px-2.5 py-0.5 font-mono text-[11px] uppercase tracking-[0.12em] text-cta-foreground">
                              {item.badge}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 truncate font-mono text-[11px] tabular-nums text-slate-400">
                          {item.subtitle}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2.5">
                      {typeof item.roomCount === "number" && item.roomCount > 0 && (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-400/30 bg-blue-500/10 px-2.5 py-0.5 font-mono text-[11px] tabular-nums text-blue-300">
                          <span
                            className="h-1.5 w-1.5 rounded-full bg-blue-400"
                            aria-hidden="true"
                          />
                          {item.roomCount} open
                        </span>
                      )}
                      <span
                        aria-hidden="true"
                        className={`font-mono text-[11px] uppercase tracking-[0.14em] ${
                          isSelected ? "text-blue-300" : "text-slate-400"
                        }`}
                      >
                        →
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer telemetry & hints */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] px-4 py-2.5 font-mono text-[11px] tabular-nums text-slate-400 sm:px-5">
          <div className="flex items-center gap-3">
            <span>↑↓ Navigate</span>
            <span>↵ Open</span>
            <span>Esc Close</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                live.status === "live"
                  ? "bg-blue-400"
                  : live.status === "connecting"
                    ? "animate-pulse bg-slate-400 motion-reduce:animate-none"
                    : "bg-slate-500"
              }`}
              aria-hidden="true"
            />
            <span>
              {live.status === "live"
                ? `${waitingLobbies.length} open ${waitingLobbies.length === 1 ? "room" : "rooms"}`
                : live.status === "connecting"
                  ? "Checking rooms…"
                  : "Rooms offline"}
            </span>
          </div>
        </div>
      </div>
    </PortalDialog>
  );
}
