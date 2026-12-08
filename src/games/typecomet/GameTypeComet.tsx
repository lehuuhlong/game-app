'use client';

/**
 * Keystroke Comet — main component.
 * Layout follows the portal standard (Flappy Bird / Brick Breaker):
 *   1. Header: title + subtitle | Score · Wave · Best cards
 *   2. Controls bar: run chips (desktop) | pulse, next target (mobile), pause, mute, restart
 *   3. Arena: fixed-resolution canvas CSS-scaled to the container, with AnimatePresence overlays,
 *      and a transparent <input> on top so a tap opens the phone keyboard (and selects a comet)
 *   4. Keyboard hint (desktop) / touch hint (mobile)
 * Persistence: useGameSession → PATCH /api/users/:id/score → POST /api/matches (see score-leaderboard skill).
 */

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import type { ChangeEvent, MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useHydratedReducedMotion } from '@/components/shared/useHydratedReducedMotion';
import { useAuth } from '@/components/auth';
import { LoginModal } from '@/components/auth/LoginModal';
import { useGameSession } from '@/hooks/useGameSession';
import { useRoomDeepLink } from '@/lib/roomDeepLink';
import { useWarmSocket } from '@/hooks/useRoomRequest';
import { ContinueOffer, useContinue } from '@/components/progress';
import { useTypeCometEngine, V_HEIGHT, V_WIDTH } from './useTypeCometEngine';
import type { DuelHooks, WordSource } from './useTypeCometEngine';
import { useTypeCometDuel } from './useTypeCometDuel';
import type { DuelCallbacks } from './useTypeCometDuel';
import { DuelPanel } from './DuelPanel';
import { unlockAudio } from './sounds';
import type { DuelView } from './DuelPanel';
import { createPool } from './typing';
import type { WordPool } from './typing';
import { getLanguage, getLevel, loadWordList } from './words';
import type { Language } from './words';
import { ASSIST_LEVELS, DEFAULT_ASSIST, effectiveAssist } from './assist';
import type { AssistId } from './assist';
import { BTN_PRIMARY, BTN_SECONDARY, EASE_OUT, FOCUS_RING, OVERLAY, OVERLAY_CARD } from './ui';
import { ModeTabs, WordPicker } from './WordPicker';
import { useTranslations } from 'next-intl';
import type { CometLabels } from './render';

const GAME_ID = 'typecomet';
const ARENA_MAX_WIDTH = 780; // CSS px (the canvas backing store follows the CSS size x DPR)
const ARENA_ASPECT = V_HEIGHT / V_WIDTH;
const MATCH_WIN_WAVE = 6; // reaching wave 6 = survived the first heavy comet wave
const INPUT_SENTINEL = '  '; // keeps a deletable character in the hidden input (Android Backspace)
const LANG_KEY = 'typecomet-lang';
const LEVEL_KEY = 'typecomet-level';
const ASSIST_KEY = 'typecomet-assist';
const SELECTION_EVENT = 'typecomet-selection';
const KEYBOARD_CLOSE_PX = 150; // visual viewport regrowth that means the phone keyboard was hidden
const MENU_MIN_HEIGHT = 440; // CSS px: start / game-over cards fit even when the 4:3 arena is short (phones)
const HINT_ROW_PX = 44; // keyboard hint row under the arena (incl. margin)
const HIDDEN_FORFEIT_MS = 5_000; // duel: a tab hidden this long forfeits the match
const RESULT_WATCHDOG_MS = 5_000; // duel: no result this long after the clock = connection lost


// ── Start-screen selection, persisted in localStorage (SSR-safe via useSyncExternalStore) ──

function readSelection(): string {
  try {
    return `${localStorage.getItem(LANG_KEY) ?? 'en'}|${localStorage.getItem(LEVEL_KEY) ?? ''}|${
      localStorage.getItem(ASSIST_KEY) ?? DEFAULT_ASSIST
    }`;
  } catch {
    return `en||${DEFAULT_ASSIST}`;
  }
}

function subscribeSelection(onChange: () => void) {
  window.addEventListener('storage', onChange);
  window.addEventListener(SELECTION_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(SELECTION_EVENT, onChange);
  };
}

function saveSelection(lang: Language, level: string, assist?: AssistId) {
  try {
    localStorage.setItem(LANG_KEY, lang);
    localStorage.setItem(LEVEL_KEY, level);
    if (assist) localStorage.setItem(ASSIST_KEY, assist);
  } catch {
    /* storage unavailable */
  }
  window.dispatchEvent(new Event(SELECTION_EVENT));
}

const poolCache = new Map<string, WordPool>();

/** Word pool for a language + level (cached; each language's list module loads lazily). */
async function loadPool(lang: Language, levelId: string): Promise<WordPool> {
  const key = `${lang}:${levelId}`;
  const cached = poolCache.get(key);
  if (cached) return cached;
  const list = await loadWordList(lang);
  const pool = createPool(lang, list[levelId] ?? []);
  poolCache.set(key, pool);
  return pool;
}

/** 95 -> "1:35" */
function formatClock(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** What a finished run's saves need, captured at game over (before any await). */
interface SavedRun {
  runId: number;
  token: string | null;
  duration: number;
}

/** 1.125 -> "1.125", 1.5 -> "1.5", 1 -> "1" (up to 3 decimals, no trailing zeros). */
function formatMultiplier(m: number): string {
  return String(Number(m.toFixed(3)));
}

/** "JLPT N3 · Master" / "CEFR B1 · Hint". */
function runLabel(levelLabel: string, assistLabel: string): string {
  return `${levelLabel} · ${assistLabel}`;
}

function isCoarsePointer(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches === true;
}

export function GameTypeComet() {
  const t = useTranslations('play.typecomet');
  const tc = useTranslations('play.common');
  const canvasLabels = useMemo<CometLabels>(
    () => ({
      wave: (n) => t('canvas.wave', { n }),
      waveClear: (n) => t('canvas.waveClear', { n }),
      clearLine: (bonus, accuracy) => t('canvas.clearLine', { bonus, accuracy: accuracy.toFixed(1) }),
      heavy: t('canvas.heavy'),
      lockOn: t('canvas.lockOn'),
      combo: (n) => t('canvas.combo', { n }),
      pulse: t('canvas.pulse'),
      attackSent: t('canvas.attackSent'),
      incoming: t('canvas.incoming'),
      split: t('canvas.split'),
      plusPulse: t('canvas.plusPulse'),
    }),
    [t],
  );
  const { user, refreshUser, isLoading } = useAuth();
  const { startSession, ensureSessionToken, getElapsedDuration } = useGameSession(GAME_ID);
  const dbBest = user?.bestScoreTypeComet ?? 0;
  const reduceMotion = useHydratedReducedMotion();

  const {
    canvasRef,
    inputRef,
    hud,
    setWordSource,
    backToMenu,
    startGame,
    togglePause,
    toggleMute,
    eraseLetter,
    nextTarget,
    selectAt,
    firePulse,
    typeText,
    setMode,
    startDuel,
    stopDuel,
    receiveAttack,
    revive,
  } = useTypeCometEngine(dbBest, canvasLabels);

  // Coin continue (solo runs): offered at game over; the run is saved only once it is settled.
  const cont = useContinue(GAME_ID, Boolean(user));
  const continueSettled = cont.settled;

  // Language + level + assist (stored per browser; server snapshot = English A1)
  const selection = useSyncExternalStore(subscribeSelection, readSelection, () => `en||${DEFAULT_ASSIST}`);
  const [rawLang, rawLevel, rawAssist] = selection.split('|');
  const language = getLanguage(rawLang);
  const level = getLevel(language, rawLevel);
  const assist = effectiveAssist(language.id, rawAssist);
  const runMultiplier = Math.round(level.multiplier * assist.multiplier * 1000) / 1000;
  const selectionKey = `${language.id}:${level.id}`;
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [loadError, setLoadError] = useState(false);
  const sourceReady = loadedKey === selectionKey;

  const containerRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(ARENA_MAX_WIDTH);
  const [arenaTop, setArenaTop] = useState(0); // page offset of the arena (fits it in the first screen)
  const [viewportHeight, setViewportHeight] = useState<number | null>(null);
  const [inputFocused, setInputFocused] = useState(false);
  const [imeHint, setImeHint] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [loginReason, setLoginReason] = useState<'score' | 'duel'>('score');

  // ── Duel (online 1v1) ──
  const [mode, setModeState] = useState<'solo' | 'duel'>('solo');
  const [joinCode, setJoinCode] = useState('');
  const [serverNow, setServerNow] = useState(0);
  /** hud.runId before the current duel round started (older runs never report into this round). */
  const [roundBaseRunId, setRoundBaseRunId] = useState(-1);
  const duelStartTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Bumped by every duel start / end / leave: a stale word-list load or start timer must not fire. */
  const duelGenRef = useRef(0);
  const [duelLoadFailed, setDuelLoadFailed] = useState(false);
  const duelApiRef = useRef<{ sendAttack(): boolean; sendDefeated(reason?: 'hidden'): void } | null>(null);
  const meNameRef = useRef<string | null>(null);
  const runIdRef = useRef(0);
  const focusInputRef = useRef<(() => void) | null>(null);

  // Save bookkeeping + input diffing live in refs (never read during render)
  const lastRunIdRef = useRef(0);
  const savedRunIdRef = useRef(0);
  const pendingGuestScoreRef = useRef<{ payload: Record<string, unknown>; run: SavedRun } | null>(null);
  const prevInputRef = useRef(INPUT_SENTINEL);
  const composingRef = useRef(false);
  const statusRef = useRef(hud.status);
  const imeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const keyboardMinHeightRef = useRef<number | null>(null);

  const displayBest = Math.max(dbBest, hud.highScore);
  const playing = hud.status === 'PLAYING' || hud.status === 'WAVE_CLEAR';
  const keyboardOpen = inputFocused && playing;

  // Arena fits the container width and, while the phone keyboard is open, the visible height
  // Keyboard open: the controls bar is scrolled to the top. Otherwise: everything above the arena + hints.
  const reservedHeight = keyboardOpen ? 64 : Math.max(112, arenaTop + HINT_ROW_PX);
  const heightCap = viewportHeight ? Math.max(200, viewportHeight - reservedHeight) / ARENA_ASPECT : Infinity;
  const arenaWidth = Math.max(220, Math.floor(Math.min(ARENA_MAX_WIDTH, containerWidth, heightCap)));
  const arenaHeight = Math.round(arenaWidth * ARENA_ASPECT);
  const menuOpen = hud.status === 'IDLE' || hud.status === 'GAME_OVER';
  const boxHeight = menuOpen ? Math.max(arenaHeight, MENU_MIN_HEIGHT) : arenaHeight;

  useEffect(() => {
    statusRef.current = hud.status;
    runIdRef.current = hud.runId;
    meNameRef.current = user?.username ?? null;
  }, [hud.status, hud.runId, user?.username]);

  // ── Duel wiring: engine ⇄ socket layer ──
  const duelHooks = useMemo<DuelHooks>(
    () => ({
      onAttack: () => duelApiRef.current?.sendAttack() ?? false,
      onDefeated: () => duelApiRef.current?.sendDefeated(),
    }),
    [],
  );

  const duelCallbacks = useMemo<DuelCallbacks>(
    () => ({
      onStart(info, offset) {
        if (duelStartTimerRef.current) clearTimeout(duelStartTimerRef.current);
        duelStartTimerRef.current = null;
        const gen = ++duelGenRef.current;
        setDuelLoadFailed(false);
        setRoundBaseRunId(runIdRef.current);
        const lang = getLanguage(info.words.lang);
        const lv = getLevel(lang, info.words.level);
        const mine = info.players.find((p) => p.username === meNameRef.current);
        // Rejoining a running round continues from the server's record of this player
        const initial =
          mine && (mine.score > 0 || mine.wave > 1 || mine.shields < 3)
            ? { score: mine.score, shields: mine.shields, wave: mine.wave }
            : undefined;
        loadPool(lang.id, lv.id)
          .then((pool) => {
            if (gen !== duelGenRef.current) return; // the round ended or we left while loading
            const source: WordSource = {
              pool,
              lang: lang.id,
              levelId: lv.id,
              levelLabel: lv.label,
              assist: 'learn', // duels always show the romanization: same prompt, same multiplier
              assistLabel: 'Learn',
              multiplier: lv.multiplier,
            };
            const begin = () => {
              duelStartTimerRef.current = null;
              if (gen !== duelGenRef.current) return;
              startDuel({ seed: info.seed, source, hooks: duelHooks, initial });
              focusInputRef.current?.();
            };
            const wait = info.startAt - (Date.now() + offset);
            if (wait > 0) duelStartTimerRef.current = setTimeout(begin, wait);
            else begin();
          })
          .catch((err) => {
            console.error(`[${GAME_ID}] duel word list failed to load:`, err);
            if (gen === duelGenRef.current) setDuelLoadFailed(true);
          });
      },
      onIncoming(count) {
        receiveAttack(count);
      },
      onGameOver(res) {
        duelGenRef.current += 1;
        if (duelStartTimerRef.current) clearTimeout(duelStartTimerRef.current);
        duelStartTimerRef.current = null;
        stopDuel(res.winner === null ? null : res.winner === meNameRef.current);
      },
      onConnectionLost() {
        duelGenRef.current += 1;
        if (duelStartTimerRef.current) clearTimeout(duelStartTimerRef.current);
        duelStartTimerRef.current = null;
        stopDuel(false);
      },
    }),
    [duelHooks, receiveAttack, startDuel, stopDuel],
  );

  const duel = useTypeCometDuel(user ? { id: user.id, username: user.username } : null, duelCallbacks, refreshUser);
  const { reportProgress, sendAttack, sendDefeated, clockOffset } = duel;

  useEffect(() => {
    duelApiRef.current = { sendAttack, sendDefeated };
  }, [sendAttack, sendDefeated]);

  useEffect(() => {
    setMode(mode);
  }, [mode, setMode]);

  useEffect(() => {
    return () => {
      duelGenRef.current += 1;
      if (duelStartTimerRef.current) clearTimeout(duelStartTimerRef.current);
    };
  }, []);

  // A duel can't be paused, and a hidden tab freezes the field: hiding it for 5 s forfeits,
  // so nobody can sit on a lead until the clock runs out.
  useEffect(() => {
    if (!hud.duel || (hud.status !== 'PLAYING' && hud.status !== 'WAVE_CLEAR')) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const onVisibility = () => {
      if (timer) clearTimeout(timer);
      timer = document.hidden ? setTimeout(() => sendDefeated('hidden'), HIDDEN_FORFEIT_MS) : null;
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      if (timer) clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [hud.duel, hud.status, sendDefeated]);

  // Server clock for the countdown and the match timer
  useEffect(() => {
    if (duel.screen !== 'match') return;
    const tick = () => setServerNow(Date.now() + clockOffset);
    const raf = requestAnimationFrame(tick);
    const id = setInterval(tick, 250);
    return () => {
      cancelAnimationFrame(raf);
      clearInterval(id);
    };
  }, [duel.screen, clockOffset]);

  // Watchdog: the clock ran out long ago and no result came (dropped connection): stop the field
  const resultOverdue = duel.screen === 'match' && duel.match !== null && serverNow > duel.match.endsAt + RESULT_WATCHDOG_MS;
  useEffect(() => {
    if (resultOverdue) stopDuel(null);
  }, [resultOverdue, stopDuel]);

  // Live standing to the server (throttled in the hook); only this round's run reports
  useEffect(() => {
    if (!hud.duel || duel.screen !== 'match' || hud.runId <= roundBaseRunId || hud.status === 'IDLE') return;
    reportProgress(hud.score, Math.max(0, hud.shields), hud.wave);
  }, [hud.duel, hud.runId, hud.status, hud.score, hud.shields, hud.wave, duel.screen, roundBaseRunId, reportProgress]);

  // ── Word list: load the chosen language lazily, build the level pool, hand it to the engine ──
  useEffect(() => {
    let cancelled = false;
    const key = selectionKey;
    const cached = poolCache.get(key);
    const apply = (pool: WordPool) => {
      if (cancelled) return;
      setWordSource({
        pool,
        lang: language.id,
        levelId: level.id,
        levelLabel: level.label,
        assist: assist.id,
        assistLabel: assist.name,
        multiplier: runMultiplier,
      });
      setLoadedKey(key);
      setLoadError(false);
    };
    if (cached) {
      void Promise.resolve(cached).then(apply);
    } else {
      setWordSource(null); // Enter must not start a run with the previous list while this one loads
      loadPool(language.id, level.id)
        .then(apply)
        .catch((err) => {
          console.error(`[${GAME_ID}] word list failed to load:`, err);
          if (!cancelled) setLoadError(true);
        });
    }
    return () => {
      cancelled = true;
    };
  }, [selectionKey, language.id, level.id, level.label, assist.id, assist.name, runMultiplier, setWordSource]);

  // ── Responsive arena: container width + visual viewport height (phone keyboard) ──
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const measureTop = () => setArenaTop(Math.round(el.getBoundingClientRect().top + window.scrollY));
    const ro = new ResizeObserver(([entry]) => {
      setContainerWidth(Math.floor(entry.contentRect.width));
      measureTop();
    });
    ro.observe(el);
    const vv = window.visualViewport;
    const onViewport = () => {
      const h = Math.round(vv?.height ?? window.innerHeight);
      setViewportHeight(h);
      measureTop();
      // Android can hide the keyboard (back gesture) without blurring the input. A large height
      // recovery while typing means it closed: blur, and the blur handler pauses the run.
      const el = inputRef.current;
      if (!el || document.activeElement !== el || !isCoarsePointer()) {
        keyboardMinHeightRef.current = null;
        return;
      }
      const min = Math.min(keyboardMinHeightRef.current ?? h, h);
      keyboardMinHeightRef.current = min;
      if (h - min > KEYBOARD_CLOSE_PX && (statusRef.current === 'PLAYING' || statusRef.current === 'WAVE_CLEAR')) {
        keyboardMinHeightRef.current = null;
        el.blur();
      }
    };
    const raf = requestAnimationFrame(onViewport);
    vv?.addEventListener('resize', onViewport);
    window.addEventListener('resize', onViewport);
    return () => {
      ro.disconnect();
      cancelAnimationFrame(raf);
      vv?.removeEventListener('resize', onViewport);
      window.removeEventListener('resize', onViewport);
    };
  }, [inputRef]);

  // Keep the controls bar + arena in view above the keyboard while typing on a phone
  useEffect(() => {
    if (!keyboardOpen || !isCoarsePointer()) return;
    const timer = setTimeout(() => barRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 320);
    return () => clearTimeout(timer);
  }, [keyboardOpen, viewportHeight]);

  // Close the phone keyboard when the run ends (the guest LoginModal may open next)
  useEffect(() => {
    if (hud.status === 'GAME_OVER') inputRef.current?.blur();
  }, [hud.status, inputRef]);

  const flashImeHint = useCallback(() => {
    setImeHint(true);
    if (imeTimerRef.current) clearTimeout(imeTimerRef.current);
    imeTimerRef.current = setTimeout(() => setImeHint(false), 4000);
  }, []);

  // Desktop IME (key === 'Process'): letters never reach the game, so explain why
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Process' && statusRef.current === 'PLAYING') flashImeHint();
    };
    // rules-ok: passive listener (reads e.key only, never preventDefault), so no typing guard needed
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      if (imeTimerRef.current) clearTimeout(imeTimerRef.current);
    };
  }, [flashImeHint]);

  // ── Session lifecycle: pre-warm on mount, force a fresh token for every new run ──
  useEffect(() => {
    startSession(user?.id, user?.username);
  }, [startSession, user?.id, user?.username]);

  useEffect(() => {
    if (hud.runId > 0 && hud.runId !== lastRunIdRef.current) {
      lastRunIdRef.current = hud.runId;
      pendingGuestScoreRef.current = null;
      startSession(user?.id, user?.username, true);
    }
  }, [hud.runId, startSession, user?.id, user?.username]);

  // ── PATCH /api/users/:id/score — one automatic retry on an expired/consumed token ──
  /**
   * `run` carries the token + duration captured when that run ended (a quick Play Again replaces
   * the session meanwhile). Resolves with the token the score was finally sent with.
   */
  const submitScore = useCallback(
    async (userId: string, username: string, payload: Record<string, unknown>, run: SavedRun) => {
      let sessionToken = run.token;
      try {
        const send = (token: string | null) =>
          fetch(`/api/users/${userId}/score`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              game: GAME_ID, // the API reads `game`, NOT `gameType`
              ...payload,
              isFinal: true,
              duration: run.duration,
              sessionToken: token,
            }),
          });

        let res = await send(sessionToken);
        // Renew (keeping the start time) only while this run's session is still the current one;
        // after a restart, renewing would hand the new run's session to this old score.
        if ((res.status === 403 || res.status === 409) && run.runId === lastRunIdRef.current) {
          sessionToken = await startSession(userId, username, true, true);
          res = await send(sessionToken);
        }
        if (!res.ok) {
          // 400 = anti-cheat rejection (reason in body) — recalibrate gameSecurity.ts, don't hide it
          console.error(`[${GAME_ID}] score rejected (${res.status}):`, await res.json().catch(() => ({})));
          return sessionToken;
        }
        const data = await res.json().catch(() => ({}));
        if (typeof data.bestScoreTypeComet === 'number') {
          refreshUser({ bestScoreTypeComet: data.bestScoreTypeComet });
        }
      } catch (err) {
        console.error(`[${GAME_ID}] score submission failed:`, err);
      }
      return sessionToken;
    },
    [refreshUser, startSession],
  );

  // ── Run end: save score once per run, then record the match (same session token) ──
  useEffect(() => {
    if (hud.duel || hud.status !== 'GAME_OVER' || hud.score <= 0) return; // duels record a match instead
    if (!continueSettled) return; // a coin continue may still resume this run
    if (savedRunIdRef.current === hud.runId) return; // effect may re-run; save exactly once
    savedRunIdRef.current = hud.runId;

    // Capture before any await — the next run may start meanwhile
    const payload = {
      score: hud.score,
      wave: hud.wave,
      level: hud.wave,
      letters: hud.correctLetters,
      wrongKeys: hud.wrongKeys,
      words: hud.wordsDestroyed,
      wpm: hud.wpm,
      accuracy: hud.accuracy,
      lang: hud.lang,
      wordLevel: hud.levelId,
    };
    const userId = user?.id;
    const username = user?.username ?? 'Guest';
    const runId = hud.runId;
    const duration = getElapsedDuration();

    void (async () => {
      // This run's token, read before any other await: Play Again forces a new session, and that
      // session must never be spent on this run's score or match.
      const token = await ensureSessionToken(userId, username);
      const run: SavedRun = { runId, token, duration };
      let sessionToken = token;
      if (userId) {
        sessionToken = await submitScore(userId, username, payload, run);
      } else {
        pendingGuestScoreRef.current = { payload, run }; // saved after the guest logs in
      }
      fetch('/api/matches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gameType: GAME_ID, // Match.ts enum must include this id
          sessionToken,
          duration,
          players: [
            { userId, username, score: payload.score, result: payload.wave >= MATCH_WIN_WAVE ? 'win' : 'loss' },
          ],
          gameData: { ...payload, levelLabel: hud.levelLabel, assist: hud.assist, assistLabel: hud.assistLabel },
        }),
      }).catch((err) => console.error(`[${GAME_ID}] match record failed:`, err));
    })();
  }, [
    continueSettled,
    hud.status,
    hud.runId,
    hud.score,
    hud.wave,
    hud.correctLetters,
    hud.wrongKeys,
    hud.wordsDestroyed,
    hud.wpm,
    hud.accuracy,
    hud.lang,
    hud.levelId,
    hud.levelLabel,
    hud.assist,
    hud.assistLabel,
    hud.duel,
    user?.id,
    user?.username,
    submitScore,
    ensureSessionToken,
    getElapsedDuration,
  ]);

  // ── Guests: offer login after game over; save the pending score once they log in ──
  useEffect(() => {
    if (hud.duel || hud.status !== 'GAME_OVER' || user || hud.score <= 0) return;
    const timer = setTimeout(() => {
      setLoginReason('score');
      setShowLogin(true);
    }, 650);
    return () => clearTimeout(timer);
  }, [hud.duel, hud.status, hud.score, user]);

  useEffect(() => {
    const pending = pendingGuestScoreRef.current;
    if (!user?.id || !pending) return;
    pendingGuestScoreRef.current = null;
    void submitScore(user.id, user.username, pending.payload, pending.run);
  }, [user?.id, user?.username, submitScore]);

  // ── Hidden input (phone keyboards): diff the value, forward new Latin letters ──
  const resetInput = useCallback(() => {
    const el = inputRef.current;
    if (!el) return;
    el.value = INPUT_SENTINEL;
    prevInputRef.current = INPUT_SENTINEL;
    try {
      el.setSelectionRange(INPUT_SENTINEL.length, INPUT_SENTINEL.length);
    } catch {
      /* not focusable yet */
    }
  }, [inputRef]);

  const focusInput = useCallback(() => {
    const el = inputRef.current;
    if (!el) return;
    // Rewriting the value mid-composition would break the phone keyboard's word in progress
    if (!(composingRef.current && document.activeElement === el)) resetInput();
    el.focus({ preventScroll: true });
  }, [inputRef, resetInput]);

  const handleInput = (e: ChangeEvent<HTMLInputElement>) => {
    const value = e.currentTarget.value;
    // Fine pointers get every letter from keydown; input text while composing is IME preedit
    // (e.g. the "k" of a kana in progress) and must not reach the game.
    const imePreedit = (composingRef.current || (e.nativeEvent as InputEvent).isComposing === true) && !isCoarsePointer();
    const prev = prevInputRef.current;
    let added = '';
    if (value.startsWith(prev)) {
      added = value.slice(prev.length);
    } else if (prev.startsWith(value)) {
      eraseLetter(); // Backspace on a virtual keyboard
    } else {
      let i = 0;
      while (i < prev.length && i < value.length && prev[i] === value[i]) i++;
      added = value.slice(i);
    }
    prevInputRef.current = value;
    if (added) {
      if (imePreedit || /[^\x00-\x7f]/.test(added)) flashImeHint(); // CJK IME text: never typed into the game
      else typeText(added);
    }
    if (!composingRef.current && (value.length < INPUT_SENTINEL.length || value.length > 32)) resetInput();
  };

  useEffect(() => {
    focusInputRef.current = focusInput;
  }, [focusInput]);

  // Coin continue offer at the end of a solo run (see `cont` above).
  const soloOver = !hud.duel && hud.status === 'GAME_OVER';
  const offerContinue = cont.offer;
  const resetContinue = cont.reset;
  useEffect(() => {
    if (!soloOver) {
      resetContinue();
      return;
    }
    void offerContinue({
      stage: hud.wave,
      score: hud.score,
      getToken: () => ensureSessionToken(user?.id, user?.username),
      onRevive: () => {
        revive();
        focusInput();
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- offer once per game over
  }, [soloOver]);

  const handlePlay = () => {
    startGame();
    focusInput();
  };

  // ── Duel actions (online play needs an account: the result goes on the Duel board) ──
  const requireLogin = () => {
    setLoginReason('duel');
    setShowLogin(true);
  };
  const handleCreateRoom = () => {
    if (!user) return requireLogin();
    unlockAudio(); // a user gesture: the duel starts from a timer later
    duel.createRoom({ lang: language.id, level: level.id });
  };
  const joinByCode = (code: string) => {
    if (!user) return requireLogin();
    unlockAudio();
    duel.joinRoom(code);
  };
  const handleJoinRoom = () => joinByCode(joinCode);

  // Connect while the signed-in player reads the lobby, so a click only waits for the room.
  useWarmSocket(!isLoading && !!user && mode === 'duel' && duel.screen === 'lobby', duel.openSocket);

  // Invite links (/games/typecomet?room=CODE): open the duel lobby with the code filled in and
  // join like the Join button (a guest is asked to sign in first)
  useRoomDeepLink({
    active: !isLoading && mode === 'duel' && duel.screen === 'lobby' && hud.status !== 'PLAYING' && hud.status !== 'WAVE_CLEAR',
    canJoin: !!user,
    onCode: (code) => {
      setModeState('duel');
      setJoinCode(code);
    },
    onJoin: joinByCode,
    onNeedIdentity: requireLogin,
  });

  const handleRematch = () => {
    unlockAudio();
    duel.rematch();
  };
  const handleLeaveDuel = () => {
    duelGenRef.current += 1;
    setDuelLoadFailed(false);
    if (duelStartTimerRef.current) clearTimeout(duelStartTimerRef.current);
    duelStartTimerRef.current = null;
    duel.leaveRoom();
    stopDuel(null);
    backToMenu();
  };
  const handleModeChange = (next: 'solo' | 'duel') => {
    if (duel.screen !== 'lobby') return;
    duel.setError('');
    setModeState(next);
  };
  const handleResume = () => {
    togglePause();
    focusInput();
  };
  const handlePulse = () => {
    firePulse();
    if (inputFocused) focusInput();
  };
  const handleNextTarget = () => {
    nextTarget(1);
    if (inputFocused) focusInput();
  };
  // A tap/click on the arena selects the comet under it; the input still takes focus (keyboard)
  const handleArenaPointer = (e: ReactPointerEvent<HTMLInputElement>) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    if (rect.width > 0 && rect.height > 0) {
      selectAt((e.clientX - rect.left) / rect.width, (e.clientY - rect.top) / rect.height);
    }
  };

  // In-run buttons must not steal focus from the hidden input (that would close the phone keyboard)
  const keepFocus = { onMouseDown: (e: ReactMouseEvent) => e.preventDefault() };

  const overlayMotion = reduceMotion
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.12 } }
    : {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        exit: { opacity: 0 },
        transition: { duration: 0.22, ease: EASE_OUT },
      };
  const cardMotion = reduceMotion
    ? {}
    : { initial: { y: 8, scale: 0.98 }, animate: { y: 0, scale: 1 }, transition: { duration: 0.28, ease: EASE_OUT } };

  // ── Duel view: which card the arena shows (none while the field is live) ──
  const enginePlaying = hud.status === 'PLAYING' || hud.status === 'WAVE_CLEAR';
  let duelView: DuelView | null = null;
  if (mode === 'duel' && !(enginePlaying && hud.duel)) {
    if (duel.screen === 'lobby') duelView = enginePlaying ? null : 'lobby';
    else if (duel.screen === 'waiting') duelView = 'waiting';
    else if (duel.screen === 'match') {
      duelView = hud.duel && hud.status === 'GAME_OVER' && hud.runId > roundBaseRunId ? 'defeated' : 'countdown';
    } else duelView = 'finished';
  }
  const duelMatch = duel.match;
  const duelLostReason = duel.connectionLost
    ? t('lost.connection')
    : resultOverdue
      ? t('lost.noResult')
      : duelLoadFailed
        ? t('lost.words')
        : null;
  if (mode === 'duel' && duelLostReason) duelView = 'lost';
  const countdown = duelMatch && serverNow > 0 ? Math.ceil((duelMatch.startAt - serverNow) / 1000) : 0;
  const duelTimeLeft = duelMatch && serverNow > 0 ? Math.max(0, (duelMatch.endsAt - serverNow) / 1000) : 180;
  const showDuelStrip = mode === 'duel' && duelMatch !== null && (duel.screen === 'match' || duel.screen === 'finished');
  const rival = duel.opponent;
  const rivalAnnouncement = !showDuelStrip
    ? ''
    : [
        t('announceRival', { name: rival?.username ?? '', shields: rival?.shields ?? 3, lost: rival?.defeated ? 'yes' : 'no' }),
        duel.screen === 'match' && duelTimeLeft <= 10
          ? t('secondsLeft', { n: 10 })
          : duel.screen === 'match' && duelTimeLeft <= 30
            ? t('secondsLeft', { n: 30 })
            : '',
      ].join(' ');

  return (
    <>
      <ContinueOffer controller={cont} />
      {showLogin && (
        <LoginModal
          title={loginReason === 'duel' ? t('login.duelTitle') : tc('saveTitle')}
          subtitle={loginReason === 'duel' ? t('login.duelSubtitle') : t('login.scoreSubtitle', { score: hud.score })}
          onSuccess={() => setShowLogin(false)}
          onClose={() => setShowLogin(false)}
        />
      )}

      <div className="flex w-full select-none flex-col items-center gap-5 sm:gap-6">
        {/* 1. Header */}
        <div className="flex w-full flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="text-center sm:text-left">
            <h1 className="text-balance font-hand text-[clamp(2rem,4.4vw,2.75rem)] font-bold leading-tight tracking-[-0.005em] text-accent">Keystroke Comet</h1>
            <p className="mt-1 text-sm text-foreground-secondary">{t('subtitle')}</p>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <StatCard label={tc('score')} value={hud.score.toLocaleString('en-US')} />
            <StatCard label={t('wave')} value={hud.status === 'IDLE' ? '–' : String(hud.wave)} />
            {mode === 'duel' ? (
              <StatCard label={t('duelWins')} value={String(user?.typecometWins ?? 0)} accent />
            ) : (
              <StatCard label={tc('best')} value={displayBest.toLocaleString('en-US')} accent />
            )}
          </div>
        </div>

        {/* 2. Controls bar */}
        <div
          ref={barRef}
          className="flex w-full scroll-mt-2 items-center justify-between gap-2"
          style={{ maxWidth: arenaWidth }}
        >
          <div className="hidden min-w-0 items-center gap-2 sm:flex">
            <Chip active>
              {hud.status === 'IDLE' ? runLabel(level.label, t(`assist.${assist.id}`)) : runLabel(hud.levelLabel, t(`assist.${hud.assist}`))}
            </Chip>
            <Chip>
              <IconShield />
              <span className="flex items-center gap-1" role="img" aria-label={t('shieldsAria', { n: Math.max(0, hud.shields) })}>
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className={`h-2 w-2 rounded-full transition-colors duration-200 ${i < hud.shields ? 'bg-accent' : 'bg-border-hover'}`}
                  />
                ))}
              </span>
            </Chip>
            <Chip label={t('combo')}>
              <span className="flex items-baseline gap-1.5 font-mono tabular-nums">
                <span className={hud.multiplier > 1 ? 'text-accent' : 'text-foreground'}>x{formatMultiplier(hud.multiplier)}</span>
                <span className="text-foreground-secondary">{hud.combo}</span>
              </span>
            </Chip>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              {...keepFocus}
              onClick={handlePulse}
              disabled={hud.status !== 'PLAYING' || hud.pulses <= 0}
              className={BTN_SECONDARY}
              aria-label={t('pulseAria', { n: hud.pulses })}
              title={t('pulseTitle')}
            >
              <IconPulse />
              <span className="font-mono tabular-nums">{hud.pulses}</span>
            </button>
            <button
              type="button"
              {...keepFocus}
              onClick={handleNextTarget}
              disabled={hud.status !== 'PLAYING'}
              className={`${BTN_SECONDARY} sm:hidden`}
              aria-label={t('nextTarget')}
              title={t('nextTargetTitle')}
            >
              <IconNextTarget />
            </button>
            <button
              type="button"
              {...keepFocus}
              onClick={hud.status === 'PAUSED' ? handleResume : togglePause}
              disabled={hud.duel || (!playing && hud.status !== 'PAUSED')}
              className={BTN_SECONDARY}
              aria-label={hud.status === 'PAUSED' ? t('resume') : t('pause')}
              title={hud.status === 'PAUSED' ? t('resumeKey') : t('pauseKey')}
            >
              {hud.status === 'PAUSED' ? <IconPlay /> : <IconPause />}
            </button>
            <button
              type="button"
              {...keepFocus}
              onClick={toggleMute}
              className={BTN_SECONDARY}
              aria-label={hud.isMuted ? t('unmute') : t('mute')}
              title={hud.isMuted ? t('unmuteShort') : t('muteShort')}
            >
              {hud.isMuted ? <IconMuted /> : <IconSound />}
            </button>
            <button
              type="button"
              {...keepFocus}
              onClick={handlePlay}
              disabled={hud.status === 'IDLE' || !sourceReady || hud.duel || mode === 'duel'}
              className={`${BTN_SECONDARY} w-12 max-sm:hidden`}
              aria-label={tc('restart')}
              title={tc('restart')}
            >
              <IconRestart />
            </button>
          </div>
        </div>

        {/* Duel strip: rival standing + match clock */}
        {showDuelStrip && (
          <div
            className="-mt-2 flex w-full items-center justify-between gap-3 rounded-xl border border-border bg-surface px-3 py-2 text-xs sm:-mt-3"
            style={{ maxWidth: arenaWidth }}
          >
            {/* Screen readers hear only meaningful changes (shields, 30 s / 10 s left), never the ticking clock */}
            <span className="sr-only" aria-live="polite" aria-atomic="true">
              {rivalAnnouncement}
            </span>
            <div className="flex min-w-0 items-center gap-2" aria-hidden>
              <span className="text-foreground-secondary">{t('vs')}</span>
              <span className="truncate font-semibold text-foreground">{rival?.username ?? t('rival')}</span>
              <span className="flex items-center gap-1" aria-hidden>
                {[0, 1, 2].map((i) => (
                  <span key={i} className={`h-2 w-2 rounded-full ${i < (rival?.shields ?? 3) ? 'bg-foreground-secondary' : 'bg-border-hover'}`} />
                ))}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-3 font-mono tabular-nums" aria-hidden>
              <span className="font-bold text-foreground">{(rival?.score ?? 0).toLocaleString('en-US')}</span>
              <span className="text-foreground-secondary">W{rival?.wave ?? 1}</span>
              <span className={`min-w-[3.25rem] rounded-md border px-1.5 py-0.5 text-center font-bold ${duelTimeLeft <= 30 && duel.screen === 'match' ? 'border-accent/50 text-accent' : 'border-border text-foreground'}`}>
                {formatClock(duelTimeLeft)}
              </span>
            </div>
          </div>
        )}

        {/* 3. Arena */}
        <div ref={containerRef} className="flex w-full flex-col items-center">
          <div
            data-surface="arena"
            className="dark screen relative flex items-center overflow-hidden rounded-2xl border border-border bg-background shadow-xl"
            style={{ width: arenaWidth, height: boxHeight }}
          >
            <canvas
              ref={canvasRef}
              className="block touch-none select-none"
              style={{ width: arenaWidth, height: arenaHeight }}
              aria-hidden="true"
            />
            {/* Transparent input over the canvas: a tap focuses it and opens the phone keyboard */}
            <input
              ref={inputRef}
              type="text"
              defaultValue={INPUT_SENTINEL}
              onChange={handleInput}
              onPointerDown={handleArenaPointer}
              onFocus={() => setInputFocused(true)}
              onBlur={() => {
                setInputFocused(false);
                // Same rule as the visibility handler: the wave-clear countdown pauses too
                if (isCoarsePointer() && (statusRef.current === 'PLAYING' || statusRef.current === 'WAVE_CLEAR')) {
                  togglePause();
                }
              }}
              onCompositionStart={() => {
                composingRef.current = true;
              }}
              onCompositionEnd={() => {
                composingRef.current = false;
                resetInput();
              }}
              autoCapitalize="none"
              autoCorrect="off"
              autoComplete="off"
              spellCheck={false}
              inputMode="text"
              enterKeyHint="go"
              aria-label={t('inputAria')}
              className="absolute inset-0 z-[5] h-full w-full cursor-default resize-none border-0 bg-transparent text-transparent caret-transparent opacity-0 outline-none"
              style={{ fontSize: 16 }}
            />

            {hud.status === 'PLAYING' && !inputFocused && (
              <div className="pointer-events-none absolute inset-x-0 bottom-10 z-[6] flex justify-center sm:hidden">
                <span className="rounded-full border border-border bg-surface/90 px-3 py-1 text-xs font-medium text-foreground-secondary">
                  {t('tapHint')}
                </span>
              </div>
            )}

            <AnimatePresence>
              {hud.status === 'IDLE' && mode === 'solo' && (
                <motion.div key="idle" {...overlayMotion} className={OVERLAY}>
                  <motion.div {...cardMotion} className={OVERLAY_CARD}>
                    <ModeTabs mode="solo" onChange={handleModeChange} />
                    <h2 className="text-lg font-bold tracking-tight text-foreground">{t('chooseWords')}</h2>
                    <WordPicker language={language} levelId={level.id} onSelect={(l, lv) => saveSelection(l, lv)} />
                    <div role="group" aria-label={t('assistLevel')} className="mt-3 grid grid-cols-3 gap-1 rounded-xl border border-border bg-background-secondary p-1">
                      {ASSIST_LEVELS.map((a) => {
                        const active = a.id === assist.id;
                        return (
                          <button
                            key={a.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => saveSelection(language.id, level.id, a.id)}
                            className={`flex min-h-11 flex-col items-center justify-center rounded-lg px-2 text-xs font-semibold leading-tight transition-colors duration-150 ${FOCUS_RING} ${
                              active ? 'bg-surface-hover text-foreground shadow-sm' : 'text-foreground-secondary hover:text-foreground'
                            }`}
                          >
                            <span>{t(`assist.${a.id}`)}</span>
                            <span className={`font-mono text-[11px] font-medium tabular-nums ${active ? 'text-accent' : 'text-foreground-secondary'}`}>
                              x{formatMultiplier(a.multiplier)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    <p className="mt-3 text-xs leading-relaxed text-foreground-secondary">
                      {`${language.id === 'en' ? t(`assistDesc.en.${assist.id}`) : t(`assistDesc.native.${assist.id}`, { roman: language.id === 'ja' ? 'romaji' : 'pinyin' })} ${t(`typingHint.${language.id}`)}`}{' '}
                      <span className="whitespace-nowrap text-foreground-secondary">
                        {t.rich('scoreMult', {
                          mult: formatMultiplier(runMultiplier),
                          b: (c) => <span className="font-mono tabular-nums text-foreground">{c}</span>,
                        })}
                      </span>
                    </p>
                    <button type="button" onClick={handlePlay} disabled={!sourceReady} className={`${BTN_PRIMARY} mt-4 w-full`}>
                      {sourceReady ? <IconPlay /> : <Spinner />}
                      <span>{sourceReady ? t('playNow') : loadError ? t('wordsFailed') : t('loadingWords')}</span>
                    </button>
                    <p className="mt-2 hidden text-[11px] text-foreground-secondary sm:block">
                      {t.rich('orPress', { k: () => <Kbd>Enter</Kbd> })}
                    </p>
                  </motion.div>
                </motion.div>
              )}

              {hud.status === 'PAUSED' && (
                <motion.div key="paused" {...overlayMotion} className={OVERLAY}>
                  <motion.div {...cardMotion} className={OVERLAY_CARD}>
                    <h2 className="text-lg font-bold tracking-tight text-foreground">{t('paused')}</h2>
                    <p className="mt-1 text-xs text-foreground-secondary">
                      {t.rich('pausedLine', { wave: hud.wave, b: (c) => <span className="font-mono tabular-nums">{c}</span> })} ·{' '}
                      {runLabel(hud.levelLabel, t(`assist.${hud.assist}`))}
                    </p>
                    <div className="mt-4 flex flex-col gap-2">
                      <button type="button" onClick={handleResume} className={`${BTN_PRIMARY} w-full`}>
                        <IconPlay />
                        <span>{t('resume')}</span>
                      </button>
                      <button type="button" onClick={handlePlay} className={`${BTN_SECONDARY} w-full`}>
                        <IconRestart />
                        <span>{tc('restart')}</span>
                      </button>
                    </div>
                  </motion.div>
                </motion.div>
              )}

              {duelView && (
                <motion.div key="duel" {...overlayMotion} className={OVERLAY}>
                  <motion.div {...cardMotion} className={OVERLAY_CARD}>
                    <DuelPanel
                      view={duelView}
                      me={user?.username ?? null}
                      language={language}
                      levelId={level.id}
                      onSelectWords={(l, lv) => saveSelection(l, lv)}
                      onModeChange={handleModeChange}
                      roomId={duel.roomId}
                      roomWords={duel.roomWords}
                      players={duel.players}
                      error={duel.error}
                      joinCode={joinCode}
                      onJoinCode={setJoinCode}
                      countdown={countdown}
                      result={duel.result}
                      rematchVotes={duel.rematchVotes}
                      roomPending={duel.roomPending}
                      onCreate={handleCreateRoom}
                      onJoin={handleJoinRoom}
                      onLeave={handleLeaveDuel}
                      onRematch={handleRematch}
                      lostReason={duelLostReason}
                    />
                  </motion.div>
                </motion.div>
              )}

              {hud.status === 'GAME_OVER' && !hud.duel && mode === 'solo' && (
                <motion.div key="over" {...overlayMotion} className={OVERLAY}>
                  <motion.div {...cardMotion} className={OVERLAY_CARD}>
                    <h2 className="text-lg font-bold tracking-tight text-foreground">{t('stationLost')}</h2>
                    <div className="mt-1 font-mono text-4xl font-extrabold tabular-nums tracking-tight text-foreground">
                      {hud.score.toLocaleString('en-US')}
                    </div>
                    <p className="mt-1 text-xs text-foreground-secondary">
                      {tc('best')} <span className="font-mono font-bold tabular-nums text-accent">{displayBest.toLocaleString('en-US')}</span>
                      <span className="mx-1.5 text-border-hover">·</span>
                      {runLabel(hud.levelLabel, t(`assist.${hud.assist}`))}
                    </p>
                    <div className="mt-3 grid grid-cols-4 gap-1.5">
                      <MiniStat label={t('wave')} value={String(hud.wave)} />
                      <MiniStat label={t('wpm')} value={String(hud.wpm)} />
                      <MiniStat label={t('acc')} value={`${hud.accuracy.toFixed(hud.accuracy % 1 === 0 ? 0 : 1)}%`} />
                      <MiniStat label={t('combo')} value={String(hud.bestCombo)} />
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <button type="button" onClick={backToMenu} className={BTN_SECONDARY}>
                        {t('changeWords')}
                      </button>
                      <button type="button" onClick={handlePlay} className={BTN_PRIMARY}>
                        <IconRestart />
                        <span>{tc('playAgain')}</span>
                      </button>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* 4. Hints */}
          <div className="mt-3 flex min-h-5 w-full items-center justify-center" style={{ maxWidth: arenaWidth }}>
            {imeHint ? (
              <p role="status" className="text-xs font-medium text-accent">
                {t('imeHint')}
              </p>
            ) : (
              <>
                <div className="hidden flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-foreground-secondary sm:flex">
                  <span className="flex items-center gap-1.5">
                    <Kbd>A–Z</Kbd> {t('keys.type')}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Kbd>Tab</Kbd> {t('keys.next')}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Kbd>Backspace</Kbd> {t('keys.erase')}
                  </span>
                  {mode === 'solo' && (
                    <span className="flex items-center gap-1.5">
                      <Kbd>Esc</Kbd> {t('keys.pause')}
                    </span>
                  )}
                  <span className="flex items-center gap-1.5">
                    <Kbd>Enter</Kbd> {t('keys.pulse')}
                  </span>
                </div>
                <p className="text-center text-xs text-foreground-secondary sm:hidden">
                  {t('touchHint')}
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

// ── Small presentational pieces ───────────────────────────────────────────────

function StatCard({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="flex min-w-[76px] flex-col items-center rounded-[6px] border-[1.5px] border-pen/55 bg-paper/60 px-3 py-1.5 sm:min-w-[84px] sm:px-4">
      <span className="font-hand text-[12px] font-bold uppercase leading-tight tracking-[0.1em] text-pen">{label}</span>
      <span className={`font-mono text-lg font-bold tabular-nums ${accent ? 'text-accent' : 'text-foreground'}`}>{value}</span>
    </div>
  );
}

function Chip({ children, label, active = false }: { children: ReactNode; label?: string; active?: boolean }) {
  return (
    <span
      className={`inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-3 text-xs font-semibold ${
        active ? 'border-accent/40 text-accent' : 'border-border bg-surface text-foreground-secondary'
      }`}
    >
      {label && <span className="text-[11px] uppercase tracking-wider text-foreground-secondary">{label}</span>}
      {children}
    </span>
  );
}

function IconShield() {
  return (
    <svg {...ICON_PROPS} width={14} height={14} className="text-foreground-muted">
      <path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6l7-3z" />
    </svg>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-background-secondary/60 px-1 py-2">
      <span className="block text-[11px] font-semibold uppercase tracking-wider text-foreground-secondary">{label}</span>
      <span className="font-mono text-sm font-bold tabular-nums text-foreground">{value}</span>
    </div>
  );
}

function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-[11px] text-foreground-secondary">
      {children}
    </kbd>
  );
}

function Spinner() {
  return <span className="h-4 w-4 animate-spin rounded-full border-2 border-cta-foreground/40 border-t-cta-foreground motion-reduce:animate-none" aria-hidden="true" />;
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

function IconPause() {
  return (
    <svg {...ICON_PROPS}>
      <line x1="9" y1="5" x2="9" y2="19" />
      <line x1="15" y1="5" x2="15" y2="19" />
    </svg>
  );
}

function IconPulse() {
  return (
    <svg {...ICON_PROPS}>
      <circle cx="12" cy="12" r="2.5" />
      <path d="M7.05 7.05a7 7 0 0 0 0 9.9M16.95 16.95a7 7 0 0 0 0-9.9" />
    </svg>
  );
}

function IconNextTarget() {
  return (
    <svg {...ICON_PROPS}>
      <circle cx="10" cy="12" r="6" />
      <circle cx="10" cy="12" r="1.5" />
      <polyline points="18 8 22 12 18 16" />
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
