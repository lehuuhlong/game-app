"use client";

import { useCallback, useSyncExternalStore } from "react";

const MUTE_STORAGE_KEY = "game-portal-audio-muted";
const MUTE_EVENT = "arcadeAudioMuteChanged";

let sharedAudioCtx: AudioContext | null = null;
let memoryMuted = false;

function readMuted(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(MUTE_STORAGE_KEY) === "true";
  } catch {
    return memoryMuted;
  }
}

function writeMuted(next: boolean) {
  memoryMuted = next;
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(MUTE_STORAGE_KEY, next ? "true" : "false");
  } catch {
    // Ignore storage quota or private-mode errors
  }
  window.dispatchEvent(new CustomEvent(MUTE_EVENT));
}

function subscribeMute(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === MUTE_STORAGE_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(MUTE_EVENT, listener);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(MUTE_EVENT, listener);
  };
}

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!sharedAudioCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (AudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
  }
  if (sharedAudioCtx && sharedAudioCtx.state === "suspended") {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function playTone(
  startFreq: number,
  endFreq: number,
  durationSec: number,
  type: OscillatorType,
  peakGain: number,
  delaySec = 0,
) {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    if (endFreq !== startFreq) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, endFreq),
        now + durationSec,
      );
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + durationSec + 0.01);
  } catch {
    // Ignore audio context failures
  }
}

export interface ArcadeAudio {
  muted: boolean;
  setMuted: (next: boolean) => void;
  toggleMute: () => void;
  playClick: () => void;
  playScore: () => void;
  playSuccess: () => void;
  playError: () => void;
  playStep: () => void;
  playOver: () => void;
}

/**
 * Zero-asset Web Audio synthesizer with shared `localStorage`-persisted mute state.
 */
export function useArcadeAudio(): ArcadeAudio {
  const muted = useSyncExternalStore(subscribeMute, readMuted, () => false);

  const setMuted = useCallback((next: boolean) => {
    writeMuted(next);
  }, []);

  const toggleMute = useCallback(() => {
    writeMuted(!readMuted());
  }, []);

  const playClick = useCallback(() => {
    if (readMuted()) return;
    playTone(540, 320, 0.04, "sine", 0.08);
  }, []);

  const playStep = useCallback(() => {
    if (readMuted()) return;
    playTone(340, 220, 0.05, "sine", 0.09);
  }, []);

  const playScore = useCallback(() => {
    if (readMuted()) return;
    playTone(587, 880, 0.11, "triangle", 0.12);
  }, []);

  const playSuccess = useCallback(() => {
    if (readMuted()) return;
    playTone(523.25, 523.25, 0.09, "sine", 0.11, 0);
    playTone(659.25, 659.25, 0.09, "sine", 0.11, 0.07);
    playTone(783.99, 1046.5, 0.16, "triangle", 0.12, 0.14);
  }, []);

  const playError = useCallback(() => {
    if (readMuted()) return;
    playTone(200, 140, 0.09, "triangle", 0.12, 0);
    playTone(150, 105, 0.12, "triangle", 0.12, 0.08);
  }, []);

  const playOver = useCallback(() => {
    if (readMuted()) return;
    playTone(392, 349.23, 0.11, "triangle", 0.11, 0);
    playTone(329.63, 293.66, 0.12, "triangle", 0.11, 0.1);
    playTone(261.63, 196, 0.22, "sine", 0.12, 0.21);
  }, []);

  return {
    muted,
    setMuted,
    toggleMute,
    playClick,
    playScore,
    playSuccess,
    playError,
    playStep,
    playOver,
  };
}
