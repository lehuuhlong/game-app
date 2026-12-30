"use client";

/**
 * Client side of the rewards system: loads /api/progress for the signed-in player, runs
 * actions (check-in, claims, shop…), and turns server notices into toasts.
 *
 * Games never call this directly. A one-time fetch wrapper watches for finished runs
 * (POST /api/matches, PATCH /api/users/<id>/score) and refreshes progress shortly after, so
 * every game gets XP, quest and achievement toasts without per-game code.
 */

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useLocale } from "next-intl";
import type { ClientProgress } from "@/lib/progression/serialize";
import { useAuth } from "@/components/auth";
import { useNextRewardChange } from "@/hooks/useVietnamDate";
import { ToastStack, type Toast } from "./ToastStack";

interface ProgressContextValue {
  progress: ClientProgress | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  act: (body: Record<string, unknown>) => Promise<{ error?: string }>;
  /** Locally adjust the coin balance after a continue (the server already charged it). */
  setCoins: (coins: number) => void;
  pushToast: (t: Omit<Toast, "id">) => void;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

/** A tab shown again, or an auth sync, reloads progress only if the last load is this old. */
const REVISIT_GAP_MS = 15_000;

const WATCHED = /\/api\/matches(\?|$)|\/api\/users\/[^/]+\/score(\?|$)/;

export function ProgressProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  // Names and lines arrive in the interface language: load again when it changes.
  const locale = useLocale();
  const nextChange = useNextRewardChange();
  // Progress is stored with the account it belongs to, so a sign-out or account switch
  // hides the old data at once without clearing state from an effect.
  const [owned, setOwned] = useState<{ uid: string; data: ClientProgress } | null>(null);
  const progress = owned && owned.uid === userId ? owned.data : null;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const seen = useRef(new Set<string>());
  const userIdRef = useRef<string | null>(userId);
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastLoad = useRef(0);

  useEffect(() => {
    userIdRef.current = userId;
  }, [userId]);

  const pushToast = useCallback((t: Omit<Toast, "id">) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    // Up to 8 waiting or shown; ToastStack reveals them a few at a time.
    setToasts((list) => [...list.slice(-7), { ...t, id }]);
  }, []);

  const dismiss = useCallback((id: string) => setToasts((list) => list.filter((t) => t.id !== id)), []);

  const apply = useCallback(
    (next: ClientProgress) => {
      const uid = userIdRef.current;
      if (!uid) return;
      setOwned({ uid, data: next });
      const fresh = next.notices.filter((n) => !seen.current.has(`${n.at}:${n.title}`));
      if (!fresh.length) return;
      for (const n of fresh) {
        seen.current.add(`${n.at}:${n.title}`);
        pushToast({ kind: n.kind, title: n.title, detail: n.detail, coins: n.coins, xp: n.xp });
      }
      // Notices are shown once: acknowledge so other tabs and devices don't repeat them.
      fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // Only up to the newest notice shown: one that arrived meanwhile must still toast.
        body: JSON.stringify({ action: "ackNotices", upTo: Math.max(...next.notices.map((n) => n.at)) }),
      }).catch(() => {});
    },
    [pushToast],
  );

  const refresh = useCallback(async () => {
    if (!userIdRef.current) return;
    setLoading(true);
    try {
      const res = await fetch("/api/progress", { cache: "no-store" });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "Could not load rewards");
        return;
      }
      setError(null);
      lastLoad.current = Date.now();
      if (data?.progress) apply(data.progress);
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }, [apply]);

  const act = useCallback(
    async (body: Record<string, unknown>) => {
      try {
        const res = await fetch("/api/progress", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) return { error: data?.error ?? "Something went wrong" };
        if (data?.progress) apply(data.progress);
        return {};
      } catch {
        return { error: "Network error. Please try again." };
      }
    },
    [apply],
  );

  const setCoins = useCallback((coins: number) => {
    setOwned((o) => (o ? { ...o, data: { ...o.data, coins } } : o));
  }, []);

  // Load on sign-in / account switch / language change; clear on sign-out.
  useEffect(() => {
    lastLoad.current = 0;
    if (!userId || !nextChange) return;
    const t = setTimeout(() => void refresh(), 0);
    return () => clearTimeout(t);
  }, [userId, refresh, locale, nextChange]);

  // Refresh after any finished run, wherever it was posted from.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const w = window as typeof window & { __progressFetchPatched?: boolean };
    if (w.__progressFetchPatched) return;
    w.__progressFetchPatched = true;
    const original = window.fetch.bind(window);
    window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      const res = await original(input, init);
      try {
        const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
        const method = (init?.method ?? (input instanceof Request ? input.method : "GET")).toUpperCase();
        if (method !== "GET" && WATCHED.test(url) && res.ok) {
          window.dispatchEvent(new CustomEvent("progressMaybeChanged"));
        }
      } catch {
        // Never interfere with the original request
      }
      return res;
    };
  }, []);

  // Own revisit refresh (a tab shown again picks up changes made elsewhere), plus the
  // `authSynced` retry, which skips a load that just succeeded so a focus loads progress once.
  useEffect(() => {
    const onChange = () => {
      if (refreshTimer.current) clearTimeout(refreshTimer.current);
      refreshTimer.current = setTimeout(() => void refresh(), 700);
    };
    const onSynced = () => {
      if (Date.now() - lastLoad.current < REVISIT_GAP_MS) return;
      onChange();
    };
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - lastLoad.current < REVISIT_GAP_MS) return;
      onChange();
    };
    window.addEventListener("progressMaybeChanged", onChange);
    window.addEventListener("authSynced", onSynced);
    window.addEventListener("authChanged", onChange);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("progressMaybeChanged", onChange);
      window.removeEventListener("authSynced", onSynced);
      window.removeEventListener("authChanged", onChange);
      document.removeEventListener("visibilitychange", onVisible);
      if (refreshTimer.current) clearTimeout(refreshTimer.current);
    };
  }, [refresh]);

  const value = useMemo(
    () => ({ progress, loading, error, refresh, act, setCoins, pushToast }),
    [progress, loading, error, refresh, act, setCoins, pushToast],
  );

  return (
    <ProgressContext.Provider value={value}>
      {children}
      <ToastStack toasts={toasts} onDismiss={dismiss} />
    </ProgressContext.Provider>
  );
}

export function useProgress() {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error("useProgress must be used inside ProgressProvider");
  return ctx;
}
