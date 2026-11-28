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
 * Sibling modules: words/ (per-language lists, dynamic import), typing.ts (matcher + word pool),
 * romaji.ts (kana chunks), waves.ts (ramp + scoring), render.ts (drawing),
 * engineUtils.ts (config, helpers, effect steps).
 *
 * Input scheme: a–z type · Backspace releases the lock · Esc pauses/resumes · Enter fires the
 * pulse (Enter/Space start or restart outside a run). Letters are never shortcuts.
 * Mobile: the component's transparent <input> (inputRef) forwards `input` events to typeText().
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Comet, CometKind, FloatingText, GameStatus, HudState, Particle, Shot, Star } from './types';
import * as Sfx from './sounds';
import { COLORS, renderFrame, STATION, V_HEIGHT, V_WIDTH } from './render';
import { completionExtensions, feedKey, newTypingState, pickTarget, resetTypingState, targetKey } from './typing';
import { comboMultiplier, computeAccuracy, computeWpm, SCORING, waveClearBonus, waveSpec } from './waves';
import {
  CONFIG,
  distToStation,
  initialHud,
  isTypingTarget,
  makeStars,
  panOf,
  prefersReducedMotion,
  readLocalHighScore,
  saveLocalHighScore,
  stepParticles,
  stepStars,
  stepTexts,
} from './engineUtils';
import type { WordSource } from './engineUtils';

export { V_HEIGHT, V_WIDTH } from './render';
export { CONFIG } from './engineUtils';
export type { WordSource } from './engineUtils';

export function useTypeCometEngine(externalHighScore = 0) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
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
  const lastTsRef = useRef(0);
  const hudTimerRef = useRef(0);
  const lastKeydownRef = useRef<{ ch: string; at: number } | null>(null);
  const swallowRef = useRef<{ chars: string[]; until: number } | null>(null);

  // Word source: `pendingSourceRef` follows the start screen, `sourceRef` is locked per run
  const pendingSourceRef = useRef<WordSource | null>(null);
  const sourceRef = useRef<WordSource | null>(null);

  // ── React state: HUD snapshot only ──────────────────────────────────────────
  const [hud, setHud] = useState<HudState>(() => initialHud(externalHighScore));

  const syncHud = useCallback(() => {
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
      lang: (sourceRef.current ?? pendingSourceRef.current)?.lang ?? 'en',
      levelId: (sourceRef.current ?? pendingSourceRef.current)?.levelId ?? 'a1',
      levelLabel: (sourceRef.current ?? pendingSourceRef.current)?.levelLabel ?? 'CEFR A1',
      levelMultiplier: (sourceRef.current ?? pendingSourceRef.current)?.multiplier ?? 1,
      lastWaveBonus: lastBonusRef.current,
      lastWaveAccuracy: lastAccRef.current,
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
    if (scoreRef.current > highScoreRef.current) highScoreRef.current = scoreRef.current;
    return gained;
  }, []);

  const spawnBurst = useCallback((x: number, y: number, color: string, count = 10, force = 1) => {
    const wanted = prefersReducedMotion() ? Math.ceil(count / 2) : count;
    const room = Math.max(0, CONFIG.maxParticles - particlesRef.current.length);
    for (let i = 0; i < Math.min(wanted, room); i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (50 + Math.random() * 150) * force;
      const life = 0.3 + Math.random() * 0.35;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life,
        maxLife: life,
        size: 1.5 + Math.random() * 2.5,
        color,
      });
    }
  }, []);

  const floatText = useCallback((text: string, x: number, y: number, color: string = COLORS.accent) => {
    if (textsRef.current.length > 24) return;
    textsRef.current.push({ text, x: Math.max(30, Math.min(V_WIDTH - 30, x)), y, life: 0.9, maxLife: 0.9, color });
  }, []);

  /** First letters in use by live comets: a new word must not share one (unambiguous lock-on). */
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
    (kind: CometKind, at?: { x: number; y: number }) => {
      const pool = sourceRef.current?.pool;
      if (!pool || pool.items.length === 0) return;
      const spec = waveSpec(waveRef.current);
      const target = pickTarget(pool, kind, waveRef.current, blockedFirstLetters(), new Set(recentWordsRef.current));
      rememberWord(targetKey(target));

      const radius =
        kind === 'heavy' ? CONFIG.heavyRadius : kind === 'fragment' ? CONFIG.fragmentRadius : CONFIG.cometRadius;
      let x = at?.x ?? 0;
      const y = at?.y ?? -radius - 4;
      if (!at) {
        // Keep new spawns away from comets still near the top so labels don't overlap
        for (let attempt = 0; attempt < 8; attempt++) {
          x = 44 + Math.random() * (V_WIDTH - 88);
          const crowded = cometsRef.current.some((c) => !c.dead && c.y < 90 && Math.abs(c.x - x) < 96);
          if (!crowded) break;
        }
      }
      const factor =
        kind === 'heavy' ? CONFIG.heavySpeedFactor : kind === 'fragment' ? CONFIG.fragmentSpeedFactor : 1;
      const speed = spec.speed * factor * (0.85 + Math.random() * 0.3);
      cometsRef.current.push({
        id: nextIdRef.current++,
        kind,
        target,
        state: newTypingState(),
        paid: 0,
        speed,
        x,
        y,
        vx: 0,
        vy: speed,
        radius,
        wobblePhase: Math.random() * Math.PI * 2,
        wobbleAmp: kind === 'heavy' ? 0 : 10 + Math.random() * 16,
        spawnGrace: kind === 'fragment' ? CONFIG.fragmentGrace : 0,
        hitFlash: 0,
        doomed: false,
        doomTimer: 0,
        dead: false,
      });
    },
    [blockedFirstLetters, rememberWord],
  );

  const releaseLock = useCallback(() => {
    const id = lockedIdRef.current;
    if (id === null) return;
    const c = cometsRef.current.find((k) => k.id === id);
    if (c && !c.doomed) resetTypingState(c.state); // progress resets; paid keystrokes never pay twice
    lockedIdRef.current = null;
    syncHud();
  }, [syncHud]);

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

  const startGame = useCallback(() => {
    if (
      statusRef.current === 'GAME_OVER' &&
      Date.now() - gameOverAtRef.current < CONFIG.restartCooldownMs
    ) {
      return;
    }
    const source = pendingSourceRef.current;
    if (!source || source.pool.items.length === 0) return; // word list still loading
    sourceRef.current = source;
    Sfx.unlockAudio();
    runIdRef.current += 1;
    scoreRef.current = 0;
    shieldsRef.current = CONFIG.startShields;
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
    resetWorld();
    Sfx.playStartSound();
    beginWave(1);
  }, [beginWave, resetWorld]);

  /** Game over -> start screen (to pick another language or level). */
  const backToMenu = useCallback(() => {
    if (statusRef.current !== 'GAME_OVER') return;
    statusRef.current = 'IDLE';
    sourceRef.current = null;
    resetWorld();
    syncHud();
  }, [resetWorld, syncHud]);

  const endGame = useCallback(() => {
    statusRef.current = 'GAME_OVER';
    gameOverAtRef.current = Date.now();
    lockedIdRef.current = null;
    saveLocalHighScore(highScoreRef.current);
    Sfx.playGameOverSound();
    syncHud();
  }, [syncHud]);

  const togglePause = useCallback(() => {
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

  const registerWrong = useCallback(() => {
    comboRef.current = 0;
    wrongRef.current += 1;
    waveWrongRef.current += 1;
    wrongFlashRef.current = 0.22;
    Sfx.playWrongSound();
  }, []);

  const completeWord = useCallback(
    (c: Comet) => {
      c.doomed = true;
      c.doomTimer = distToStation(c) / CONFIG.shotSpeed + 0.03; // explode when the last shot lands
      lockedIdRef.current = null;
      wordsRef.current += 1;
      // Bonus per keystroke actually typed for this word (alternative spellings can be shorter)
      const bonus = addScore(
        SCORING.wordBonusPerLetter * c.state.keys * (c.kind === 'heavy' ? SCORING.heavyWordBonusMultiplier : 1),
      );
      floatText(`+${bonus}`, c.x, c.y - c.radius - 14);
      const extend = completionExtensions(c.target, c.state);
      swallowRef.current = extend.length > 0 ? { chars: extend, until: performance.now() + CONFIG.swallowMs } : null;
    },
    [addScore, floatText],
  );

  /** A key the matcher accepted for comet `c` (`complete` = the word is finished). */
  const hitLetter = useCallback(
    (c: Comet, complete: boolean) => {
      if (c.state.keys > c.paid) {
        c.paid = c.state.keys;
        comboRef.current += 1;
        if (comboRef.current > bestComboRef.current) bestComboRef.current = comboRef.current;
        correctRef.current += 1;
        waveCorrectRef.current += 1;
        addScore(SCORING.pointsPerLetter * comboMultiplier(comboRef.current));
      }
      shotsRef.current.push({
        x: STATION.x,
        y: STATION.y,
        tx: c.x,
        ty: c.y,
        targetId: c.id,
        speed: CONFIG.shotSpeed,
        dead: false,
      });
      Sfx.playKeySound(comboMultiplier(comboRef.current), panOf(c.x));
      if (complete) completeWord(c);
    },
    [addScore, completeWord],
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
        if (result === 'wrong') registerWrong();
        else hitLetter(target, result === 'complete');
        return;
      }

      // Optional trailing letter of the word just finished (final ん typed "n" then "n")
      const swallow = swallowRef.current;
      swallowRef.current = null;
      // ... but never at the cost of a real lock-on: only swallow when no live comet starts with it.
      if (
        swallow &&
        performance.now() < swallow.until &&
        swallow.chars.includes(ch) &&
        !comets.some((c) => !c.dead && !c.doomed && c.y >= -c.radius && c.target.first.includes(ch))
      ) {
        return;
      }

      lockedIdRef.current = null;
      let best: Comet | null = null;
      let bestD = Infinity;
      for (const c of comets) {
        if (c.dead || c.doomed || c.y < -c.radius || !c.target.first.includes(ch)) continue;
        const d = distToStation(c);
        if (d < bestD) {
          bestD = d;
          best = c;
        }
      }
      if (!best) {
        registerWrong();
        return;
      }
      resetTypingState(best.state);
      const result = feedKey(best.target, best.state, ch);
      if (result === 'wrong') {
        registerWrong();
        return;
      }
      lockedIdRef.current = best.id;
      Sfx.playLockSound(panOf(best.x));
      hitLetter(best, result === 'complete');
    },
    [hitLetter, registerWrong],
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
      if (heavy && withFragments) {
        const n = waveSpec(waveRef.current).fragments;
        for (let i = 0; i < n; i++) {
          const offset = (i - (n - 1) / 2) * 62;
          let x = Math.max(30, Math.min(V_WIDTH - 30, c.x + offset));
          let y = Math.max(16, c.y - 6 + Math.abs(offset) * 0.2);
          // Push the fragment out along the radial direction so it is always typeable in time
          const dx = x - STATION.x;
          const dy = y - STATION.y;
          const d = Math.hypot(dx, dy);
          if (d < CONFIG.fragmentMinDist) {
            const ux = d > 1 ? dx / d : 0;
            x = Math.max(30, Math.min(V_WIDTH - 30, STATION.x + ux * CONFIG.fragmentMinDist));
            // y on the circle of radius fragmentMinDist, always above the station
            const rx = x - STATION.x;
            y = STATION.y - Math.sqrt(Math.max(0, CONFIG.fragmentMinDist ** 2 - rx * rx));
          }
          spawnComet('fragment', { x, y });
        }
        floatText('SPLIT', c.x, c.y + c.radius + 18, COLORS.heavy);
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
      floatText('+1 PULSE', V_WIDTH / 2, V_HEIGHT * 0.36 + 58);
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

      // Comets: home in on the station with a fading sideways wobble
      for (const c of cometsRef.current) {
        if (c.dead) continue;
        c.hitFlash = Math.max(0, c.hitFlash - dt);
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

      // Shots fly to their target's current position
      for (const s of shotsRef.current) {
        const target = cometsRef.current.find((c) => c.id === s.targetId && !c.dead);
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
          if (target) {
            target.hitFlash = 0.08;
            spawnBurst(s.tx, s.ty, COLORS.accent, 3, 0.5);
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
      renderFrame(ctx, {
        status: statusRef.current,
        lang: sourceRef.current?.lang ?? 'en',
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
      if (key === 'Backspace') {
        if (status === 'PLAYING' || ownInput) e.preventDefault();
        if (status === 'PLAYING') releaseLock();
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
  }, [firePulse, releaseLock, startGame, togglePause, typeLetter]);

  return {
    canvasRef,
    inputRef,
    hud,
    setWordSource,
    backToMenu,
    startGame,
    togglePause,
    toggleMute,
    releaseLock,
    firePulse,
    typeText,
  };
}
