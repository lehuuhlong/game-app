'use client';

/**
 * Lattice Burst — game state hook (DOM puzzle, no canvas loop).
 * - Rules live in logic.ts; this hook owns status, sounds, effects and persistence.
 * - Every placement autosaves the run to localStorage, so closing the tab and coming back
 *   offers "Continue". Game over removes the save.
 * - Each tab tags its saves with its own id. When another tab takes the run over (or ends it),
 *   this tab drops its now-stale copy and returns to the resume screen — no free undo.
 * - Active play time is tracked in a ref (1 s ticks while visible) and stored with the run,
 *   so duration-based anti-cheat checks see the whole run across resumes.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { blankRun, hasAnyMove, newRun, placePiece } from './logic';
import * as sfx from './sounds';
import {
  SAVE_KEY,
  clearSavedRun,
  loadHighScore,
  loadSavedRun,
  saveHighScore,
  saveOwnerOf,
  saveRun,
} from './storage';
import type { ClearResult, GameStatus, RunState } from './types';

export interface BurstFx {
  key: number;
  cells: number[];
  placed: number[];
  gained: number;
  clear: ClearResult | null;
}

export interface SavedSummary {
  score: number;
  moves: number;
  lines: number;
  playSeconds: number;
  /** Placement log and starting run token (to record the saved run if it is discarded). */
  log: string;
  origin: string | null;
  /** The saved board has no legal move left (Continue just ends and records it). */
  dead: boolean;
}

function summarise(saved: RunState | null): SavedSummary | null {
  if (!saved) return null;
  return {
    score: saved.score,
    moves: saved.moves,
    lines: saved.lines,
    playSeconds: saved.playSeconds,
    log: saved.log,
    origin: saved.origin,
    dead: !hasAnyMove(saved.board, saved.tray),
  };
}

/**
 * `persistRuns: false` (Daily Challenge) plays without the save slot: the run is never written,
 * and the player's saved ordinary run is neither offered, cleared nor overwritten.
 */
export function useLatticeBurstLogic({ persistRuns = true }: { persistRuns?: boolean } = {}) {
  const persistRunsRef = useRef(persistRuns);
  const [status, setStatus] = useState<GameStatus>('IDLE');
  const [run, setRun] = useState<RunState>(blankRun);
  const [runId, setRunId] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [savedSummary, setSavedSummary] = useState<SavedSummary | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [fx, setFx] = useState<BurstFx | null>(null);

  const runRef = useRef(run);
  const statusRef = useRef<GameStatus>('IDLE');
  const playSecondsRef = useRef(0);
  const fxKeyRef = useRef(0);
  const highScoreRef = useRef(0);
  const tabIdRef = useRef('');

  const setStatusBoth = useCallback((s: GameStatus) => {
    statusRef.current = s;
    setStatus(s);
  }, []);

  // ── Hydrate client-only values after mount (rAF keeps setState out of the effect body) ──
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      tabIdRef.current = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      const best = loadHighScore();
      highScoreRef.current = best;
      setHighScore(best);
      setIsMuted(sfx.isMuted());
      if (persistRunsRef.current) setSavedSummary(summarise(loadSavedRun()));
      setHydrated(true);
    });
    return () => cancelAnimationFrame(id);
  }, []);

  // ── Another tab wrote or removed the save: our in-memory run is stale ──
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (!persistRunsRef.current) return;
      if (e.key !== SAVE_KEY && e.key !== null) return;
      const owner = saveOwnerOf(e.newValue);
      if (owner !== null && owner === tabIdRef.current) return;
      if (statusRef.current === 'PLAYING') {
        // Set the ref first so the clock cleanup doesn't re-save over the other tab's run
        statusRef.current = 'IDLE';
        setStatus('IDLE');
        setFx(null);
        const blank = blankRun();
        runRef.current = blank;
        setRun(blank);
      }
      if (statusRef.current === 'IDLE') setSavedSummary(summarise(loadSavedRun()));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const persist = useCallback((state: RunState) => {
    if (!persistRunsRef.current) return;
    saveRun({ ...state, playSeconds: Math.floor(playSecondsRef.current) }, tabIdRef.current);
  }, []);

  const commitRun = useCallback((state: RunState) => {
    runRef.current = state;
    setRun(state);
  }, []);

  // ── Active play clock: counts only while playing and the tab is visible ──
  useEffect(() => {
    if (status !== 'PLAYING') return;
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') playSecondsRef.current += 1;
    }, 1000);
    const flush = () => {
      if (statusRef.current === 'PLAYING') persist(runRef.current);
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', flush);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', flush);
      flush();
    };
  }, [status, persist]);

  const finishRun = useCallback(
    (state: RunState) => {
      if (persistRunsRef.current) clearSavedRun();
      setSavedSummary(null);
      if (state.score > highScoreRef.current) {
        highScoreRef.current = state.score;
        setHighScore(state.score);
        saveHighScore(state.score);
      }
      setStatusBoth('GAME_OVER');
      sfx.playGameOverSound();
    },
    [setStatusBoth],
  );

  /** A new run dealt from the run token's seed; `origin` is that token (kept with the save). */
  const startNew = useCallback((seed: string, origin: string | null) => {
    sfx.unlockAudio();
    if (persistRunsRef.current) clearSavedRun();
    setSavedSummary(null);
    const fresh = newRun(seed, origin);
    playSecondsRef.current = 0;
    commitRun(fresh);
    persist(fresh);
    setFx(null);
    setRunId((n) => n + 1);
    setStatusBoth('PLAYING');
    sfx.playStartSound();
  }, [commitRun, persist, setStatusBoth]);

  /** Continue the saved run. Returns it (null when there was none to resume). */
  const resume = useCallback((): RunState | null => {
    sfx.unlockAudio();
    const saved = persistRunsRef.current ? loadSavedRun() : null;
    if (!saved) return null;
    playSecondsRef.current = saved.playSeconds;
    commitRun(saved);
    setFx(null);
    setRunId((n) => n + 1);
    if (!hasAnyMove(saved.board, saved.tray)) {
      finishRun(saved);
      return saved;
    }
    persist(saved); // claim the run for this tab (other tabs drop their copy)
    setStatusBoth('PLAYING');
    sfx.playStartSound();
    return saved;
  }, [commitRun, finishRun, persist, setStatusBoth]);

  /** Try to place tray[slot] with its top-left cell at (row, col). Returns true on success. */
  const place = useCallback(
    (slot: number, row: number, col: number): boolean => {
      if (statusRef.current !== 'PLAYING') return false;
      const outcome = placePiece(runRef.current, slot, row, col);
      if (!outcome) {
        sfx.playInvalidSound();
        return false;
      }
      const { state, clear } = outcome;
      commitRun(state);
      fxKeyRef.current += 1;
      setFx({ key: fxKeyRef.current, cells: clear?.cells ?? [], placed: outcome.placedCells, gained: outcome.gained, clear });

      sfx.playPlaceSound(outcome.placedCells.length);
      if (clear) {
        sfx.playClearSound(clear.rows.length + clear.cols.length, state.heat);
        if (clear.wiped) sfx.playWipeSound();
      }

      if (state.score > highScoreRef.current) {
        highScoreRef.current = state.score;
        setHighScore(state.score);
        saveHighScore(state.score);
      }

      if (outcome.gameOver) {
        finishRun(state);
      } else {
        persist(state);
      }
      return true;
    },
    [commitRun, finishRun, persist],
  );

  const toggleMute = useCallback(() => {
    const next = !sfx.isMuted();
    sfx.setMuted(next);
    setIsMuted(next);
  }, []);

  const pick = useCallback(() => sfx.playPickSound(), []);

  /** Total active seconds of the current run (across resumes). */
  const getPlaySeconds = useCallback(() => Math.floor(playSecondsRef.current), []);

  return {
    status,
    run,
    runId,
    highScore,
    savedSummary,
    hydrated,
    isMuted,
    fx,
    startNew,
    resume,
    place,
    pick,
    toggleMute,
    getPlaySeconds,
  };
}
