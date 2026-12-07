"use client";

/**
 * Shared building blocks for the /rewards page: a sticker book in the notebook. Cards are
 * index cards on the page, quests are sticky notes, progress is a marker stroke, and
 * finished things get the teacher's red stamp.
 */

import { useEffect, useState, type ReactNode } from "react";
import { CoinIcon } from "@/components/progress";
import { FOCUS, HEADING, LABEL as HAND_LABEL } from "@/components/wall/ui";

export const CARD = "sheet relative rounded-[6px]";
export const LABEL = `${HAND_LABEL} text-foreground-muted`;
export const BTN = `btn-ink h-10 min-h-10 px-4 text-[13px] ${FOCUS}`;
export const BTN_GHOST = `btn-pencil h-10 min-h-10 px-4 text-[13px] ${FOCUS}`;

export function Section({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="mt-12 first:mt-0">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <h2 className={`${HEADING} text-[clamp(1.5rem,2.6vw,1.9rem)] leading-none`}>{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

/** Progress as a marker stroke in a pencil-drawn sleeve. */
export function Bar({ value, max, className = "" }: { value: number; max: number; className?: string }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <div
      className={`h-2.5 w-full overflow-hidden rounded-full border-[1.5px] border-border-hover bg-surface ${className}`}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.min(value, max)}
    >
      <div className="h-full rounded-full bg-accent/85 transition-[width] duration-500" style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Coins({ n, className = "" }: { n: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 font-mono font-bold tabular-nums text-foreground ${className}`}>
      <CoinIcon size={13} className="text-tape-gold" />
      {n.toLocaleString("en-US")}
    </span>
  );
}

function fmtLeft(ms: number) {
  if (ms <= 0) return "now";
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m ${s % 60}s`;
}

/** "Resets in 3h 12m" style countdown (re-renders every 30 s). */
export function Countdown({ to, prefix = "Resets in" }: { to: number; prefix?: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);
  return (
    <span className="font-hand text-[14px] tabular-nums text-foreground-muted">
      {prefix} <span className="font-bold text-foreground-secondary">{fmtLeft(to - now)}</span>
    </span>
  );
}

/** Runs an async action with a busy flag and an inline error. */
export function useAction() {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const run = async (key: string, fn: () => Promise<{ error?: string }>) => {
    setBusy(key);
    setError(null);
    const res = await fn();
    setBusy(null);
    if (res.error) setError(res.error);
  };
  return { busy, error, run, clearError: () => setError(null) };
}

export function ErrorNote({ error }: { error: string | null }) {
  if (!error) return null;
  return (
    <p role="alert" className="mt-3 rounded-[6px] border border-pen/30 bg-pen-light px-4 py-2.5 text-sm font-semibold text-pen">
      {error}
    </p>
  );
}

/** The red "Done!" stamp pressed onto finished quests and claimed rewards. */
export function DoneStamp({ label = "Done!", className = "" }: { label?: string; className?: string }) {
  return (
    <span aria-hidden="true" className={`stamp stamp-in pointer-events-none h-14 w-14 bg-paper/80 text-[13px] [--stamp-rot:-14deg] ${className}`}>
      {label}
    </span>
  );
}

/** Pencil colors of the quest and achievement tiers, dark enough to write with on paper. */
export const TIER_COLOR: Record<string, string> = {
  bronze: "#a0622f",
  silver: "#66717f",
  gold: "#a77c0d",
  secret: "#6a5bb5",
  easy: "#3a8052",
  medium: "#2d6ea8",
  hard: "#b4542c",
  weekly: "#8a4aa3",
};

/** The sticky-note color a quest of each tier is written on. */
export const TIER_NOTE: Record<string, string> = {
  easy: "var(--sticky-green)",
  medium: "var(--sticky-blue)",
  hard: "var(--sticky-peach)",
  weekly: "var(--sticky-lilac)",
};
