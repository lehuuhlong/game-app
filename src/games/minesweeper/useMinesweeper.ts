"use client";

/**
 * useMinesweeper — Minesweeper game state.
 *
 * Features:
 * - Configurable difficulty (Beginner 9×9/10, Intermediate 16×16/40, Expert 16×30/99)
 * - First-click safety: mines are placed AFTER the first reveal
 * - Flood-fill reveal, right-click / long-press flagging, chords, coin continues
 * - Timer: counts seconds from first click
 * - Every action is logged (`getActions()`); the server replays the log.
 *
 * Two modes:
 * - **Server mode** (the board has a run seed): the mines are never computed here. The board is
 *   a view; every action goes, in order, through one queue to POST /api/games/minesweeper/act
 *   (src/lib/minesweeperServer.ts), which answers with the cells it uncovered, the mine that
 *   went off and, once the game is over for good, the whole layout. Flags apply at once;
 *   reveals and chords wait for the answer (input is ignored meanwhile). A failed request ends
 *   the run as unverifiable (`unverified`): the mines are never worked out locally instead.
 * - **Local mode** (no run seed: offline or unsaved play): the pure rules in engine.ts, with a
 *   local seed.
 */

import { useState, useCallback, useRef, useEffect } from "react";
import type { Board, Difficulty, GameStatus, MinesweeperState } from "./types";
import {
  chordReveal as chordTransition,
  createInitialState,
  revealCell as revealTransition,
  revive as reviveTransition,
  toggleFlag as flagTransition,
  type MinesweeperAction,
} from "./engine";
import { localSeed } from "@/lib/seededRandom";

/** The act route's answer (see src/app/api/games/minesweeper/act/route.ts). */
interface ActReply {
  status: GameStatus;
  cells?: [number, number, number][];
  hit?: [number, number];
  mines?: [number, number][];
}

/** ["x", 0, 0] ends a finished run on the server to read its mines; it is never logged. */
type QueuedAction = MinesweeperAction | ["x", 0, 0];

export interface MinesweeperOptions {
  /** The run's current token (null when the run has none); used by server mode. */
  getToken?: () => Promise<string | null>;
}

export interface MinesweeperView extends MinesweeperState {
  /** Server mode: the whole mine layout is known (the game is over for good). */
  minesKnown: boolean;
  /** Server mode: a request failed, so the run ended without a verifiable result. */
  unverified: boolean;
}

function freshView(difficulty: Difficulty, seed: string | null = null): MinesweeperView {
  return { ...createInitialState(difficulty, seed), minesKnown: false, unverified: false };
}

function cloneBoard(board: Board): Board {
  return board.map((row) => row.map((cell) => ({ ...cell })));
}

/** Copy a server answer onto the board view. */
function applyReply(view: MinesweeperView, reply: ActReply): MinesweeperView {
  const board = cloneBoard(view.board);
  let revealedCount = view.revealedCount;
  for (const [r, c, n] of reply.cells ?? []) {
    const cell = board[r]?.[c];
    if (!cell || cell.isRevealed) continue;
    cell.isRevealed = true;
    cell.isFlagged = false;
    cell.adjacentMines = n;
    revealedCount += 1;
  }
  let lastHit = view.lastHit ?? null;
  if (reply.hit) {
    const cell = board[reply.hit[0]]?.[reply.hit[1]];
    if (cell) {
      cell.isMine = true;
      cell.isRevealed = true;
      lastHit = { row: cell.row, col: cell.col };
    }
  }
  const status = reply.status;
  let flagCount = view.flagCount;
  let minesKnown = view.minesKnown;
  if (reply.mines) {
    minesKnown = true;
    for (const [r, c] of reply.mines) {
      const cell = board[r]?.[c];
      if (!cell) continue;
      cell.isMine = true;
      if (status === "won") cell.isFlagged = true;
      else if (status === "lost") cell.isRevealed = true;
    }
    if (status === "won") flagCount = view.mineCount;
  }
  return { ...view, board, revealedCount, lastHit, flagCount, minesKnown, gameStatus: status };
}

async function postAct(token: string, prior: MinesweeperAction[], action: QueuedAction, difficulty: Difficulty): Promise<ActReply> {
  const res = await fetch("/api/games/minesweeper/act", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sessionToken: token, prior, action, difficulty }),
  });
  if (!res.ok) throw new Error(`Minesweeper action failed (${res.status})`);
  const data = (await res.json()) as ActReply;
  if (!data || typeof data.status !== "string") throw new Error("Malformed Minesweeper answer");
  return data;
}

export function useMinesweeper(initialDifficulty: Difficulty = "beginner", options: MinesweeperOptions = {}) {
  const [state, setState] = useState<MinesweeperView>(() => freshView(initialDifficulty));
  /** The latest view, read by the input handlers (never inside a state updater). */
  const stateRef = useRef<MinesweeperView>(state);
  const [elapsedTime, setElapsedTime] = useState(0);
  const actionsRef = useRef<MinesweeperAction[]>([]);
  /** Used only when the first reveal comes before the run seed (offline): unverifiable. */
  const fallbackSeedRef = useRef<string>("");

  // Server mode
  const getTokenRef = useRef(options.getToken);
  useEffect(() => {
    getTokenRef.current = options.getToken;
  }, [options.getToken]);
  /** Actions the server has answered, in order: the next request's `prior`. */
  const answeredRef = useRef<MinesweeperAction[]>([]);
  const queueRef = useRef<Promise<void>>(Promise.resolve());
  /** A reveal, chord or continue is waiting for its answer: input is ignored. */
  const busyRef = useRef(false);
  const endSentRef = useRef(false);
  /** Bumped by restart: answers for an older board are dropped. */
  const genRef = useRef(0);

  const commit = useCallback((next: MinesweeperView) => {
    stateRef.current = next;
    setState(next);
  }, []);

  // Timer
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const startTimer = useCallback(() => {
    if (timerRef.current) return;
    timerRef.current = setInterval(() => {
      setElapsedTime((t) => t + 1);
    }, 1000);
  }, []);

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => stopTimer();
  }, [stopTimer]);

  // Start/stop timer based on game status
  useEffect(() => {
    if (state.gameStatus === "playing") {
      startTimer();
    } else if (state.gameStatus === "won" || state.gameStatus === "lost") {
      stopTimer();
    }
  }, [state.gameStatus, startTimer, stopTimer]);

  const isServerMode = () => Boolean(stateRef.current.seed);

  /** End the run as unverifiable: the board shows as lost, nothing more is sent. */
  const failRun = useCallback(() => {
    busyRef.current = false;
    commit({ ...stateRef.current, gameStatus: "lost", unverified: true });
  }, [commit]);

  /** Send one action after every earlier one, in order; `onReply` gets the server's answer. */
  const enqueue = useCallback(
    (action: QueuedAction, onReply: (reply: ActReply) => void) => {
      const gen = genRef.current;
      const difficulty = stateRef.current.difficulty;
      queueRef.current = queueRef.current.then(async () => {
        if (gen !== genRef.current || stateRef.current.unverified) return;
        try {
          const token = await getTokenRef.current?.();
          // A restart while the token was fetched: this action belongs to the old board.
          if (gen !== genRef.current) return;
          if (!token) throw new Error("No run token");
          const reply = await postAct(token, answeredRef.current, action, difficulty);
          if (gen !== genRef.current) return;
          if (action[0] !== "x") answeredRef.current = [...answeredRef.current, action as MinesweeperAction];
          onReply(reply);
        } catch (err) {
          if (gen !== genRef.current) return;
          console.error("Minesweeper run could not be verified:", err);
          failRun();
        }
      });
    },
    [failRun],
  );

  /** A reveal, chord or continue: the board changes only with the server's answer. */
  const sendAndWait = useCallback(
    (action: MinesweeperAction) => {
      busyRef.current = true;
      actionsRef.current.push(action);
      enqueue(action, (reply) => {
        busyRef.current = false;
        commit(applyReply(stateRef.current, reply));
      });
    },
    [enqueue, commit],
  );

  const canAct = () => {
    const s = stateRef.current;
    return !busyRef.current && !s.unverified && (s.gameStatus === "idle" || s.gameStatus === "playing");
  };

  const revealCell = useCallback(
    (row: number, col: number) => {
      const cur = stateRef.current;
      if (!isServerMode()) {
        if (!fallbackSeedRef.current) fallbackSeedRef.current = localSeed();
        actionsRef.current.push(["r", row, col]);
        commit({ ...cur, ...revealTransition(cur, row, col, fallbackSeedRef.current) });
        return;
      }
      if (!canAct()) return;
      const cell = cur.board[row]?.[col];
      if (!cell || cell.isRevealed || cell.isFlagged) return;
      // The timer starts at the first reveal, not when the answer arrives.
      if (cur.gameStatus === "idle") commit({ ...cur, gameStatus: "playing" });
      sendAndWait(["r", row, col]);
    },
    [commit, sendAndWait],
  );

  const toggleFlag = useCallback(
    (row: number, col: number) => {
      const cur = stateRef.current;
      if (!isServerMode()) {
        actionsRef.current.push(["f", row, col]);
        commit({ ...cur, ...flagTransition(cur, row, col) });
        return;
      }
      if (!canAct()) return;
      const cell = cur.board[row]?.[col];
      if (!cell || cell.isRevealed) return;
      // Flags show at once; the server still gets them in order (a chord depends on them).
      const action: MinesweeperAction = ["f", row, col];
      actionsRef.current.push(action);
      commit({ ...cur, ...flagTransition(cur, row, col) });
      enqueue(action, () => {});
    },
    [commit, enqueue],
  );

  const chordReveal = useCallback(
    (row: number, col: number) => {
      const cur = stateRef.current;
      if (!isServerMode()) {
        actionsRef.current.push(["c", row, col]);
        commit({ ...cur, ...chordTransition(cur, row, col) });
        return;
      }
      if (!canAct() || cur.gameStatus !== "playing") return;
      const cell = cur.board[row]?.[col];
      if (!cell || !cell.isRevealed || cell.isMine || cell.adjacentMines === 0) return;
      // A chord counts only when the flags around the number match it and something is left to open.
      let flags = 0;
      let hidden = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const n = cur.board[row + dr]?.[col + dc];
          if (!n) continue;
          if (n.isFlagged) flags += 1;
          else if (!n.isRevealed) hidden += 1;
        }
      }
      if (flags !== cell.adjacentMines || hidden === 0) return;
      sendAndWait(["c", row, col]);
    },
    [commit, sendAndWait],
  );

  /** A new board; `seed` is the new run's seed (or set later with setRunSeed). */
  const restart = useCallback(
    (difficulty?: Difficulty, seed: string | null = null) => {
      stopTimer();
      genRef.current += 1;
      actionsRef.current = [];
      answeredRef.current = [];
      queueRef.current = Promise.resolve();
      busyRef.current = false;
      endSentRef.current = false;
      fallbackSeedRef.current = "";
      setElapsedTime(0);
      commit(freshView(difficulty || stateRef.current.difficulty, seed));
    },
    [stopTimer, commit]
  );

  /** Give the current board its run seed, if nothing has been played on it yet. */
  const setRunSeed = useCallback(
    (seed: string) => {
      const cur = stateRef.current;
      if (cur.gameStatus === "idle" && !cur.seed && actionsRef.current.length === 0) commit({ ...cur, seed });
    },
    [commit],
  );

  /** Coin continue: hide the mines again, flag the one that went off and keep playing. */
  const revive = useCallback(() => {
    const cur = stateRef.current;
    if (!isServerMode()) {
      actionsRef.current.push(["v", 0, 0]);
      commit({ ...cur, ...reviveTransition(cur) });
      return;
    }
    if (cur.gameStatus !== "lost" || cur.unverified) return;
    busyRef.current = true;
    actionsRef.current.push(["v", 0, 0]);
    enqueue(["v", 0, 0], (reply) => {
      busyRef.current = false;
      const view = stateRef.current;
      const board = cloneBoard(view.board);
      let flagCount = view.flagCount;
      const hit = view.lastHit;
      const cell = hit ? board[hit.row]?.[hit.col] : undefined;
      if (cell) {
        cell.isRevealed = false;
        if (!cell.isFlagged) {
          cell.isFlagged = true;
          flagCount += 1;
        }
      }
      commit(applyReply({ ...view, board, flagCount, lastHit: null }, { ...reply, cells: [], hit: undefined }));
    });
  }, [commit, enqueue]);

  /** A lost run whose continue offer is over: ask the server for the whole layout (once). */
  const endRun = useCallback(() => {
    const cur = stateRef.current;
    if (!isServerMode() || cur.gameStatus !== "lost" || cur.minesKnown || cur.unverified || endSentRef.current) return;
    endSentRef.current = true;
    enqueue(["x", 0, 0], (reply) => {
      commit(applyReply(stateRef.current, { status: stateRef.current.gameStatus, mines: reply.mines }));
    });
  }, [commit, enqueue]);

  const changeDifficulty = useCallback(
    (difficulty: Difficulty, seed: string | null = null) => {
      restart(difficulty, seed);
    },
    [restart]
  );

  /** Actions of the current board, replayed by the server (see engine.ts); never the "x" end. */
  const getActions = useCallback(() => actionsRef.current, []);

  const isGameInProgress = state.gameStatus === "playing";

  return {
    ...state,
    elapsedTime,
    revealCell,
    toggleFlag,
    chordReveal,
    restart,
    revive,
    endRun,
    changeDifficulty,
    setRunSeed,
    getActions,
    /** Whether every mine on the board is known (wrong flags can be marked): always in local mode. */
    minesShown: !state.seed || state.minesKnown,
    remainingMines: state.mineCount - state.flagCount,
    isGameInProgress,
  };
}
