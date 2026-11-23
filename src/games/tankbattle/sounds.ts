/**
 * Pure Web Audio API sound synthesizer for Cyber Tank.
 * No audio files: every effect is built from oscillators / noise + gain envelopes.
 * See .claude/skills/game-audio/SKILL.md for more recipes.
 */

const MUTE_KEY = 'tankbattle-sound-muted';

let audioCtx: AudioContext | null = null;
let muted: boolean | null = null;
let noiseBuffer: AudioBuffer | null = null;
const lastPlayed: Record<string, number> = {};

/** Lazily create ONE shared AudioContext (browsers cap how many can exist). */
function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    audioCtx = new Ctor();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {
      /* autoplay policy: resumes on the next user gesture */
    });
  }
  return audioCtx;
}

/** Drop rapid repeats of the same effect (e.g. 30 hits in one frame). */
function throttled(key: string, minGapMs: number): boolean {
  const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (now - (lastPlayed[key] ?? -Infinity) < minGapMs) return true;
  lastPlayed[key] = now;
  return false;
}

export function isMuted(): boolean {
  if (muted === null) {
    try {
      muted = typeof window !== 'undefined' && localStorage.getItem(MUTE_KEY) === 'true';
    } catch {
      muted = false;
    }
  }
  return muted;
}

export function setMuted(value: boolean): void {
  muted = value;
  try {
    localStorage.setItem(MUTE_KEY, String(value));
  } catch {
    /* storage unavailable */
  }
}

/** Call from a user gesture (Start button / first key press) to unlock audio on Safari/iOS. */
export function unlockAudio(): void {
  getCtx();
}

interface ToneOptions {
  type?: OscillatorType;
  from: number; // start frequency (Hz)
  to?: number; // end frequency (Hz), exponential glide
  duration: number; // seconds
  volume?: number; // peak gain, keep <= 0.3
  delay?: number; // seconds from now
  pan?: number; // -1 (left) .. 1 (right)
}

function tone({ type = 'sine', from, to, duration, volume = 0.18, delay = 0, pan = 0 }: ToneOptions): void {
  if (isMuted()) return;
  const ctx = getCtx();
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t0);
  if (to !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + duration);

  // Click-free envelope: 5 ms attack, exponential decay, hard zero at the end
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.linearRampToValueAtTime(volume, t0 + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  gain.gain.linearRampToValueAtTime(0, t0 + duration + 0.01);

  let panner: StereoPannerNode | null = null;
  osc.connect(gain);
  if (pan !== 0 && typeof ctx.createStereoPanner === 'function') {
    panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), t0);
    gain.connect(panner);
    panner.connect(ctx.destination);
  } else {
    gain.connect(ctx.destination);
  }

  osc.onended = () => {
    try {
      osc.disconnect();
      gain.disconnect();
      panner?.disconnect();
    } catch {
      /* already disconnected */
    }
  };
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

function noiseBurst(duration: number, volume = 0.22, cutoffHz = 1600, delay = 0): void {
  if (isMuted()) return;
  const ctx = getCtx();
  if (!ctx) return;
  if (!noiseBuffer) {
    // 1 s of white noise, generated once and reused
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const t0 = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(cutoffHz, t0);
  filter.frequency.exponentialRampToValueAtTime(60, t0 + duration);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.onended = () => {
    try {
      src.disconnect();
      filter.disconnect();
      gain.disconnect();
    } catch {
      /* already disconnected */
    }
  };
  src.start(t0);
  src.stop(t0 + duration + 0.02);
}

// ── Public effects ───────────────────────────────────────────────────────────
// `pan` is -1 (left) .. 1 (right), computed from the event's x position by the engine.

export function playStartSound(): void {
  tone({ type: 'square', from: 220, to: 440, duration: 0.12, volume: 0.09 });
  tone({ type: 'square', from: 330, to: 660, duration: 0.14, volume: 0.08, delay: 0.1 });
}

export function playFireSound(pan = 0): void {
  if (throttled('fire', 45)) return;
  tone({ type: 'square', from: 520, to: 140, duration: 0.07, volume: 0.07, pan });
  noiseBurst(0.05, 0.05, 2400);
}

export function playEnemyFireSound(pan = 0): void {
  if (throttled('enemyFire', 70)) return;
  tone({ type: 'sawtooth', from: 300, to: 110, duration: 0.09, volume: 0.05, pan });
}

export function playRicochetSound(pan = 0): void {
  if (throttled('ricochet', 40)) return;
  tone({ type: 'triangle', from: 1800, to: 2600, duration: 0.05, volume: 0.07, pan });
  tone({ type: 'sine', from: 2400, to: 1200, duration: 0.08, volume: 0.05, delay: 0.03, pan });
}

export function playBlockHitSound(pan = 0): void {
  if (throttled('block', 35)) return;
  tone({ type: 'triangle', from: 240, to: 120, duration: 0.06, volume: 0.1, pan });
}

export function playBlockBreakSound(pan = 0): void {
  if (throttled('blockBreak', 50)) return;
  noiseBurst(0.16, 0.12, 1400);
  tone({ type: 'square', from: 180, to: 70, duration: 0.12, volume: 0.06, pan });
}

export function playEnemyHitSound(pan = 0): void {
  if (throttled('enemyHit', 35)) return;
  tone({ type: 'square', from: 700, to: 380, duration: 0.06, volume: 0.08, pan });
}

export function playDeflectSound(pan = 0): void {
  if (throttled('deflect', 50)) return;
  tone({ type: 'sine', from: 1100, to: 1500, duration: 0.07, volume: 0.09, pan });
  tone({ type: 'triangle', from: 600, duration: 0.05, volume: 0.06, pan });
}

/** Enemy destroyed; pitch climbs with the combo chain (capped). */
export function playExplodeSound(combo = 1, pan = 0): void {
  if (throttled('explode', 50)) return;
  noiseBurst(0.3, 0.2, 1800);
  tone({ type: 'sawtooth', from: 160, to: 40, duration: 0.28, volume: 0.09, pan });
  if (combo > 1) {
    const f = 520 * Math.pow(1.06, Math.min(combo, 12));
    tone({ type: 'sine', from: f, to: f * 1.5, duration: 0.09, volume: 0.08, delay: 0.04, pan });
  }
}

export function playPlayerHitSound(): void {
  if (throttled('playerHit', 80)) return;
  tone({ type: 'triangle', from: 220, to: 90, duration: 0.12, volume: 0.18 });
  noiseBurst(0.08, 0.1, 900);
}

export function playLifeLostSound(): void {
  noiseBurst(0.45, 0.22, 1600);
  tone({ type: 'sawtooth', from: 440, to: 110, duration: 0.45, volume: 0.12 });
}

export function playOverheatSound(): void {
  if (throttled('overheat', 500)) return;
  tone({ type: 'square', from: 880, duration: 0.08, volume: 0.07 });
  tone({ type: 'square', from: 880, duration: 0.08, volume: 0.07, delay: 0.12 });
  noiseBurst(0.35, 0.06, 4000, 0.05);
}

export function playPickupSound(): void {
  tone({ type: 'square', from: 988, duration: 0.06, volume: 0.1 });
  tone({ type: 'square', from: 1319, duration: 0.14, volume: 0.1, delay: 0.06 });
}

export function playEmpSound(): void {
  tone({ type: 'sine', from: 90, to: 900, duration: 0.35, volume: 0.14 });
  tone({ type: 'triangle', from: 1200, to: 200, duration: 0.4, volume: 0.06, delay: 0.05 });
}

export function playNodeCaptureSound(): void {
  [659.25, 880, 1318.5].forEach((f, i) =>
    tone({ type: 'triangle', from: f, duration: 0.12, volume: 0.11, delay: i * 0.07 }),
  );
}

export function playMortarLaunchSound(pan = 0): void {
  if (throttled('mortarLaunch', 120)) return;
  tone({ type: 'sine', from: 140, to: 420, duration: 0.18, volume: 0.1, pan });
}

export function playMortarImpactSound(pan = 0): void {
  if (throttled('mortarImpact', 80)) return;
  noiseBurst(0.28, 0.16, 1100);
  tone({ type: 'sine', from: 110, to: 45, duration: 0.25, volume: 0.12, pan });
}

/** Hunter aim telegraph. */
export function playChargeSound(pan = 0): void {
  if (throttled('charge', 150)) return;
  tone({ type: 'sawtooth', from: 300, to: 900, duration: 0.4, volume: 0.04, pan });
}

export function playWarpSound(pan = 0): void {
  if (throttled('warp', 120)) return;
  tone({ type: 'sine', from: 1200, to: 300, duration: 0.3, volume: 0.04, pan });
}

export function playSectorClearSound(): void {
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
    tone({ type: 'triangle', from: f, duration: i === 3 ? 0.35 : 0.14, volume: 0.12, delay: i * 0.09 }),
  );
}

export function playGameOverSound(): void {
  [392, 329.63, 261.63, 196].forEach((f, i) =>
    tone({ type: 'triangle', from: f, duration: 0.22, volume: 0.12, delay: i * 0.16 }),
  );
}

// ── Hazards & new units ──────────────────────────────────────────────────────

/** Area blast (capacitor, mine, Ram self-destruct). */
export function playBlastSound(big = false, pan = 0): void {
  if (throttled('blast', 60)) return;
  noiseBurst(big ? 0.45 : 0.3, big ? 0.24 : 0.18, big ? 1500 : 1200);
  tone({ type: 'sine', from: big ? 120 : 150, to: 40, duration: big ? 0.4 : 0.28, volume: 0.14, pan });
}

/** Capacitor fuse lit: quick electrical ticks. */
export function playFuseSound(pan = 0): void {
  if (throttled('fuse', 90)) return;
  tone({ type: 'square', from: 1500, duration: 0.03, volume: 0.05, pan });
  tone({ type: 'square', from: 1500, duration: 0.03, volume: 0.05, delay: 0.1, pan });
  tone({ type: 'square', from: 1800, duration: 0.03, volume: 0.06, delay: 0.2, pan });
}

export function playMineDropSound(pan = 0): void {
  if (throttled('mineDrop', 150)) return;
  tone({ type: 'triangle', from: 320, to: 200, duration: 0.07, volume: 0.06, pan });
}

/** Mine tripped: rapid warning beeps across the fuse. */
export function playMineTriggerSound(pan = 0): void {
  if (throttled('mineTrigger', 200)) return;
  for (let i = 0; i < 4; i++) tone({ type: 'square', from: 1200, duration: 0.04, volume: 0.06, delay: i * 0.11, pan });
}

/** Ram lock-on: rising whine across the telegraph. */
export function playRamLockSound(pan = 0): void {
  if (throttled('ramLock', 200)) return;
  tone({ type: 'sawtooth', from: 180, to: 720, duration: 0.7, volume: 0.045, pan });
}

export function playRamCrashSound(pan = 0): void {
  if (throttled('ramCrash', 120)) return;
  noiseBurst(0.18, 0.14, 700);
  tone({ type: 'triangle', from: 140, to: 60, duration: 0.18, volume: 0.14, pan });
}

/** Phantom / Archivist phase-out and re-materialize. */
export function playBlinkSound(pan = 0): void {
  if (throttled('blink', 120)) return;
  tone({ type: 'sine', from: 1600, to: 400, duration: 0.18, volume: 0.06, pan });
  tone({ type: 'sine', from: 400, to: 1600, duration: 0.18, volume: 0.04, delay: 0.1, pan });
}

export function playSplitSound(pan = 0): void {
  if (throttled('split', 100)) return;
  tone({ type: 'square', from: 900, to: 300, duration: 0.1, volume: 0.07, pan });
  tone({ type: 'square', from: 700, to: 250, duration: 0.1, volume: 0.05, delay: 0.05, pan });
}

/** A Warden's ward absorbed a shell. */
export function playWardBlockSound(pan = 0): void {
  if (throttled('ward', 60)) return;
  tone({ type: 'sine', from: 1760, to: 2200, duration: 0.08, volume: 0.07, pan });
  tone({ type: 'triangle', from: 1320, duration: 0.06, volume: 0.04, delay: 0.03, pan });
}

/** The player's Barrier absorbed a hit. */
export function playShieldBlockSound(): void {
  if (throttled('shieldBlock', 80)) return;
  tone({ type: 'sine', from: 600, to: 1200, duration: 0.12, volume: 0.1 });
}

export function playGateSound(closing: boolean): void {
  if (throttled('gate', 300)) return;
  if (closing) tone({ type: 'sawtooth', from: 220, to: 110, duration: 0.18, volume: 0.04 });
  else tone({ type: 'sawtooth', from: 110, to: 220, duration: 0.15, volume: 0.03 });
}

// ── Bosses ───────────────────────────────────────────────────────────────────

/** Boss arrival: two-tone alarm over a rising low drone. */
export function playBossIntroSound(): void {
  for (let i = 0; i < 3; i++) {
    tone({ type: 'square', from: 440, duration: 0.22, volume: 0.07, delay: i * 0.5 });
    tone({ type: 'square', from: 330, duration: 0.22, volume: 0.07, delay: i * 0.5 + 0.25 });
  }
  tone({ type: 'sawtooth', from: 45, to: 110, duration: 1.6, volume: 0.08 });
}

/** Phase shift: descending growl, shockwave and a short alarm chime. */
export function playBossPhaseSound(): void {
  noiseBurst(0.5, 0.2, 1200);
  tone({ type: 'sawtooth', from: 320, to: 55, duration: 0.6, volume: 0.12 });
  tone({ type: 'square', from: 880, duration: 0.1, volume: 0.06, delay: 0.45 });
  tone({ type: 'square', from: 660, duration: 0.14, volume: 0.06, delay: 0.58 });
}

/** Wind-up cue for the boss's heavy attacks (beam / spiral / barrage); light attacks stay quiet. */
export function playBossTelegraphSound(attack: string, pan = 0): void {
  if (throttled('bossTelegraph', 250)) return;
  if (attack === 'beam') {
    tone({ type: 'sine', from: 180, to: 1100, duration: 1.1, volume: 0.07, pan });
    tone({ type: 'triangle', from: 90, to: 550, duration: 1.1, volume: 0.05, pan });
  } else if (attack === 'spiral') {
    tone({ type: 'triangle', from: 300, to: 900, duration: 0.7, volume: 0.06, pan });
  } else if (attack === 'summon' || attack === 'blink') {
    tone({ type: 'sine', from: 900, to: 300, duration: 0.4, volume: 0.05, pan });
  } else {
    tone({ type: 'square', from: 520, duration: 0.06, volume: 0.05, pan });
  }
}

export function playBossBeamSound(pan = 0): void {
  noiseBurst(0.45, 0.16, 3000);
  tone({ type: 'sawtooth', from: 140, to: 90, duration: 0.45, volume: 0.1, pan });
}

export function playBossHitSound(pan = 0): void {
  if (throttled('bossHit', 60)) return;
  tone({ type: 'square', from: 420, to: 260, duration: 0.05, volume: 0.07, pan });
}

/** Boss destroyed: chained explosions, then a bright fanfare. */
export function playBossDefeatSound(): void {
  noiseBurst(0.6, 0.24, 1800);
  noiseBurst(0.5, 0.2, 1200, 0.35);
  noiseBurst(0.7, 0.22, 900, 0.8);
  tone({ type: 'sawtooth', from: 200, to: 35, duration: 1.2, volume: 0.1 });
  [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) =>
    tone({ type: 'triangle', from: f, duration: i === 4 ? 0.5 : 0.16, volume: 0.11, delay: 1.3 + i * 0.1 }),
  );
}
