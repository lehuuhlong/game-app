/**
 * Web Audio API synthesizer for Cyber Space Invaders.
 * Studio-grade retro arcade audio with dynamics compression and voice limiting.
 */

let audioCtx: AudioContext | null = null;
let masterCompressor: DynamicsCompressorNode | null = null;
let activeVoices = 0;
const MAX_VOICES = 16;
let activeShootVoices = 0;
const MAX_SHOOT_VOICES = 2;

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

export interface AutoShootOptions {
  isRapid?: boolean;
  isTriple?: boolean;
}

export function playAutoShoot(isMuted: boolean, options: AutoShootOptions = {}): void {
  if (isMuted || activeShootVoices >= MAX_SHOOT_VOICES || activeVoices >= MAX_VOICES) return;
  try {
    const ctx = getAudioContext();
    const dest = getMasterDestination();
    const now = ctx.currentTime;

    activeShootVoices++;
    activeVoices++;

    const isRapid = !!options.isRapid;
    const isTriple = !!options.isTriple;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = isTriple ? 'triangle' : 'sawtooth';
    const startFreq = isTriple ? 1160 : isRapid ? 1080 : 940;
    const endFreq = isTriple ? 360 : isRapid ? 280 : 220;
    const duration = isRapid ? 0.042 : 0.052;
    const targetGain = isTriple ? 0.085 : isRapid ? 0.080 : 0.065;

    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);

    // Micro-ramped envelope: 2ms linear attack eliminates DC step click
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(targetGain, now + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(dest);

    osc.start(now);
    osc.stop(now + duration + 0.005);

    osc.onended = () => {
      activeShootVoices = Math.max(0, activeShootVoices - 1);
      activeVoices = Math.max(0, activeVoices - 1);
      osc.disconnect();
      gain.disconnect();
    };
  } catch {}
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

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.002);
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

      gain.gain.setValueAtTime(0.0001, now + idx * 0.012);
      gain.gain.linearRampToValueAtTime(0.11, now + idx * 0.012 + 0.002);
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

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.002);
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
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.28, now + 0.002);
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

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.35, now + 0.002);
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

      gain.gain.setValueAtTime(0.0001, now + idx * 0.045);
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

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.45, now + 0.003);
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

      gain.gain.setValueAtTime(0.0001, now + idx * 0.075);
      gain.gain.linearRampToValueAtTime(0.12, now + idx * 0.075 + 0.003);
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

      gain.gain.setValueAtTime(0.0001, now + idx * 0.15);
      gain.gain.linearRampToValueAtTime(0.18, now + idx * 0.15 + 0.003);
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

/**
 * Warning siren when dive squadron or boss attacks launch.
 * Zero DC click linear ramp attack and dynamic frequency warble.
 */
export function playSwoopAlarm(isMuted: boolean): void {
  if (isMuted || activeVoices >= MAX_VOICES) return;
  try {
    const ctx = getAudioContext();
    const dest = getMasterDestination();
    const now = ctx.currentTime;

    activeVoices++;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.linearRampToValueAtTime(980, now + 0.08);
    osc.frequency.linearRampToValueAtTime(520, now + 0.18);
    osc.frequency.linearRampToValueAtTime(840, now + 0.26);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

    osc.connect(gain);
    gain.connect(dest);

    osc.start(now);
    osc.stop(now + 0.29);

    osc.onended = () => {
      activeVoices = Math.max(0, activeVoices - 1);
      osc.disconnect();
      gain.disconnect();
    };
  } catch {}
}

/**
 * Classic high-pitched oscillating saucer siren when Mystery UFO appears.
 */
export function playUfoSiren(isMuted: boolean): void {
  if (isMuted || activeVoices >= MAX_VOICES) return;
  try {
    const ctx = getAudioContext();
    const dest = getMasterDestination();
    const now = ctx.currentTime;

    activeVoices++;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(820, now);
    osc.frequency.linearRampToValueAtTime(1180, now + 0.12);
    osc.frequency.linearRampToValueAtTime(740, now + 0.24);
    osc.frequency.linearRampToValueAtTime(1100, now + 0.36);
    osc.frequency.linearRampToValueAtTime(800, now + 0.48);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);

    osc.connect(gain);
    gain.connect(dest);

    osc.start(now);
    osc.stop(now + 0.51);

    osc.onended = () => {
      activeVoices = Math.max(0, activeVoices - 1);
      osc.disconnect();
      gain.disconnect();
    };
  } catch {}
}

/**
 * Crunchy noise/filter synthesizer for rock shattering.
 * Filtered white noise with exponential decay + resonant sub-bass thump.
 */
export function playAsteroidBreak(isMuted: boolean): void {
  if (isMuted || activeVoices >= MAX_VOICES) return;
  try {
    const ctx = getAudioContext();
    const dest = getMasterDestination();
    const now = ctx.currentTime;

    activeVoices++;
    const bufferSize = Math.floor(ctx.sampleRate * 0.18);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.045));
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(220, now + 0.18);
    filter.Q.setValueAtTime(3.0, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    noise.start(now);
    noise.stop(now + 0.19);

    noise.onended = () => {
      activeVoices = Math.max(0, activeVoices - 1);
      noise.disconnect();
      filter.disconnect();
      gain.disconnect();
    };

    // Sub-bass resonant crunch thump
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'triangle';
    subOsc.frequency.setValueAtTime(130, now);
    subOsc.frequency.exponentialRampToValueAtTime(42, now + 0.15);

    subGain.gain.setValueAtTime(0.0001, now);
    subGain.gain.linearRampToValueAtTime(0.22, now + 0.003);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);

    subOsc.connect(subGain);
    subGain.connect(dest);

    subOsc.start(now);
    subOsc.stop(now + 0.16);

    subOsc.onended = () => {
      subOsc.disconnect();
      subGain.disconnect();
    };
  } catch {}
}

/**
 * Deep oscillating klaxon/siren for boss phase shifts.
 * Frequency modulated menacing horn with zero DC click.
 */
export function playBossSiren(isMuted: boolean): void {
  if (isMuted || activeVoices >= MAX_VOICES) return;
  try {
    const ctx = getAudioContext();
    const dest = getMasterDestination();
    const now = ctx.currentTime;

    activeVoices++;
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(240, now);

    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(6, now);
    lfoGain.gain.setValueAtTime(70, now);

    lfo.connect(osc.frequency);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.03);
    gain.gain.setValueAtTime(0.22, now + 0.55);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.75);

    osc.connect(gain);
    gain.connect(dest);

    lfo.start(now);
    osc.start(now);
    lfo.stop(now + 0.76);
    osc.stop(now + 0.76);

    osc.onended = () => {
      activeVoices = Math.max(0, activeVoices - 1);
      lfo.disconnect();
      lfoGain.disconnect();
      osc.disconnect();
      gain.disconnect();
    };
  } catch {}
}

/**
 * Multi-stage cascading explosions and sub-bass boom for Dreadnought defeat.
 */
export function playBossDefeat(isMuted: boolean): void {
  if (isMuted) return;
  try {
    const ctx = getAudioContext();
    const dest = getMasterDestination();
    const now = ctx.currentTime;

    // 1. Cascading explosion bursts (3 staggered noise thuds)
    [0, 0.18, 0.38].forEach((offset, idx) => {
      const bufferSize = Math.floor(ctx.sampleRate * 0.45);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);

      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.12));
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(950 - idx * 150, now + offset);
      filter.frequency.exponentialRampToValueAtTime(45, now + offset + 0.42);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.linearRampToValueAtTime(0.28, now + offset + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.45);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(dest);

      noise.start(now + offset);
      noise.stop(now + offset + 0.46);

      noise.onended = () => {
        noise.disconnect();
        filter.disconnect();
        gain.disconnect();
      };
    });

    // 2. Sub-bass resonant climax boom
    const boomOsc = ctx.createOscillator();
    const boomGain = ctx.createGain();

    boomOsc.type = 'sine';
    boomOsc.frequency.setValueAtTime(95, now + 0.25);
    boomOsc.frequency.exponentialRampToValueAtTime(28, now + 1.15);

    boomGain.gain.setValueAtTime(0.0001, now + 0.25);
    boomGain.gain.linearRampToValueAtTime(0.40, now + 0.28);
    boomGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.25);

    boomOsc.connect(boomGain);
    boomGain.connect(dest);

    boomOsc.start(now + 0.25);
    boomOsc.stop(now + 1.28);

    boomOsc.onended = () => {
      boomOsc.disconnect();
      boomGain.disconnect();
    };
  } catch {}
}

/**
 * Piercing Hyper Plasma Laser ignition + sustained energy hum.
 */
export function playHyperLaser(isMuted: boolean): void {
  if (isMuted) return;
  try {
    const ctx = getAudioContext();
    const dest = getMasterDestination();
    const now = ctx.currentTime;

    // 1. Ignition sweep
    const sweepOsc = ctx.createOscillator();
    const sweepGain = ctx.createGain();
    sweepOsc.type = 'sawtooth';
    sweepOsc.frequency.setValueAtTime(180, now);
    sweepOsc.frequency.exponentialRampToValueAtTime(1240, now + 0.14);
    sweepOsc.frequency.exponentialRampToValueAtTime(420, now + 0.45);

    sweepGain.gain.setValueAtTime(0.0001, now);
    sweepGain.gain.linearRampToValueAtTime(0.24, now + 0.015);
    sweepGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);

    sweepOsc.connect(sweepGain);
    sweepGain.connect(dest);
    sweepOsc.start(now);
    sweepOsc.stop(now + 0.5);

    sweepOsc.onended = () => {
      sweepOsc.disconnect();
      sweepGain.disconnect();
    };

    // 2. Sustained plasma beam hum (2.8s fade)
    const beamOsc = ctx.createOscillator();
    const beamFilter = ctx.createBiquadFilter();
    const beamGain = ctx.createGain();

    beamOsc.type = 'triangle';
    beamOsc.frequency.setValueAtTime(145, now + 0.04);
    beamOsc.frequency.linearRampToValueAtTime(165, now + 1.5);
    beamOsc.frequency.linearRampToValueAtTime(110, now + 2.95);

    beamFilter.type = 'bandpass';
    beamFilter.frequency.setValueAtTime(680, now);
    beamFilter.Q.setValueAtTime(2.5, now);

    beamGain.gain.setValueAtTime(0.0001, now + 0.04);
    beamGain.gain.linearRampToValueAtTime(0.16, now + 0.12);
    beamGain.gain.setValueAtTime(0.14, now + 2.5);
    beamGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.98);

    beamOsc.connect(beamFilter);
    beamFilter.connect(beamGain);
    beamGain.connect(dest);

    beamOsc.start(now + 0.04);
    beamOsc.stop(now + 3.0);

    beamOsc.onended = () => {
      beamOsc.disconnect();
      beamFilter.disconnect();
      beamGain.disconnect();
    };
  } catch {}
}

/**
 * Triumphant arcade victory fanfare on Level 50 campaign completion.
 */
export function playVictory(isMuted: boolean): void {
  if (isMuted) return;
  try {
    const ctx = getAudioContext();
    const dest = getMasterDestination();
    const now = ctx.currentTime;

    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5]; // C5, E5, G5, B5, C6
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const startAt = now + idx * 0.095;
      const dur = idx === notes.length - 1 ? 0.45 : 0.2;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, startAt);

      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.linearRampToValueAtTime(0.2, startAt + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);

      osc.connect(gain);
      gain.connect(dest);

      osc.start(startAt);
      osc.stop(startAt + dur + 0.02);

      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
    });
  } catch {}
}

/**
 * Subtle twin homing-missile launch chirp (micro-ramped, voice-capped).
 */
export function playMissileLaunch(isMuted: boolean): void {
  if (isMuted || activeVoices >= MAX_VOICES) return;
  try {
    const ctx = getAudioContext();
    const dest = getMasterDestination();
    const now = ctx.currentTime;

    activeVoices++;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.09);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.006);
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

/**
 * Boss heavy skill charge sound (pitch ramp upward with slight distortion).
 */
export function playBossCharge(isMuted: boolean): void {
  if (isMuted || activeVoices >= MAX_VOICES) return;
  try {
    const ctx = getAudioContext();
    const dest = getMasterDestination();
    const now = ctx.currentTime;

    activeVoices++;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(540, now + 0.38);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

    osc.connect(gain);
    gain.connect(dest);

    osc.start(now);
    osc.stop(now + 0.43);

    osc.onended = () => {
      activeVoices = Math.max(0, activeVoices - 1);
      osc.disconnect();
      gain.disconnect();
    };
  } catch {}
}

/**
 * Boss mega-beam laser burst sound.
 */
export function playBossLaser(isMuted: boolean): void {
  if (isMuted || activeVoices >= MAX_VOICES) return;
  try {
    const ctx = getAudioContext();
    const dest = getMasterDestination();
    const now = ctx.currentTime;

    activeVoices++;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(80, now + 0.45);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);

    osc.connect(gain);
    gain.connect(dest);

    osc.start(now);
    osc.stop(now + 0.5);

    osc.onended = () => {
      activeVoices = Math.max(0, activeVoices - 1);
      osc.disconnect();
      gain.disconnect();
    };
  } catch {}
}

/**
 * Boss quantum phase-shift blink / teleport sound.
 */
export function playBossTeleport(isMuted: boolean): void {
  if (isMuted || activeVoices >= MAX_VOICES) return;
  try {
    const ctx = getAudioContext();
    const dest = getMasterDestination();
    const now = ctx.currentTime;

    activeVoices++;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.16);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.1, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

    osc.connect(gain);
    gain.connect(dest);

    osc.start(now);
    osc.stop(now + 0.19);

    osc.onended = () => {
      activeVoices = Math.max(0, activeVoices - 1);
      osc.disconnect();
      gain.disconnect();
    };
  } catch {}
}

/**
 * Boss shield deflection metallic clank.
 */
export function playBossShieldHit(isMuted: boolean): void {
  if (isMuted || activeVoices >= MAX_VOICES) return;
  try {
    const ctx = getAudioContext();
    const dest = getMasterDestination();
    const now = ctx.currentTime;

    activeVoices++;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(580, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.06);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);

    osc.connect(gain);
    gain.connect(dest);

    osc.start(now);
    osc.stop(now + 0.08);

    osc.onended = () => {
      activeVoices = Math.max(0, activeVoices - 1);
      osc.disconnect();
      gain.disconnect();
    };
  } catch {}
}
