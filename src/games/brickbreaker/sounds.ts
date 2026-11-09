/**
 * Pure Web Audio API Sound Synthesizer for Neon Brick Breaker.
 * Zero external MP3/WAV audio assets or network requests needed.
 */

let audioCtx: AudioContext | null = null;
let isMuted: boolean | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {
      /* Browser autoplay policy rejection safe ignore */
    });
  }
  return audioCtx;
}

export function setMuted(muted: boolean) {
  isMuted = muted;
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem('brickbreaker-sound-muted', muted ? 'true' : 'false');
    } catch {
      /* noop */
    }
  }
}

export function getMuted(): boolean {
  if (typeof window !== 'undefined') {
    try {
      const stored = localStorage.getItem('brickbreaker-sound-muted');
      if (stored !== null) {
        const val = stored === 'true';
        isMuted = val;
        return val;
      }
    } catch {
      /* noop */
    }
  }
  return isMuted ?? false;
}

export function isAudioMuted(): boolean {
  if (isMuted === null) {
    isMuted = getMuted();
  }
  return isMuted;
}

/** Helper to connect an optional StereoPannerNode */
function createPanner(ctx: AudioContext, pan = 0): StereoPannerNode | null {
  if (typeof ctx.createStereoPanner === 'function') {
    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), ctx.currentTime);
    return panner;
  }
  return null;
}

/** Paddle Deflection: crisp, rubbery synth thud with stereo pan */
export function playPaddleHitSound(pan = 0) {
  if (isAudioMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const panner = createPanner(ctx, pan);

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(260, now);
  osc.frequency.exponentialRampToValueAtTime(140, now + 0.08);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.25, now + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
  gain.gain.linearRampToValueAtTime(0, now + 0.09);

  if (panner) {
    osc.connect(gain);
    gain.connect(panner);
    panner.connect(ctx.destination);
  } else {
    osc.connect(gain);
    gain.connect(ctx.destination);
  }

  osc.onended = () => {
    try {
      osc.disconnect();
      gain.disconnect();
      panner?.disconnect();
    } catch {
      /* noop */
    }
  };

  osc.start(now);
  osc.stop(now + 0.09);
}

/** Brick Hit: musical crystalline chime with pitch climbing alongside combo */
export function playBrickHitSound(combo = 1, brickType = 'normal', pan = 0) {
  if (isAudioMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const safeCombo = Math.max(1, Math.min(15, combo));

  // Pentatonic musical scale progression: C5, D5, E5, G5, A5, C6...
  const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98];
  const freq = scale[(safeCombo - 1) % scale.length];

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const panner = createPanner(ctx, pan);

  if (brickType === 'unbreakable') {
    // Metallic ting
    osc.type = 'square';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(440, now + 0.06);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
  } else {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.08, now + 0.07);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.2, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    gain.gain.linearRampToValueAtTime(0, now + 0.11);
  }

  if (panner) {
    osc.connect(gain);
    gain.connect(panner);
    panner.connect(ctx.destination);
  } else {
    osc.connect(gain);
    gain.connect(ctx.destination);
  }

  osc.onended = () => {
    try {
      osc.disconnect();
      gain.disconnect();
      panner?.disconnect();
    } catch {
      /* noop */
    }
  };

  osc.start(now);
  osc.stop(now + 0.11);
}

/** Brick Shattered: satisfying snappy pop */
export function playBrickDestroySound() {
  if (isAudioMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'square';
  osc.frequency.setValueAtTime(600, now);
  osc.frequency.exponentialRampToValueAtTime(150, now + 0.06);

  gain.gain.setValueAtTime(0.15, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
  gain.gain.linearRampToValueAtTime(0, now + 0.065);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.onended = () => {
    try {
      osc.disconnect();
      gain.disconnect();
    } catch {
      /* noop */
    }
  };

  osc.start(now);
  osc.stop(now + 0.065);
}

/** Explosive Brick: heavy deep rumble bass */
export function playExplosionSound() {
  if (isAudioMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  // Sub oscillator
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(160, now);
  osc.frequency.exponentialRampToValueAtTime(35, now + 0.35);

  gain.gain.setValueAtTime(0.35, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
  gain.gain.linearRampToValueAtTime(0, now + 0.36);

  // Lowpass filter for muffled thud
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(450, now);
  filter.frequency.exponentialRampToValueAtTime(80, now + 0.35);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc.onended = () => {
    try {
      osc.disconnect();
      filter.disconnect();
      gain.disconnect();
    } catch {
      /* noop */
    }
  };

  osc.start(now);
  osc.stop(now + 0.36);
}

/** Power-Up Capsule Spawned */
export function playPowerupSpawnSound() {
  if (isAudioMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(380, now);
  osc.frequency.exponentialRampToValueAtTime(760, now + 0.12);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.15, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.onended = () => {
    try {
      osc.disconnect();
      gain.disconnect();
    } catch {
      /* noop */
    }
  };

  osc.start(now);
  osc.stop(now + 0.12);
}

/** Power-Up Capsule Collected: uplifting futuristic twin-chime */
export function playPowerupCollectSound() {
  if (isAudioMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  [
    { freq: 587.33, time: 0 },
    { freq: 880.0, time: 0.07 },
    { freq: 1174.66, time: 0.14 },
  ].forEach(({ freq, time }) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + time);

    gain.gain.setValueAtTime(0.001, now + time);
    gain.gain.linearRampToValueAtTime(0.18, now + time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + time + 0.16);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now + time);
    osc.stop(now + time + 0.17);
  });
}

/** Laser Cannon Shot: sci-fi pulse blast */
export function playLaserShotSound() {
  if (isAudioMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(950, now);
  osc.frequency.exponentialRampToValueAtTime(220, now + 0.08);

  gain.gain.setValueAtTime(0.15, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
  gain.gain.linearRampToValueAtTime(0, now + 0.085);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.onended = () => {
    try {
      osc.disconnect();
      gain.disconnect();
    } catch {
      /* noop */
    }
  };

  osc.start(now);
  osc.stop(now + 0.085);
}

/** Life Lost: melancholic descending pitch */
export function playLifeLostSound() {
  if (isAudioMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(320, now);
  osc.frequency.exponentialRampToValueAtTime(80, now + 0.35);

  gain.gain.setValueAtTime(0.2, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
  gain.gain.linearRampToValueAtTime(0, now + 0.36);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + 0.36);
}

/** Level Complete Fanfare */
export function playLevelCompleteSound() {
  if (isAudioMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes = [
    { freq: 440.0, time: 0 },
    { freq: 554.37, time: 0.1 },
    { freq: 659.25, time: 0.2 },
    { freq: 880.0, time: 0.32 },
  ];

  notes.forEach(({ freq, time }) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now + time);

    gain.gain.setValueAtTime(0.001, now + time);
    gain.gain.linearRampToValueAtTime(0.2, now + time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + time + 0.28);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now + time);
    osc.stop(now + time + 0.29);
  });
}

/** Game Over Sound */
export function playGameOverSound() {
  if (isAudioMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes = [
    { freq: 392.0, time: 0 },
    { freq: 349.23, time: 0.16 },
    { freq: 311.13, time: 0.32 },
    { freq: 261.63, time: 0.5 },
  ];

  notes.forEach(({ freq, time }) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, now + time);

    gain.gain.setValueAtTime(0.18, now + time);
    gain.gain.exponentialRampToValueAtTime(0.001, now + time + 0.3);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now + time);
    osc.stop(now + time + 0.31);
  });
}

/** Start Game Sound: energetic arpeggio */
export function playStartGameSound() {
  if (isAudioMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99, 1046.5];

  notes.forEach((freq, idx) => {
    const time = idx * 0.07;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + time);

    gain.gain.setValueAtTime(0.001, now + time);
    gain.gain.linearRampToValueAtTime(0.18, now + time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + time + 0.15);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now + time);
    osc.stop(now + time + 0.16);
  });
}
