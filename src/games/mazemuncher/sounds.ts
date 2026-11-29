/**
 * Pure Web Audio API sound synthesizer for Neon Maze Muncher.
 * No audio files: every effect is built from oscillators / noise + gain envelopes.
 * See .claude/skills/game-audio/SKILL.md for more recipes.
 */

const MUTE_KEY = 'mazemuncher-sound-muted';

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

// ── Public effects ────────────────────────────────────────────────────────────

let bitFlip = false;

export function playStartSound(): void {
  [440, 554.37, 659.25].forEach((f, i) =>
    tone({ type: 'triangle', from: f, duration: 0.1, volume: 0.08, delay: i * 0.08 }),
  );
}

/** One soft tick per countdown step; the last one is higher. */
export function playCountdownSound(last: boolean): void {
  tone({ type: 'sine', from: last ? 880 : 587.33, duration: last ? 0.16 : 0.08, volume: 0.07 });
}

/** Two alternating pitches, a little brighter with the streak multiplier; throttled to a ticking. */
export function playBitSound(mult = 1, pan = 0): void {
  if (throttled('bit', 55)) return;
  bitFlip = !bitFlip;
  const base = (bitFlip ? 700 : 560) * (1 + (mult - 1) * 0.12);
  tone({ type: 'triangle', from: base, duration: 0.045, volume: 0.06, pan });
}

export function playStreakSound(mult: number): void {
  const root = mult >= 3 ? 783.99 : 659.25;
  tone({ type: 'triangle', from: root, duration: 0.09, volume: 0.08 });
  tone({ type: 'triangle', from: root * 1.5, duration: 0.14, volume: 0.08, delay: 0.07 });
}

export function playStreakLostSound(): void {
  tone({ type: 'sine', from: 520, to: 360, duration: 0.16, volume: 0.05 });
}

export function playCoreSound(): void {
  tone({ type: 'sine', from: 220, to: 660, duration: 0.3, volume: 0.1 });
  tone({ type: 'triangle', from: 440, to: 1320, duration: 0.26, volume: 0.07, delay: 0.05 });
}

/** Chain index 0..3 climbs in pitch: a short crackle + a rising chirp. */
export function playTakedownSound(chain: number, pan = 0): void {
  const base = 440 * Math.pow(1.33, Math.min(chain, 3));
  noiseBurst(0.12, 0.08, 3200);
  tone({ type: 'triangle', from: base, to: base * 1.8, duration: 0.14, volume: 0.09, delay: 0.03, pan });
}

export function playReformSound(): void {
  if (throttled('reform', 250)) return;
  tone({ type: 'sine', from: 180, to: 300, duration: 0.35, volume: 0.04 });
}

/** Alert surge: two low pulses. */
export function playSurgeSound(): void {
  tone({ type: 'square', from: 196, duration: 0.12, volume: 0.05 });
  tone({ type: 'square', from: 233.08, duration: 0.16, volume: 0.05, delay: 0.16 });
}

export function playSurgeEndSound(): void {
  tone({ type: 'sine', from: 330, to: 247, duration: 0.25, volume: 0.05 });
}

export function playShardSpawnSound(): void {
  tone({ type: 'sine', from: 1174.66, duration: 0.12, volume: 0.05 });
}

export function playShardSound(): void {
  [880, 1174.66, 1567.98].forEach((f, i) =>
    tone({ type: 'triangle', from: f, duration: 0.09, volume: 0.08, delay: i * 0.06 }),
  );
}

export function playHitSound(): void {
  tone({ type: 'sawtooth', from: 520, to: 70, duration: 0.8, volume: 0.09 });
  tone({ type: 'triangle', from: 260, to: 50, duration: 0.9, volume: 0.09, delay: 0.05 });
  noiseBurst(0.4, 0.12, 1400, 0.5);
}

export function playStageClearSound(): void {
  [523.25, 659.25, 783.99, 987.77, 1318.5].forEach((f, i) =>
    tone({ type: 'triangle', from: f, duration: i === 4 ? 0.4 : 0.12, volume: 0.1, delay: i * 0.1 }),
  );
}

export function playExtraLifeSound(): void {
  [783.99, 1046.5, 1318.5].forEach((f, i) =>
    tone({ type: 'triangle', from: f, duration: 0.1, volume: 0.08, delay: i * 0.09 }),
  );
}

export function playGameOverSound(): void {
  [440, 349.23, 293.66, 220].forEach((f, i) =>
    tone({ type: 'triangle', from: f, duration: 0.22, volume: 0.11, delay: 0.3 + i * 0.16 }),
  );
}
