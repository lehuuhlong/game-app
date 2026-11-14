/**
 * Pure Web Audio API Sound Synthesizer for Neon Drift.
 * Zero external MP3/WAV audio files or network requests.
 * Fully compliant with browser autoplay policies and memory safety.
 */

let audioCtx: AudioContext | null = null;
let isMuted: boolean | null = null;

// Persistent engine sound nodes
let engineOsc: OscillatorNode | null = null;
let engineFilter: BiquadFilterNode | null = null;
let engineGain: GainNode | null = null;

// Persistent drift screech noise nodes
let driftNoiseNode: AudioBufferSourceNode | null = null;
let driftFilter: BiquadFilterNode | null = null;
let driftGain: GainNode | null = null;
let noiseBuffer: AudioBuffer | null = null;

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
      /* Safe browser autoplay policy ignore */
    });
  }
  return audioCtx;
}

export function setMuted(muted: boolean) {
  isMuted = muted;
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem('neondrift-sound-muted', muted ? 'true' : 'false');
    } catch {
      /* noop */
    }
  }

  // Silence continuous nodes if muted
  if (muted) {
    if (engineGain && audioCtx) {
      engineGain.gain.setValueAtTime(0, audioCtx.currentTime);
    }
    if (driftGain && audioCtx) {
      driftGain.gain.setValueAtTime(0, audioCtx.currentTime);
    }
  }
}

export function getMuted(): boolean {
  if (typeof window !== 'undefined') {
    try {
      const stored = localStorage.getItem('neondrift-sound-muted');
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

/** Generate a 2-second looped white noise buffer for tire screech */
function getWhiteNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer) return noiseBuffer;
  const bufferSize = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buffer;
  return buffer;
}

/** Initialize continuous audio loops (engine & drift) on first user interaction */
export function initContinuousAudio() {
  if (typeof window === 'undefined') return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  // 1. Engine Oscillator
  if (!engineOsc) {
    try {
      engineOsc = ctx.createOscillator();
      engineFilter = ctx.createBiquadFilter();
      engineGain = ctx.createGain();

      engineOsc.type = 'sawtooth';
      engineOsc.frequency.setValueAtTime(55, now);

      engineFilter.type = 'lowpass';
      engineFilter.frequency.setValueAtTime(320, now);
      engineFilter.Q.setValueAtTime(2.5, now);

      engineGain.gain.setValueAtTime(0.001, now);

      engineOsc.connect(engineFilter);
      engineFilter.connect(engineGain);
      engineGain.connect(ctx.destination);

      engineOsc.start();
    } catch {
      /* ignore */
    }
  }

  // 2. Drift Screech Noise
  if (!driftNoiseNode) {
    try {
      const buffer = getWhiteNoiseBuffer(ctx);
      driftNoiseNode = ctx.createBufferSource();
      driftNoiseNode.buffer = buffer;
      driftNoiseNode.loop = true;

      driftFilter = ctx.createBiquadFilter();
      driftFilter.type = 'bandpass';
      driftFilter.frequency.setValueAtTime(1150, now);
      driftFilter.Q.setValueAtTime(3.8, now);

      driftGain = ctx.createGain();
      driftGain.gain.setValueAtTime(0, now);

      driftNoiseNode.connect(driftFilter);
      driftFilter.connect(driftGain);
      driftGain.connect(ctx.destination);

      driftNoiseNode.start();
    } catch {
      /* ignore */
    }
  }
}

/** Update engine sound pitch & volume according to vehicle speed and throttle */
export function updateEngineSound(speedRatio: number, isThrottle: boolean) {
  if (isAudioMuted() || !audioCtx || !engineOsc || !engineFilter || !engineGain) return;

  const now = audioCtx.currentTime;
  const clampedSpeed = Math.max(0, Math.min(1, speedRatio));

  // Frequency range: 50Hz (idle) to 270Hz (top speed)
  const targetFreq = 50 + clampedSpeed * 220;
  engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.04);

  // Filter cutoff opens with speed and throttle
  const targetFilterFreq = isThrottle ? 450 + clampedSpeed * 1200 : 250 + clampedSpeed * 400;
  engineFilter.frequency.setTargetAtTime(targetFilterFreq, now, 0.05);

  // Volume
  const targetVol = 0.04 + clampedSpeed * 0.12;
  engineGain.gain.setTargetAtTime(targetVol, now, 0.04);
}

/** Update drift tire screech volume and bandpass filter */
export function updateDriftSound(isDrifting: boolean, slipRatio: number) {
  if (isAudioMuted() || !audioCtx || !driftGain || !driftFilter) return;

  const now = audioCtx.currentTime;
  if (!isDrifting || slipRatio < 0.1) {
    driftGain.gain.setTargetAtTime(0, now, 0.05);
  } else {
    const clampedSlip = Math.max(0, Math.min(1, slipRatio));
    const targetVol = 0.08 + clampedSlip * 0.16;
    driftGain.gain.setTargetAtTime(targetVol, now, 0.03);

    // Modulate pitch around 900 - 1500 Hz based on slip intensity
    const centerFreq = 950 + clampedSlip * 500;
    driftFilter.frequency.setTargetAtTime(centerFreq, now, 0.04);
  }
}

/** Stop continuous audio loops when paused or game ends */
export function pauseContinuousAudio() {
  if (!audioCtx) return;
  const now = audioCtx.currentTime;
  if (engineGain) {
    engineGain.gain.setTargetAtTime(0, now, 0.04);
  }
  if (driftGain) {
    driftGain.gain.setTargetAtTime(0, now, 0.04);
  }
}

/** Stop and dispose all Web Audio nodes on unmount */
export function stopAllAudio() {
  pauseContinuousAudio();
  if (engineOsc) {
    try {
      engineOsc.stop();
      engineOsc.disconnect();
    } catch {
      /* noop */
    }
    engineOsc = null;
    engineFilter = null;
    engineGain = null;
  }
  if (driftNoiseNode) {
    try {
      driftNoiseNode.stop();
      driftNoiseNode.disconnect();
    } catch {
      /* noop */
    }
    driftNoiseNode = null;
    driftFilter = null;
    driftGain = null;
  }
}

/** Barrier Collision Impact: deep pitch drop thud + short noise burst */
export function playCrashSound() {
  if (isAudioMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(110, now);
  osc.frequency.exponentialRampToValueAtTime(32, now + 0.15);

  gain.gain.setValueAtTime(0.28, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
  gain.gain.linearRampToValueAtTime(0, now + 0.17);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + 0.17);
}

/** Checkpoint crossed chime: clean dual harmonic high sine */
export function playCheckpointSound() {
  if (isAudioMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  [587.33, 1174.66].forEach((freq) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    gain.gain.linearRampToValueAtTime(0, now + 0.13);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.13);
  });
}

/** Countdown beep: 440Hz for "3, 2, 1" and 880Hz for "GO!" */
export function playCountdownPip(isGo = false) {
  if (isAudioMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  const freq = isGo ? 880 : 440;
  const duration = isGo ? 0.35 : 0.15;

  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.18, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  gain.gain.linearRampToValueAtTime(0, now + duration + 0.01);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.01);
}

/** New Personal Best Fanfare: 4-note ascending chord arpeggio */
export function playPersonalBestFanfare() {
  if (isAudioMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6

  notes.forEach((freq, idx) => {
    const noteStart = now + idx * 0.09;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, noteStart);

    gain.gain.setValueAtTime(0.001, noteStart);
    gain.gain.linearRampToValueAtTime(0.16, noteStart + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, noteStart + 0.28);
    gain.gain.linearRampToValueAtTime(0, noteStart + 0.3);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(noteStart);
    osc.stop(noteStart + 0.3);
  });
}
