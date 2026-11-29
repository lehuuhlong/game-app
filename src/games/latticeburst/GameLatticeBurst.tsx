'use client';

/**
 * Lattice Burst — main component.
 * Layout follows the portal standard: header + stat cards · controls bar · board + tray · overlays.
 * Input: drag a tray piece onto the board (mouse/touch), or tap/click a piece then a cell, or the
 * keyboard (1–3 select, arrows move, Enter/Space place, R twist).
 * Persistence: the run autosaves locally (resume next visit); scores go through
 * useGameSession → PATCH /api/users/:id/score (checkpoints + final) → POST /api/matches.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useAuth } from '@/components/auth';
import { LoginModal } from '@/components/auth/LoginModal';
import { useGameSession } from '@/hooks/useGameSession';
import { BORDER, Board, GAP, boardMetrics } from './Board';
import type { Ghost } from './Board';
import { CONFIG, GRID } from './config';
import { canPlace, canTwist, isPlayable, multiplierFor, previewClears } from './logic';
import { PieceView } from './PieceView';
import { useLatticeBurstLogic } from './useLatticeBurstLogic';

const GAME_ID = 'latticeburst';
const BOARD_MAX = 440;
const DRAG_THRESHOLD = 6; // px before a press becomes a drag
const TOUCH_LIFT = 28; // px the dragged piece floats above a finger
const RESTART_COOLDOWN_MS = 750; // game-over overlay ignores taps this long (stray last-move taps)
const POP_VISIBLE_MS = 900;

const BTN_PRIMARY =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-cta px-5 text-sm font-semibold text-cta-foreground shadow-sm transition-all duration-200 hover:bg-cta-hover active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';
const BTN_SECONDARY =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 text-sm font-medium text-foreground-secondary transition-all duration-200 hover:border-border-hover hover:bg-surface-hover hover:text-foreground active:scale-95 disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';
const OVERLAY = 'absolute inset-0 z-10 flex items-center justify-center rounded-2xl bg-background/75 p-4 backdrop-blur-[3px]';
const OVERLAY_CARD =
  'w-full max-w-[300px] rounded-2xl border border-border bg-surface/95 p-5 text-center shadow-2xl backdrop-blur-md';

interface DragState {
  slot: number;
  pointerId: number;
  isTouch: boolean;
  startX: number;
  startY: number;
  moved: boolean;
}

interface RunStats {
  score: number;
  lines: number;
  moves: number;
  /** Total active play seconds across resumes. */
  duration: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function GameLatticeBurst() {
  const { user, refreshUser } = useAuth();
  const { startSession, ensureSessionToken } = useGameSession(GAME_ID);
  const dbBest = user?.bestScoreLatticeBurst ?? 0;

  const game = useLatticeBurstLogic();
  const { status, run, runId, fx, place, twist, startNew, resume, pick, toggleMute, getPlaySeconds } = game;

  const containerRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const floatRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);

  const [boardSize, setBoardSize] = useState(BOARD_MAX);
  const [dragSlot, setDragSlot] = useState<number | null>(null);
  const [dragMoved, setDragMoved] = useState(false);
  const [dragAnchor, setDragAnchor] = useState<{ row: number; col: number } | null>(null);
  const dragAnchorRef = useRef<{ row: number; col: number } | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [hoverCell, setHoverCell] = useState<{ row: number; col: number } | null>(null);
  const [cursor, setCursor] = useState<{ row: number; col: number } | null>(null);
  const [confirmRestart, setConfirmRestart] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [readyRunId, setReadyRunId] = useState(-1);
  const [hiddenPopKey, setHiddenPopKey] = useState(0);
  const reduceMotion = useReducedMotion();

  const lastRunIdRef = useRef(0);
  const savedRunIdRef = useRef(0);
  const checkpointRef = useRef({ runId: 0, tier: 0 });
  const pendingGuestScoreRef = useRef<RunStats | null>(null);

  const { step } = boardMetrics(boardSize);
  const trayCell = Math.min(step * 0.55, (boardSize / 3 - 16) / 5);
  // Logged in: the account best (plus the live run). Guests: this device's local best.
  const displayBest = user ? Math.max(dbBest, run.score) : game.highScore;
  const multiplier = multiplierFor(run.heat);
  const inputLocked = status !== 'PLAYING' || confirmRestart;

  // ── Responsive board ──
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      setBoardSize(Math.max(260, Math.min(BOARD_MAX, Math.floor(entry.contentRect.width))));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // ── Session lifecycle: pre-warm, then a fresh token for every new or resumed run ──
  useEffect(() => {
    startSession(user?.id, user?.username);
  }, [startSession, user?.id, user?.username]);

  useEffect(() => {
    if (runId > 0 && runId !== lastRunIdRef.current) {
      lastRunIdRef.current = runId;
      pendingGuestScoreRef.current = null;
      startSession(user?.id, user?.username, true);
    }
  }, [runId, startSession, user?.id, user?.username]);

  // ── PATCH /api/users/:id/score — `duration` is total active play time across resumes ──
  const submitScore = useCallback(
    async (
      userId: string,
      username: string,
      data: RunStats,
      isFinal: boolean,
      /** Token captured when the run ended — a restart may already have replaced the session ref. */
      tokenPromise?: Promise<string | null>,
    ) => {
      if (data.score <= 0) return;
      try {
        const send = (sessionToken: string | null) =>
          fetch(`/api/users/${userId}/score`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ game: GAME_ID, ...data, isFinal, sessionToken }),
          });
        let res = await send(await (tokenPromise ?? ensureSessionToken(userId, username)));
        if (res.status === 403 || res.status === 409) {
          res = await send(await startSession(userId, username, true, true));
        }
        if (!res.ok) {
          console.error(`[${GAME_ID}] score rejected (${res.status}):`, await res.json().catch(() => ({})));
          return;
        }
        const body = await res.json().catch(() => ({}));
        if (typeof body.bestScoreLatticeBurst === 'number') {
          refreshUser({ bestScoreLatticeBurst: body.bestScoreLatticeBurst });
        }
      } catch (err) {
        console.error(`[${GAME_ID}] score submission failed:`, err);
      }
    },
    [ensureSessionToken, refreshUser, startSession],
  );

  // ── Checkpoint saves every CONFIG.checkpointEvery points (progressive game) ──
  useEffect(() => {
    if (status !== 'PLAYING') return;
    const tier = Math.floor(run.score / CONFIG.checkpointEvery);
    if (checkpointRef.current.runId !== runId) {
      // New or resumed run: adopt its current tier silently (a resumed run doesn't re-submit it)
      checkpointRef.current = { runId, tier };
      return;
    }
    if (tier <= checkpointRef.current.tier) return;
    checkpointRef.current.tier = tier;
    if (!user?.id) return;
    void submitScore(
      user.id,
      user.username,
      { score: run.score, lines: run.lines, moves: run.moves, duration: getPlaySeconds() },
      false,
    );
  }, [status, run.score, run.lines, run.moves, runId, user?.id, user?.username, submitScore, getPlaySeconds]);

  // ── Run end: final save once per run, then record the match ──
  useEffect(() => {
    if (status !== 'GAME_OVER' || run.score <= 0) return;
    if (savedRunIdRef.current === runId) return;
    savedRunIdRef.current = runId;

    const data: RunStats = { score: run.score, lines: run.lines, moves: run.moves, duration: getPlaySeconds() };
    const userId = user?.id;
    const username = user?.username ?? 'Guest';
    // Read the token now (synchronously resolves to this run's session) — Play Again forces a new one
    const tokenPromise = ensureSessionToken(userId, username);

    void (async () => {
      if (userId) await submitScore(userId, username, data, true, tokenPromise);
      else pendingGuestScoreRef.current = data;
      const sessionToken = await tokenPromise;
      fetch('/api/matches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gameType: GAME_ID,
          sessionToken,
          duration: data.duration,
          players: [{ userId, username, score: data.score, result: data.score >= CONFIG.matchWinScore ? 'win' : 'loss' }],
          gameData: { score: data.score, lines: data.lines, moves: data.moves, peakHeat: run.bestHeat },
        }),
      }).catch((err) => console.error(`[${GAME_ID}] match record failed:`, err));
    })();
  }, [status, runId, run.score, run.lines, run.moves, run.bestHeat, user?.id, user?.username, submitScore, ensureSessionToken, getPlaySeconds]);

  // ── Game over: short cooldown before the overlay accepts taps ──
  useEffect(() => {
    if (status !== 'GAME_OVER') return;
    const timer = setTimeout(() => setReadyRunId(runId), RESTART_COOLDOWN_MS);
    return () => clearTimeout(timer);
  }, [status, runId]);

  // ── Score pop hides itself so it never covers the board while aiming ──
  useEffect(() => {
    if (!fx?.clear) return;
    const key = fx.key;
    const timer = setTimeout(() => setHiddenPopKey(key), POP_VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [fx]);

  // ── Guests: offer login after game over; save the pending score once they log in ──
  useEffect(() => {
    if (status !== 'GAME_OVER' || user || run.score <= 0) return;
    const timer = setTimeout(() => setShowLogin(true), 650);
    return () => clearTimeout(timer);
  }, [status, run.score, user]);

  useEffect(() => {
    const pending = pendingGuestScoreRef.current;
    if (!user?.id || !pending) return;
    pendingGuestScoreRef.current = null;
    void submitScore(user.id, user.username, pending, true);
  }, [user?.id, user?.username, submitScore]);

  // ── Helpers ──
  const anchorFor = useCallback(
    (slot: number, row: number, col: number) => {
      const piece = run.tray[slot];
      if (!piece) return null;
      return {
        row: clamp(row - Math.floor((piece.rows - 1) / 2), 0, GRID - piece.rows),
        col: clamp(col - Math.floor((piece.cols - 1) / 2), 0, GRID - piece.cols),
      };
    },
    [run.tray],
  );

  const firstAvailable = useCallback(
    (from = 0) => {
      for (let k = 0; k < run.tray.length; k++) {
        const i = (from + k) % run.tray.length;
        if (run.tray[i]) return i;
      }
      return null;
    },
    [run.tray],
  );

  const savedSummary = game.savedSummary;
  /** Score of the run a new game would throw away (live run, or the save on the resume screen). */
  const discardScore = status === 'PLAYING' ? run.score : status === 'IDLE' ? (savedSummary?.score ?? 0) : 0;
  const needsConfirm = (status === 'PLAYING' && run.moves > 0) || (status === 'IDLE' && !!savedSummary);

  // Plain functions: the React Compiler memoizes them (manual useCallback deps can't be preserved here)
  const beginNewGame = () => {
    // Record the abandoned run as final first, so a discarded score still reaches the leaderboard.
    let abandoned: RunStats | null = null;
    if (status === 'PLAYING' && run.score > 0) {
      abandoned = { score: run.score, lines: run.lines, moves: run.moves, duration: getPlaySeconds() };
    } else if (status === 'IDLE' && savedSummary && savedSummary.score > 0) {
      abandoned = {
        score: savedSummary.score,
        lines: savedSummary.lines,
        moves: savedSummary.moves,
        duration: savedSummary.playSeconds,
      };
    }
    if (abandoned && user?.id) {
      void submitScore(user.id, user.username, abandoned, true, ensureSessionToken(user.id, user.username));
    }
    setConfirmRestart(false);
    setShowLogin(false);
    setSelected(null);
    setCursor(null);
    startNew();
  };

  const handleNewGame = () => {
    setShowLogin(false);
    if (needsConfirm) {
      setConfirmRestart(true);
      return;
    }
    beginNewGame();
  };

  // ── Drag & drop (window listeners while a press is active) ──
  const updateDrag = useCallback(
    (clientX: number, clientY: number) => {
      const d = dragRef.current;
      const piece = d ? run.tray[d.slot] : null;
      const boardEl = boardRef.current;
      if (!d || !piece || !boardEl) return;
      const w = piece.cols * step;
      const h = piece.rows * step;
      const left = clientX - w / 2;
      const top = d.isTouch ? clientY - h - TOUCH_LIFT : clientY - h / 2;
      if (floatRef.current) floatRef.current.style.transform = `translate3d(${left}px, ${top}px, 0)`;

      const rect = boardEl.getBoundingClientRect();
      const originX = rect.left + BORDER + GAP;
      const originY = rect.top + BORDER + GAP;
      const col = Math.round((left + GAP / 2 - originX) / step);
      const row = Math.round((top + GAP / 2 - originY) / step);
      const inside = row > -piece.rows && col > -piece.cols && row < GRID && col < GRID;
      const prev = dragAnchorRef.current;
      const next = inside ? (prev && prev.row === row && prev.col === col ? prev : { row, col }) : null;
      if (next !== prev) {
        dragAnchorRef.current = next;
        setDragAnchor(next);
      }
    },
    [run.tray, step],
  );

  useEffect(() => {
    if (dragSlot === null) return;
    const onMove = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d || e.pointerId !== d.pointerId) return;
      // Mouse released outside the window (no pointerup reached us): drop the drag
      if (e.pointerType === 'mouse' && e.buttons === 0) {
        finish(e, true);
        return;
      }
      if (!d.moved && Math.hypot(e.clientX - d.startX, e.clientY - d.startY) < DRAG_THRESHOLD) return;
      e.preventDefault();
      updateDrag(e.clientX, e.clientY);
      if (!d.moved) {
        d.moved = true;
        setDragMoved(true);
      }
    };
    function finish(e: PointerEvent | null, cancelled: boolean) {
      const d = dragRef.current;
      if (!d || (e && e.pointerId !== d.pointerId)) return;
      const anchor = dragAnchorRef.current;
      dragRef.current = null;
      dragAnchorRef.current = null;
      setDragSlot(null);
      setDragMoved(false);
      setDragAnchor(null);
      if (cancelled) return;
      if (d.moved) {
        if (anchor && place(d.slot, anchor.row, anchor.col)) setSelected(null);
      } else {
        setSelected((s) => (s === d.slot ? null : d.slot));
      }
    }
    const onUp = (e: PointerEvent) => finish(e, false);
    const onCancel = (e: PointerEvent) => finish(e, true);
    const onBlur = () => finish(null, true);
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') finish(null, true);
    };
    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [dragSlot, updateDrag, place]);

  const handleTrayPointerDown = (slot: number) => (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (inputLocked || !run.tray[slot] || e.button > 0) return;
    e.preventDefault();
    dragRef.current = {
      slot,
      pointerId: e.pointerId,
      isTouch: e.pointerType !== 'mouse',
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
    };
    dragAnchorRef.current = null;
    setCursor(null);
    setDragSlot(slot);
    pick();
  };

  // ── Click / tap a cell with a selected piece ──
  const handleCellClick = useCallback(
    (row: number, col: number) => {
      if (inputLocked || selected === null) return;
      const a = anchorFor(selected, row, col);
      if (a && place(selected, a.row, a.col)) setSelected(null);
    },
    [inputLocked, selected, anchorFor, place],
  );

  const handleCellHover = useCallback((row: number, col: number) => {
    setHoverCell((prev) => (prev && prev.row === row && prev.col === col ? prev : { row, col }));
  }, []);
  const handleBoardLeave = useCallback(() => setHoverCell(null), []);

  // Selected slot emptied by a placement → no selection, except in keyboard mode (cursor shown),
  // where the next available piece is picked automatically to keep the flow going.
  const activeSelected =
    selected !== null && run.tray[selected] ? selected : cursor ? firstAvailable(selected ?? 0) : null;

  // ── Keyboard ──
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key === 'm') {
        toggleMute();
        return;
      }
      if (key === 'escape' && confirmRestart) {
        setConfirmRestart(false);
        return;
      }
      if (inputLocked) return;
      // Enter/Space on a focused button activates that button (tray, twist, mute, new game)
      if ((key === 'enter' || key === ' ') && t && (t.tagName === 'BUTTON' || t.tagName === 'A')) return;

      if (key === '1' || key === '2' || key === '3') {
        const slot = Number(key) - 1;
        if (run.tray[slot]) {
          setSelected(slot);
          setCursor((c) => c ?? { row: 3, col: 3 });
          pick();
        }
        return;
      }
      const moves: Record<string, [number, number]> = {
        arrowup: [-1, 0],
        arrowdown: [1, 0],
        arrowleft: [0, -1],
        arrowright: [0, 1],
        w: [-1, 0],
        s: [1, 0],
        a: [0, -1],
        d: [0, 1],
      };
      const mv = moves[key];
      if (mv) {
        e.preventDefault();
        // Aiming starts: release focus from a clicked button so Enter places instead of re-clicking it
        const active = document.activeElement;
        if (active instanceof HTMLElement && active.tagName === 'BUTTON') active.blur();
        setSelected((s) => s ?? firstAvailable());
        setCursor((c) => {
          const base = c ?? { row: 3, col: 3 };
          return { row: clamp(base.row + mv[0], 0, GRID - 1), col: clamp(base.col + mv[1], 0, GRID - 1) };
        });
        return;
      }
      if ((key === 'enter' || key === ' ') && activeSelected !== null && cursor) {
        e.preventDefault();
        if (e.repeat) return;
        const a = anchorFor(activeSelected, cursor.row, cursor.col);
        if (a) place(activeSelected, a.row, a.col);
        return;
      }
      if (key === 'r' && activeSelected !== null && !e.repeat) {
        twist(activeSelected);
        return;
      }
      if (key === 'escape') {
        setSelected(null);
        setCursor(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [inputLocked, confirmRestart, run.tray, activeSelected, cursor, anchorFor, firstAvailable, place, twist, pick, toggleMute]);

  // ── Ghost preview ──
  const ghost: Ghost | null = useMemo(() => {
    let slot: number | null = null;
    let anchor: { row: number; col: number } | null = null;
    if (dragSlot !== null) {
      slot = dragSlot;
      anchor = dragAnchor;
    } else if (activeSelected !== null) {
      const at = cursor ?? hoverCell;
      slot = activeSelected;
      anchor = at ? anchorFor(activeSelected, at.row, at.col) : null;
    }
    const piece = slot !== null ? run.tray[slot] : null;
    if (!piece || !anchor || status !== 'PLAYING') return null;
    const valid = canPlace(run.board, piece, anchor.row, anchor.col);
    return { piece, row: anchor.row, col: anchor.col, valid, clears: valid ? previewClears(run.board, piece, anchor.row, anchor.col) : [] };
  }, [dragSlot, dragAnchor, activeSelected, cursor, hoverCell, anchorFor, run.tray, run.board, status]);

  const draggedPiece = dragSlot !== null ? run.tray[dragSlot] : null;
  const clearFx = fx && fx.key !== hiddenPopKey ? fx.clear : null;
  const restartReady = readyRunId === runId;

  // One persistent live region for screen readers (a region mounted with its text is often skipped)
  let announcement = '';
  if (status === 'GAME_OVER') {
    announcement = `No room left. Final score ${run.score.toLocaleString()}.`;
  } else if (fx && status === 'PLAYING') {
    const lines = fx.clear ? fx.clear.rows.length + fx.clear.cols.length : 0;
    announcement = lines
      ? `Placed. ${lines} ${lines === 1 ? 'line' : 'lines'} cleared, plus ${fx.gained} points. Score ${run.score.toLocaleString()}.`
      : `Placed, plus ${fx.gained} points. Score ${run.score.toLocaleString()}.`;
  }

  return (
    <>
      {showLogin && (
        <LoginModal
          title="Save your score!"
          subtitle={`You scored ${run.score.toLocaleString()}! Pick a username to save it to the global leaderboard.`}
          onSuccess={() => setShowLogin(false)}
          onClose={() => setShowLogin(false)}
        />
      )}

      <div className="flex w-full select-none flex-col items-center gap-5">
        {/* 1. Header */}
        <div className="flex w-full flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="text-center sm:text-left">
            <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">Lattice Burst</h1>
            <p className="mt-0.5 text-sm text-foreground-secondary">
              Fit the pieces, fill rows and columns, chain the bursts.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <StatCard label="Score" value={run.score.toLocaleString()} />
            <StatCard label="Heat" value={`×${multiplier}`} />
            <StatCard label="Best" value={displayBest.toLocaleString()} accent />
          </div>
        </div>

        {/* 2. Controls bar */}
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <div className="hidden items-center gap-2 text-xs text-foreground-muted md:flex">
            <span>Drag pieces</span>
            <span className="mx-1 text-border">|</span>
            <Kbd>1</Kbd>
            <Kbd>2</Kbd>
            <Kbd>3</Kbd>
            <span>select</span>
            <Kbd>←↑↓→</Kbd>
            <span>aim</span>
            <Kbd>Enter</Kbd>
            <span>place</span>
            <Kbd>R</Kbd>
            <span>twist</span>
          </div>
          <TwistMeter count={run.twists} />
          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={toggleMute}
              className={BTN_SECONDARY}
              aria-label={game.isMuted ? 'Unmute sound' : 'Mute sound'}
              title={game.isMuted ? 'Unmute (M)' : 'Mute (M)'}
            >
              {game.isMuted ? <IconMuted /> : <IconSound />}
            </button>
            <button type="button" onClick={handleNewGame} className={BTN_SECONDARY} disabled={!game.hydrated}>
              <IconRestart />
              <span>New Game</span>
            </button>
          </div>
        </div>

        {/* 3. Board + tray */}
        <div ref={containerRef} className="flex w-full flex-col items-center">
          <div className="relative" style={{ width: boardSize }}>
            <Board
              ref={boardRef}
              board={run.board}
              size={boardSize}
              ghost={ghost}
              fx={fx}
              cursor={status === 'PLAYING' && activeSelected !== null ? cursor : null}
              onCellClick={handleCellClick}
              onCellHover={activeSelected !== null ? handleCellHover : undefined}
              onLeave={handleBoardLeave}
            />

            {/* Score pop for clears */}
            <AnimatePresence>
              {clearFx && fx && (
                <motion.div
                  key={`pop-${fx.key}`}
                  initial={{ opacity: 0, y: reduceMotion ? 0 : 8 }}
                  animate={{ opacity: 1, y: reduceMotion ? 0 : -12 }}
                  exit={{ opacity: 0, y: reduceMotion ? 0 : -24 }}
                  transition={{ duration: reduceMotion ? 0.15 : 0.35 }}
                  className="pointer-events-none absolute inset-x-0 top-1/3 z-[5] flex flex-col items-center"
                  aria-hidden
                >
                  <span className="rounded-lg border border-border bg-surface/90 px-3 py-1 font-mono text-lg font-bold tabular-nums text-foreground">
                    +{fx.gained.toLocaleString()}
                    {clearFx.multiplier > 1 && <span className="ml-2 text-sm text-accent">×{clearFx.multiplier}</span>}
                  </span>
                  {(clearFx.wiped || clearFx.twistEarned) && (
                    <span className="mt-1 text-xs font-semibold uppercase tracking-wider text-foreground-secondary">
                      {clearFx.wiped ? 'Board cleared' : 'Twist charge +1'}
                    </span>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Overlays */}
            <AnimatePresence>
              {game.hydrated && status === 'IDLE' && !confirmRestart && (
                <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className={OVERLAY}>
                  <div className={OVERLAY_CARD}>
                    {savedSummary ? (
                      <>
                        <h2 className="text-xl font-bold tracking-tight text-foreground">Welcome back</h2>
                        <p className="mt-1 text-xs leading-relaxed text-foreground-secondary">
                          {savedSummary.dead
                            ? 'Your saved run has no moves left. Finish it to record the score.'
                            : 'Your last run was saved. Pick up where you left off?'}
                        </p>
                        <div className="my-3 grid grid-cols-2 gap-2">
                          <MiniStat label="Score" value={savedSummary.score.toLocaleString()} />
                          <MiniStat label="Pieces" value={savedSummary.moves.toLocaleString()} />
                        </div>
                        <div className="flex flex-col gap-2">
                          <button type="button" onClick={resume} className={`${BTN_PRIMARY} w-full`}>
                            {savedSummary.dead ? <IconCheck /> : <IconPlay />}
                            <span>{savedSummary.dead ? 'Finish Run' : 'Continue'}</span>
                          </button>
                          <button type="button" onClick={handleNewGame} className={`${BTN_SECONDARY} w-full`}>
                            New Game
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <h2 className="text-xl font-bold tracking-tight text-foreground">Ready?</h2>
                        <p className="mt-1 text-xs leading-relaxed text-foreground-secondary">
                          Drag the three pieces onto the grid. Full rows and columns burst. Clear two or more lines
                          at once to earn a twist charge and rotate a piece. Your run saves itself.
                        </p>
                        <button type="button" onClick={beginNewGame} className={`${BTN_PRIMARY} mt-4 w-full`}>
                          <IconPlay />
                          <span>Play Now</span>
                        </button>
                      </>
                    )}
                  </div>
                </motion.div>
              )}

              {confirmRestart && status !== 'GAME_OVER' && (
                <motion.div
                  key="confirm"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className={OVERLAY}
                  role="alertdialog"
                  aria-modal="true"
                  aria-labelledby="latticeburst-confirm-title"
                >
                  <div className={OVERLAY_CARD}>
                    <h2 id="latticeburst-confirm-title" className="text-lg font-bold tracking-tight text-foreground">
                      Start over?
                    </h2>
                    <p className="mb-4 mt-1 text-xs text-foreground-secondary">
                      {status === 'PLAYING' ? 'This run' : 'Your saved run'} ({discardScore.toLocaleString()} pts) ends here.
                      {user && discardScore > 0 ? ' Its score is still saved to the leaderboard.' : ''}
                    </p>
                    <div className="flex flex-col gap-2">
                      <button type="button" onClick={() => setConfirmRestart(false)} className={`${BTN_PRIMARY} w-full`} autoFocus>
                        {status === 'PLAYING' ? 'Keep Playing' : 'Go Back'}
                      </button>
                      <button type="button" onClick={beginNewGame} className={`${BTN_SECONDARY} w-full`}>
                        New Game
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}

              {status === 'GAME_OVER' && (
                <motion.div
                  key="over"
                  initial={{ opacity: 0, scale: reduceMotion ? 1 : 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ delay: 0.35 }}
                  className={`${OVERLAY} ${restartReady ? '' : 'pointer-events-none'}`}
                >
                  <div className={OVERLAY_CARD}>
                    <div className="text-[11px] font-bold uppercase tracking-[0.24em] text-foreground-muted">No Room Left</div>
                    <div className="mt-2 font-mono text-3xl font-extrabold tabular-nums text-foreground">
                      {run.score.toLocaleString()}
                    </div>
                    <p className="mt-0.5 text-xs text-foreground-secondary">
                      Best: <span className="font-mono font-bold tabular-nums text-accent">{displayBest.toLocaleString()}</span>
                    </p>
                    <div className="my-3 grid grid-cols-3 gap-2">
                      <MiniStat label="Lines" value={run.lines.toLocaleString()} />
                      <MiniStat label="Pieces" value={run.moves.toLocaleString()} />
                      <MiniStat label="Peak Heat" value={`×${multiplierFor(run.bestHeat)}`} />
                    </div>
                    <button type="button" onClick={beginNewGame} disabled={!restartReady} className={`${BTN_PRIMARY} w-full`}>
                      <IconRestart />
                      <span>Play Again</span>
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Tray */}
          <div className="mt-4 grid grid-cols-3 gap-2" style={{ width: boardSize }}>
            {run.tray.map((piece, slot) => {
              const isSel = activeSelected === slot;
              const playable = piece ? isPlayable(run.board, piece, run.twists) : false;
              const twistable = !!piece && run.twists > 0 && canTwist(piece);
              return (
                <div key={slot} className="flex flex-col items-center gap-1.5">
                  <button
                    type="button"
                    onPointerDown={handleTrayPointerDown(slot)}
                    onClick={(e) => {
                      // Keyboard activation (pointer presses are handled by the drag logic)
                      if (e.detail === 0 && piece) setSelected((s) => (s === slot ? null : slot));
                    }}
                    disabled={!piece || inputLocked}
                    aria-label={
                      piece
                        ? `Piece ${slot + 1}, ${piece.cells.length} blocks${isSel ? ', selected' : ''}${playable ? '' : ', fits nowhere'}`
                        : `Slot ${slot + 1} empty`
                    }
                    aria-pressed={isSel}
                    className={`flex w-full touch-none items-center justify-center rounded-xl border transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                      isSel ? 'border-accent bg-accent-light' : 'border-border bg-surface hover:border-border-hover'
                    } ${piece ? 'cursor-grab active:cursor-grabbing' : ''}`}
                    style={{ height: trayCell * 5 + 16 }}
                  >
                    {piece && !(dragMoved && dragSlot === slot) && <PieceView piece={piece} cell={trayCell} dimmed={!playable} />}
                  </button>
                  <button
                    type="button"
                    onClick={() => twist(slot)}
                    disabled={!twistable || inputLocked}
                    className="inline-flex min-h-11 items-center gap-1 rounded-lg px-3 text-[11px] font-medium text-foreground-muted transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-30"
                    aria-label={`Twist piece ${slot + 1}`}
                  >
                    <IconRotate />
                    Twist
                  </button>
                </div>
              );
            })}
          </div>
          <p className="mt-2 text-center text-xs text-foreground-muted md:hidden">
            Drag a piece onto the grid, or tap a piece then tap a cell
          </p>
        </div>

        <div className="sr-only" aria-live="polite" aria-atomic="true">
          {announcement}
        </div>
      </div>

      {/* Floating piece while dragging (fixed, positioned by transform for smoothness) */}
      {draggedPiece && (
        <div
          ref={floatRef}
          className="pointer-events-none fixed left-0 top-0 z-50 will-change-transform"
          style={{ opacity: dragMoved ? 1 : 0 }}
        >
          <PieceView piece={draggedPiece} cell={step} gap={GAP} />
        </div>
      )}
    </>
  );
}

// ── Small presentational pieces ───────────────────────────────────────────────

function TwistMeter({ count }: { count: number }) {
  return (
    <div className="flex items-center gap-1.5 text-xs text-foreground-muted" role="img" aria-label={`${count} of ${CONFIG.maxTwists} twist charges`}>
      <IconRotate />
      <span>Twist</span>
      {Array.from({ length: CONFIG.maxTwists }, (_, i) => (
        <span
          key={i}
          className={`h-2.5 w-2.5 rounded-full border ${i < count ? 'border-accent bg-accent' : 'border-border-hover bg-transparent'}`}
        />
      ))}
    </div>
  );
}

function StatCard({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="flex min-w-[80px] flex-col items-center rounded-xl border border-border bg-surface px-4 py-2 shadow-sm">
      <span className="text-[10px] font-semibold uppercase tracking-wider text-foreground-muted">{label}</span>
      <span className={`font-mono text-lg font-bold tabular-nums ${accent ? 'text-accent' : 'text-foreground'}`}>{value}</span>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-background-secondary/60 p-2">
      <span className="block text-[9px] font-semibold uppercase tracking-wider text-foreground-muted">{label}</span>
      <span className="font-mono text-xs font-bold tabular-nums text-foreground">{value}</span>
    </div>
  );
}

function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-[10px] text-foreground-secondary">
      {children}
    </kbd>
  );
}

const ICON_PROPS = {
  width: 16,
  height: 16,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2.2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
};

function IconPlay() {
  return (
    <svg {...ICON_PROPS} fill="currentColor" stroke="none">
      <polygon points="6 4 20 12 6 20 6 4" />
    </svg>
  );
}

function IconRestart() {
  return (
    <svg {...ICON_PROPS}>
      <polyline points="1 4 1 10 7 10" />
      <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
    </svg>
  );
}

function IconCheck() {
  return (
    <svg {...ICON_PROPS}>
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function IconRotate() {
  return (
    <svg {...ICON_PROPS} width={13} height={13}>
      <path d="M21 12a9 9 0 1 1-3-6.7" />
      <polyline points="21 3 21 9 15 9" />
    </svg>
  );
}

function IconSound() {
  return (
    <svg {...ICON_PROPS}>
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
      <path d="M15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14" />
    </svg>
  );
}

function IconMuted() {
  return (
    <svg {...ICON_PROPS}>
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
      <line x1="23" y1="9" x2="17" y2="15" />
      <line x1="17" y1="9" x2="23" y2="15" />
    </svg>
  );
}
