"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CoinIcon, NoticeIcon } from "./icons";

export interface Toast {
  id: string;
  kind: string;
  title: string;
  detail?: string | null;
  coins?: number;
  xp?: number;
}

let audioCtx: AudioContext | null = null;

/** Soft two-note chime for achievements and level-ups (Web Audio, no files). */
function chime(high: boolean) {
  try {
    if (localStorage.getItem("gp-rewards-sound") === "off") return;
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    audioCtx = audioCtx ?? new Ctx();
    const ctx = audioCtx;
    if (ctx.state === "suspended") void ctx.resume();
    const notes = high ? [784, 1175] : [659, 988];
    notes.forEach((f, i) => {
      const t = ctx.currentTime + i * 0.11;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = f;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.06, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.4);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
    });
  } catch {
    // Audio is optional
  }
}

function ToastItem({ toast, onDismiss }: { toast: Toast; onDismiss: (id: string) => void }) {
  const played = useRef(false);
  useEffect(() => {
    const t = setTimeout(() => onDismiss(toast.id), 5200);
    if (!played.current && (toast.kind === "achievement" || toast.kind === "level" || toast.kind === "trophy")) {
      played.current = true;
      chime(toast.kind !== "achievement");
    }
    return () => clearTimeout(t);
  }, [toast, onDismiss]);

  return (
    <div className="pointer-events-auto flex w-full items-start gap-3 rounded-2xl border border-border bg-surface/95 p-3.5 shadow-surface-lg backdrop-blur webkit:backdrop-blur-none">
      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border text-accent">
        <NoticeIcon kind={toast.kind} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-foreground-muted">
          {toast.kind === "achievement" ? "Achievement unlocked" : toast.kind === "level" ? "Level up" : toast.kind === "quest" ? "Quests" : toast.kind === "checkin" ? "Check-in" : toast.kind === "event" ? "Event" : toast.kind === "trophy" ? "Leaderboard" : toast.kind === "season" ? "Season pass" : "Rewards"}
        </p>
        <p className="truncate text-sm font-semibold text-foreground">{toast.title}</p>
        {toast.detail && <p className="mt-0.5 line-clamp-2 text-xs text-foreground-secondary">{toast.detail}</p>}
        {(toast.coins || toast.xp) ? (
          <p className="mt-1.5 flex items-center gap-3 font-mono text-xs tabular-nums text-foreground-secondary">
            {toast.coins ? (
              <span className="inline-flex items-center gap-1 text-amber-200/90">
                <CoinIcon size={12} /> +{toast.coins}
              </span>
            ) : null}
            {toast.xp ? <span>+{toast.xp} XP</span> : null}
          </p>
        ) : null}
      </div>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss notification"
        className="-mr-1 -mt-1 flex h-8 w-8 items-center justify-center rounded-full text-foreground-muted hover:text-foreground"
      >
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M18 6 6 18M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}

export function ToastStack({ toasts, onDismiss }: { toasts: Toast[]; onDismiss: (id: string) => void }) {
  const reduce = useReducedMotion();
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-3 bottom-3 z-[90] flex flex-col items-end gap-2 sm:inset-x-auto sm:right-4 sm:top-20 sm:bottom-auto sm:w-[22rem]"
    >
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout={!reduce}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, x: 24 }}
            transition={{ duration: reduce ? 0.01 : 0.2 }}
            className="w-full"
          >
            <ToastItem toast={t} onDismiss={onDismiss} />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
