/**
 * Pure Web Audio API sound synthesizer for Lattice Burst.
 * No audio files: every effect is built from oscillators / noise + gain envelopes.
 * See .claude/skills/game-audio/SKILL.md for more recipes.
 */

const MUTE_KEY = 'latticeburst-sound-muted';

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

export function playStartSound(): void {
  tone({ type: 'triangle', from: 392, to: 523.25, duration: 0.12, volume: 0.1 });
  tone({ type: 'triangle', from: 523.25, to: 783.99, duration: 0.14, volume: 0.09, delay: 0.09 });
}

/** Soft wooden "clack" when a piece lands. */
export function playPlaceSound(cells = 4): void {
  if (throttled('place', 40)) return;
  const f = 260 - Math.min(cells, 9) * 10;
  tone({ type: 'triangle', from: f * 2, to: f, duration: 0.07, volume: 0.14 });
  noiseBurst(0.05, 0.08, 2400);
}

export function playPickSound(): void {
  if (throttled('pick', 60)) return;
  tone({ type: 'sine', from: 660, to: 880, duration: 0.05, volume: 0.07 });
}

/** Line clear: a short arpeggio that grows with lines cleared and climbs with the heat level. */
export function playClearSound(lines: number, heat: number): void {
  if (throttled('clear', 50)) return;
  const base = 440 * Math.pow(1.059, Math.min(heat, 12) * 2);
  const steps = Math.min(lines + 1, 6);
  for (let i = 0; i < steps; i++) {
    tone({ type: 'sine', from: base * Math.pow(1.26, i), duration: 0.12, volume: 0.11, delay: i * 0.05 });
  }
  noiseBurst(0.18, 0.06, 5000);
}

export function playWipeSound(): void {
  [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) =>
    tone({ type: 'triangle', from: f, duration: 0.18, volume: 0.11, delay: 0.12 + i * 0.07 }),
  );
}

export function playTwistSound(): void {
  tone({ type: 'sine', from: 500, to: 900, duration: 0.1, volume: 0.1 });
}

export function playInvalidSound(): void {
  if (throttled('invalid', 120)) return;
  tone({ type: 'square', from: 140, to: 110, duration: 0.09, volume: 0.06 });
}

export function playGameOverSound(): void {
  [392, 329.63, 261.63, 196].forEach((f, i) =>
    tone({ type: 'triangle', from: f, duration: 0.22, volume: 0.12, delay: i * 0.16 }),
  );
}
