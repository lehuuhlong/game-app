"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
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

/** How long a toast stays up; hovering or focusing it pauses the clock. */
const TOAST_MS = 5200;
/** At most this many toasts on screen; the rest wait their turn. */
const MAX_VISIBLE = 3;
/** Gap between toasts revealed from one burst, so they arrive one after another. */
const REVEAL_GAP_MS = 420;
/** After a toast leaves, wait for the stack to slide up before the next one enters. */
const SETTLE_MS = 320;

const EASE_OUT = [0.22, 1, 0.36, 1] as const;
const EASE_IN = [0.4, 0, 1, 1] as const;

function kindLabel(kind: string): string {
  switch (kind) {
    case "achievement":
      return "Achievement unlocked";
    case "level":
      return "Level up";
    case "quest":
      return "Quests";
    case "checkin":
      return "Check-in";
    case "event":
      return "Event";
    case "trophy":
      return "Leaderboard";
    case "season":
      return "Season pass";
    case "friends":
      return "Friends";
    default:
      return "Rewards";
  }
}

/** The sticky-note color each kind of notice is written on. */
const KIND_NOTE: Record<string, string> = {
  achievement: "var(--sticky)",
  level: "var(--sticky-green)",
  quest: "var(--sticky-blue)",
  checkin: "var(--sticky-peach)",
  event: "var(--sticky-lilac)",
  trophy: "var(--sticky)",
  season: "var(--sticky-lilac)",
  friends: "var(--sticky-blue)",
};

/** A small tilt that stays the same for a toast, so a stack of them looks stuck on by hand. */
function noteTilt(id: string): string {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return `${[-1.2, 0.7, -0.5, 1][Math.abs(h) % 4]}deg`;
}

function ToastItem({ toast, onDismiss }: { toast: Toast; onDismiss: (id: string) => void }) {
  const played = useRef(false);
  const [paused, setPaused] = useState(false);
  const remaining = useRef(TOAST_MS);

  useEffect(() => {
    if (!played.current && (toast.kind === "achievement" || toast.kind === "level" || toast.kind === "trophy")) {
      played.current = true;
      chime(toast.kind !== "achievement");
    }
  }, [toast.kind]);

  // The clock only runs while the toast is not hovered or focused.
  useEffect(() => {
    if (paused) return;
    const startedAt = Date.now();
    const t = setTimeout(() => onDismiss(toast.id), remaining.current);
    return () => {
      clearTimeout(t);
      remaining.current = Math.max(600, remaining.current - (Date.now() - startedAt));
    };
  }, [paused, toast.id, onDismiss]);

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="sticky-note taped pointer-events-auto relative flex w-full items-start gap-3 px-4 pb-3.5 pt-5 [--tape-w:56px]"
      style={{ "--note-color": KIND_NOTE[toast.kind] ?? "var(--sticky)", "--note-rot": noteTilt(toast.id) } as CSSProperties}
    >
      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-[1.5px] border-accent bg-paper text-accent">
        <NoticeIcon kind={toast.kind} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-hand text-[13px] font-bold uppercase tracking-[0.12em] text-pen">{kindLabel(toast.kind)}</p>
        <p className="truncate font-hand text-[17px] font-bold leading-snug">{toast.title}</p>
        {toast.detail && <p className="mt-0.5 line-clamp-2 text-xs text-[#5b5230]">{toast.detail}</p>}
        {(toast.coins || toast.xp) ? (
          <p className="mt-1.5 flex items-center gap-3 font-mono text-xs font-bold tabular-nums text-[#5b5230]">
            {toast.coins ? (
              <span className="inline-flex items-center gap-1">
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
        className="-mr-2 -mt-2 flex h-8 w-8 items-center justify-center rounded-full text-[#5b5230] transition-colors hover:bg-pen-light hover:text-pen focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
      >
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M18 6 6 18M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}

/**
 * Reward toasts, top-right on desktop and bottom on phones. A burst is revealed one toast at a
 * time (REVEAL_GAP_MS apart, at most MAX_VISIBLE at once); each slides in from the right, slides
 * back out when it ends, and the toasts below glide up into its place.
 */
export function ToastStack({ toasts, onDismiss }: { toasts: Toast[]; onDismiss: (id: string) => void }) {
  const reduce = useReducedMotion();
  const [revealed, setRevealed] = useState<string[]>([]);
  const lastReveal = useRef(0);
  const lastDismiss = useRef(0);

  const visible = toasts.filter((t) => revealed.includes(t.id));
  const waiting = toasts.find((t) => !revealed.includes(t.id));
  const nextId = waiting && visible.length < MAX_VISIBLE ? waiting.id : null;

  // A toast that leaves also restarts the gap, so a waiting one enters after the stack has slid up.
  const dismiss = useCallback(
    (id: string) => {
      lastDismiss.current = Date.now();
      onDismiss(id);
    },
    [onDismiss],
  );

  // Reveal the next waiting toast once the previous one has had its moment.
  useEffect(() => {
    if (!nextId) return;
    const delay = Math.max(0, lastReveal.current + REVEAL_GAP_MS - Date.now(), lastDismiss.current + SETTLE_MS - Date.now());
    const t = setTimeout(() => {
      lastReveal.current = Date.now();
      setRevealed((ids) => [...ids.filter((id) => toasts.some((x) => x.id === id)), nextId]);
    }, delay);
    return () => clearTimeout(t);
  }, [nextId, toasts]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-3 bottom-3 z-[90] flex flex-col items-end gap-4 sm:inset-x-auto sm:right-4 sm:top-20 sm:bottom-auto sm:w-[22rem]"
    >
      <AnimatePresence initial={false} mode="popLayout">
        {visible.map((t) => (
          <motion.div
            key={t.id}
            layout={reduce ? false : "position"}
            initial={reduce ? { opacity: 0 } : { opacity: 0, x: 48, scale: 0.97 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            // Leaving uses a quicker ease-in so the toast clears out cleanly
            exit={reduce ? { opacity: 0 } : { opacity: 0, x: 64, scale: 0.97, transition: { duration: 0.26, ease: EASE_IN } }}
            transition={
              reduce
                ? { duration: 0.01 }
                : {
                    x: { type: "spring", stiffness: 380, damping: 34, mass: 0.9 },
                    scale: { duration: 0.32, ease: EASE_OUT },
                    opacity: { duration: 0.24, ease: EASE_OUT },
                    layout: { type: "spring", stiffness: 420, damping: 38 },
                  }
            }
            className="w-full"
          >
            <ToastItem toast={t} onDismiss={dismiss} />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
