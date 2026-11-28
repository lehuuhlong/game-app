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

let pelletFlip = false;

export function playStartSound(): void {
  [392, 523.25, 659.25, 783.99].forEach((f, i) =>
    tone({ type: 'square', from: f, duration: 0.09, volume: 0.07, delay: i * 0.075 }),
  );
}

/** Two alternating pitches, throttled so a fast run of pellets stays a soft ticking. */
export function playPelletSound(pan = 0): void {
  if (throttled('pellet', 55)) return;
  pelletFlip = !pelletFlip;
  tone({ type: 'triangle', from: pelletFlip ? 760 : 600, duration: 0.045, volume: 0.07, pan });
}

export function playPowerCoreSound(): void {
  tone({ type: 'sawtooth', from: 180, to: 520, duration: 0.28, volume: 0.07 });
  tone({ type: 'triangle', from: 360, to: 1040, duration: 0.3, volume: 0.1, delay: 0.04 });
}

/** Chain index 0..3 climbs in pitch. */
export function playSentinelEatenSound(chain: number, pan = 0): void {
  const base = 520 * Math.pow(1.26, Math.min(chain, 3));
  tone({ type: 'square', from: base, to: base * 2, duration: 0.12, volume: 0.08, pan });
  tone({ type: 'triangle', from: base * 1.5, to: base * 3, duration: 0.16, volume: 0.09, delay: 0.07, pan });
}

export function playBonusSound(): void {
  [988, 1319, 1568].forEach((f, i) =>
    tone({ type: 'square', from: f, duration: 0.08, volume: 0.07, delay: i * 0.06 }),
  );
}

export function playDeathSound(): void {
  tone({ type: 'sawtooth', from: 620, to: 70, duration: 0.9, volume: 0.1 });
  tone({ type: 'triangle', from: 310, to: 50, duration: 0.95, volume: 0.1, delay: 0.05 });
  noiseBurst(0.4, 0.12, 1400, 0.55);
}

export function playStageClearSound(): void {
  [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) =>
    tone({ type: 'triangle', from: f, duration: i === 4 ? 0.35 : 0.14, volume: 0.11, delay: i * 0.09 }),
  );
}

export function playExtraLifeSound(): void {
  [1046.5, 1318.5, 1046.5, 1568].forEach((f, i) =>
    tone({ type: 'square', from: f, duration: 0.09, volume: 0.07, delay: i * 0.08 }),
  );
}

export function playGameOverSound(): void {
  [392, 329.63, 261.63, 196].forEach((f, i) =>
    tone({ type: 'triangle', from: f, duration: 0.22, volume: 0.12, delay: 0.3 + i * 0.16 }),
  );
}
