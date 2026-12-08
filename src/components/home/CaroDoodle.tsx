"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Link } from "@/i18n/navigation";
import { chooseCaroMove } from "@/games/caro/caroBot";
import { checkWin } from "@/games/caro/winDetection";
import type { CellValue } from "@/games/caro/types";
import { CurlyArrow, PenArrow } from "@/components/notebook/doodles";
import { useTranslations } from "next-intl";

/**
 * A Caro game played straight on the page's ruling: the visitor inks X, an easy bot answers
 * in red pen, five in a row (not blocked at both ends) wins. The board snaps onto the body's
 * 32px ô-li squares, so its cells are the notebook's own squares.
 */

const CELL = 32;
const BOT_DELAY_MS = 420;

type Cell = { row: number; col: number };
type Phase = "you" | "bot" | "won" | "lost" | "draw";

const smallQuery = "(max-width: 639px)";
function subscribeSmall(cb: () => void) {
  const mq = window.matchMedia(smallQuery);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}
const useBoardSize = () =>
  useSyncExternalStore(
    subscribeSmall,
    () => (window.matchMedia(smallQuery).matches ? 10 : 12),
    () => 12,
  );

const emptyBoard = (n: number): CellValue[][] => Array.from({ length: n }, () => Array<CellValue>(n).fill(null));

/** A few inked moves around the middle (no threats yet), so the page reads as a game in progress. */
const OPENING: [number, number, CellValue][] = [
  [0, 0, "O"], [0, -1, "X"], [1, -1, "O"], [-1, 1, "X"], [-1, 0, "O"], [1, 1, "X"], [2, 0, "O"],
];

function openingBoard(n: number): CellValue[][] {
  const b = emptyBoard(n);
  const row = Math.floor((n - 1) / 2);
  const col = Math.floor(n / 2);
  for (const [dr, dc, v] of OPENING) b[row + dr][col + dc] = v;
  return b;
}

/** Small deterministic wobble so every mark looks hand-drawn but stays put across renders. */
function wobble(row: number, col: number, salt: number) {
  const v = Math.sin(row * 12.9898 + col * 78.233 + salt * 37.719) * 43758.5453;
  return v - Math.floor(v) - 0.5;
}

function XMark({ row, col }: Cell) {
  const a = wobble(row, col, 1) * 2;
  const b = wobble(row, col, 2) * 2;
  return (
    <svg viewBox="0 0 32 32" className="pointer-events-none absolute inset-0" aria-hidden="true">
      <path d={`M${8 + a} ${8 + b}c4.6 5 9.4 10.6 ${15.5 - a} ${16 - b}`} stroke="var(--accent)" strokeWidth="2.6" strokeLinecap="round" fill="none" pathLength={1} className="ink-draw [--draw-dur:0.18s]" />
      <path d={`M${24 - b} ${8 + a}c-5 4.8-10.4 10.2-${15.5 - b} ${16 - a}`} stroke="var(--accent)" strokeWidth="2.6" strokeLinecap="round" fill="none" pathLength={1} className="ink-draw [--draw-dur:0.18s] [--draw-delay:0.12s]" />
    </svg>
  );
}

function OMark({ row, col }: Cell) {
  const a = wobble(row, col, 3) * 1.6;
  return (
    <svg viewBox="0 0 32 32" className="pointer-events-none absolute inset-0" aria-hidden="true">
      <path
        d={`M${17 + a} 7.5c5 .4 8 4 7.6 8.6-.4 4.8-4.4 8-9 7.6-4.6-.4-7.6-4.2-7.1-8.7.4-3.9 3.3-6.9 ${7.2 + a} -7.6`}
        stroke="var(--pen)"
        strokeWidth="2.4"
        strokeLinecap="round"
        fill="none"
        pathLength={1}
        className="ink-draw [--draw-dur:0.3s]"
      />
    </svg>
  );
}

export function CaroDoodle() {
  const size = useBoardSize();
  return <CaroBoard key={size} size={size} />;
}

function CaroBoard({ size }: { size: number }) {
  const [board, setBoard] = useState<CellValue[][]>(() => openingBoard(size));
  const [phase, setPhase] = useState<Phase>("you");
  const [winLine, setWinLine] = useState<Cell[] | null>(null);
  const [moves, setMoves] = useState(0);
  const [focus, setFocus] = useState<Cell>({ row: Math.floor(size / 2) - 1, col: Math.floor(size / 2) - 1 });
  const [announce, setAnnounce] = useState("");
  const [offset, setOffset] = useState<{ x: number; y: number } | null>(null);
  const [round, setRound] = useState(0);
  const t = useTranslations("home.caro");
  const anchorRef = useRef<HTMLDivElement>(null);
  const cellRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const botTimer = useRef<number | null>(null);

  // Snap the board onto the page's 32px squares (the body ruling starts at the document origin).
  useLayoutEffect(() => {
    const el = anchorRef.current;
    if (!el) return;
    const align = () => {
      const r = el.getBoundingClientRect();
      const x = Math.round(r.left + window.scrollX);
      const y = Math.round(r.top + window.scrollY);
      setOffset({ x: (CELL - (x % CELL)) % CELL, y: (CELL - (y % CELL)) % CELL });
    };
    align();
    const ro = new ResizeObserver(align);
    ro.observe(document.body);
    window.addEventListener("resize", align);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", align);
    };
  }, []);

  useEffect(() => () => {
    if (botTimer.current) window.clearTimeout(botTimer.current);
  }, []);

  const place = useCallback(
    (row: number, col: number) => {
      if (phase !== "you" || board[row][col]) return;
      const next = board.map((r) => r.slice());
      next[row][col] = "X";
      setBoard(next);
      setMoves((m) => m + 1);
      const win = checkWin(next, row, col, "X");
      if (win) {
        setWinLine(win);
        setPhase("won");
        setAnnounce(t("srWin"));
        return;
      }
      if (next.every((r) => r.every(Boolean))) {
        setPhase("draw");
        setAnnounce(t("srDraw"));
        return;
      }
      setPhase("bot");
      setAnnounce(t("srYouPlayed", { row: row + 1, col: col + 1 }));
      botTimer.current = window.setTimeout(() => {
        const reply = chooseCaroMove(next, "O", "easy");
        if (!reply) {
          setPhase("draw");
          return;
        }
        const after = next.map((r) => r.slice());
        after[reply.row][reply.col] = "O";
        setBoard(after);
        const lost = checkWin(after, reply.row, reply.col, "O");
        if (lost) {
          setWinLine(lost);
          setPhase("lost");
          setAnnounce(t("srBotWon", { row: reply.row + 1, col: reply.col + 1 }));
        } else if (after.every((r) => r.every(Boolean))) {
          setPhase("draw");
          setAnnounce(t("srDraw"));
        } else {
          setPhase("you");
          setAnnounce(t("srBotPlayed", { row: reply.row + 1, col: reply.col + 1 }));
        }
      }, BOT_DELAY_MS);
    },
    [board, phase, t],
  );

  const restart = () => {
    if (botTimer.current) window.clearTimeout(botTimer.current);
    setBoard(openingBoard(size));
    setPhase("you");
    setWinLine(null);
    setMoves(0);
    setAnnounce(t("srNewGame"));
    setRound((r) => r + 1);
  };

  // Roving focus: one cell is in the tab order, arrow keys walk the board.
  const onKeyDown = (e: React.KeyboardEvent) => {
    const d: Record<string, [number, number]> = {
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0],
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1],
    };
    const step = d[e.key];
    if (!step) return;
    e.preventDefault();
    const row = Math.min(size - 1, Math.max(0, focus.row + step[0]));
    const col = Math.min(size - 1, Math.max(0, focus.col + step[1]));
    setFocus({ row, col });
    cellRefs.current[row * size + col]?.focus();
  };

  // Strike line through the winning five, overshooting both ends a little like a real pen.
  const strike = useMemo(() => {
    if (!winLine || winLine.length < 2) return null;
    const sorted = [...winLine].sort((a, b) => a.row - b.row || a.col - b.col);
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    const dr = Math.sign(last.row - first.row);
    const dc = Math.sign(last.col - first.col);
    const cx = (c: Cell) => c.col * CELL + CELL / 2;
    const cy = (c: Cell) => c.row * CELL + CELL / 2;
    return {
      x1: cx(first) - dc * 10,
      y1: cy(first) - dr * 10,
      x2: cx(last) + dc * 10,
      y2: cy(last) + dr * 10,
    };
  }, [winLine]);

  const px = size * CELL;
  const over = phase === "won" || phase === "lost" || phase === "draw";

  return (
    <div className="relative">
      <p className="mb-1 max-w-[384px] font-hand text-base font-semibold text-foreground-secondary">
        {t.rich("intro", {
          x: (chunks) => <span className="font-bold text-accent">{chunks}</span>,
          o: (chunks) => <span className="font-bold text-pen">{chunks}</span>,
        })}
      </p>
      {/* Layout box; the board inside is nudged onto the page ruling. */}
      <div ref={anchorRef} className="relative" style={{ width: px + CELL, height: px + CELL }}>
        {offset && (
          <div
            className="absolute left-0 top-0"
            style={{ transform: `translate(${offset.x}px, ${offset.y}px)`, width: px, height: px }}
          >
            {/* Pencil corner ticks mark the play area on the page squares */}
            <svg className="pointer-events-none absolute -inset-[3px] overflow-visible" width={px + 6} height={px + 6} aria-hidden="true">
              <path
                d={`M3 19V3h16 M${px - 13} 3h16v16 M${px + 3} ${px - 13}v16h-16 M19 ${px + 3}H3v-16`}
                stroke="var(--accent)"
                strokeOpacity="0.6"
                strokeWidth="2"
                fill="none"
                strokeLinecap="round"
                pathLength={1}
                className="ink-draw [--draw-dur:0.9s]"
              />
            </svg>

            <div
              role="grid"
              aria-label={t("boardLabel", { size })}
              aria-rowcount={size}
              aria-colcount={size}
              onKeyDown={onKeyDown}
              className="relative grid"
              style={{ gridTemplateColumns: `repeat(${size}, ${CELL}px)`, gridTemplateRows: `repeat(${size}, ${CELL}px)` }}
            >
              {board.map((r, row) => (
                <div key={row} role="row" className="contents">
                  {r.map((v, col) => {
                    const idx = row * size + col;
                    const isFocus = focus.row === row && focus.col === col;
                    const winning = winLine?.some((c) => c.row === row && c.col === col);
                    return (
                      <button
                        key={`${round}-${idx}`}
                        ref={(el) => {
                          cellRefs.current[idx] = el;
                        }}
                        type="button"
                        role="gridcell"
                        tabIndex={isFocus ? 0 : -1}
                        aria-label={v ? t("cellLabel", { row: row + 1, col: col + 1, mark: v }) : t("cellEmpty", { row: row + 1, col: col + 1 })}
                        aria-disabled={Boolean(v) || phase !== "you"}
                        onFocus={() => setFocus({ row, col })}
                        onClick={() => place(row, col)}
                        className={`relative h-8 w-8 outline-none transition-colors focus-visible:z-10 focus-visible:rounded-[3px] focus-visible:ring-2 focus-visible:ring-accent ${
                          !v && phase === "you" ? "cursor-pointer hover:bg-highlighter/60" : "cursor-default"
                        } ${winning ? "bg-pen-light" : ""}`}
                      >
                        {v === "X" && <XMark row={row} col={col} />}
                        {v === "O" && <OMark row={row} col={col} />}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>

            {strike && (
              <svg className="pointer-events-none absolute inset-0 overflow-visible" width={px} height={px} aria-hidden="true">
                <path
                  d={`M${strike.x1} ${strike.y1}L${strike.x2} ${strike.y2}`}
                  stroke="var(--pen)"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  pathLength={1}
                  className="ink-draw [--draw-dur:0.45s] [--draw-delay:0.25s]"
                />
              </svg>
            )}

            {over && (
              <div className="absolute inset-x-0 top-1/2 flex -translate-y-1/2 flex-col items-center gap-3">
                <span
                  className="stamp stamp-in bg-paper/90 px-5 py-3 text-2xl [--stamp-delay:0.55s] [--stamp-rot:-8deg]"
                  style={phase === "won" ? undefined : { color: "var(--accent)" }}
                >
                  {phase === "won" ? "10/10" : phase === "lost" ? t("rematch") : t("draw")}
                </span>
                <div className="drop-in flex flex-wrap items-center justify-center gap-2 [--drop-delay:0.8s]">
                  <button type="button" onClick={restart} className="btn-pencil bg-paper">
                    {t("newGame")}
                  </button>
                  <Link href="/games/caro" className="btn-ink">
                    {t("fullCaro")}
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Hand-written status beside the board */}
      <p className="mt-1 flex min-h-8 items-center gap-2 font-hand text-lg font-semibold text-foreground-secondary" aria-hidden="true">
        {phase === "you" && moves === 0 && (
          <>
            <PenArrow className="h-4 w-9 -rotate-90 text-accent" />
            <span className="text-accent">{t("firstMove")}</span>
          </>
        )}
        {phase === "you" && moves > 0 && <span className="text-accent">{t("yourMove")}</span>}
        {phase === "bot" && <span className="text-pen">{t("thinking")}</span>}
        {phase === "won" && <span className="text-pen">{t("won", { moves })}</span>}
        {phase === "lost" && <span className="text-foreground-secondary">{t("lost")}</span>}
        {phase === "draw" && <span>{t("full")}</span>}
      </p>
      <p className="sr-only" role="status" aria-live="polite">
        {announce}
      </p>

      {/* First-visit nudge: a curly arrow from the copy into the board (wide screens only). */}
      {moves === 0 && phase === "you" && (
        <CurlyArrow className="pointer-events-none absolute -left-24 top-6 hidden h-14 w-24 -rotate-6 text-accent/70 xl:block" delay={1.1} />
      )}
    </div>
  );
}
