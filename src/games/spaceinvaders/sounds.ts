/**
 * Web Audio API synthesizer for Cyber Space Invaders.
 * Studio-grade retro arcade audio with dynamics compression and voice limiting.
 */

let audioCtx: AudioContext | null = null;
let masterCompressor: DynamicsCompressorNode | null = null;
let activeVoices = 0;
const MAX_VOICES = 16;

function getAudioContext(): AudioContext {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    audioCtx = new AudioContextClass();
    
    // Add dynamics compressor to master bus to prevent clipping/distortion
    masterCompressor = audioCtx.createDynamicsCompressor();
    masterCompressor.threshold.setValueAtTime(-18, audioCtx.currentTime);
    masterCompressor.knee.setValueAtTime(12, audioCtx.currentTime);
    masterCompressor.ratio.setValueAtTime(6, audioCtx.currentTime);
    masterCompressor.attack.setValueAtTime(0.003, audioCtx.currentTime);
    masterCompressor.release.setValueAtTime(0.15, audioCtx.currentTime);
    masterCompressor.connect(audioCtx.destination);
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

function getMasterDestination(): AudioNode {
  const ctx = getAudioContext();
  return masterCompressor || ctx.destination;
}

export function playShoot(isMuted: boolean): void {
  if (isMuted || activeVoices >= MAX_VOICES) return;
  try {
    const ctx = getAudioContext();
    const dest = getMasterDestination();
    const now = ctx.currentTime;

    activeVoices++;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(960, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.11);

    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

    osc.connect(gain);
    gain.connect(dest);

    osc.start(now);
    osc.stop(now + 0.12);

    osc.onended = () => {
      activeVoices = Math.max(0, activeVoices - 1);
      osc.disconnect();
      gain.disconnect();
    };
  } catch {}
}

export function playTripleShoot(isMuted: boolean): void {
  if (isMuted || activeVoices >= MAX_VOICES - 2) return;
  try {
    const ctx = getAudioContext();
    const dest = getMasterDestination();
    const now = ctx.currentTime;

    [1200, 920, 680].forEach((freq, idx) => {
      activeVoices++;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.012);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.25, now + 0.13);

      gain.gain.setValueAtTime(0.11, now + idx * 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);

      osc.connect(gain);
      gain.connect(dest);

      osc.start(now + idx * 0.012);
      osc.stop(now + 0.14);

      osc.onended = () => {
        activeVoices = Math.max(0, activeVoices - 1);
        osc.disconnect();
        gain.disconnect();
      };
    });
  } catch {}
}

export function playEnemyHit(isMuted: boolean): void {
  if (isMuted || activeVoices >= MAX_VOICES) return;
  try {
    const ctx = getAudioContext();
    const dest = getMasterDestination();
    const now = ctx.currentTime;

    activeVoices++;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.04);

    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);

    osc.connect(gain);
    gain.connect(dest);

    osc.start(now);
    osc.stop(now + 0.05);

    osc.onended = () => {
      activeVoices = Math.max(0, activeVoices - 1);
      osc.disconnect();
      gain.disconnect();
    };
  } catch {}
}

export function playEnemyExplode(isMuted: boolean): void {
  if (isMuted || activeVoices >= MAX_VOICES) return;
  try {
    const ctx = getAudioContext();
    const dest = getMasterDestination();
    const now = ctx.currentTime;

    activeVoices++;
    const bufferSize = Math.floor(ctx.sampleRate * 0.22);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.065));
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1100, now);
    filter.frequency.exponentialRampToValueAtTime(90, now + 0.22);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    noise.start(now);
    noise.stop(now + 0.23);

    noise.onended = () => {
      activeVoices = Math.max(0, activeVoices - 1);
      noise.disconnect();
      filter.disconnect();
      gain.disconnect();
    };
  } catch {}
}

export function playPlayerHit(isMuted: boolean): void {
  if (isMuted) return;
  try {
    const ctx = getAudioContext();
    const dest = getMasterDestination();
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(35, now + 0.32);

    gain.gain.setValueAtTime(0.35, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);

    osc.connect(gain);
    gain.connect(dest);

    osc.start(now);
    osc.stop(now + 0.34);

    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
  } catch {}
}

export function playPowerup(isMuted: boolean): void {
  if (isMuted) return;
  try {
    const ctx = getAudioContext();
    const dest = getMasterDestination();
    const now = ctx.currentTime;

    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.045);

      gain.gain.setValueAtTime(0, now + idx * 0.045);
      gain.gain.linearRampToValueAtTime(0.18, now + idx * 0.045 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.045 + 0.14);

      osc.connect(gain);
      gain.connect(dest);

      osc.start(now + idx * 0.045);
      osc.stop(now + idx * 0.045 + 0.15);

      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
    });
  } catch {}
}

export function playEmpBomb(isMuted: boolean): void {
  if (isMuted) return;
  try {
    const ctx = getAudioContext();
    const dest = getMasterDestination();
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(25, now + 0.55);

    gain.gain.setValueAtTime(0.45, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);

    osc.connect(gain);
    gain.connect(dest);

    osc.start(now);
    osc.stop(now + 0.58);

    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
  } catch {}
}

export function playWaveClear(isMuted: boolean): void {
  if (isMuted) return;
  try {
    const ctx = getAudioContext();
    const dest = getMasterDestination();
    const now = ctx.currentTime;

    const notes = [440, 554.37, 659.25, 880]; // A4, C#5, E5, A5
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, now + idx * 0.075);

      gain.gain.setValueAtTime(0.12, now + idx * 0.075);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.075 + 0.18);

      osc.connect(gain);
      gain.connect(dest);

      osc.start(now + idx * 0.075);
      osc.stop(now + idx * 0.075 + 0.2);

      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
    });
  } catch {}
}

export function playGameOver(isMuted: boolean): void {
  if (isMuted) return;
  try {
    const ctx = getAudioContext();
    const dest = getMasterDestination();
    const now = ctx.currentTime;

    const notes = [440, 415.3, 392.0, 369.99]; // A4, G#4, G4, F#4
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + idx * 0.15);

      gain.gain.setValueAtTime(0.18, now + idx * 0.15);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.15 + 0.28);

      osc.connect(gain);
      gain.connect(dest);

      osc.start(now + idx * 0.15);
      osc.stop(now + idx * 0.15 + 0.3);

      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
    });
  } catch {}
}
