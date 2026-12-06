"use client";

/** Shared building blocks for the /rewards page. */

import { useEffect, useState, type ReactNode } from "react";
import { CoinIcon } from "@/components/progress";

export const CARD = "rounded-2xl border border-white/[0.08] bg-white/[0.02]";
export const LABEL = "font-mono text-[11px] uppercase tracking-[0.22em] text-slate-400";
export const BTN =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-cta px-4 text-xs font-bold text-cta-foreground transition-colors hover:bg-cta-hover disabled:pointer-events-none disabled:opacity-45 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400";
export const BTN_GHOST =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-white/15 px-4 text-xs font-semibold text-slate-300 transition-colors hover:border-white/35 hover:text-white disabled:pointer-events-none disabled:opacity-45 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400";

export function Section({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="mt-10 first:mt-0">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <h2 className="font-[family-name:var(--font-display)] text-lg font-light tracking-[0.08em] text-white">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

export function Bar({ value, max, className = "" }: { value: number; max: number; className?: string }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <div className={`h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08] ${className}`} role="progressbar" aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.min(value, max)}>
      <div className="h-full rounded-full bg-cta transition-[width] duration-500" style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Coins({ n, className = "" }: { n: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 font-mono tabular-nums text-amber-200/90 ${className}`}>
      <CoinIcon size={13} />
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
    <span className="font-mono text-xs tabular-nums text-slate-400">
      {prefix} {fmtLeft(to - now)}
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
    <p role="alert" className="mt-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-300">
      {error}
    </p>
  );
}

export const TIER_COLOR: Record<string, string> = {
  bronze: "#a8774f",
  silver: "#aab4c3",
  gold: "#c9a44c",
  secret: "#8d84c9",
  easy: "#6f8f8a",
  medium: "#7d8fb0",
  hard: "#b0866a",
  weekly: "#8d84c9",
};
