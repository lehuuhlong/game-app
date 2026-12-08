"use client";

import { Link } from "@/i18n/navigation";
import { useEffect, useMemo, useState } from "react";
import { connectGameSocket } from "@/lib/gameSocket";
import { getGameDisplayTitle } from "@/config/games";
import type { SpectateGame } from "@/config/spectate";
import { CaroBoard } from "@/games/caro/CaroBoard";
import { checkWin } from "@/games/caro/winDetection";
import type { CellValue, Move } from "@/games/caro/types";
import { ChessBoard } from "@/games/chess/ChessBoard";
import { PlayerCard } from "@/games/chess/PlayerCard";
import { MoveHistory } from "@/games/chess/MoveHistory";
import type { ChessGameState, WordChainGameState } from "@/types/socket";
import { FOCUS, HEADING, LABEL } from "@/components/wall/ui";
import { useTranslations } from "next-intl";
import { useErrorText } from "@/i18n/errorText";

/** Seat chip: paper, with a highlighter wash on the player to move. */
const seatChip = (onTurn: boolean) =>
  `inline-flex items-center gap-2 rounded-[8px] border-[1.5px] px-3 py-1.5 font-semibold transition-colors duration-200 ${
    onTurn ? "border-accent bg-[rgb(255_219_51/0.3)] text-foreground" : "border-border bg-surface text-foreground-secondary"
  }`;

/**
 * /watch/<game>/<room>: a read-only view of a live online match. The socket joins the room as a
 * spectator (socket-server/core/spectators.ts) and receives the same broadcasts as the players;
 * nothing here can send a move.
 */

interface Seat {
  id: string;
  username: string;
}

type Phase = "connecting" | "waiting" | "live" | "over" | "closed" | "error";

const CARO_SIZE = 25;
const emptyCaro = (): CellValue[][] => Array.from({ length: CARO_SIZE }, () => Array<CellValue>(CARO_SIZE).fill(null));

/** End reasons with a `watch.reasons.<key>` message. */
const REASONS = new Set([
  "win",
  "timeout",
  "disconnect",
  "checkmate",
  "resign",
  "resignation",
  "stalemate",
  "threefold",
  "insufficient",
  "invalid",
  "forfeit",
  "draw",
]);

/** How a match ended: the winner's name (or seat when unnamed), or a draw. */
interface MatchResult {
  winner: string | null;
  seat?: number;
  reason: string | null;
  boardFull?: boolean;
}

function EyeIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="2.75" />
    </svg>
  );
}

export function SpectateView({ game, roomId }: { game: SpectateGame; roomId: string }) {
  const [phase, setPhase] = useState<Phase>("connecting");
  const [message, setMessage] = useState<string | null>(null);
  const [players, setPlayers] = useState<Seat[]>([]);
  const [spectators, setSpectators] = useState(0);
  const [result, setResult] = useState<MatchResult | null>(null);
  const t = useTranslations("watch");
  const errorText = useErrorText();
  const [now, setNow] = useState(() => Date.now());

  // Caro
  const [board, setBoard] = useState<CellValue[][]>(emptyCaro);
  const [lastMove, setLastMove] = useState<Move | null>(null);
  const [caroTurn, setCaroTurn] = useState<"X" | "O">("X");
  const [winLine, setWinLine] = useState<{ row: number; col: number }[]>([]);
  // Chess / Word Chain
  const [chess, setChess] = useState<ChessGameState | null>(null);
  const [chain, setChain] = useState<WordChainGameState | null>(null);

  useEffect(() => {
    const socket = connectGameSocket();
    let seats: Seat[] = [];
    const setSeats = (list: { id: string; username: string }[]) => {
      seats = list.map((p) => ({ id: p.id, username: p.username }));
      setPlayers(seats);
    };

    socket.on("connect", () => socket.emit("spectate_room", { roomId, gameType: game }));
    socket.on("spectate_joined", ({ room, spectators: count }) => {
      setSeats(room.players);
      setSpectators(count);
      setMessage(null);
      setPhase(room.status === "playing" ? "live" : room.status === "finished" ? "over" : "waiting");
    });
    socket.on("spectate_error", ({ message: m }) => {
      setMessage(m);
      setPhase("error");
    });
    socket.on("spectators_count", ({ count }) => setSpectators(count));
    socket.on("spectate_ended", () => setPhase("closed"));
    socket.on("player_joined", ({ room }) => setSeats(room.players));
    socket.on("player_left", ({ room }) => setSeats(room.players));

    const begin = () => {
      setResult(null);
      setPhase("live");
    };

    if (game === "caro") {
      socket.on("game_started", ({ room, gameState }) => {
        setSeats(room.players);
        const b = gameState.board as CellValue[][];
        setBoard(b.map((r) => [...r]));
        const last = gameState.moveHistory[gameState.moveHistory.length - 1];
        setLastMove(last ? { row: last.x, col: last.y, player: last.player, moveNumber: gameState.moveHistory.length } : null);
        setCaroTurn(gameState.currentTurn);
        setWinLine([]);
        if (gameState.winner) setPhase("over");
        else begin();
      });
      socket.on("move_made", ({ move, gameState }) => {
        setBoard((gameState.board as CellValue[][]).map((r) => [...r]));
        setLastMove({ row: move.x, col: move.y, player: move.player, moveNumber: gameState.moveHistory.length });
        setCaroTurn(gameState.currentTurn);
      });
      socket.on("game_over", ({ winner, reason, gameState }) => {
        const b = gameState ? (gameState.board as CellValue[][]) : null;
        const last = gameState?.moveHistory[gameState.moveHistory.length - 1];
        if (b) setBoard(b.map((r) => [...r]));
        if (b && last && (winner === "X" || winner === "O") && reason === "win") {
          setWinLine(checkWin(b, last.x, last.y, winner) ?? []);
        }
        const seat = winner === "X" ? 0 : 1;
        setResult(
          winner === "draw"
            ? { winner: null, reason: null, boardFull: true }
            : { winner: seats[seat]?.username ?? null, seat: seat + 1, reason: reason ?? null }
        );
        setPhase("over");
      });
    }

    if (game === "chess") {
      socket.on("chess_game_started", ({ room, gameState }) => {
        setSeats(room.players);
        setChess(gameState);
        if (gameState.winner) setPhase("over");
        else begin();
      });
      socket.on("chess_game_update", ({ gameState }) => setChess(gameState));
      socket.on("chess_game_over", ({ winner, reason, gameState }) => {
        setChess(gameState);
        const name = winner === "w" ? gameState.whitePlayer.username : winner === "b" ? gameState.blackPlayer.username : null;
        setResult({ winner: name, reason: name || reason !== "draw" ? reason : null });
        setPhase("over");
      });
    }

    if (game === "wordchain") {
      socket.on("wc_game_started", ({ room, gameState }) => {
        setSeats(room.players);
        setChain(gameState);
        if (gameState.winner) setPhase("over");
        else begin();
      });
      socket.on("wc_word_accepted", ({ gameState }) => setChain(gameState));
      socket.on("wc_turn_changed", ({ currentTurnPlayerId, turnStartedAt }) =>
        setChain((c) => (c ? { ...c, currentTurnPlayerId, turnStartedAt } : c))
      );
      socket.on("wc_game_over", ({ winnerName, reason, gameState }) => {
        setChain(gameState);
        setResult({ winner: winnerName, reason });
        setPhase("over");
      });
    }

    const tick = window.setInterval(() => setNow(Date.now()), 1000);
    return () => {
      window.clearInterval(tick);
      socket.emit("stop_spectating", {});
      socket.disconnect();
    };
  }, [game, roomId]);

  const title = getGameDisplayTitle(game);
  const names = players.map((p) => p.username);

  const resultLine = (r: MatchResult) => {
    if (r.boardFull) return t("result.boardFull");
    const why = r.reason && REASONS.has(r.reason) ? ` · ${t(`reasons.${r.reason as "win"}`)}` : "";
    if (r.winner === null && !r.seat) return `${t("result.draw")}${why}`;
    return `${t("result.wins", { name: r.winner ?? t("player", { n: r.seat ?? 1 }) })}${why}`;
  };

  const status =
    phase === "connecting"
      ? t("status.connecting")
      : phase === "waiting"
      ? t("status.waiting")
      : phase === "live"
      ? null
      : phase === "over"
      ? result
        ? resultLine(result)
        : t("status.over")
      : phase === "closed"
      ? t("status.closed")
      : message
      ? errorText(message)
      : t("status.error");

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 pb-20 pt-6 sm:pt-10">
      <Link
        href="/watch"
        className={`-ml-1 inline-flex h-10 items-center gap-2 self-start rounded-lg px-1 font-hand text-[16px] font-bold text-foreground-secondary transition-colors duration-200 hover:text-accent ${FOCUS}`}
      >
        <svg width="18" height="16" viewBox="0 0 26 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M24.5 8.5C18 7.2 11 7 3 8M7.5 3.3 2.5 8l5 4.7" />
        </svg>
        {t("back")}
      </Link>

      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className={`${HEADING} truncate text-[clamp(2rem,4.4vw,3rem)] leading-tight`}>
            {names.length >= 2 ? (
              <>
                <span className="text-pen">{names[0]}</span> <span className="text-[0.55em] text-foreground-muted">{t("vs")}</span> {names[1]}
              </>
            ) : (
              names[0] ?? title
            )}
          </h1>
          <p className={`${LABEL} mt-2 flex flex-wrap items-center gap-x-2 text-pen`}>
            {phase === "live" && <span className="h-2 w-2 rounded-full bg-pen motion-safe:animate-pulse" aria-hidden="true" />}
            {phase === "live" ? t("onAir") : t("spectating")} · {title} ·{" "}
            {t.rich("room", { room: roomId, code: (c) => <span className="font-mono tracking-wider">{c}</span> })}
          </p>
        </div>
        <p className="flex shrink-0 items-center gap-2 font-hand text-[16px] text-foreground-muted" title={t("peopleWatching")}>
          <EyeIcon />
          {t.rich("watching", { count: spectators, b: (c) => <span className="font-bold tabular-nums text-accent">{c}</span> })}
        </p>
      </header>

      {status && (
        <p
          className="rounded-[4px] bg-[rgb(255_219_51/0.32)] px-4 py-3 font-hand text-[16px] leading-snug text-foreground"
          role="status"
          aria-live="polite"
        >
          {status}
        </p>
      )}

      {phase !== "error" && phase !== "connecting" && (
        <>
          {game === "caro" && <CaroView board={board} lastMove={lastMove} winLine={winLine} turn={caroTurn} players={names} live={phase === "live"} />}
          {game === "chess" && chess && <ChessView state={chess} now={now} live={phase === "live"} />}
          {game === "wordchain" && chain && <WordChainView state={chain} players={players} now={now} live={phase === "live"} />}
        </>
      )}
    </div>
  );
}

// ── Caro ──────────────────────────────────────────────────────────
function CaroView({
  board,
  lastMove,
  winLine,
  turn,
  players,
  live,
}: {
  board: CellValue[][];
  lastMove: Move | null;
  winLine: { row: number; col: number }[];
  turn: "X" | "O";
  players: string[];
  live: boolean;
}) {
  const noop = useMemo(() => () => {}, []);
  const t = useTranslations("watch");
  return (
    <section className="flex flex-col gap-4" aria-label={t("board")}>
      <div className="flex flex-wrap gap-3 text-sm">
        {(["X", "O"] as const).map((s, i) => (
          <span key={s} className={seatChip(live && turn === s)}>
            <span className={`font-hand text-[18px] font-bold leading-none ${s === "X" ? "text-accent" : "text-pen"}`}>{s}</span>
            {players[i] ?? "—"}
            {live && turn === s && <span className="font-hand text-[14px] font-bold text-pen">{t("toMove")}</span>}
          </span>
        ))}
      </div>
      <CaroBoard board={board} gridSize={board.length} winningCells={winLine} lastMove={lastMove} onCellClick={noop} disabled />
    </section>
  );
}

// ── Chess ─────────────────────────────────────────────────────────
function ChessView({ state, now, live }: { state: ChessGameState; now: number; live: boolean }) {
  const elapsed = live ? Math.max(0, (now - state.lastMoveTimestamp) / 1000) : 0;
  const clock = (c: "w" | "b") => (c === "w" ? state.whiteTime : state.blackTime) - (state.currentTurn === c ? elapsed : 0);
  const captured = (c: "w" | "b") => state.moveHistory.filter((m) => m.color === c && m.captured).map((m) => m.captured as string);
  const last = state.moveHistory[state.moveHistory.length - 1];
  const none = useMemo(() => ({ drop: () => false, moves: () => [] as string[] }), []);
  const t = useTranslations("watch");
  return (
    <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_16rem]" aria-label={t("board")}>
      <div className="mx-auto flex w-full max-w-[34rem] flex-col gap-3">
        <PlayerCard
          username={state.blackPlayer.username}
          color="b"
          isCurrentTurn={live && state.currentTurn === "b"}
          isMe={false}
          capturedPieces={captured("b")}
          timeLeft={clock("b")}
          timerActive={live && state.currentTurn === "b"}
        />
        <ChessBoard
          fen={state.fen}
          orientation="white"
          isMyTurn={false}
          myColor={null}
          lastMove={last ? { from: last.from, to: last.to } : null}
          onPieceDrop={none.drop}
          getPossibleMoves={none.moves}
          disabled
        />
        <PlayerCard
          username={state.whitePlayer.username}
          color="w"
          isCurrentTurn={live && state.currentTurn === "w"}
          isMe={false}
          capturedPieces={captured("w")}
          timeLeft={clock("w")}
          timerActive={live && state.currentTurn === "w"}
        />
      </div>
      <MoveHistory moves={state.moveHistory} />
    </section>
  );
}

// ── Word Chain ────────────────────────────────────────────────────
function WordChainView({ state, players, now, live }: { state: WordChainGameState; players: Seat[]; now: number; live: boolean }) {
  const left =
    live && state.chain.length > 0 ? Math.max(0, Math.ceil(state.turnDuration - (now - state.turnStartedAt) / 1000)) : null;
  const words = [...state.chain].reverse();
  const t = useTranslations("watch");
  return (
    <section className="flex flex-col gap-4" aria-label={t("wordChain")}>
      <div className="flex flex-wrap gap-3 text-sm">
        {players.map((p) => {
          const onTurn = live && state.currentTurnPlayerId === p.id;
          return (
            <span key={p.id} className={seatChip(onTurn)}>
              {p.username}
              {onTurn && (
                <span className="font-mono text-xs font-bold tabular-nums text-pen">{left === null ? t("toStart") : t("seconds", { s: left })}</span>
              )}
            </span>
          );
        })}
        <span className="inline-flex items-center px-1 py-1.5 font-hand text-[15px] text-foreground-muted">
          {state.language === "vi" ? t("vietnamese") : t("english")} ·{" "}
          {t.rich("words", { count: state.chain.length, b: (c) => <span className="ml-1 font-bold tabular-nums text-accent">{c}</span> })}
        </span>
      </div>
      <ol className="sheet relative divide-y divide-[color:var(--rule-major)] rounded-[4px]">
        {words.length === 0 ? (
          <li className="px-4 py-3 font-hand text-[16px] text-foreground-muted">{t("noWords")}</li>
        ) : (
          words.slice(0, 40).map((w, i) => (
            <li
              key={`${state.chain.length - i}-${w.word}`}
              className={`flex items-baseline justify-between gap-4 px-4 py-2.5 text-sm ${i === 0 ? "bg-[rgb(255_219_51/0.24)]" : ""}`}
            >
              <span className={`font-semibold ${i === 0 ? "text-[16px] text-accent" : "text-foreground-secondary"}`}>{w.word}</span>
              <span className="truncate font-hand text-[14px] text-foreground-muted">{w.username}</span>
            </li>
          ))
        )}
      </ol>
    </section>
  );
}
