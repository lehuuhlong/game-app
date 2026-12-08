'use client';

/**
 * Game engine hook for Keystroke Comet.
 *
 * Conventions (see .claude/skills/new-game/SKILL.md):
 * - Per-frame state lives in refs. React state is only the HUD snapshot, synced on
 *   discrete events + throttled every CONFIG.hudSyncInterval while playing.
 * - ONE requestAnimationFrame loop, scheduled first thing every frame and wrapped in
 *   try/catch, so a single exception can never freeze the game.
 * - Physics in px/second with a clamped delta time.
 * - Entities are flagged `dead` and compacted once per frame — never splice while iterating.
 * - Never return `someRef.current` from this hook or read refs during render (react-hooks/refs).
 *
 * Sibling modules: words/ (per-language lists, dynamic import), typing.ts (matcher + word pool +
 * slots), romaji.ts (kana chunks), waves.ts (ramp + scoring), render.ts (drawing), assist.ts
 * (Learn / Hint / Master), targeting.ts (lock-on, Tab cycling, hit-test, spawn spacing),
 * engineUtils.ts (config, helpers, effect steps).
 *
 * Input scheme: a–z type · Tab / Shift+Tab cycle the lock (progress per comet is kept) ·
 * Backspace erases the last letter of the locked comet (or releases an empty lock) · Esc
 * pauses/resumes · Enter fires the pulse (Enter/Space start or restart outside a run).
 * Letters are never shortcuts. Mobile: the component's transparent <input> (inputRef) forwards
 * `input` events to typeText(); a tap on a comet calls selectAt().
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Comet, CometKind, FloatingText, GameStatus, HudState, Particle, Shot, Star } from './types';
import * as Sfx from './sounds';
import { COLORS, EN_LABELS, renderFrame, STATION, V_HEIGHT, V_WIDTH } from './render';
import type { CometLabels } from './render';
import { hidesAnswer } from './assist';
import { completionExtensions, feedKey, lastKeyInFirstChunk, pickTarget, targetKey, unfeedKey } from './typing';
import { comboMultiplier, computeAccuracy, computeWpm, SCORING, waveClearBonus, waveSpec } from './waves';
import { rand, seedRandom } from './rng';
import {
  CONFIG,
  distToStation,
  initialHud,
  isTypingTarget,
  addBurst,
  makeComet,
  makeStars,
  panOf,
  prefersReducedMotion,
  readLocalHighScore,
  saveLocalHighScore,
  stepParticles,
  stepStars,
  stepTexts,
  textScaleFor,
} from './engineUtils';
import {
  autoLockTarget,
  chooseSpawnX,
  cometAt,
  cycleTarget,
  estimateLabelWidth,
  fragmentPoints,
  hitShot,
  isTargetable,
  missShot,
  revealSlot,
} from './targeting';
import type { WordSource } from './engineUtils';

export { V_HEIGHT, V_WIDTH } from './render';
export { CONFIG } from './engineUtils';
export type { WordSource } from './engineUtils';

/** Callbacks from the engine to the duel socket layer. */
export interface DuelHooks {
  /** A combo milestone or a destroyed heavy comet: send one attack. False = over the rate limit. */
  onAttack(): boolean;
  /** This player's station was destroyed. */
  onDefeated(): void;
}

export interface DuelStart {
  seed: number;
  source: WordSource;
  hooks: DuelHooks;
  /** Rejoining a running duel: continue from the server's record of this player. */
  initial?: { score: number; shields: number; wave: number };
}

export function useTypeCometEngine(externalHighScore = 0, labels: CometLabels = EN_LABELS) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const labelsRef = useRef(labels);
  useEffect(() => {
    labelsRef.current = labels;
  }, [labels]);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // ── Hot-path refs ────────────────────────────────────────────────────────────
  const statusRef = useRef<GameStatus>('IDLE');
  const runIdRef = useRef(0);
  const scoreRef = useRef(0);
  const highScoreRef = useRef(externalHighScore);
  const waveRef = useRef(1);
  const shieldsRef = useRef<number>(CONFIG.startShields);
  const pulsesRef = useRef<number>(CONFIG.startPulses);
  const comboRef = useRef(0);
  const bestComboRef = useRef(0);
  const lockedIdRef = useRef<number | null>(null);
  const gameOverAtRef = useRef(0);
  const hydratedRef = useRef(false);

  // Run totals (feed WPM / accuracy / anti-cheat consistency)
  const correctRef = useRef(0);
  const wrongRef = useRef(0);
  const wordsRef = useRef(0);
  const activeTimeRef = useRef(0);
  const waveCorrectRef = useRef(0);
  const waveWrongRef = useRef(0);
  const lastBonusRef = useRef(0);
  const lastAccRef = useRef(100);

  // Wave flow
  const spawnTimerRef = useRef(0);
  const spawnedRef = useRef(0);
  const heavySpawnedRef = useRef(false);
  const bannerTimerRef = useRef(0);
  const clearTimerRef = useRef(0);
  const resumeStatusRef = useRef<GameStatus>('PLAYING'); // status to return to when un-pausing

  // World
  const cometsRef = useRef<Comet[]>([]);
  const shotsRef = useRef<Shot[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const textsRef = useRef<FloatingText[]>([]);
  const starsRef = useRef<Star[]>([]);
  const recentWordsRef = useRef<string[]>([]);
  const nextIdRef = useRef(1);

  // Feedback + timing
  const wrongFlashRef = useRef(0);
  const shieldFlashRef = useRef(0);
  const pulseRingRef = useRef(0);
  const shakeRef = useRef(0);
  const timeRef = useRef(0);
  const textScaleRef = useRef(1); // canvas text factor for the current arena width
  const lastTsRef = useRef(0);
  const hudTimerRef = useRef(0);
  const lastKeydownRef = useRef<{ ch: string; at: number } | null>(null);
  const swallowRef = useRef<{ chars: string[]; until: number } | null>(null);

  // Word source: `pendingSourceRef` follows the start screen, `sourceRef` is locked per run
  const pendingSourceRef = useRef<WordSource | null>(null);
  const sourceRef = useRef<WordSource | null>(null);

  // Duel (online 1v1): `modeRef` follows the start screen, `duelRef` is set for a duel run only
  const modeRef = useRef<'solo' | 'duel'>('solo');
  const duelRef = useRef<DuelHooks | null>(null);
  const incomingRef = useRef(0);
  const incomingTimerRef = useRef(0);

  // ── React state: HUD snapshot only ──────────────────────────────────────────
  const [hud, setHud] = useState<HudState>(() => initialHud(externalHighScore));

  const syncHud = useCallback(() => {
    const src = sourceRef.current ?? pendingSourceRef.current;
    setHud({
      runId: runIdRef.current,
      status: statusRef.current,
      score: scoreRef.current,
      highScore: highScoreRef.current,
      wave: waveRef.current,
      shields: shieldsRef.current,
      combo: comboRef.current,
      multiplier: comboMultiplier(comboRef.current),
      bestCombo: bestComboRef.current,
      pulses: pulsesRef.current,
      locked: lockedIdRef.current !== null,
      correctLetters: correctRef.current,
      wrongKeys: wrongRef.current,
      wordsDestroyed: wordsRef.current,
      wpm: computeWpm(correctRef.current, activeTimeRef.current),
      accuracy: computeAccuracy(correctRef.current, wrongRef.current),
      lang: src?.lang ?? 'en',
      levelId: src?.levelId ?? 'a1',
      levelLabel: src?.levelLabel ?? 'CEFR A1',
      levelMultiplier: src?.multiplier ?? 1,
      assist: src?.assist ?? 'learn',
      assistLabel: src?.assistLabel ?? 'Learn',
      lastWaveBonus: lastBonusRef.current,
      lastWaveAccuracy: lastAccRef.current,
      duel: duelRef.current !== null,
      isMuted: Sfx.isMuted(),
    });
  }, []);

  // The DB best (from the logged-in profile) can arrive after mount or after a guest logs in.
  useEffect(() => {
    if (externalHighScore > highScoreRef.current) {
      highScoreRef.current = externalHighScore;
      setHud((h) => ({ ...h, highScore: externalHighScore }));
    }
  }, [externalHighScore]);

  // ── Helpers (stable: they only touch refs) ──────────────────────────────────
  /** Adds points scaled by the run's level multiplier; returns the points actually added. */
  const addScore = useCallback((points: number) => {
    if (!Number.isFinite(points) || points <= 0) return 0;
    const gained = Math.round(points * (sourceRef.current?.multiplier ?? 1));
    scoreRef.current += gained;
    // Duel scores never count as the solo best
    if (!duelRef.current && scoreRef.current > highScoreRef.current) highScoreRef.current = scoreRef.current;
    return gained;
  }, []);

  const spawnBurst = useCallback((x: number, y: number, color: string, count = 10, force = 1) => {
    addBurst(particlesRef.current, x, y, color, count, force);
  }, []);

  const floatText = useCallback((text: string, x: number, y: number, color: string = COLORS.accent) => {
    if (textsRef.current.length > 24) return;
    textsRef.current.push({ text, x: Math.max(30, Math.min(V_WIDTH - 30, x)), y, life: 0.9, maxLife: 0.9, color });
  }, []);

  /** First letters in use by live comets: a new word must not share one (unambiguous lock-on). */
  // Doomed comets are excluded: they can no longer be locked.
  const blockedFirstLetters = useCallback(() => {
    const set = new Set<string>();
    for (const c of cometsRef.current) if (!c.dead && !c.doomed) for (const f of c.target.first) set.add(f);
    return set;
  }, []);

  const rememberWord = useCallback((key: string) => {
    const recent = recentWordsRef.current;
    recent.push(key);
    if (recent.length > CONFIG.recentWordMemory) recent.shift();
  }, []);

  const spawnComet = useCallback(
    (kind: CometKind, at?: { x: number; y: number }, attack = false) => {
      const pool = sourceRef.current?.pool;
      if (!pool || pool.items.length === 0) return;
      const spec = waveSpec(waveRef.current);
      const target = pickTarget(pool, kind, waveRef.current, blockedFirstLetters(), new Set(recentWordsRef.current));
      rememberWord(targetKey(target));

      const labelW = estimateLabelWidth(target, textScaleRef.current);
      const radius = kind === 'heavy' ? CONFIG.heavyRadius : CONFIG.cometRadius;
      // Keep new spawns clear of the labels still near the top of the field
      const x = at?.x ?? chooseSpawnX(cometsRef.current, labelW);
      const y = at?.y ?? -radius - 4;
      const factor =
        kind === 'heavy' ? CONFIG.heavySpeedFactor : kind === 'fragment' ? CONFIG.fragmentSpeedFactor : 1;
      const speed = spec.speed * factor * (0.85 + rand() * 0.3);
      const comet = makeComet(nextIdRef.current++, kind, target, x, y, speed, labelW);
      comet.attack = attack;
      cometsRef.current.push(comet);
    },
    [blockedFirstLetters, rememberWord],
  );

  /** Drops the lock; the comet keeps its typed letters (paid keystrokes never pay twice). */
  const releaseLock = useCallback(() => {
    if (lockedIdRef.current === null) return;
    lockedIdRef.current = null;
    syncHud();
  }, [syncHud]);

  const lockOn = useCallback(
    (c: Comet) => {
      if (lockedIdRef.current === c.id) return;
      lockedIdRef.current = c.id;
      swallowRef.current = null;
      Sfx.playLockSound(panOf(c.x));
      syncHud();
    },
    [syncHud],
  );

  const resetWorld = useCallback(() => {
    cometsRef.current = [];
    shotsRef.current = [];
    particlesRef.current = [];
    textsRef.current = [];
    recentWordsRef.current = [];
    lockedIdRef.current = null;
    swallowRef.current = null;
    clearTimerRef.current = 0; // a wave-clear countdown must never leak into the next run
    resumeStatusRef.current = 'PLAYING';
    wrongFlashRef.current = 0;
    shieldFlashRef.current = 0;
    pulseRingRef.current = 0;
    shakeRef.current = 0;
  }, []);

  const beginWave = useCallback(
    (wave: number) => {
      waveRef.current = wave;
      spawnedRef.current = 0;
      heavySpawnedRef.current = false;
      waveCorrectRef.current = 0;
      waveWrongRef.current = 0;
      spawnTimerRef.current = CONFIG.waveFirstSpawnDelay;
      bannerTimerRef.current = CONFIG.waveBannerSeconds;
      statusRef.current = 'PLAYING';
      syncHud();
    },
    [syncHud],
  );

  // ── Public actions ──────────────────────────────────────────────────────────
  /** Start screen selection (language + level). Takes effect on the next run. */
  const setWordSource = useCallback(
    (source: WordSource | null) => {
      pendingSourceRef.current = source;
      if (statusRef.current === 'IDLE') syncHud();
    },
    [syncHud],
  );

  /** Resets every run counter and starts with `source` (shared by solo runs and duels). */
  const beginRun = useCallback(
    (source: WordSource, initial?: DuelStart['initial']) => {
      sourceRef.current = source;
      Sfx.unlockAudio();
      runIdRef.current += 1;
      scoreRef.current = initial?.score ?? 0;
      shieldsRef.current = initial?.shields ?? CONFIG.startShields;
      pulsesRef.current = CONFIG.startPulses;
      comboRef.current = 0;
      bestComboRef.current = 0;
      correctRef.current = 0;
      wrongRef.current = 0;
      wordsRef.current = 0;
      activeTimeRef.current = 0;
      lastBonusRef.current = 0;
      lastAccRef.current = 100;
      lastTsRef.current = 0;
      incomingRef.current = 0;
      incomingTimerRef.current = 0;
      resetWorld();
      Sfx.playStartSound();
      beginWave(initial?.wave ?? 1);
    },
    [beginWave, resetWorld],
  );

  const startGame = useCallback(() => {
    if (modeRef.current === 'duel') return; // duels are started by the server
    if (
      statusRef.current === 'GAME_OVER' &&
      Date.now() - gameOverAtRef.current < CONFIG.restartCooldownMs
    ) {
      return;
    }
    const source = pendingSourceRef.current;
    if (!source || source.pool.items.length === 0) return; // word list still loading
    duelRef.current = null;
    seedRandom(null);
    beginRun(source);
  }, [beginRun]);

  /** Start screen mode: in duel mode Enter never starts a solo run. */
  const setMode = useCallback((mode: 'solo' | 'duel') => {
    modeRef.current = mode;
  }, []);

  /** The server's start signal for a duel (both players share `seed`). */
  const startDuel = useCallback(
    (opts: DuelStart) => {
      if (opts.source.pool.items.length === 0) return;
      duelRef.current = opts.hooks;
      seedRandom(opts.seed);
      beginRun(opts.source, opts.initial);
    },
    [beginRun],
  );

  /** Game over -> start screen (to pick another language or level). */
  const backToMenu = useCallback(() => {
    if (statusRef.current !== 'GAME_OVER') return;
    statusRef.current = 'IDLE';
    sourceRef.current = null;
    duelRef.current = null;
    seedRandom(null);
    resetWorld();
    syncHud();
  }, [resetWorld, syncHud]);

  const endGame = useCallback(() => {
    statusRef.current = 'GAME_OVER';
    gameOverAtRef.current = Date.now();
    lockedIdRef.current = null;
    if (duelRef.current) duelRef.current.onDefeated();
    else saveLocalHighScore(highScoreRef.current);
    Sfx.playGameOverSound();
    syncHud();
  }, [syncHud]);

  /**
   * Coin continue (solo only): restore the shields, clear the comets on screen and resume
   * the same wave. Score, run id (and so the session) are kept.
   */
  const revive = useCallback(() => {
    if (duelRef.current || statusRef.current !== 'GAME_OVER') return;
    shieldsRef.current = CONFIG.startShields;
    comboRef.current = 0;
    cometsRef.current = [];
    shotsRef.current = [];
    lockedIdRef.current = null;
    swallowRef.current = null;
    spawnTimerRef.current = CONFIG.waveFirstSpawnDelay;
    bannerTimerRef.current = CONFIG.waveBannerSeconds;
    lastTsRef.current = 0;
    statusRef.current = 'PLAYING';
    Sfx.playStartSound();
    syncHud();
  }, [syncHud]);

  /** The server ended the duel (clock, opponent's station lost, or they left): freeze the field. */
  const stopDuel = useCallback(
    (won: boolean | null) => {
      if (!duelRef.current) return;
      const s = statusRef.current;
      if (s === 'PLAYING' || s === 'WAVE_CLEAR' || s === 'PAUSED') {
        statusRef.current = 'GAME_OVER';
        gameOverAtRef.current = Date.now();
        lockedIdRef.current = null;
        incomingRef.current = 0;
        if (won) Sfx.playWaveClearSound();
        else Sfx.playGameOverSound();
      }
      syncHud();
    },
    [syncHud],
  );

  const togglePause = useCallback(() => {
    if (duelRef.current) return; // a duel runs on the server clock: no pausing
    if (statusRef.current === 'PLAYING' || statusRef.current === 'WAVE_CLEAR') {
      // WAVE_CLEAR resumes into its countdown, PLAYING into the wave
      resumeStatusRef.current = statusRef.current;
      statusRef.current = 'PAUSED';
    } else if (statusRef.current === 'PAUSED') {
      statusRef.current = resumeStatusRef.current;
      lastTsRef.current = 0; // no giant dt after resuming
    } else {
      return;
    }
    syncHud();
  }, [syncHud]);

  const toggleMute = useCallback(() => {
    Sfx.setMuted(!Sfx.isMuted());
    syncHud();
  }, [syncHud]);

  /** Duel: one heavy comet to the opponent (combo milestone or a destroyed heavy comet). */
  const sendAttack = useCallback(
    (x: number, y: number) => {
      if (!duelRef.current) return;
      if (duelRef.current.onAttack()) floatText(labelsRef.current.attackSent, x, y, COLORS.accent);
    },
    [floatText],
  );

  /** Duel: the opponent's attack arrives as heavy comets that drop in one at a time. */
  const receiveAttack = useCallback(
    (count: number) => {
      if (!duelRef.current || (statusRef.current !== 'PLAYING' && statusRef.current !== 'WAVE_CLEAR')) return;
      const n = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
      incomingRef.current = Math.min(CONFIG.maxIncoming, incomingRef.current + n);
      floatText(labelsRef.current.incoming, V_WIDTH / 2, 64, COLORS.danger);
    },
    [floatText],
  );

  /** Wrong key: combo breaks, the cursor slot flashes red and a shot veers off and fizzles. */
  const registerWrong = useCallback((target: Comet | null) => {
    comboRef.current = 0;
    wrongRef.current += 1;
    waveWrongRef.current += 1;
    wrongFlashRef.current = 0.22;
    if (target) target.missFlash = 0.25;
    shotsRef.current.push(missShot(target ?? cometsRef.current.find(isTargetable) ?? null));
    Sfx.playWrongSound();
  }, []);

  const completeWord = useCallback(
    (c: Comet) => {
      c.doomed = true;
      // Explode when the last shot lands; with a prompt it first shows "prompt · answer" for a moment
      const flight = distToStation(c) / CONFIG.shotSpeed + 0.03;
      c.doomTimer = c.target.native ? Math.max(flight, CONFIG.revealSeconds) : flight;
      lockedIdRef.current = null;
      wordsRef.current += 1;
      // Bonus per keystroke actually typed for this word (alternative spellings can be shorter);
      // letters inside a rescue hint count half
      const keys = Math.max(0, c.state.keys - c.hintedPaid * (1 - SCORING.hintedLetterFactor));
      const bonus = addScore(
        SCORING.wordBonusPerLetter * keys * (c.kind === 'heavy' ? SCORING.heavyWordBonusMultiplier : 1),
      );
      floatText(`+${bonus}`, c.x, c.y - c.radius - 14);
      if (c.kind === 'heavy' && !c.attack) sendAttack(c.x, c.y - c.radius - 34);
      const extend = completionExtensions(c.target, c.state);
      swallowRef.current = extend.length > 0 ? { chars: extend, until: performance.now() + CONFIG.swallowMs } : null;
    },
    [addScore, floatText, sendAttack],
  );

  /** A key the matcher accepted for comet `c` (`complete` = the word is finished). */
  const hitLetter = useCallback(
    (c: Comet, complete: boolean) => {
      if (c.state.keys > c.paid) {
        c.paid = c.state.keys;
        const hinted = c.hint && lastKeyInFirstChunk(c.state);
        if (hinted) c.hintedPaid += 1;
        comboRef.current += 1;
        if (comboRef.current > bestComboRef.current) bestComboRef.current = comboRef.current;
        if (comboRef.current % CONFIG.attackEveryCombo === 0) sendAttack(c.x, c.y - c.radius - 34);
        correctRef.current += 1;
        waveCorrectRef.current += 1;
        addScore(
          SCORING.pointsPerLetter * comboMultiplier(comboRef.current) * (hinted ? SCORING.hintedLetterFactor : 1),
        );
      }
      shotsRef.current.push(hitShot(c));
      Sfx.playKeySound(comboMultiplier(comboRef.current), panOf(c.x));
      if (complete) completeWord(c);
    },
    [addScore, completeWord, sendAttack],
  );

  /** One keystroke (lowercase a–z) while playing. */
  const typeLetter = useCallback(
    (ch: string) => {
      if (statusRef.current !== 'PLAYING') return;
      const comets = cometsRef.current;
      const lockedId = lockedIdRef.current;
      const target =
        lockedId !== null ? comets.find((c) => c.id === lockedId && !c.dead && !c.doomed) : undefined;

      if (target) {
        const result = feedKey(target.target, target.state, ch);
        if (result === 'wrong') registerWrong(target);
        else hitLetter(target, result === 'complete');
        return;
      }

      // Optional trailing letter of the word just finished (final ん typed "n" then "n")
      const swallow = swallowRef.current;
      swallowRef.current = null;
      // ... but never at the cost of a real lock-on: only swallow when no live comet starts with it.
      if (swallow && performance.now() < swallow.until && swallow.chars.includes(ch) && !autoLockTarget(comets, ch)) {
        return;
      }

      lockedIdRef.current = null;
      const best = autoLockTarget(comets, ch);
      const result = best ? feedKey(best.target, best.state, ch) : 'wrong';
      if (!best || result === 'wrong') {
        registerWrong(null);
        return;
      }
      lockOn(best);
      hitLetter(best, result === 'complete');
    },
    [hitLetter, lockOn, registerWrong],
  );

  /** Backspace: erase the locked comet's last letter; with nothing typed, release the lock. */
  const eraseLetter = useCallback(() => {
    if (statusRef.current !== 'PLAYING') return;
    const id = lockedIdRef.current;
    const c = id !== null ? cometsRef.current.find((k) => k.id === id && !k.dead && !k.doomed) : undefined;
    if (!c || c.state.keys === 0) {
      releaseLock();
      return;
    }
    unfeedKey(c.target, c.state); // `paid` stays: retyped letters never pay again
    c.landed = Math.min(c.landed, c.state.keys);
    Sfx.playEraseSound(panOf(c.x));
  }, [releaseLock]);

  /** Tab / Shift+Tab / the mobile "Next target" button. */
  const nextTarget = useCallback(
    (dir: 1 | -1 = 1) => {
      if (statusRef.current !== 'PLAYING') return;
      const next = cycleTarget(cometsRef.current, lockedIdRef.current, dir);
      if (next) lockOn(next);
    },
    [lockOn],
  );

  /** Tap / click on the arena; fx, fy are 0..1 fractions of its width and height. */
  const selectAt = useCallback(
    (fx: number, fy: number) => {
      if (statusRef.current !== 'PLAYING' || !Number.isFinite(fx) || !Number.isFinite(fy)) return;
      const c = cometAt(cometsRef.current, fx * V_WIDTH, fy * V_HEIGHT, textScaleRef.current);
      if (c) lockOn(c);
    },
    [lockOn],
  );

  /** Text from the mobile <input>; skips the echo of a keydown we already handled. */
  const typeText = useCallback(
    (text: string) => {
      const now = performance.now();
      for (const raw of text.toLowerCase()) {
        if (raw < 'a' || raw > 'z') continue;
        const last = lastKeydownRef.current;
        if (last && last.ch === raw && now - last.at < CONFIG.keydownDedupeMs) {
          lastKeydownRef.current = null;
          continue;
        }
        typeLetter(raw);
      }
    },
    [typeLetter],
  );

  const explodeComet = useCallback(
    (c: Comet, withFragments: boolean) => {
      c.dead = true;
      const heavy = c.kind === 'heavy';
      spawnBurst(c.x, c.y, COLORS.accent, heavy ? 22 : 12, heavy ? 1.3 : 1);
      spawnBurst(c.x, c.y, COLORS.textMuted, heavy ? 10 : 5, 0.7);
      Sfx.playDestroySound(heavy, panOf(c.x));
      if (heavy && withFragments && !c.attack) {
        for (const p of fragmentPoints(c.x, c.y, waveSpec(waveRef.current).fragments)) spawnComet('fragment', p);
        floatText(labelsRef.current.split, c.x, c.y + c.radius + 18, COLORS.heavy);
      }
    },
    [floatText, spawnBurst, spawnComet],
  );

  const firePulse = useCallback(() => {
    if (statusRef.current !== 'PLAYING' || pulsesRef.current <= 0) return;
    const targets = cometsRef.current
      .filter((c) => !c.dead && !c.doomed && c.y > -c.radius)
      .sort((a, b) => distToStation(a) - distToStation(b))
      .slice(0, CONFIG.pulseTargets);
    pulsesRef.current -= 1;
    pulseRingRef.current = 1;
    for (const c of targets) {
      if (c.id === lockedIdRef.current) lockedIdRef.current = null;
      explodeComet(c, false); // pulse kills score nothing and heavy comets don't split
    }
    Sfx.playPulseSound();
    syncHud();
  }, [explodeComet, syncHud]);

  const clearWave = useCallback(() => {
    const wave = waveRef.current;
    const bonus = waveClearBonus(wave, waveCorrectRef.current, waveWrongRef.current);
    addScore(bonus);
    lastBonusRef.current = bonus;
    lastAccRef.current = computeAccuracy(waveCorrectRef.current, waveWrongRef.current);
    if (wave % CONFIG.pulseEveryWaves === 0 && pulsesRef.current < CONFIG.maxPulses) {
      pulsesRef.current += 1;
      floatText(labelsRef.current.plusPulse, V_WIDTH / 2, V_HEIGHT * 0.36 + 58);
    }
    lockedIdRef.current = null;
    shotsRef.current = [];
    clearTimerRef.current = CONFIG.waveClearSeconds;
    statusRef.current = 'WAVE_CLEAR';
    Sfx.playWaveClearSound();
    syncHud();
  }, [addScore, floatText, syncHud]);

  // ── Main loop ───────────────────────────────────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    let rafId = 0;
    starsRef.current = makeStars();

    // Back the canvas with (CSS size x devicePixelRatio) pixels so text and lines stay crisp
    // at every arena size; logical coordinates stay V_WIDTH x V_HEIGHT.
    const fitBacking = () => {
      const cssWidth = canvas.getBoundingClientRect().width || V_WIDTH;
      textScaleRef.current = textScaleFor(cssWidth);
      const scale = Math.min(4, (cssWidth / V_WIDTH) * Math.min(2, window.devicePixelRatio || 1));
      const w = Math.round(V_WIDTH * scale);
      const h = Math.round(V_HEIGHT * scale);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      ctx.setTransform(w / V_WIDTH, 0, 0, h / V_HEIGHT, 0, 0);
    };
    fitBacking();
    const ro = new ResizeObserver(fitBacking);
    ro.observe(canvas);

    const updateWorld = (dt: number) => {
      const spec = waveSpec(waveRef.current);
      const src = sourceRef.current;
      const hintsOn = !!src && hidesAnswer(src.lang, src.assist);
      activeTimeRef.current += dt;
      bannerTimerRef.current = Math.max(0, bannerTimerRef.current - dt);

      // Spawning: regular comets, plus one heavy comet halfway through every 5th wave
      spawnTimerRef.current -= dt;
      if (spawnTimerRef.current <= 0) {
        const alive = cometsRef.current.reduce((n, c) => n + (c.dead ? 0 : 1), 0);
        if (alive < spec.maxAlive) {
          if (spec.heavy && !heavySpawnedRef.current && spawnedRef.current >= Math.floor(spec.count / 2)) {
            heavySpawnedRef.current = true;
            spawnComet('heavy');
            spawnTimerRef.current = spec.spawnInterval * 1.6;
          } else if (spawnedRef.current < spec.count) {
            spawnedRef.current += 1;
            spawnComet('normal');
            spawnTimerRef.current = spec.spawnInterval;
          }
        }
      }

      // Duel: incoming attack comets drop in one at a time, on top of the wave
      if (incomingRef.current > 0) {
        incomingTimerRef.current -= dt;
        if (incomingTimerRef.current <= 0) {
          incomingRef.current -= 1;
          incomingTimerRef.current = CONFIG.incomingGap;
          spawnComet('heavy', undefined, true);
        }
      }

      // Comets: home in on the station with a fading sideways wobble
      for (const c of cometsRef.current) {
        if (c.dead) continue;
        c.hitFlash = Math.max(0, c.hitFlash - dt);
        c.sparkTimer = Math.max(0, c.sparkTimer - dt);
        c.missFlash = Math.max(0, c.missFlash - dt);
        c.age += dt;
        if (c.doomed) {
          c.doomTimer -= dt;
          if (c.doomTimer <= 0) explodeComet(c, true);
          continue;
        }
        const dx = STATION.x - c.x;
        const dy = STATION.y - c.y;
        const d = Math.hypot(dx, dy) || 1;
        const ux = dx / d;
        const uy = dy / d;
        c.wobblePhase += dt * 1.6;
        const graced = c.spawnGrace > 0;
        if (graced) c.spawnGrace = Math.max(0, c.spawnGrace - dt);
        const speed = graced ? c.speed * 0.5 : c.speed;
        const wobble = c.wobbleAmp * 1.6 * Math.cos(c.wobblePhase) * Math.min(1, d / 220);
        c.vx = ux * speed - uy * wobble;
        c.vy = uy * speed + ux * wobble;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        // Rescue hint: an untouched comet past mid-field shows its first syllable (half points)
        if (hintsOn && !c.hint && c.paid === 0 && c.state.keys === 0 && c.age > CONFIG.hintMinAge && c.y > V_HEIGHT / 2) {
          c.hint = true;
        }
        if (!Number.isFinite(c.x) || !Number.isFinite(c.y)) {
          c.dead = true; // NaN guard: never let a corrupt entity poison the frame
          if (c.id === lockedIdRef.current) lockedIdRef.current = null;
          continue;
        }

        if (!graced && d < STATION.shieldRadius + c.radius * 0.6) {
          c.dead = true;
          if (c.id === lockedIdRef.current) lockedIdRef.current = null;
          shieldsRef.current -= 1;
          comboRef.current = 0;
          shieldFlashRef.current = 0.45;
          shakeRef.current = prefersReducedMotion() ? 0 : 7;
          spawnBurst(c.x, c.y, COLORS.danger, 14);
          Sfx.playShieldHitSound();
          if (shieldsRef.current <= 0) {
            endGame();
            return;
          }
          syncHud();
        }
      }

      // Shots fly to their target's current position; a miss flies to its veer point and fizzles
      for (const s of shotsRef.current) {
        const target = s.miss ? undefined : cometsRef.current.find((c) => c.id === s.targetId && !c.dead);
        if (target) {
          s.tx = target.x;
          s.ty = target.y;
        }
        const dx = s.tx - s.x;
        const dy = s.ty - s.y;
        const d = Math.hypot(dx, dy);
        const step = s.speed * dt;
        if (d <= step || !Number.isFinite(d)) {
          s.dead = true;
          if (s.miss) {
            spawnBurst(s.tx, s.ty, COLORS.textMuted, 4, 0.35);
          } else if (target) {
            target.hitFlash = 0.08;
            spawnBurst(s.tx, s.ty, COLORS.accent, 3, 0.5);
            revealSlot(target, s.keyIndex);
          }
        } else {
          s.x += (dx / d) * step;
          s.y += (dy / d) * step;
        }
      }

      cometsRef.current = cometsRef.current.filter((c) => !c.dead);
      shotsRef.current = shotsRef.current.filter((s) => !s.dead);

      const waveDone =
        spawnedRef.current >= spec.count && (!spec.heavy || heavySpawnedRef.current) && cometsRef.current.length === 0;
      if (waveDone) clearWave();
    };

    // Effects keep animating on the wave-clear and game-over screens
    const updateFx = (dt: number) => {
      timeRef.current += dt;
      stepStars(starsRef.current, dt);
      particlesRef.current = stepParticles(particlesRef.current, dt);
      textsRef.current = stepTexts(textsRef.current, dt);
      shakeRef.current = Math.max(0, shakeRef.current - 40 * dt);
      wrongFlashRef.current = Math.max(0, wrongFlashRef.current - dt);
      shieldFlashRef.current = Math.max(0, shieldFlashRef.current - dt);
      if (pulseRingRef.current > 0) {
        pulseRingRef.current += 620 * dt;
        if (pulseRingRef.current > 260) pulseRingRef.current = 0;
      }
    };

    const render = () => {
      const spec = waveSpec(waveRef.current);
      const src = sourceRef.current;
      renderFrame(ctx, {
        labels: labelsRef.current,
        status: statusRef.current,
        lang: src?.lang ?? 'en',
        assist: src?.assist ?? 'learn',
        hidden: !!src && hidesAnswer(src.lang, src.assist),
        textScale: textScaleRef.current,
        comets: cometsRef.current,
        shots: shotsRef.current,
        particles: particlesRef.current,
        texts: textsRef.current,
        stars: starsRef.current,
        lockedId: lockedIdRef.current,
        shields: Math.max(0, shieldsRef.current),
        maxShields: CONFIG.startShields,
        score: scoreRef.current,
        wave: waveRef.current,
        combo: comboRef.current,
        multiplier: comboMultiplier(comboRef.current),
        pulses: pulsesRef.current,
        shake: shakeRef.current,
        wrongFlash: wrongFlashRef.current,
        shieldFlash: shieldFlashRef.current,
        pulseRing: pulseRingRef.current,
        bannerTimer: bannerTimerRef.current,
        heavyWave: spec.heavy,
        clearBonus: lastBonusRef.current,
        clearAccuracy: lastAccRef.current,
        time: timeRef.current,
      });
    };

    const frame = (ts: number) => {
      rafId = requestAnimationFrame(frame); // schedule first: an exception below cannot kill the loop
      try {
        if (!hydratedRef.current) {
          // First frame: pull client-only values (localStorage) without an SSR mismatch
          hydratedRef.current = true;
          highScoreRef.current = Math.max(highScoreRef.current, readLocalHighScore());
          syncHud();
        }

        const dt = lastTsRef.current ? Math.min((ts - lastTsRef.current) / 1000, CONFIG.maxDt) : 0;
        lastTsRef.current = ts;
        const status = statusRef.current;

        if (status === 'PLAYING') {
          updateWorld(dt);
          hudTimerRef.current += dt;
          if (hudTimerRef.current >= CONFIG.hudSyncInterval) {
            hudTimerRef.current = 0;
            syncHud();
          }
        } else if (status === 'WAVE_CLEAR') {
          clearTimerRef.current -= dt;
          if (clearTimerRef.current <= 0) {
            clearTimerRef.current = 0;
            beginWave(waveRef.current + 1);
          }
        }
        if (statusRef.current !== 'PAUSED') updateFx(dt);
        render();
      } catch (err) {
        console.error('[typecomet] frame error:', err);
      }
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [beginWave, clearWave, endGame, explodeComet, spawnBurst, spawnComet, syncHud]);

  // ── Keyboard & tab visibility ───────────────────────────────────────────────
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const ownInput = inputRef.current !== null && e.target === inputRef.current;
      // Never hijack other fields (the guest LoginModal username input); our own input is fine.
      if (!ownInput && isTypingTarget(e.target)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return; // keep browser shortcuts working
      if (e.isComposing || e.keyCode === 229) return; // IME / virtual keyboard: the input event handles it

      const status = statusRef.current;
      const key = e.key;

      if (key === 'Escape') {
        if (status === 'PLAYING' || status === 'PAUSED' || status === 'WAVE_CLEAR') {
          e.preventDefault();
          if (!e.repeat) togglePause();
        }
        return;
      }
      if (key === 'Enter' || key === ' ' || e.code === 'Space') {
        if (e.target instanceof HTMLButtonElement) return; // a keyboard-focused button keeps its own action
        e.preventDefault(); // no page scroll
        if (e.repeat) return;
        if (status === 'IDLE' || status === 'GAME_OVER') startGame();
        else if (status === 'PAUSED') togglePause();
        else if (key === 'Enter' && status === 'PLAYING') firePulse();
        return;
      }
      if (key === 'Tab') {
        if (status !== 'PLAYING') return; // outside a run Tab keeps moving focus
        e.preventDefault(); // focus must not leave the game
        nextTarget(e.shiftKey ? -1 : 1);
        return;
      }
      if (key === 'Backspace') {
        if (status === 'PLAYING' || ownInput) e.preventDefault();
        if (status === 'PLAYING') eraseLetter();
        return;
      }
      if (key.length === 1 && /[a-z]/i.test(key)) {
        if (status === 'PLAYING' || ownInput) e.preventDefault(); // also stops the input-event echo
        if (e.repeat || status !== 'PLAYING') return;
        const ch = key.toLowerCase();
        lastKeydownRef.current = { ch, at: performance.now() };
        typeLetter(ch);
      }
    };
    const onVisibility = () => {
      if (document.hidden && (statusRef.current === 'PLAYING' || statusRef.current === 'WAVE_CLEAR')) togglePause();
    };

    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [eraseLetter, firePulse, nextTarget, startGame, togglePause, typeLetter]);

  return {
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
  };
}
